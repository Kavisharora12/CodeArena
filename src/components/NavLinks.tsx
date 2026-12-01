"use client";

import Link from "next/link";
import type { CodeArenaSession } from "@/context/AuthProvider";
import { cn } from "@/lib/utils";

interface NavLinksProps {
  session: CodeArenaSession | null;
  pathname: string;
  className?: string;
  onNavigate?: () => void;
}

export default function NavLinks({
  session,
  pathname,
  className,
  onNavigate,
}: NavLinksProps) {
  const links = [
    { href: "/problems", label: "Problems" },
    { href: "/solution", label: "Discuss" },
    { href: "/about", label: "Explore" },
    { href: "/contests", label: "Contests" },
    ...(session?.user.userType === "admin"
      ? [{ href: "/add-problem", label: "Add Problem" }]
      : []),
  ];

  return (
    <nav
      aria-label="Main navigation"
      className={cn(
        "flex",
        onNavigate ? "flex-col gap-1" : "items-center gap-1.5",
        className,
      )}
    >
      {links.map(({ href, label }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5c77db]",
              isActive
                ? "bg-[#5c77db]/15 text-[#ac84eb] font-semibold border border-[#5c77db]/35 shadow-[0_0_14px_rgba(92,119,219,0.2)]"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/70",
              onNavigate && "w-full rounded-lg",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
