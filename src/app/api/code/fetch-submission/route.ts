import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession } from "@/lib/firebaseSession";

export async function GET(req: NextRequest) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  const submissionId = new URL(req.url).searchParams.get("submissionId");
  if (!submissionId) {
    return NextResponse.json(
      { success: false, message: "Submission ID is required" },
      { status: 400 },
    );
  }

  try {
    const submission = await prisma.submission.findUnique({
      where: { id: submissionId },
      include: {
        problem: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    if (!submission || submission.userId !== session.uid) {
      return NextResponse.json(
        { success: false, message: "Submitted code not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Submission details found successfully",
        submissionOutput: {
          _id: submission.id,
          ...submission,
          problemId: submission.problem
            ? { _id: submission.problem.id, title: submission.problem.title }
            : submission.problemId,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "Something went wrong while fetching submission details:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to fetch submission details" },
      { status: 500 },
    );
  }
}
