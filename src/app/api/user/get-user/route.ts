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

  try {
    let user = await prisma.user.findUnique({
      where: { uid: session.uid },
      include: {
        solvedQuestions: {
          include: {
            problem: true,
          },
        },
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          uid: session.uid,
          username: session.email?.split("@")[0] ?? "CodeArena user",
          email: session.email ?? `${session.uid}@codearena.local`,
        },
        include: {
          solvedQuestions: {
            include: {
              problem: true,
            },
          },
        },
      });
    }

    const solvedQuestions = user.solvedQuestions.map((sq) => ({
      _id: sq.problem.id,
      ...sq.problem,
    }));

    return NextResponse.json(
      {
        success: true,
        message: "User found successfully",
        user: {
          ...user,
          solvedQuestions,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "Something went wrong while fetching user info:",
      error instanceof Error ? error.message : "UnknownError",
    );
    return NextResponse.json(
      { success: false, message: "Unable to fetch user information" },
      { status: 500 },
    );
  }
}
