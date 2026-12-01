import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession } from "@/lib/firebaseSession";
import type { IDiscussion } from "@/models/Discussion";
import { discussionContentSchema } from "@/schemas/discussionSchema";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

const pageSize = 20;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ problemId: string }> },
) {
  const { problemId } = await params;
  if (!firestoreDocumentId.safeParse(problemId).success) {
    return NextResponse.json(
      { success: false, message: "A valid problem ID is required." },
      { status: 400 },
    );
  }

  const queryParams = request.nextUrl.searchParams;
  const sort = queryParams.get("sort") ?? "newest";
  const search = (queryParams.get("q") ?? "").trim();
  const cursor = queryParams.get("cursor");

  if (!["newest", "upvoted", "discussed"].includes(sort)) {
    return NextResponse.json(
      { success: false, message: "Invalid discussion sort order." },
      { status: 400 },
    );
  }
  if (search.length > 100) {
    return NextResponse.json(
      { success: false, message: "Search text is too long." },
      { status: 400 },
    );
  }

  try {
    const session = await getFirebaseSession(request);

    const orderBy =
      sort === "upvoted"
        ? { votesCount: "desc" as const }
        : sort === "discussed"
          ? { commentsCount: "desc" as const }
          : { createdAt: "desc" as const };

    const items = await prisma.discussion.findMany({
      where: {
        problemId,
        isDeleted: false,
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { content: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy,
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
        votes: session?.uid
          ? {
              where: { userId: session.uid },
            }
          : false,
      },
    });

    const hasMore = items.length > pageSize;
    const pageItems = hasMore ? items.slice(0, pageSize) : items;
    const nextCursor = hasMore ? pageItems[pageItems.length - 1]?.id ?? null : null;

    const discussions: IDiscussion[] = pageItems.map((item) => ({
      _id: item.id,
      problemId: item.problemId,
      authorUid: item.authorUid,
      author: item.author
        ? {
            uid: item.author.uid,
            username: item.author.username,
            avatar: item.author.avatar,
          }
        : null,
      title: item.title,
      content: item.content,
      tags: item.tags,
      votesCount: item.votesCount,
      commentsCount: item.commentsCount,
      hasVoted: Boolean(item.votes && item.votes.length > 0),
      isDeleted: item.isDeleted,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      message: "Discussions fetched successfully.",
      discussions,
      nextCursor,
      hasMore,
    });
  } catch (error) {
    console.error(
      "Unable to fetch problem discussions:",
      error instanceof Error ? { name: error.name, message: error.message } : error,
    );
    return NextResponse.json(
      { success: false, message: "Unable to fetch discussions. Please try again." },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ problemId: string }> },
) {
  const session = await getFirebaseSession(request);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Sign in to start a discussion." },
      { status: 401 },
    );
  }

  const { problemId } = await params;
  if (!firestoreDocumentId.safeParse(problemId).success) {
    return NextResponse.json(
      { success: false, message: "A valid problem ID is required." },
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

    const { title, content, tags } = parsed.data;

    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
    });
    if (!problem) {
      return NextResponse.json(
        { success: false, message: "Problem not found." },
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

    const discussion = await prisma.discussion.create({
      data: {
        problemId,
        authorUid: session.uid,
        title,
        content,
        tags: Array.from(new Set(tags)),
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
    });

    const responseDiscussion: IDiscussion = {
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
      hasVoted: false,
      createdAt: discussion.createdAt.toISOString(),
      updatedAt: discussion.updatedAt.toISOString(),
    };

    return NextResponse.json(
      {
        success: true,
        message: "Discussion created successfully.",
        discussion: responseDiscussion,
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
      "Unable to create problem discussion:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to create the discussion. Please try again." },
      { status: 500 },
    );
  }
}
