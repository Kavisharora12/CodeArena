import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { FALLBACK_PROBLEMS } from "@/lib/fallbackProblems";
import { getFirebaseSession, isFirebaseAdmin } from "@/lib/firebaseSession";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const problemId = new URL(req.url).searchParams.get("problemId");
  if (!problemId) {
    return NextResponse.json(
      { success: false, message: "Problem ID is required" },
      { status: 400 },
    );
  }
  if (!firestoreDocumentId.safeParse(problemId).success) {
    return NextResponse.json(
      { success: false, message: "Invalid problem ID" },
      { status: 400 },
    );
  }

  try {
    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
    });
    if (!problem) {
      return NextResponse.json(
        { success: false, message: "Problem not found" },
        { status: 404 },
      );
    }

    const session = await getFirebaseSession(req);
    const isAdmin = session?.uid ? await isFirebaseAdmin(session.uid) : false;
    const { testCases, ...publicData } = problem;
    const responseProblem = isAdmin ? problem : publicData;

    return NextResponse.json(
      {
        success: true,
        message: "Problem found successfully",
        problem: {
          _id: problem.id,
          ...responseProblem,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.warn(
      "Database unavailable while fetching problem, checking local fallback problems:",
      error instanceof Error ? error.message : "UnknownError",
    );
    const fallback = FALLBACK_PROBLEMS.find((p) => p.id === problemId || p._id === problemId);
    if (fallback) {
      return NextResponse.json(
        {
          success: true,
          message: "Loaded local starter problem",
          problem: fallback,
        },
        { status: 200 },
      );
    }
    return NextResponse.json(
      { success: false, message: "Problem not found" },
      { status: 404 },
    );
  }
}
