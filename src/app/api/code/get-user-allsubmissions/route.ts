import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession } from "@/lib/firebaseSession";

export async function POST(req: NextRequest) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    const rawSubmissions = await prisma.submission.findMany({
      where: { userId: session.uid },
      orderBy: { createdAt: "desc" },
      include: {
        problem: true,
      },
    });

    const submissions = rawSubmissions.map((submission) => ({
      _id: submission.id,
      ...submission,
      problemId: submission.problem
        ? { _id: submission.problem.id, ...submission.problem }
        : submission.problemId,
    }));

    return NextResponse.json(
      {
        success: true,
        message: "All submissions are fetched successfully",
        submissions,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "Something went wrong while fetching submissions:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to fetch submissions" },
      { status: 500 },
    );
  }
}
