"use client";

import React, { useState } from "react";
import Link from "next/link";
import CodeArenaLogo from "./CodeArenaLogo";
import {
  ArrowRight,
  Zap,
  Sparkles,
  Trophy,
  Terminal,
  CheckCircle2,
  Flame,
  Layers,
  Play,
  Check,
  ChevronDown,
  Loader2,
  Code2,
  ShieldCheck,
} from "lucide-react";

interface SampleProblem {
  id: string;
  file: string;
  title: string;
  difficulty: "Easy" | "Medium";
  acceptance: string;
  prompt: string;
  code: string[];
  output: string;
  runtime: string;
}

const sampleProblems: SampleProblem[] = [
  {
    id: "two-sum",
    file: "two_sum.js",
    title: "1. Two Sum",
    difficulty: "Easy",
    acceptance: "52.4%",
    prompt: "Return indices of two numbers in nums that add up to target.",
    code: [
      "function twoSum(nums, target) {",
      "  const map = new Map();",
      "  for (let i = 0; i < nums.length; i++) {",
      "    const diff = target - nums[i];",
      "    if (map.has(diff)) return [map.get(diff), i];",
      "    map.set(nums[i], i);",
      "  }",
      "}",
    ],
    output: "Case 1 & 2 Passed — Output: [0, 1]",
    runtime: "48 ms · 41.2 MB",
  },
  {
    id: "valid-parens",
    file: "valid_parentheses.js",
    title: "20. Valid Parentheses",
    difficulty: "Easy",
    acceptance: "41.8%",
    prompt: "Determine if the input string of brackets is valid and properly nested.",
    code: [
      "function isValid(s) {",
      "  const stack = [];",
      "  const pairs = { ')': '(', '}': '{', ']': '[' };",
      "  for (const ch of s) {",
      "    if (!pairs[ch]) stack.push(ch);",
      "    else if (stack.pop() !== pairs[ch]) return false;",
      "  }",
      "  return stack.length === 0;",
      "}",
    ],
    output: "Case 1 & 2 Passed — Output: true",
    runtime: "52 ms · 42.0 MB",
  },
  {
    id: "binary-search",
    file: "binary_search.js",
    title: "704. Binary Search",
    difficulty: "Medium",
    acceptance: "58.1%",
    prompt: "Search target in a sorted array in O(log n) runtime complexity.",
    code: [
      "function search(nums, target) {",
      "  let l = 0, r = nums.length - 1;",
      "  while (l <= r) {",
      "    const mid = (l + r) >> 1;",
      "    if (nums[mid] === target) return mid;",
      "    nums[mid] < target ? (l = mid + 1) : (r = mid - 1);",
      "  }",
      "  return -1;",
      "}",
    ],
    output: "Case 1 & 2 Passed — Output: 4",
    runtime: "44 ms · 40.8 MB",
  },
];

const tracks = [
  {
    title: "Blind 75 Essentials",
    description:
      "The core algorithmic questions most frequently asked by Google, Meta, and Amazon.",
    count: "75 Problems",
    badge: "Must Do",
    difficulty: "All Levels",
  },
  {
    title: "Top Interview 150",
    description:
      "Comprehensive problem set covering arrays, trees, dynamic programming, and graphs.",
    count: "150 Problems",
    badge: "Popular",
    difficulty: "Medium / Hard",
  },
  {
    title: "Binary Search & Pointers",
    description:
      "Master two-pointer techniques, sliding windows, and binary search patterns.",
    count: "30 Problems",
    badge: "Patterns",
    difficulty: "Medium",
  },
  {
    title: "Dynamic Programming Mastery",
    description:
      "From memoization to tabulation. Solve 1D and 2D DP problems step-by-step.",
    count: "45 Problems",
    badge: "Advanced",
    difficulty: "Hard",
  },
];

const pillars = [
  {
    icon: Zap,
    title: "Concepts Simplified",
    description:
      "Clean problem statements, clear constraints, and AI-guided hints so you understand the pattern—not just the answer.",
  },
  {
    icon: Trophy,
    title: "Interview Focused",
    description:
      "Curated sheets, timed contests, and live leaderboards modeled directly after modern technical assessments.",
  },
  {
    icon: Layers,
    title: "Practical Mastery",
    description:
      "Write and execute code in a fast, isolated sandbox with instant test-case verdicts, streaks, and submission history.",
  },
];

const stats = [
  { label: "Algorithmic Challenges", value: "200+" },
  { label: "Avg. Execution Time", value: "< 250ms" },
  { label: "Curated Topics", value: "14+" },
  { label: "Community Access", value: "100% Free" },
];

const faqs = [
  {
    q: "Is CodeArena free for students and practice?",
    a: "Yes. You can browse all problem sheets, run code against test cases, join public contests, and track your daily streaks completely free.",
  },
  {
    q: "How does the code evaluation sandbox work?",
    a: "Your solution runs in an isolated server-side Node.js sandbox with strict memory and execution timeouts, returning per-test-case feedback in milliseconds.",
  },
  {
    q: "Can I track my daily progress and interview readiness?",
    a: "Every accepted submission updates your Activity Streak heatmap, difficulty solve breakdown, and full submission history on your profile.",
  },
];

export default function HomeInteractive() {
  const [activeProblemIdx, setActiveProblemIdx] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [hasRun, setHasRun] = useState(true);
  const [activeTrackFilter, setActiveTrackFilter] = useState<string>("All");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeProblem = sampleProblems[activeProblemIdx];
  const filterBadges = ["All", "Must Do", "Popular", "Patterns", "Advanced"];

  const filteredTracks =
    activeTrackFilter === "All"
      ? tracks
      : tracks.filter((t) => t.badge === activeTrackFilter);

  const handleRunDemo = () => {
    setIsRunning(true);
    setHasRun(false);
    setTimeout(() => {
      setIsRunning(false);
      setHasRun(true);
    }, 550);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground selection:bg-[#5B76DB]/30 selection:text-white">
      {/* Subtle CodeHelp-style ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 left-1/2 h-[520px] w-[980px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(91,118,219,0.16),transparent_65%)] blur-2xl" />
        <div className="absolute top-28 right-0 h-[420px] w-[480px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(171,130,235,0.12),transparent_65%)] blur-2xl" />
      </div>

      {/* Hero Section */}
      <section className="relative border-b border-border/80 px-4 pt-14 pb-20 sm:px-6 sm:pt-20 sm:pb-28">
        <div className="relative mx-auto max-w-7xl">
          <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
            {/* Left Content */}
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#5B76DB]/35 bg-[#5B76DB]/10 px-3.5 py-1.5 text-xs font-medium text-[#ac84eb] shadow-[0_0_20px_rgba(91,118,219,0.15)]">
                <span className="size-2 rounded-full bg-[#ac84eb] animate-pulse" />
                <Sparkles className="size-3.5 text-[#5B76DB]" />
                Next-Gen Coding Ecosystem
              </div>

              <h1 className="text-4xl font-extrabold tracking-[-0.03em] leading-[1.08] sm:text-5xl lg:text-[56px]">
                Master Algorithms. <br />
                <span className="codehelp-gradient-text">
                  Conquer Interviews.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                CodeArena is a modern problem-solving ecosystem built for real
                engineers. Practice curated DSA sheets, run code in an isolated
                cloud sandbox, and compete in live contests.
              </p>

              {/* CTA Row */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/problems"
                  className="codehelp-btn-gradient group inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Zap className="size-4 fill-white" />
                  Start Practicing
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/contests"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-secondary/50 px-6 text-sm font-semibold text-foreground backdrop-blur transition-all duration-200 hover:border-[#5B76DB]/50 hover:bg-secondary"
                >
                  <Trophy className="size-4 text-[#ac84eb]" />
                  Explore Contests
                </Link>
              </div>

              {/* Micro-highlights */}
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-400" />
                  Free Problem Catalog
                </span>
                <span className="flex items-center gap-1.5">
                  <Flame className="size-4 text-[#ac84eb]" />
                  Daily Streak Tracking
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-[#5B76DB]" />
                  Isolated Cloud Judge
                </span>
              </div>
            </div>

            {/* Right Interactive Live Code Preview */}
            <div className="relative mx-auto w-full max-w-xl lg:max-w-none animate-in fade-in slide-in-from-bottom-6 duration-700">
              <div className="codehelp-card relative rounded-2xl border border-border/90 p-4 sm:p-6 transition-all duration-300 hover:border-[#5B76DB]/40">
                {/* Interactive Problem Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3.5">
                  <div className="flex items-center gap-1.5">
                    {sampleProblems.map((prob, idx) => (
                      <button
                        key={prob.id}
                        type="button"
                        onClick={() => {
                          setActiveProblemIdx(idx);
                          setHasRun(true);
                          setIsRunning(false);
                        }}
                        className={`rounded-full px-3 py-1 font-mono text-xs transition-all duration-200 cursor-pointer ${
                          activeProblemIdx === idx
                            ? "bg-[#5B76DB]/20 text-[#ac84eb] border border-[#5B76DB]/40 font-semibold"
                            : "text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                        }`}
                      >
                        {prob.file}
                      </button>
                    ))}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      activeProblem.difficulty === "Easy"
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                        : "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                    }`}
                  >
                    {activeProblem.difficulty}
                  </span>
                </div>

                {/* Problem Info */}
                <div className="py-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground sm:text-base">
                      {activeProblem.title}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      Acceptance: {activeProblem.acceptance}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {activeProblem.prompt}
                  </p>
                </div>

                {/* Code Block */}
                <div className="rounded-xl border border-border/80 bg-[#050507] p-3.5 font-mono text-xs leading-relaxed text-zinc-200 overflow-x-auto">
                  {activeProblem.code.map((line, i) => (
                    <div key={i} className="flex gap-3">
                      <span className="select-none text-zinc-600 w-4 text-right">
                        {i + 1}
                      </span>
                      <span className="whitespace-pre">{line}</span>
                    </div>
                  ))}
                </div>

                {/* Output Pill */}
                <div className="mt-3.5 flex min-h-10 items-center justify-between rounded-lg border border-border/80 bg-secondary/40 px-3.5 py-2 text-xs transition-all">
                  {isRunning ? (
                    <span className="flex items-center gap-2 font-medium text-[#ac84eb]">
                      <Loader2 className="size-3.5 animate-spin" />
                      Executing test cases in sandbox...
                    </span>
                  ) : hasRun ? (
                    <>
                      <span className="flex items-center gap-2 font-medium text-emerald-400">
                        <Check className="size-3.5" />
                        {activeProblem.output}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {activeProblem.runtime}
                      </span>
                    </>
                  ) : null}
                </div>

                {/* Interactive Footer Buttons */}
                <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRunDemo}
                    disabled={isRunning}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-4 py-1.5 text-xs font-semibold text-foreground transition-all hover:border-[#5B76DB]/50 hover:bg-secondary disabled:opacity-60"
                  >
                    <Play className="size-3 fill-current" />
                    Run Sample
                  </button>
                  <Link
                    href="/problems"
                    className="codehelp-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white transition-all hover:scale-[1.02]"
                  >
                    <Code2 className="size-3.5" />
                    Solve Full Problem
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="border-b border-border/80 bg-[#141414]/60">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="codehelp-card rounded-xl border border-border/70 p-4 text-center transition-all duration-200 hover:border-[#5B76DB]/40 sm:text-left"
              >
                <p className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {s.value}
                </p>
                <p className="mt-1 text-xs font-medium text-muted-foreground">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Column Value Pillars (CodeHelp style) */}
      <section className="relative border-b border-border/80 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ac84eb]">
              Why CodeArena
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Engineered for Serious Problem Solvers
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Everything you need to sharpen algorithmic thinking, test edge cases,
              and prepare for top-tier engineering roles.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {pillars.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="codehelp-card group rounded-2xl border border-border/80 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#5B76DB]/50"
              >
                <span className="inline-flex size-11 items-center justify-center rounded-xl border border-[#5B76DB]/30 bg-[#5B76DB]/10 text-[#ac84eb] transition-transform duration-300 group-hover:scale-105">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-foreground">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Practice Tracks */}
      <section className="relative border-b border-border/80 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#5B76DB]">
                Curated Roadmaps
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Featured Practice Tracks
              </h2>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                Filter structured problem sheets crafted to build mastery step-by-step.
              </p>
            </div>

            {/* Interactive Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {filterBadges.map((badge) => (
                <button
                  key={badge}
                  type="button"
                  onClick={() => setActiveTrackFilter(badge)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                    activeTrackFilter === badge
                      ? "codehelp-btn-gradient text-white"
                      : "border border-border bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  {badge}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredTracks.map((track) => (
              <div
                key={track.title}
                className="codehelp-card group flex flex-col justify-between rounded-2xl border border-border/80 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#ac84eb]/50"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {track.badge}
                    </span>
                    <span className="font-mono text-xs font-medium text-[#ac84eb]">
                      {track.count}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground transition-colors group-hover:text-[#ac84eb]">
                    {track.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {track.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-border/70 pt-3">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {track.difficulty}
                  </span>
                  <Link
                    href="/problems"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B76DB] transition-transform group-hover:translate-x-0.5 group-hover:text-[#ac84eb]"
                  >
                    Start
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CodeHelp Signature Editorial Section */}
      <section className="relative border-b border-border/80 bg-[#141414]/40 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Here to <span className="codehelp-gradient-text">Guide</span>, not Just Test.
          </h2>
          <p className="mt-5 font-serif text-base italic leading-relaxed text-muted-foreground sm:text-lg">
            &ldquo;Coding platforms are everywhere, what we provide is a living
            ecosystem built for real builders—where structured practice, instant
            feedback, and community discussions turn learners into confident engineers.&rdquo;
          </p>
        </div>
      </section>

      {/* Interactive FAQ Section */}
      <section className="relative border-b border-border/80 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ac84eb]">
              Questions
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="codehelp-card rounded-xl border border-border/80 transition-colors hover:border-[#5B76DB]/40"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#ac84eb]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-border/60 px-5 py-3.5 text-sm leading-relaxed text-muted-foreground animate-in fade-in duration-200">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="relative px-4 py-16 sm:px-6 sm:py-20">
        <div className="codehelp-card mx-auto max-w-5xl rounded-2xl border border-[#5B76DB]/30 bg-gradient-to-b from-[#141418] to-[#09090b] p-8 text-center shadow-[0_0_60px_rgba(91,118,219,0.1)] sm:p-12">
          <div className="mx-auto mb-4 inline-flex size-12 items-center justify-center rounded-xl border border-[#5B76DB]/30 bg-[#5B76DB]/10 text-[#ac84eb]">
            <Terminal className="size-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to Begin Your Coding Streak?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
            Pick a problem, write your solution, and test your logic against
            standard test cases. No setup required.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/problems"
              className="codehelp-btn-gradient inline-flex h-11 items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold text-white transition-all hover:scale-[1.03]"
            >
              Start Solving Now
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/sign-up"
              className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-secondary/60 px-7 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/80 bg-[#09090b] px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-3">
            <CodeArenaLogo size="sm" />
            <span className="text-xs text-muted-foreground">
              Compete. Code. Conquer.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-muted-foreground">
            <Link href="/problems" className="hover:text-foreground transition-colors">
              Problems
            </Link>
            <Link href="/contests" className="hover:text-foreground transition-colors">
              Contests
            </Link>
            <Link href="/solution" className="hover:text-foreground transition-colors">
              Discuss
            </Link>
            <Link href="/about" className="hover:text-foreground transition-colors">
              Explore
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
