import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ solutionId: string }> },
) {
  try {
    const { solutionId } = await params;
    const solution = await prisma.solution.findUnique({
      where: { id: solutionId },
      include: {
        user: {
          select: {
            id: true,
            uid: true,
            username: true,
            avatar: true,
          },
        },
      },
    });

    if (!solution) {
      return NextResponse.json(
        { success: false, message: "Solution not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Solution fetched successfully",
        solution: {
          _id: solution.id,
          problemId: solution.problemId,
          title: solution.title,
          language: solution.language ?? "JavaScript",
          tags: solution.tags,
          explanation: solution.explanation ?? "",
          code: solution.code ?? solution.sourceCode,
          sourceCode: solution.sourceCode,
          isOfficial: solution.isOfficial,
          createdAt: solution.createdAt.toISOString(),
          updatedAt: solution.updatedAt.toISOString(),
          userId: solution.user
            ? {
                _id: solution.user.uid,
                username: solution.user.username,
                avatar: solution.user.avatar,
              }
            : null,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "Something went wrong while fetching solution:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to fetch solution" },
      { status: 500 },
    );
  }
}
