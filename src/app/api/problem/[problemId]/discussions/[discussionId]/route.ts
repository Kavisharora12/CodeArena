import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession, isFirebaseAdmin } from "@/lib/firebaseSession";
import { discussionContentSchema } from "@/schemas/discussionSchema";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

type RouteContext = {
  params: Promise<{ problemId: string; discussionId: string }>;
};

function validIds(problemId: string, discussionId: string) {
  return (
    firestoreDocumentId.safeParse(problemId).success &&
    firestoreDocumentId.safeParse(discussionId).success
  );
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { problemId, discussionId } = await params;
  if (!validIds(problemId, discussionId)) {
    return NextResponse.json(
      { success: false, message: "Invalid problem or discussion ID." },
      { status: 400 },
    );
  }

  try {
    const session = await getFirebaseSession(request);

    const discussion = await prisma.discussion.findFirst({
      where: {
        id: discussionId,
        problemId,
        isDeleted: false,
      },
      include: {
        author: {
          select: {
            uid: true,
            username: true,
            avatar: true,
          },
        },
        votes: session?.uid
          ? {
              where: { userId: session.uid },
            }
          : false,
      },
    });

    if (!discussion) {
      return NextResponse.json(
        { success: false, message: "Discussion not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      discussion: {
        _id: discussion.id,
        problemId: discussion.problemId,
        authorUid: discussion.authorUid,
        author: discussion.author
          ? {
              uid: discussion.author.uid,
              username: discussion.author.username,
              avatar: discussion.author.avatar,
            }
          : null,
        title: discussion.title,
        content: discussion.content,
        tags: discussion.tags,
        votesCount: discussion.votesCount,
        commentsCount: discussion.commentsCount,
        hasVoted: Boolean(discussion.votes && discussion.votes.length > 0),
        isDeleted: discussion.isDeleted,
        createdAt: discussion.createdAt.toISOString(),
        updatedAt: discussion.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error(
      "Unable to fetch discussion:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to fetch this discussion." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Sign in to edit a discussion." },
      { status: 401 },
    );
  }

  const { problemId, discussionId } = await params;
  if (!validIds(problemId, discussionId)) {
    return NextResponse.json(
      { success: false, message: "Invalid problem or discussion ID." },
      { status: 400 },
    );
  }

  try {
    const parsed = discussionContentSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message ?? "Invalid post." },
        { status: 400 },
      );
    }

    const discussion = await prisma.discussion.findFirst({
      where: { id: discussionId, problemId, isDeleted: false },
    });

    if (!discussion) {
      return NextResponse.json(
        { success: false, message: "Discussion not found." },
        { status: 404 },
      );
    }

    if (
      discussion.authorUid !== session.uid &&
      !(await isFirebaseAdmin(session.uid))
    ) {
      return NextResponse.json(
        { success: false, message: "You can only edit your own discussions." },
        { status: 403 },
      );
    }

    const { title, content, tags } = parsed.data;
    await prisma.discussion.update({
      where: { id: discussionId },
      data: {
        title,
        content,
        tags: Array.from(new Set(tags)),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Discussion updated successfully.",
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Request body must be valid JSON." },
        { status: 400 },
      );
    }
    console.error(
      "Unable to update discussion:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to update the discussion." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Sign in to delete a discussion." },
      { status: 401 },
    );
  }

  const { problemId, discussionId } = await params;
  if (!validIds(problemId, discussionId)) {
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

    if (
      discussion.authorUid !== session.uid &&
      !(await isFirebaseAdmin(session.uid))
    ) {
      return NextResponse.json(
        { success: false, message: "You can only delete your own discussions." },
        { status: 403 },
      );
    }

    await prisma.discussion.update({
      where: { id: discussionId },
      data: {
        title: "Deleted discussion",
        content: "",
        tags: [],
        votesCount: 0,
        isDeleted: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Discussion deleted.",
    });
  } catch (error) {
    console.error(
      "Unable to delete discussion:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to delete the discussion." },
      { status: 500 },
    );
  }
}
