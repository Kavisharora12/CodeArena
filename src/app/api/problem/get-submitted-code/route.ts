import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession } from "@/lib/firebaseSession";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";

export async function GET(req: NextRequest) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  const problemId = new URL(req.url).searchParams.get("problemId");
  if (!problemId || !firestoreDocumentId.safeParse(problemId).success) {
    return NextResponse.json(
      { success: false, message: "A valid problem ID is required" },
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

    const submissions = await prisma.submission.findMany({
      where: {
        userId: session.uid,
        problemId: problemId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const submittedCodes = submissions.map((submission) => ({
      _id: submission.id,
      ...submission,
    }));

    return NextResponse.json({
      success: true,
      message: "Submission fetched successfully",
      submissions: submittedCodes,
    });
  } catch (error) {
    console.error(
      "Something went wrong while fetching submissions for this problem:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to fetch submissions for this problem" },
      { status: 500 },
    );
  }
}
