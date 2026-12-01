import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { hashContestAccessCode } from "@/lib/contestAccessCode";
import { canManageContestByRole } from "@/lib/contestAuthorization";
import { getFirebaseSession } from "@/lib/firebaseSession";
import { contestUpdateRequestSchema } from "@/schemas/contestSchema";
import { parseBoundedJson } from "@/schemas/codeExecutionSchema";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ contestId: string }> };

async function canManageContestRecord(uid: string, ownerUid: string | null) {
  const user = await prisma.user.findUnique({
    where: { uid },
    select: { userType: true },
  });
  return Boolean(user && canManageContestByRole(uid, user.userType, ownerUid ?? ""));
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { contestId } = await params;
  if (!firestoreDocumentId.safeParse(contestId).success) {
    return NextResponse.json({ success: false, message: "Invalid contest ID." }, { status: 400 });
  }

  const contest = await prisma.contest.findUnique({
    where: { id: contestId },
    include: {
      problems: {
        include: {
          problem: {
            select: {
              id: true,
              title: true,
              level: true,
            },
          },
        },
        orderBy: { order: "asc" },
      },
    },
  });

  if (!contest) {
    return NextResponse.json({ success: false, message: "Contest not found." }, { status: 404 });
  }

  const session = await getFirebaseSession(request);
  const manager = session?.uid
    ? await canManageContestRecord(session.uid, contest.ownerUid)
    : false;

  const participant = session?.uid
    ? await prisma.contestParticipant.findUnique({
        where: {
          contestId_userId: {
            contestId,
            userId: session.uid,
          },
        },
      })
    : null;

  if (contest.status !== "published" && !manager) {
    return NextResponse.json({ success: false, message: "Contest not found." }, { status: 404 });
  }
  if (contest.status === "cancelled" && !manager) {
    return NextResponse.json({ success: false, message: "This contest was cancelled." }, { status: 410 });
  }

  const problems = contest.problems.map((cp) => ({
    id: cp.problem.id,
    title: cp.problem.title,
    difficulty: cp.problem.level,
  }));

  return NextResponse.json({
    success: true,
    contest: {
      id: contest.id,
      title: contest.title,
      description: contest.description,
      instructions: contest.instructions,
      startsAt: contest.startsAt.toISOString(),
      endsAt: contest.endsAt.toISOString(),
      problemIds: contest.problems.map((p) => p.problemId),
      ownerUid: contest.ownerUid,
      ownerName: contest.ownerName,
      status: contest.status,
      hasAccessCode: Boolean(contest.accessCodeHash),
      createdAt: contest.createdAt.toISOString(),
      problems,
      isManager: manager,
      joined: Boolean(participant),
    },
  });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }
  const { contestId } = await params;
  if (!firestoreDocumentId.safeParse(contestId).success) {
    return NextResponse.json({ success: false, message: "Invalid contest ID." }, { status: 400 });
  }

  const contest = await prisma.contest.findUnique({
    where: { id: contestId },
  });
  if (!contest) {
    return NextResponse.json({ success: false, message: "Contest not found." }, { status: 404 });
  }
  if (!(await canManageContestRecord(session.uid, contest.ownerUid))) {
    return NextResponse.json({ success: false, message: "You cannot manage this contest." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await parseBoundedJson(request, 32 * 1024);
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error instanceof RangeError ? error.message : "Request body must be valid JSON." },
      { status: error instanceof RangeError ? 413 : 400 },
    );
  }
  const parsed = contestUpdateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: parsed.error.issues[0]?.message ?? "Invalid contest update." }, { status: 400 });
  }
  const now = Date.now();

  if (parsed.data.action === "cancel") {
    if (contest.status === "cancelled") {
      return NextResponse.json({ success: true, message: "Contest is already cancelled." });
    }
    if (now >= contest.endsAt.getTime()) {
      return NextResponse.json({ success: false, message: "An ended contest cannot be cancelled." }, { status: 409 });
    }
    await prisma.contest.update({
      where: { id: contestId },
      data: { status: "cancelled", cancelledAt: new Date() },
    });
  } else if (parsed.data.action === "publish") {
    if (
      contest.status === "cancelled" ||
      now >= contest.startsAt.getTime() ||
      now >= contest.endsAt.getTime()
    ) {
      return NextResponse.json({ success: false, message: "This contest can no longer be published." }, { status: 409 });
    }
    await prisma.contest.update({
      where: { id: contestId },
      data: { status: "published", publishedAt: new Date() },
    });
  } else if (parsed.data.action === "unpublish") {
    if (now >= contest.startsAt.getTime()) {
      return NextResponse.json({ success: false, message: "A contest cannot be unpublished after it starts." }, { status: 409 });
    }
    await prisma.contest.update({
      where: { id: contestId },
      data: { status: "draft", publishedAt: null },
    });
  } else {
    if (now >= contest.startsAt.getTime() || contest.status === "cancelled") {
      return NextResponse.json({ success: false, message: "A contest can only be edited before it starts." }, { status: 409 });
    }
    const updateData = parsed.data.contest;
    if (Date.parse(updateData.startsAt) <= now) {
      return NextResponse.json({ success: false, message: "Contest start time must be in the future." }, { status: 400 });
    }

    const newAccessCode = updateData.accessCode?.trim();
    let accessCodeSalt = contest.accessCodeSalt;
    let accessCodeHash = contest.accessCodeHash;

    if (newAccessCode) {
      const creds = hashContestAccessCode(newAccessCode);
      accessCodeSalt = creds.salt;
      accessCodeHash = creds.hash;
    } else if (parsed.data.removeAccessCode) {
      accessCodeSalt = null;
      accessCodeHash = null;
    }

    await prisma.$transaction(async (tx) => {
      await tx.contestProblem.deleteMany({ where: { contestId } });
      await tx.contest.update({
        where: { id: contestId },
        data: {
          title: updateData.title,
          description: updateData.description,
          instructions: updateData.instructions,
          startsAt: new Date(updateData.startsAt),
          endsAt: new Date(updateData.endsAt),
          accessCodeSalt,
          accessCodeHash,
          problems: {
            create: updateData.problemIds.map((problemId, index) => ({
              problemId,
              order: index,
            })),
          },
        },
      });
    });
  }

  return NextResponse.json({ success: true, message: `Contest ${parsed.data.action} successful.` });
}
