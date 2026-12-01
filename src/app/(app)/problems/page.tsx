"use client";

import { useEffect, useState } from "react";
import FernlyDashboard, { type CodeArenaProblemItem } from "@/components/ui/fernly-project-dashboard";
import { useSession } from "@/context/AuthProvider";

export interface LevelWiseProblemType {
  easy: number;
  medium: number;
  hard: number;
}

export default function ProblemsPage() {
  const { data: session } = useSession();
  const [problems, setProblems] = useState<CodeArenaProblemItem[]>([]);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/problem/all-problems")
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.allProblems)) {
          setProblems(data.allProblems);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const userId = session?.user?._id;
    if (!userId) return;
    let active = true;
    fetch(`/api/user/get-user?userId=${encodeURIComponent(userId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.user?.solvedQuestions)) {
          setSolvedIds(
            data.user.solvedQuestions.map((q: { _id?: string } | string) =>
              typeof q === "string" ? q : q._id || ""
            ).filter(Boolean)
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [session?.user?._id]);

  return (
    <div className="min-h-screen w-full bg-background">
      <FernlyDashboard
        accent="#5B76DB"
        workspaceName="CodeArena"
        userName={session?.user.username || "CodeArena Member"}
        theme="dark"
        problems={problems}
        solvedIds={solvedIds}
      />
    </div>
  );
}
