import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession, isContestManager, isFirebaseAdmin } from "@/lib/firebaseSession";
import { hashContestAccessCode } from "@/lib/contestAccessCode";
import {
  contestCreateRequestSchema,
  findMissingContestProblemIndex,
} from "@/schemas/contestSchema";
import { parseBoundedJson } from "@/schemas/codeExecutionSchema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const scope = request.nextUrl.searchParams.get("scope");
  if (scope === "mine") {
    const session = await getFirebaseSession(request);
    if (!session?.uid) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }
    if (!(await isContestManager(session.uid))) {
      return NextResponse.json({ success: false, message: "Teacher access is required." }, { status: 403 });
    }
    const isAdmin = await isFirebaseAdmin(session.uid);

    const contests = await prisma.contest.findMany({
      where: isAdmin ? {} : { ownerUid: session.uid },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        problems: {
          select: { problemId: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      contests: contests.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        instructions: c.instructions,
        startsAt: c.startsAt.toISOString(),
        endsAt: c.endsAt.toISOString(),
        problemIds: c.problems.map((p) => p.problemId),
        ownerUid: c.ownerUid,
        ownerName: c.ownerName,
        status: c.status,
        hasAccessCode: Boolean(c.accessCodeHash),
        createdAt: c.createdAt.toISOString(),
      })),
    });
  }

  const rawContests = await prisma.contest.findMany({
    where: { status: "published" },
    orderBy: { startsAt: "asc" },
    take: 100,
    include: {
      problems: {
        select: { problemId: true },
      },
    },
  });

  const now = Date.now();
  const contests = rawContests.map((c) => {
    const startsAtMs = c.startsAt.getTime();
    const endsAtMs = c.endsAt.getTime();

    return {
      id: c.id,
      title: c.title,
      description: c.description,
      startsAt: c.startsAt.toISOString(),
      endsAt: c.endsAt.toISOString(),
      problemIds: c.problems.map((p) => p.problemId),
      hasAccessCode: Boolean(c.accessCodeHash),
      status:
        now < startsAtMs
          ? "upcoming"
          : now < endsAtMs
            ? "live"
            : "ended",
    };
  });

  return NextResponse.json({ success: true, contests });
}

export async function POST(request: NextRequest) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }
  if (!(await isContestManager(session.uid))) {
    return NextResponse.json({ success: false, message: "Only teachers and admins can create contests." }, { status: 403 });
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
  const parsed = contestCreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: parsed.error.issues[0]?.message ?? "Invalid contest." }, { status: 400 });
  }
  if (Date.parse(parsed.data.startsAt) <= Date.now()) {
    return NextResponse.json({ success: false, message: "Contest start time must be in the future." }, { status: 400 });
  }

  const existingProblems = await prisma.problem.findMany({
    where: { id: { in: parsed.data.problemIds } },
    select: { id: true },
  });

  const missingProblemIndex = findMissingContestProblemIndex(
    parsed.data.problemIds,
    existingProblems.map((p) => p.id),
  );
  if (missingProblemIndex >= 0) {
    return NextResponse.json(
      { success: false, message: `Selected problem ${parsed.data.problemIds[missingProblemIndex]} does not exist.` },
      { status: 400 },
    );
  }

  let user = await prisma.user.findUnique({
    where: { uid: session.uid },
  });
  if (!user) {
    user = await prisma.user.create({
      data: {
        uid: session.uid,
        username: session.email?.split("@")[0] ?? "Teacher",
        email: session.email ?? `${session.uid}@codearena.local`,
      },
    });
  }

  const accessCode = parsed.data.accessCode?.trim();
  const accessCodeCredentials = accessCode ? hashContestAccessCode(accessCode) : null;

  const contest = await prisma.contest.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      instructions: parsed.data.instructions,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
      ownerUid: session.uid,
      ownerName: user.username,
      status: "draft",
      scorePerProblem: 100,
      accessCodeSalt: accessCodeCredentials?.salt ?? null,
      accessCodeHash: accessCodeCredentials?.hash ?? null,
      problems: {
        create: parsed.data.problemIds.map((problemId, index) => ({
          problemId,
          order: index,
        })),
      },
    },
    include: {
      problems: true,
    },
  });

  return NextResponse.json(
    {
      success: true,
      message: "Contest created as a draft.",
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
        hasAccessCode: Boolean(accessCodeCredentials),
        createdAt: contest.createdAt.toISOString(),
      },
    },
    { status: 201 },
  );
}
