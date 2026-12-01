import { NextRequest, NextResponse } from "next/server";

import { cognitoSignIn, verifyCognitoToken } from "@/lib/cognito";
import { FIREBASE_SESSION_COOKIE } from "@/lib/firebaseSessionCookie";
import { prisma } from "@/lib/prisma";

const sessionDurationSec = 30 * 24 * 60 * 60; // 30 days

function sessionCookieOptions(request: NextRequest) {
  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";

  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax" as const,
    path: "/",
    maxAge: sessionDurationSec,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Email and password are required." },
        { status: 400 },
      );
    }

    const { idToken, accessToken } = await cognitoSignIn(email, password);

    const verified = await verifyCognitoToken(idToken);
    if (!verified) {
      return NextResponse.json(
        { success: false, message: "Unable to verify authentication tokens." },
        { status: 401 },
      );
    }

    // Auto-sync user into PostgreSQL
    let user = await prisma.user.findUnique({
      where: { uid: verified.uid },
    });

    if (!user) {
      user = await prisma.user.upsert({
        where: { email: verified.email },
        update: {
          uid: verified.uid,
          isVerified: verified.email_verified,
        },
        create: {
          uid: verified.uid,
          email: verified.email,
          username: verified.username,
          avatar: "https://avatar.iran.liara.run/public",
          isVerified: verified.email_verified,
        },
      });
    }

    const response = NextResponse.json({
      success: true,
      message: "Signed in successfully.",
      user: {
        _id: user.uid,
        uid: user.uid,
        email: user.email,
        username: user.username,
        avatar: user.avatar,
        userType: user.userType,
        isVerified: user.isVerified,
      },
    });

    response.cookies.set(
      FIREBASE_SESSION_COOKIE,
      idToken,
      sessionCookieOptions(request),
    );

    return response;
  } catch (error: any) {
    console.error("Cognito sign-in error:", error);
    let message = "Invalid email or password.";
    let status = 401;

    if (error?.name === "UserNotConfirmedException") {
      message = "Please verify your email before signing in.";
      return NextResponse.json(
        { success: false, code: "NOT_CONFIRMED", message },
        { status: 403 },
      );
    } else if (error?.name === "UserNotFoundException" || error?.name === "NotAuthorizedException") {
      message = "Invalid email or password.";
      status = 401;
    } else if (error?.name === "PasswordResetRequiredException") {
      message = "Password reset required.";
      status = 403;
    } else if (error?.message) {
      message = error.message;
    }

    return NextResponse.json({ success: false, message }, { status });
  }
}

export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get(FIREBASE_SESSION_COOKIE)?.value;
  const authHeader = request.headers.get("authorization");
  const token = sessionCookie || (authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null);

  if (!token) {
    const response = NextResponse.json(
      { success: false, message: "Not signed in." },
      { status: 401 },
    );
    response.cookies.set(FIREBASE_SESSION_COOKIE, "", {
      ...sessionCookieOptions(request),
      maxAge: 0,
    });
    return response;
  }

  const verified = await verifyCognitoToken(token);
  if (!verified) {
    const response = NextResponse.json(
      { success: false, message: "Session expired." },
      { status: 401 },
    );
    response.cookies.set(FIREBASE_SESSION_COOKIE, "", {
      ...sessionCookieOptions(request),
      maxAge: 0,
    });
    return response;
  }

  try {
    let user = await prisma.user.findUnique({
      where: { uid: verified.uid },
    });

    if (!user) {
      user = await prisma.user.upsert({
        where: { email: verified.email },
        update: {
          uid: verified.uid,
          isVerified: verified.email_verified,
        },
        create: {
          uid: verified.uid,
          email: verified.email,
          username: verified.username,
          avatar: "https://avatar.iran.liara.run/public",
          isVerified: verified.email_verified,
        },
      });
    }

    return NextResponse.json({
      success: true,
      session: {
        user: {
          _id: user.uid,
          uid: user.uid,
          email: user.email,
          username: user.username,
          avatar: user.avatar,
          userType: user.userType,
          isVerified: user.isVerified,
        },
      },
    });
  } catch (error) {
    console.error("Session profile lookup failed:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load user profile." },
      { status: 503 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const response = NextResponse.json({ success: true, message: "Signed out." });
  response.cookies.set(FIREBASE_SESSION_COOKIE, "", {
    ...sessionCookieOptions(request),
    maxAge: 0,
  });
  return response;
}
