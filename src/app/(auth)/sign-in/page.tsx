"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeClosed, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";

import { signInValidation } from "@/schemas/signInSchema";
import { useSession } from "@/context/AuthProvider";

export default function SignInPage() {
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);
  const [isShowingPassword, setIsShowingPassword] = useState<boolean>(false);
  const router = useRouter();
  const { refreshSession } = useSession();

  const form = useForm<z.infer<typeof signInValidation>>({
    resolver: zodResolver(signInValidation),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof signInValidation>) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        if (result?.code === "NOT_CONFIRMED") {
          toast.error("Please verify your email before signing in.");
          router.replace(`/verify/${encodeURIComponent(data.email)}`);
          return;
        }
        toast.error(result?.message ?? "Invalid email or password.");
        return;
      }

      await refreshSession();
      toast.success("Signed in successfully.");
      router.replace("/problems");
    } catch {
      toast.error("Sign in failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <main className="relative flex min-h-[calc(100vh-4rem)] w-full items-center justify-center overflow-hidden bg-[#09090b] px-4 py-12">
      {/* Landing-page desk texture + gradient rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src="/landing/desk-surface.jpg"
          alt=""
          className="h-full w-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090b]/75 via-[#0f101a]/85 to-[#07070a]" />
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#5B76DB] via-[#AB82EB] to-[#5B76DB]" />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[1fr_430px]">
        {/* Left Extruded Display Copy + Floating Print (Matching landing page .sr-two) */}
        <div className="hidden flex-col items-start lg:flex">
          <span className="mb-4 rounded-full border border-[#5B76DB]/35 bg-[#5B76DB]/15 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ac84eb]">
            ARENA 2026
          </span>
          <h1 className="text-5xl font-black uppercase leading-[0.96] tracking-tight text-white drop-shadow-[0_6px_0_rgba(0,0,0,0.5)]">
            WELCOME <br />
            <span className="codehelp-gradient-text">BACK.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
            Jump straight back into your DSA tracks, run test cases in our
            isolated cloud sandbox, and climb the live leaderboard.
          </p>

          <div className="mt-8 flex items-center gap-4">
            <div className="w-36 -rotate-3 rounded-xl border border-white/15 bg-[#121420] p-2 shadow-2xl transition-transform duration-300 hover:rotate-0">
              <img
                src="/landing/code-1.jpg"
                alt="CodeArena IDE"
                className="aspect-square w-full rounded-lg object-cover"
              />
            </div>
            <div className="w-36 rotate-3 rounded-xl border border-white/15 bg-[#121420] p-2 shadow-2xl transition-transform duration-300 hover:rotate-0">
              <img
                src="/landing/code-2.jpg"
                alt="Developer Setup"
                className="aspect-square w-full rounded-lg object-cover"
              />
            </div>
          </div>
        </div>

        {/* Right Device-Framed Sign In Card (Matching .sr-form-phone) */}
        <section className="relative mx-auto w-full max-w-md rounded-[28px] border-[4px] border-white/15 bg-[#0c0d14]/95 p-7 shadow-[0_32px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-9">
          <div className="mx-auto mb-5 h-1.5 w-16 rounded-full bg-white/15" />

          <div className="flex justify-center">
            <img
              src="/codearena-wordmark.png"
              alt="CodeArena — Compete. Code. Conquer."
              className="h-12 w-auto object-contain"
            />
          </div>

          <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-[#242636]">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#5B76DB] to-[#AB82EB]" />
          </div>

          <div className="mt-6 text-center">
            <h2 className="text-xl font-bold tracking-tight text-white">
              Sign in to your account
            </h2>
            <p className="mt-1.5 text-xs text-zinc-400">
              Enter your credentials to access your workspace
            </p>
          </div>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="mt-6 space-y-5"
            >
              <FormField
                name="email"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-zinc-200">
                      Email
                    </FormLabel>
                    <FormControl>
                      <div className="relative flex items-center">
                        <Mail className="pointer-events-none absolute left-3.5 size-4 text-zinc-400" />
                        <Input
                          placeholder="you@example.com"
                          {...field}
                          className="h-11 rounded-xl border-white/15 bg-white/5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus-visible:border-[#5B76DB] focus-visible:ring-[#5B76DB]/30"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="password"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-xs font-semibold text-zinc-200">
                        Password
                      </FormLabel>
                      <Link
                        href="/forget-password"
                        className="text-xs font-medium text-[#ac84eb] transition-colors hover:text-[#5B76DB]"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <FormControl>
                      <div className="relative flex items-center">
                        <Lock className="pointer-events-none absolute left-3.5 size-4 text-zinc-400" />
                        <Input
                          type={isShowingPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          {...field}
                          className="h-11 rounded-xl border-white/15 bg-white/5 pl-10 pr-10 text-sm text-white placeholder:text-zinc-500 focus-visible:border-[#5B76DB] focus-visible:ring-[#5B76DB]/30"
                        />
                        <button
                          type="button"
                          onClick={() => setIsShowingPassword((v) => !v)}
                          aria-label={
                            isShowingPassword
                              ? "Hide password"
                              : "Show password"
                          }
                          className="absolute right-3.5 cursor-pointer text-zinc-400 transition-colors hover:text-white"
                        >
                          {isShowingPassword ? (
                            <Eye className="size-4" />
                          ) : (
                            <EyeClosed className="size-4" />
                          )}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={isSubmitting}
                className="codehelp-btn-gradient mt-2 h-11 w-full cursor-pointer rounded-full text-sm font-semibold text-white transition-all hover:scale-[1.01] active:scale-[0.99]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="ml-2 size-4" />
                  </>
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-zinc-400">
            Don&apos;t have an account?{" "}
            <Link
              href="/sign-up"
              className="font-semibold text-[#ac84eb] transition-colors hover:text-[#5B76DB]"
            >
              Create an account
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
