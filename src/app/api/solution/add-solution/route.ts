import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession } from "@/lib/firebaseSession";
import { solutionValidation } from "@/schemas/solutiionSchema";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";
import { parseBoundedJson } from "@/schemas/codeExecutionSchema";
import { canPublishOfficialSolution } from "@/lib/solutionAuthorization";

const MAX_REQUEST_BYTES = 150 * 1024;

export async function POST(req: NextRequest) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    const body = await parseBoundedJson(req, MAX_REQUEST_BYTES);
    const parsedData = solutionValidation.safeParse(body);
    if (!parsedData.success) {
      return NextResponse.json(
        { success: false, message: parsedData.error.issues[0].message },
        { status: 400 },
      );
    }

    const { problemId, title, language, tags, explanation, sourceCode, isOfficial } = parsedData.data;
    if (!firestoreDocumentId.safeParse(problemId).success) {
      return NextResponse.json(
        { success: false, message: "Invalid problem ID" },
        { status: 400 },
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

    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
    });
    if (!problem) {
      return NextResponse.json(
        { success: false, message: "Problem not found" },
        { status: 404 },
      );
    }

    if (!canPublishOfficialSolution(user.userType, isOfficial)) {
      return NextResponse.json(
        { success: false, message: "Only admins can publish official solutions." },
        { status: 403 },
      );
    }

    const created = await prisma.solution.create({
      data: {
        userId: session.uid,
        problemId,
        title,
        tags,
        language,
        explanation,
        code: sourceCode,
        sourceCode,
        isOfficial: isOfficial ?? false,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Solution submitted successfully",
        solution: {
          _id: created.id,
          userId: session.uid,
          problemId,
          tags,
          title,
          language,
          explanation,
          code: sourceCode,
          sourceCode,
          isOfficial: created.isOfficial,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof RangeError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 413 },
      );
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Request body must be valid JSON." },
        { status: 400 },
      );
    }
    console.error(
      "Something went wrong while adding solution:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to submit the solution" },
      { status: 500 },
    );
  }
}
