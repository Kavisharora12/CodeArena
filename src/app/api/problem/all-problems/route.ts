import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { FALLBACK_PROBLEMS } from "@/lib/fallbackProblems";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const problems = await prisma.problem.findMany({
      orderBy: { createdAt: "asc" },
    });

    const allProblems = problems.map((problem) => {
      const { testCases, ...publicProblem } = problem;
      return {
        _id: problem.id,
        ...publicProblem,
      };
    });

    return NextResponse.json(
      {
        success: true,
        message:
          allProblems.length > 0
            ? "All the problems found successfully"
            : "No problems have been added yet.",
        allProblems,
      },
      { status: 200 },
    );
  } catch (error) {
    console.warn(
      "Database unavailable while fetching all problems, serving local fallback problems:",
      error instanceof Error ? error.message : "UnknownError",
    );
    const allProblems = FALLBACK_PROBLEMS.map(({ testCases, ...publicProblem }) => publicProblem);
    return NextResponse.json(
      {
        success: true,
        message: "Loaded local starter problems",
        allProblems,
      },
      { status: 200 },
    );
  }
}
