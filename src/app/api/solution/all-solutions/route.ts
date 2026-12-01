import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const rawSolutions = await prisma.solution.findMany({
      orderBy: { createdAt: "desc" },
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

    const solutions = rawSolutions.map((solution) => ({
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
    }));

    return NextResponse.json(
      {
        success: true,
        message: "All solutions are fetched successfully",
        solutions,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "Something went wrong while fetching all solutions:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to fetch solutions" },
      { status: 500 },
    );
  }
}
