import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession, isFirebaseAdmin } from "@/lib/firebaseSession";
import { createProblemValidation } from "@/schemas/createProblemSchema";

export async function POST(req: NextRequest) {
  const session = await getFirebaseSession(req);
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }
  if (!(await isFirebaseAdmin(session.uid))) {
    return NextResponse.json(
      { success: false, message: "Only admins can add problems" },
      { status: 403 },
    );
  }

  try {
    const body = await req.json();
    const parsedData = createProblemValidation.safeParse(body);
    if (!parsedData.success) {
      return NextResponse.json(
        { success: false, message: parsedData.error.issues[0].message },
        { status: 400 },
      );
    }

    const existing = await prisma.problem.findFirst({
      where: {
        OR: [
          { title: parsedData.data.title },
          { title: { endsWith: parsedData.data.title } },
        ],
      },
    });
    if (existing) {
      return NextResponse.json(
        { success: false, message: "A problem already exists with this title" },
        { status: 409 },
      );
    }

    const count = await prisma.problem.count();
    const createdProblem = await prisma.problem.create({
      data: {
        title: `${count + 1}. ${parsedData.data.title}`,
        level: parsedData.data.level,
        description: parsedData.data.description,
        examples: parsedData.data.examples,
        constraints: parsedData.data.constraints,
        testCases: parsedData.data.testCases ?? [],
        topics: parsedData.data.topics,
        companies: parsedData.data.companies ?? null,
      },
    });

    return NextResponse.json(
      { success: true, message: "Problem is added", problemId: createdProblem.id },
      { status: 201 },
    );
  } catch (error) {
    console.error(
      "Something went wrong while adding problem:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to add the problem" },
      { status: 500 },
    );
  }
}
