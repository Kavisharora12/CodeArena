import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession } from "@/lib/firebaseSession";
import { discussionCommentSchema } from "@/schemas/discussionSchema";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

const pageSize = 50;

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
    const discussion = await prisma.discussion.findFirst({
      where: { id: discussionId, problemId, isDeleted: false },
    });
    if (!discussion) {
      return NextResponse.json(
        { success: false, message: "Discussion not found." },
        { status: 404 },
      );
    }

    const cursor = request.nextUrl.searchParams.get("cursor");

    const items = await prisma.discussionComment.findMany({
      where: {
        discussionId,
        isDeleted: false,
      },
      orderBy: { createdAt: "asc" },
      take: pageSize + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      include: {
        author: {
          select: {
            uid: true,
            username: true,
            avatar: true,
          },
        },
      },
    });

    const hasMore = items.length > pageSize;
    const pageItems = hasMore ? items.slice(0, pageSize) : items;
    const nextCursor = hasMore ? pageItems[pageItems.length - 1]?.id ?? null : null;

    const comments = pageItems.map((comment) => ({
      _id: comment.id,
      discussionId: comment.discussionId,
      authorUid: comment.authorUid,
      author: comment.author
        ? {
            uid: comment.author.uid,
            username: comment.author.username,
            avatar: comment.author.avatar,
          }
        : null,
      content: comment.content,
      parentCommentId: comment.parentCommentId,
      isDeleted: comment.isDeleted,
      createdAt: comment.createdAt.toISOString(),
      updatedAt: comment.updatedAt.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      comments,
      nextCursor,
      hasMore,
    });
  } catch (error) {
    console.error(
      "Unable to fetch discussion comments:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to fetch replies." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Sign in to reply to a discussion." },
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
    const parsed = discussionCommentSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message ?? "Invalid reply." },
        { status: 400 },
      );
    }

    const { content, parentCommentId = null } = parsed.data;

    const discussion = await prisma.discussion.findFirst({
      where: { id: discussionId, problemId, isDeleted: false },
    });
    if (!discussion) {
      return NextResponse.json(
        { success: false, message: "Discussion not found." },
        { status: 404 },
      );
    }

    if (parentCommentId) {
      const parent = await prisma.discussionComment.findFirst({
        where: { id: parentCommentId, discussionId, isDeleted: false },
      });
      if (!parent) {
        return NextResponse.json(
          { success: false, message: "Reply target not found." },
          { status: 404 },
        );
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

    const [comment] = await prisma.$transaction([
      prisma.discussionComment.create({
        data: {
          discussionId,
          authorUid: session.uid,
          content,
          parentCommentId,
        },
        include: {
          author: {
            select: {
              uid: true,
              username: true,
              avatar: true,
            },
          },
        },
      }),
      prisma.discussion.update({
        where: { id: discussionId },
        data: {
          commentsCount: { increment: 1 },
        },
      }),
    ]);

    return NextResponse.json(
      {
        success: true,
        message: "Reply added successfully.",
        comment: {
          _id: comment.id,
          discussionId: comment.discussionId,
          authorUid: comment.authorUid,
          author: comment.author
            ? {
                uid: comment.author.uid,
                username: comment.author.username,
                avatar: comment.author.avatar,
              }
            : null,
          content: comment.content,
          parentCommentId: comment.parentCommentId,
          createdAt: comment.createdAt.toISOString(),
          updatedAt: comment.updatedAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Request body must be valid JSON." },
        { status: 400 },
      );
    }
    console.error(
      "Unable to add discussion comment:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to add your reply." },
      { status: 500 },
    );
  }
}
