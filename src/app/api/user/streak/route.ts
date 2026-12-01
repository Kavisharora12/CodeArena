import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { calculateActivityStreak } from "@/lib/activityStreak";
import { getFirebaseSession } from "@/lib/firebaseSession";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const submissions = await prisma.submission.findMany({
      where: { userId: session.uid },
      select: { createdAt: true },
    });

    const dates = submissions.map((s) => s.createdAt);

    return NextResponse.json(
      {
        success: true,
        message: "Activity streak loaded.",
        ...calculateActivityStreak(dates),
        timezone: "UTC",
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    console.error("Unable to load activity streak:", error instanceof Error ? error.message : "UnknownError");
    return NextResponse.json(
      { success: false, message: "Unable to load your activity streak." },
      { status: 500 },
    );
  }
}
