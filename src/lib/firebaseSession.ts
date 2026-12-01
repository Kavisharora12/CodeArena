import "server-only";

import type { NextRequest } from "next/server";

import { FIREBASE_SESSION_COOKIE } from "@/lib/firebaseSessionCookie";
import { verifyCognitoToken } from "@/lib/cognito";
import { prisma } from "@/lib/prisma";

export interface AppSession {
  uid: string;
  email?: string;
  name?: string;
  email_verified?: boolean;
}

export async function getFirebaseSession(
  request: NextRequest,
): Promise<AppSession | null> {
  const sessionCookie = request.cookies.get(FIREBASE_SESSION_COOKIE)?.value;
  if (!sessionCookie) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice("Bearer ".length);
      const verified = await verifyCognitoToken(token);
      if (verified) {
        return {
          uid: verified.uid,
          email: verified.email,
          name: verified.username,
          email_verified: verified.email_verified,
        };
      }
    }
    return null;
  }

  const verified = await verifyCognitoToken(sessionCookie);
  if (!verified) return null;

  return {
    uid: verified.uid,
    email: verified.email,
    name: verified.username,
    email_verified: verified.email_verified,
  };
}

export async function isFirebaseAdmin(uid: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { uid },
    select: { userType: true },
  });
  return user?.userType === "admin";
}

export async function isContestManager(uid: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { uid },
    select: { userType: true },
  });
  return user?.userType === "admin" || user?.userType === "teacher";
}
