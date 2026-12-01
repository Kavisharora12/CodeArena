import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession } from "@/lib/firebaseSession";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ problemId: string; discussionId: string }> },
) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Sign in to vote on a discussion." },
      { status: 401 },
    );
  }

  const { problemId, discussionId } = await params;
  if (
    !firestoreDocumentId.safeParse(problemId).success ||
    !firestoreDocumentId.safeParse(discussionId).success
  ) {
    return NextResponse.json(
      { success: false, message: "Invalid problem or discussion ID." },
      { status: 400 },
    );
  }

  try {
    const discussion = await prisma.discussion.findFirst({
      where: { id: discussionId, problemId, isDeleted: false },
    });

    if (!discussion) {
      return NextResponse.json(
        { success: false, message: "Discussion not found." },
        { status: 404 },
      );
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

    const existingVote = await prisma.discussionVote.findUnique({
      where: {
        discussionId_userId: {
          discussionId,
          userId: session.uid,
        },
      },
    });

    let hasVoted = false;
    let updatedDiscussion;

    if (existingVote) {
      const [, updated] = await prisma.$transaction([
        prisma.discussionVote.delete({
          where: { id: existingVote.id },
        }),
        prisma.discussion.update({
          where: { id: discussionId },
          data: { votesCount: { decrement: 1 } },
        }),
      ]);
      hasVoted = false;
      updatedDiscussion = updated;
    } else {
      const [, updated] = await prisma.$transaction([
        prisma.discussionVote.create({
          data: {
            discussionId,
            userId: session.uid,
          },
        }),
        prisma.discussion.update({
          where: { id: discussionId },
          data: { votesCount: { increment: 1 } },
        }),
      ]);
      hasVoted = true;
      updatedDiscussion = updated;
    }

    return NextResponse.json({
      success: true,
      message: hasVoted ? "Upvoted discussion." : "Upvote removed.",
      hasVoted,
      votesCount: updatedDiscussion.votesCount,
    });
  } catch (error) {
    console.error(
      "Unable to toggle discussion vote:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to update vote." },
      { status: 500 },
    );
  }
}
