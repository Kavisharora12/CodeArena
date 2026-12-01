import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession, isContestManager, isFirebaseAdmin } from "@/lib/firebaseSession";
import { rankContestStandings } from "@/schemas/contestSchema";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ contestId: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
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

  const session = await getFirebaseSession(request);
  const manager = session?.uid && (await isContestManager(session.uid))
    ? session.uid === contest.ownerUid || (await isFirebaseAdmin(session.uid))
    : false;

  if (contest.status !== "published" && !manager) {
    return NextResponse.json({ success: false, message: "Contest not found." }, { status: 404 });
  }

  const participants = await prisma.contestParticipant.findMany({
    where: { contestId },
    take: 500,
    include: {
      user: {
        select: {
          username: true,
        },
      },
    },
  });

  const standings = rankContestStandings(
    participants.map((participant) => ({
      uid: participant.userId,
      username: participant.user?.username ?? "CodeArena user",
      score: participant.score,
      solvedCount: participant.solvedProblemIds.length,
      joinedAt: participant.joinedAt.toISOString(),
      scoreAchievedAt: participant.scoreAchievedAt ? participant.scoreAchievedAt.toISOString() : null,
    })),
  ).map((standing) => ({
    rank: standing.rank,
    username: standing.username,
    score: standing.score,
    solvedCount: standing.solvedCount,
    joinedAt: standing.joinedAt,
    scoreAchievedAt: standing.scoreAchievedAt,
  }));

  return NextResponse.json({ success: true, leaderboard: standings });
}
