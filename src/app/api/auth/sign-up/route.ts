import { NextRequest, NextResponse } from "next/server";

import { cognitoSignUp } from "@/lib/cognito";
import { prisma } from "@/lib/prisma";
import { signUpValidation } from "@/schemas/signUpSchema";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsedData = signUpValidation.safeParse(body);

    if (!parsedData.success) {
      return NextResponse.json(
        { success: false, message: parsedData.error.issues[0]?.message ?? "Invalid signup data." },
        { status: 400 },
      );
    }

    const { email, password, username } = parsedData.data;

    // Check if username or email is already registered in PostgreSQL
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
    });
    if (existingUser) {
      if (existingUser.username.toLowerCase() === username.toLowerCase()) {
        return NextResponse.json(
          { success: false, message: "Username is already taken." },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { success: false, message: "An account with this email already exists." },
        { status: 409 },
      );
    }

    // Register with Amazon Cognito
    const cognitoResult = await cognitoSignUp(email, password, username);

    // Create user in PostgreSQL
    await prisma.user.upsert({
      where: { uid: cognitoResult.userSub },
      update: {
        email,
        username,
        avatar: "https://avatar.iran.liara.run/public",
      },
      create: {
        uid: cognitoResult.userSub,
        email,
        username,
        avatar: "https://avatar.iran.liara.run/public",
        isVerified: cognitoResult.userConfirmed,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Verification code sent to your email.",
        userId: email,
      },
      { status: 201 },
    );
  } catch (error: any) {
    console.error("Sign-up failed:", error);
    let message = "Unable to create account. Please try again.";
    let status = 500;

    if (error?.name === "UsernameExistsException") {
      message = "An account with this email already exists.";
      status = 409;
    } else if (error?.name === "InvalidPasswordException") {
      message = error.message || "Password does not meet requirements.";
      status = 400;
    } else if (error?.name === "InvalidParameterException") {
      message = error.message || "Invalid email or password.";
      status = 400;
    }

    return NextResponse.json({ success: false, message }, { status });
  }
}
