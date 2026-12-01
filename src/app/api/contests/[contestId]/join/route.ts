import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { verifyContestAccessCode } from "@/lib/contestAccessCode";
import { getFirebaseSession } from "@/lib/firebaseSession";
import { contestJoinRequestSchema } from "@/schemas/contestSchema";
import { parseBoundedJson } from "@/schemas/codeExecutionSchema";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ contestId: string }> };

export async function POST(request: NextRequest, { params }: RouteContext) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json({ success: false, message: "Sign in to join a contest." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await parseBoundedJson(request, 1024);
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error instanceof RangeError ? error.message : "Request body must be valid JSON." },
      { status: error instanceof RangeError ? 413 : 400 },
    );
  }
  const parsed = contestJoinRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid access code." }, { status: 400 });
  }

  const { contestId } = await params;
  if (!firestoreDocumentId.safeParse(contestId).success) {
    return NextResponse.json({ success: false, message: "Invalid contest ID." }, { status: 400 });
  }

  const existingParticipant = await prisma.contestParticipant.findUnique({
    where: {
      contestId_userId: {
        contestId,
        userId: session.uid,
      },
    },
  });
  if (existingParticipant) {
    return NextResponse.json({ success: true, message: "You have already joined this contest." });
  }

  const contest = await prisma.contest.findUnique({
    where: { id: contestId },
  });
  if (!contest || contest.status !== "published") {
    return NextResponse.json({ success: false, message: "Contest is not available to join." }, { status: 404 });
  }
  if (Date.now() >= contest.endsAt.getTime()) {
    return NextResponse.json({ success: false, message: "This contest has ended." }, { status: 409 });
  }

  if (contest.accessCodeHash && contest.accessCodeSalt) {
    const accessCode = parsed.data.accessCode ?? "";
    const isValid = verifyContestAccessCode(accessCode, contest.accessCodeSalt, contest.accessCodeHash);
    if (!isValid) {
      return NextResponse.json({ success: false, message: "Incorrect contest access code." }, { status: 403 });
    }
  }

  let user = await prisma.user.findUnique({
    where: { uid: session.uid },
  });
  if (!user) {
    user = await prisma.user.create({
      data: {
        uid: session.uid,
        username: session.email?.split("@")[0] ?? "CodeArena user",
        email: session.email ?? `${session.uid}@codearena.local`,
      },
    });
  }

  await prisma.contestParticipant.create({
    data: {
      contestId,
      userId: session.uid,
    },
  });

  return NextResponse.json({ success: true, message: "You have joined the contest." });
}
