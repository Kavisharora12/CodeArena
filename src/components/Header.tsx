"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useSession } from "@/context/AuthProvider";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import NavDropdown from "./NavDropdown";
import NavLinks from "./NavLinks";
import NavRunButtonsContainer from "./NavRunButtonsContainer";
import { Button } from "./ui/button";

export default function Header() {
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme } = useTheme();
  const { data: session, status, refreshSession } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const isProblemWorkspace = pathname.startsWith("/problem/");

  const handleSignOut = async () => {
    try {
      const response = await fetch("/api/auth/session", { method: "DELETE" });
      if (!response.ok) {
        toast.error("Unable to end your CodeArena session. Please retry.");
        return;
      }
      await refreshSession();
      router.replace("/sign-in");
    } catch {
      toast.error("Unable to sign out. Please check your connection and retry.");
    }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  if (!mounted || pathname === "/" || pathname === "/problems") {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-[#0f0f0f]/80 backdrop-blur-xl transition-colors">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="CodeArena home"
          className="flex shrink-0 items-center bg-transparent px-1 py-1 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img
            src="/codearena-wordmark.png"
            alt="CodeArena — Compete. Code. Conquer."
            className="h-9 w-auto object-contain sm:h-10"
          />
        </Link>

        <div className="hidden min-w-0 flex-1 items-center justify-center lg:flex">
          {isProblemWorkspace ? (
            <NavRunButtonsContainer session={session} />
          ) : (
            <div className="rounded-full border border-white/10 bg-[#0f0f14]/75 p-1 backdrop-blur-xl shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
              <NavLinks
                session={session}
                pathname={pathname}
                className="justify-center"
              />
            </div>
          )}
        </div>

        <div className="flex max-w-full shrink-0 items-center gap-2.5">
          {status !== "loading" && !session && (
            <div className="hidden items-center gap-2.5 lg:flex">
              <Button
                variant="ghost"
                asChild
                className="rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-secondary/70 hover:text-foreground transition-all"
              >
                <Link href="/sign-in">Sign in</Link>
              </Button>
              <Button
                asChild
                className="codehelp-btn-gradient rounded-full px-5 text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.03] active:scale-[0.98]"
              >
                <Link href="/sign-up">Get Started</Link>
              </Button>
            </div>
          )}
          {session && (
            <NavDropdown session={session} signOut={handleSignOut} theme={theme} />
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="rounded-full lg:hidden"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </Button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-border bg-[#0f0f0f]/95 backdrop-blur-xl px-4 py-4 sm:px-6 lg:hidden animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <NavLinks
            session={session}
            pathname={pathname}
            onNavigate={() => setMobileMenuOpen(false)}
          />
          {status !== "loading" && !session && (
            <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
              <Button variant="outline" asChild className="w-full rounded-full">
                <Link href="/sign-in">Sign in</Link>
              </Button>
              <Button asChild className="codehelp-btn-gradient w-full rounded-full text-white font-semibold">
                <Link href="/sign-up">Get Started</Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
