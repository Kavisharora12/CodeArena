"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter your email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/forget-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(data?.message || "Unable to send reset code.");
        return;
      }

      toast.success("Password reset code sent to your email.");
      setStep("confirm");
    } catch {
      toast.error("Unable to send reset code. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !newPassword) {
      toast.error("Please fill in both the verification code and your new password.");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/forget-password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          newPassword,
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(data?.message || "Failed to reset password.");
        return;
      }

      toast.success("Password reset successfully! You can now sign in.");
      router.replace("/sign-in");
    } catch {
      toast.error("Failed to reset password. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <section className="w-full max-w-lg rounded-2xl border bg-card p-8">
        <div className="mx-auto w-fit py-1">
          <img src="/codearena-wordmark.png" alt="CodeArena — Compete. Code. Conquer." className="h-14 w-auto object-contain" />
        </div>
        <h1 className="mt-8 text-3xl font-semibold">Reset your password</h1>

        {step === "request" ? (
          <>
            <p className="mt-3 text-muted-foreground">
              Enter your email address to receive a verification code.
            </p>
            <form onSubmit={handleRequest} className="mt-6 flex flex-col gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Email</label>
                <Input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={isSubmitting || !email.trim()}>
                {isSubmitting && <Loader2 className="mr-2 size-5 animate-spin" />}
                Send Reset Code
              </Button>
            </form>
          </>
        ) : (
          <>
            <p className="mt-3 text-muted-foreground">
              Enter the reset code sent to{" "}
              <span className="font-semibold text-foreground">{email}</span> and your new password.
            </p>
            <form onSubmit={handleConfirm} className="mt-6 flex flex-col gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Verification Code
                </label>
                <Input
                  type="text"
                  placeholder="e.g. 123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="font-mono text-center tracking-widest"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  New Password
                </label>
                <Input
                  type="password"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>
              <Button
                type="submit"
                disabled={isSubmitting || !code.trim() || !newPassword}
              >
                {isSubmitting && <Loader2 className="mr-2 size-5 animate-spin" />}
                Reset Password
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep("request")}
              >
                Back
              </Button>
            </form>
          </>
        )}

        <p className="mt-6 text-sm text-muted-foreground">
          Remember your password?{" "}
          <Link href="/sign-in" className="font-semibold text-foreground underline">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
