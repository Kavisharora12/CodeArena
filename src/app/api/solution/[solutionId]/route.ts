import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession } from "@/lib/firebaseSession";
import { solutionUpdateValidation } from "@/schemas/solutiionSchema";
import { firestoreDocumentId } from "@/schemas/similarQuestionSchema";
import { parseBoundedJson } from "@/schemas/codeExecutionSchema";
import { canManageSolution } from "@/lib/solutionAuthorization";

const MAX_REQUEST_BYTES = 150 * 1024;

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ solutionId: string }> },
) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { solutionId } = await params;
  if (!firestoreDocumentId.safeParse(solutionId).success) {
    return NextResponse.json({ success: false, message: "Invalid solution ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await parseBoundedJson(req, MAX_REQUEST_BYTES);
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Invalid request body." },
      { status: error instanceof RangeError ? 413 : 400 },
    );
  }
  const parsed = solutionUpdateValidation.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message ?? "Invalid solution." },
      { status: 400 },
    );
  }

  try {
    const existing = await prisma.solution.findUnique({
      where: { id: solutionId },
    });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Solution not found." }, { status: 404 });
    }

    const user = await prisma.user.findUnique({
      where: { uid: session.uid },
    });

    const isOfficial = parsed.data.isOfficial ?? existing.isOfficial;
    if (!canManageSolution(session.uid, user?.userType, existing.userId, existing.isOfficial || isOfficial)) {
      if (existing.isOfficial || isOfficial) {
        return NextResponse.json(
          { success: false, message: "Only admins can publish or manage official solutions." },
          { status: 403 },
        );
      }
      return NextResponse.json(
        { success: false, message: "You can only edit your own community solutions." },
        { status: 403 },
      );
    }

    await prisma.solution.update({
      where: { id: solutionId },
      data: {
        title: parsed.data.title,
        language: parsed.data.language,
        tags: parsed.data.tags,
        explanation: parsed.data.explanation,
        code: parsed.data.sourceCode,
        sourceCode: parsed.data.sourceCode,
        isOfficial,
      },
    });

    return NextResponse.json(
      { success: true, message: "Solution updated successfully." },
      { status: 200 },
    );
  } catch (error) {
    console.error("Unable to update solution:", error instanceof Error ? error.message : "UnknownError");
    return NextResponse.json(
      { success: false, message: "Unable to update the solution." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ solutionId: string }> },
) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { solutionId } = await params;
  if (!firestoreDocumentId.safeParse(solutionId).success) {
    return NextResponse.json({ success: false, message: "Invalid solution ID." }, { status: 400 });
  }

  try {
    const existing = await prisma.solution.findUnique({
      where: { id: solutionId },
    });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Solution not found." }, { status: 404 });
    }

    const user = await prisma.user.findUnique({
      where: { uid: session.uid },
    });

    if (!canManageSolution(session.uid, user?.userType, existing.userId, existing.isOfficial)) {
      if (existing.isOfficial) {
        return NextResponse.json(
          { success: false, message: "Only admins can manage official solutions." },
          { status: 403 },
        );
      }
      return NextResponse.json(
        { success: false, message: "You can only delete your own community solutions." },
        { status: 403 },
      );
    }

    await prisma.solution.delete({
      where: { id: solutionId },
    });

    return NextResponse.json({ success: true, message: "Solution deleted." }, { status: 200 });
  } catch (error) {
    console.error("Unable to delete solution:", error instanceof Error ? error.message : "UnknownError");
    return NextResponse.json(
      { success: false, message: "Unable to delete the solution." },
      { status: 500 },
    );
  }
}
