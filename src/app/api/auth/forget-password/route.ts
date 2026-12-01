import { NextRequest, NextResponse } from "next/server";

import {
  cognitoConfirmForgotPassword,
  cognitoForgotPassword,
} from "@/lib/cognito";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) {
      return NextResponse.json(
        { success: false, message: "Email is required." },
        { status: 400 },
      );
    }

    await cognitoForgotPassword(email);
    return NextResponse.json({
      success: true,
      message: "If an account exists, a password reset code has been sent to your email.",
    });
  } catch (error: any) {
    console.error("Forgot password error:", error);
    if (error?.name === "UserNotFoundException") {
      // Don't leak user existence
      return NextResponse.json({
        success: true,
        message: "If an account exists, a password reset code has been sent to your email.",
      });
    }
    return NextResponse.json(
      { success: false, message: error?.message ?? "Unable to send password reset code." },
      { status: 400 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { email, code, newPassword } = await req.json();
    if (!email || !code || !newPassword) {
      return NextResponse.json(
        { success: false, message: "Email, code, and new password are required." },
        { status: 400 },
      );
    }

    await cognitoConfirmForgotPassword(email, code, newPassword);
    return NextResponse.json({
      success: true,
      message: "Password reset successfully. You can now sign in with your new password.",
    });
  } catch (error: any) {
    console.error("Confirm forgot password error:", error);
    let message = "Unable to reset password. Please check your code and try again.";
    if (error?.name === "CodeMismatchException") {
      message = "Invalid verification code.";
    } else if (error?.name === "ExpiredCodeException") {
      message = "Verification code has expired. Please request a new one.";
    } else if (error?.name === "InvalidPasswordException") {
      message = error.message || "New password does not meet requirements.";
    }
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
