"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function VerifyAccountPage() {
  const [mounted, setMounted] = useState(false);
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const router = useRouter();
  const params = useParams();

  const emailParam = params?.userId as string | undefined;
  const email = emailParam ? decodeURIComponent(emailParam) : "";

  useEffect(() => setMounted(true), []);

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!code.trim()) {
      toast.error("Please enter the verification code sent to your email.");
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: code.trim() }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Verification failed. Check your code.");
        return;
      }

      toast.success("Email verified successfully! You can now sign in.");
      router.replace("/sign-in");
    } catch {
      toast.error("Unable to verify. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, resend: true }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Unable to resend code.");
        return;
      }

      toast.success("A new verification code has been sent to your email.");
    } catch {
      toast.error("Unable to resend verification code. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  if (!mounted) return null;

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <section className="w-full max-w-lg rounded-2xl border bg-card p-8">
        <div className="mx-auto w-fit rounded-md bg-black px-2 py-1">
          <img
            src="/codearena-wordmark.png"
            alt="CodeArena — Compete. Code. Conquer."
            className="h-16 w-64 object-contain"
          />
        </div>
        <h1 className="mt-8 text-3xl font-semibold">Verify your email</h1>
        <p className="mt-3 text-muted-foreground">
          Enter the verification code sent to{" "}
          <span className="font-semibold text-foreground">{email}</span>.
        </p>

        <form onSubmit={handleVerify} className="mt-6 flex flex-col gap-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">
              Verification Code
            </label>
            <Input
              type="text"
              placeholder="e.g. 123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="text-center text-lg tracking-widest font-mono"
              autoFocus
              maxLength={8}
            />
          </div>

          <Button type="submit" disabled={isVerifying || !code.trim()}>
            {isVerifying && <Loader2 className="mr-2 size-5 animate-spin" />}
            Confirm Code
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleResend}
            disabled={isResending}
          >
            {isResending && <Loader2 className="mr-2 size-5 animate-spin" />}
            Resend verification code
          </Button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          Need to start over?{" "}
          <Link href="/sign-up" className="font-semibold text-foreground underline">
            Create an account
          </Link>
        </p>
      </section>
    </main>
  );
}
