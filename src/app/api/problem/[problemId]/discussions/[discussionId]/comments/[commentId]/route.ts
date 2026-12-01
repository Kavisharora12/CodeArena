import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession, isFirebaseAdmin } from "@/lib/firebaseSession";
import { discussionCommentEditSchema } from "@/schemas/discussionSchema";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

type RouteContext = {
  params: Promise<{ problemId: string; discussionId: string; commentId: string }>;
};

function validIds(problemId: string, discussionId: string, commentId: string) {
  return [problemId, discussionId, commentId].every((id) =>
    firestoreDocumentId.safeParse(id).success,
  );
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Sign in to edit a reply." },
      { status: 401 },
    );
  }
  const { problemId, discussionId, commentId } = await params;
  if (!validIds(problemId, discussionId, commentId)) {
    return NextResponse.json(
      { success: false, message: "Invalid problem, discussion, or reply ID." },
      { status: 400 },
    );
  }

  try {
    const parsed = discussionCommentEditSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message ?? "Invalid reply." },
        { status: 400 },
      );
    }

    const comment = await prisma.discussionComment.findFirst({
      where: { id: commentId, discussionId, isDeleted: false },
    });
    if (!comment) {
      return NextResponse.json(
        { success: false, message: "Reply not found." },
        { status: 404 },
      );
    }

    if (
      comment.authorUid !== session.uid &&
      !(await isFirebaseAdmin(session.uid))
    ) {
      return NextResponse.json(
        { success: false, message: "You can only edit your own replies." },
        { status: 403 },
      );
    }

    await prisma.discussionComment.update({
      where: { id: commentId },
      data: {
        content: parsed.data.content,
      },
    });

    return NextResponse.json({ success: true, message: "Reply updated." });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Request body must be valid JSON." },
        { status: 400 },
      );
    }
    console.error(
      "Unable to edit discussion reply:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to update this reply." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Sign in to delete a reply." },
      { status: 401 },
    );
  }
  const { problemId, discussionId, commentId } = await params;
  if (!validIds(problemId, discussionId, commentId)) {
    return NextResponse.json(
      { success: false, message: "Invalid problem, discussion, or reply ID." },
      { status: 400 },
    );
  }

  try {
    const admin = await isFirebaseAdmin(session.uid);

    const comment = await prisma.discussionComment.findFirst({
      where: { id: commentId, discussionId, isDeleted: false },
    });
    if (!comment) {
      return NextResponse.json(
        { success: false, message: "Reply not found." },
        { status: 404 },
      );
    }

    if (comment.authorUid !== session.uid && !admin) {
      return NextResponse.json(
        { success: false, message: "You can only delete your own replies." },
        { status: 403 },
      );
    }

    const childCount = await prisma.discussionComment.count({
      where: { parentCommentId: commentId },
    });

    if (childCount > 0) {
      await prisma.discussionComment.update({
        where: { id: commentId },
        data: {
          content: "",
          isDeleted: true,
        },
      });
      return NextResponse.json({
        success: true,
        message: "Reply deleted.",
        removedFromCount: false,
      });
    }

    await prisma.$transaction([
      prisma.discussionComment.delete({
        where: { id: commentId },
      }),
      prisma.discussion.update({
        where: { id: discussionId },
        data: {
          commentsCount: { decrement: 1 },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Reply deleted.",
      removedFromCount: true,
    });
  } catch (error) {
    console.error(
      "Unable to delete discussion reply:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to delete this reply." },
      { status: 500 },
    );
  }
}
