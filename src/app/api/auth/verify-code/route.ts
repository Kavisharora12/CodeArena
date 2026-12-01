import { NextRequest, NextResponse } from "next/server";

import { cognitoConfirmSignUp, cognitoResendConfirmationCode } from "@/lib/cognito";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, code, resend } = body;

    if (!email) {
      return NextResponse.json(
        { success: false, message: "Email is required." },
        { status: 400 },
      );
    }

    if (resend) {
      await cognitoResendConfirmationCode(email);
      return NextResponse.json({
        success: true,
        message: "A new verification code has been sent to your email.",
      });
    }

    if (!code) {
      return NextResponse.json(
        { success: false, message: "Verification code is required." },
        { status: 400 },
      );
    }

    await cognitoConfirmSignUp(email, String(code).trim());

    await prisma.user.updateMany({
      where: { email },
      data: { isVerified: true },
    });

    return NextResponse.json({
      success: true,
      message: "Email verified successfully. You can now sign in.",
    });
  } catch (error: any) {
    console.error("Verification failed:", error);
    let message = "Verification failed. Please check the code and try again.";
    let status = 400;

    if (error?.name === "CodeMismatchException") {
      message = "Invalid verification code. Please check and try again.";
    } else if (error?.name === "ExpiredCodeException") {
      message = "Verification code has expired. Please request a new one.";
    } else if (error?.name === "NotAuthorizedException") {
      message = "User is already confirmed or cannot be verified.";
    }

    return NextResponse.json({ success: false, message }, { status });
  }
}
