import React from "react";
import { cn } from "@/lib/utils";

interface CodeArenaLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

export default function CodeArenaLogo({
  size = "md",
  showTagline = false,
  className,
}: CodeArenaLogoProps) {
  const iconBox =
    size === "sm"
      ? "size-7 rounded-lg"
      : size === "lg"
        ? "size-11 rounded-xl"
        : "size-9 rounded-xl";

  const svgSize =
    size === "sm" ? "size-4" : size === "lg" ? "size-6" : "size-5";

  const textSize =
    size === "sm"
      ? "text-base"
      : size === "lg"
        ? "text-2xl"
        : "text-xl";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "relative flex shrink-0 items-center justify-center bg-gradient-to-br from-[#5B76DB] via-[#836ee5] to-[#AB82EB] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_16px_rgba(91,118,219,0.4)]",
          iconBox,
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn("text-white", svgSize)}
        >
          <path
            d="M8.5 7.5L4 12l4.5 4.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 7.5L20 12l-4.5 4.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.2 6.5l-2.4 11"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      </span>

      <div className="flex flex-col leading-none">
        <span className={cn("font-extrabold tracking-tight", textSize)}>
          <span className="text-foreground">Code</span>
          <span className="codehelp-gradient-text">Arena</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Compete · Code · Conquer
          </span>
        )}
      </div>
    </div>
  );
}
