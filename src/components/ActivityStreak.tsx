"use client";

import { Flame } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import type { CodeArenaSession } from "@/context/AuthProvider";
import { ACTIVITY_RECORDED_EVENT } from "@/lib/workspaceEvents";

interface ActivityStreakProps {
  session: CodeArenaSession | null;
}

export default function ActivityStreak({ session }: ActivityStreakProps) {
  const [streak, setStreak] = useState<number | null>(null);
  const [hasError, setHasError] = useState(false);

  const loadStreak = useCallback(async (signal?: AbortSignal) => {
    if (!session?.user.uid) {
      setStreak(null);
      setHasError(false);
      return;
    }
    try {
      const response = await fetch("/api/user/streak", {
        cache: "no-store",
        signal,
      });
      if (!response.ok) throw new Error("Streak request failed.");
      const result = (await response.json()) as { currentStreak?: unknown };
      if (typeof result.currentStreak !== "number" || !Number.isFinite(result.currentStreak)) {
        throw new Error("Streak response was invalid.");
      }
      setStreak(result.currentStreak);
      setHasError(false);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setHasError(true);
      setStreak(null);
    }
  }, [session?.user.uid]);

  useEffect(() => {
    const controller = new AbortController();
    void loadStreak(controller.signal);
    const refresh = () => void loadStreak();
    window.addEventListener(ACTIVITY_RECORDED_EVENT, refresh);
    return () => {
      controller.abort();
      window.removeEventListener(ACTIVITY_RECORDED_EVENT, refresh);
    };
  }, [loadStreak]);

  if (!session) return null;

  return (
    <div
      className="hidden h-8 shrink-0 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 text-xs font-semibold text-amber-400 shadow-[0_0_12px_rgba(252,187,0,0.15)] md:flex transition-all hover:bg-amber-500/20"
      aria-label={streak === null
        ? hasError ? "Daily activity streak unavailable" : "Loading daily activity streak"
        : `${streak} day daily activity streak`}
      title={hasError
        ? "Activity streak could not be loaded."
        : "A day counts when you save a code submission. Dates are evaluated in UTC."}
    >
      <Flame aria-hidden="true" className="size-3.5 fill-amber-400 text-amber-400 animate-pulse" />
      <span className="min-w-4 text-center font-bold font-mono">
        {streak === null ? hasError ? "—" : <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-amber-400/50" /> : streak}
      </span>
      <span className="hidden text-amber-400/80 font-medium xl:inline">Streak</span>
    </div>
  );
}
