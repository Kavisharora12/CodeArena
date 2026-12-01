import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getFirebaseSession } from "@/lib/firebaseSession";
import { parseBoundedJson } from "@/schemas/codeExecutionSchema";
import { notificationCreateSchema } from "@/schemas/notificationSchema";
import { canPublishNotification } from "@/lib/notificationAuthorization";

export const dynamic = "force-dynamic";
const MAX_REQUEST_BYTES = 8 * 1024;

export async function GET(req: NextRequest) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const rawNotifications = await prisma.notification.findMany({
      take: 50,
      orderBy: { createdAt: "desc" },
    });

    const notifications = rawNotifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      createdAt: n.createdAt.toISOString(),
    }));

    return NextResponse.json(
      { success: true, notifications },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Unable to list notifications:", error instanceof Error ? error.message : "UnknownError");
    return NextResponse.json(
      { success: false, message: "Unable to load notifications." },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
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
  const parsed = notificationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message ?? "Invalid notification." },
      { status: 400 },
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { uid: session.uid },
    });

    if (!user || !canPublishNotification(user.userType)) {
      return NextResponse.json(
        { success: false, message: "Only admins can publish notifications." },
        { status: 403 },
      );
    }

    const created = await prisma.notification.create({
      data: {
        userId: session.uid,
        title: parsed.data.title,
        message: parsed.data.message,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Announcement published.",
        notification: {
          id: created.id,
          title: created.title,
          message: created.message,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Unable to publish notification:", error instanceof Error ? error.message : "UnknownError");
    return NextResponse.json(
      { success: false, message: "Unable to publish the notification." },
      { status: 500 },
    );
  }
}
