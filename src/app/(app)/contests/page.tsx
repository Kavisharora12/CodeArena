"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  ArrowRight,
  CalendarClock,
  Code2,
  Loader2,
  Lock,
  Plus,
  Sparkles,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";

import { useSession } from "@/context/AuthProvider";
import { Button } from "@/components/ui/button";
import type { IProblem } from "@/models/Problem";

interface Contest {
  id: string;
  title: string;
  description: string;
  instructions?: string;
  startsAt: string;
  endsAt: string;
  problemIds: string[];
  status: string;
  hasAccessCode?: boolean;
}

interface ContestForm {
  title: string;
  description: string;
  instructions: string;
  startsAt: string;
  endsAt: string;
  problemIds: string[];
  accessCode: string;
  removeAccessCode: boolean;
}

const emptyForm: ContestForm = {
  title: "",
  description: "",
  instructions: "",
  startsAt: "",
  endsAt: "",
  problemIds: [],
  accessCode: "",
  removeAccessCode: false,
};

function localDateTime(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function contestPayload(form: ContestForm) {
  if (!form.startsAt || !form.endsAt)
    throw new Error("Choose both contest dates and times.");
  const startsAt = new Date(form.startsAt);
  const endsAt = new Date(form.endsAt);
  if (
    !Number.isFinite(startsAt.getTime()) ||
    !Number.isFinite(endsAt.getTime()) ||
    endsAt <= startsAt
  ) {
    throw new Error("End time must be after start time.");
  }
  if (startsAt <= new Date())
    throw new Error("Start time must be in the future.");
  if (form.problemIds.length === 0)
    throw new Error("Choose at least one problem.");
  return {
    title: form.title,
    description: form.description,
    instructions: form.instructions,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    problemIds: form.problemIds,
    accessCode: form.accessCode.trim(),
  };
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getStatusBadge(contest: Contest) {
  const now = Date.now();
  const start = new Date(contest.startsAt).getTime();
  const end = new Date(contest.endsAt).getTime();

  if (contest.status === "cancelled") {
    return {
      label: "Cancelled",
      cls: "border-rose-500/30 bg-rose-500/10 text-rose-400",
    };
  }
  if (contest.status === "draft") {
    return {
      label: "Draft",
      cls: "border-zinc-700 bg-zinc-800/70 text-zinc-300",
    };
  }
  if (now >= start && now <= end) {
    return {
      label: "Live Now",
      cls: "border-emerald-500/35 bg-emerald-500/15 text-emerald-400",
    };
  }
  if (now < start) {
    return {
      label: "Upcoming",
      cls: "border-[#5B76DB]/35 bg-[#5B76DB]/15 text-[#ac84eb]",
    };
  }
  return {
    label: "Ended",
    cls: "border-border bg-secondary/70 text-muted-foreground",
  };
}

export default function ContestsPage() {
  const { data: session, status: authStatus } = useSession();
  const isManager =
    session?.user.userType === "teacher" || session?.user.userType === "admin";
  const [contests, setContests] = useState<Contest[]>([]);
  const [myContests, setMyContests] = useState<Contest[]>([]);
  const [problems, setProblems] = useState<IProblem[]>([]);
  const [form, setForm] = useState<ContestForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [publicResponse, ownResponse] = await Promise.all([
        axios.get<{ contests: Contest[] }>("/api/contests"),
        isManager
          ? axios.get<{ contests: Contest[] }>("/api/contests?scope=mine")
          : Promise.resolve(null),
      ]);
      setContests(publicResponse.data.contests ?? []);
      setMyContests(ownResponse?.data.contests ?? []);
      if (isManager) {
        const response = await axios.get<{ allProblems?: IProblem[] }>(
          "/api/problem/all-problems",
        );
        setProblems(response.data.allProblems ?? []);
      }
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data?.message ?? "Could not load contests.")
        : "Could not load contests.";
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [isManager]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const timezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "local time",
    [],
  );

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const startEdit = async (contest: Contest) => {
    try {
      const response = await axios.get(`/api/contests/${contest.id}`);
      const details = response.data.contest as Contest;
      setEditingId(contest.id);
      setForm({
        title: details.title,
        description: details.description,
        instructions: details.instructions ?? "",
        startsAt: localDateTime(details.startsAt),
        endsAt: localDateTime(details.endsAt),
        problemIds: details.problemIds,
        accessCode: "",
        removeAccessCode: false,
      });
      setShowForm(true);
    } catch (error) {
      toast.error(
        axios.isAxiosError(error)
          ? (error.response?.data?.message ?? "Could not load contest.")
          : "Could not load contest.",
      );
    }
  };

  const saveContest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = contestPayload(form);
      if (editingId) {
        const { accessCode, ...contest } = payload;
        await axios.patch(`/api/contests/${editingId}`, {
          action: "edit",
          contest: { ...contest, ...(accessCode ? { accessCode } : {}) },
          removeAccessCode: form.removeAccessCode,
        });
        toast.success("Contest updated.");
      } else {
        const response = await axios.post("/api/contests", payload);
        toast.success(response.data.message ?? "Contest created as a draft.");
      }
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await refresh();
    } catch (error) {
      const message =
        error instanceof Error && !axios.isAxiosError(error)
          ? error.message
          : axios.isAxiosError(error)
            ? (error.response?.data?.message ?? "Could not save contest.")
            : "Could not save contest.";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (
    contest: Contest,
    action: "publish" | "unpublish" | "cancel",
  ) => {
    if (
      action === "cancel" &&
      !window.confirm(
        `Cancel "${contest.title}"? Participants will no longer be able to submit.`,
      )
    )
      return;
    try {
      const response = await axios.patch(`/api/contests/${contest.id}`, {
        action,
      });
      toast.success(response.data.message);
      await refresh();
    } catch (error) {
      toast.error(
        axios.isAxiosError(error)
          ? (error.response?.data?.message ?? "Contest update failed.")
          : "Contest update failed.",
      );
    }
  };

  const renderContest = (contest: Contest, management: boolean) => {
    const badge = getStatusBadge(contest);
    return (
      <article
        key={contest.id}
        className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f18]/90 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5B76DB]/55 sm:p-6"
      >
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#5B76DB]/60 via-[#AB82EB]/60 to-transparent opacity-70 transition-opacity group-hover:opacity-100" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold tracking-tight text-white transition-colors group-hover:text-[#ac84eb]">
                {contest.title}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
              >
                {badge.label === "Live Now" && (
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                )}
                {badge.label}
              </span>
              {contest.hasAccessCode && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
                  <Lock className="size-3" /> Private
                </span>
              )}
            </div>
            <p className="max-w-3xl text-sm leading-relaxed text-zinc-400">
              {contest.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/contests/${contest.id}`}
              className="codehelp-btn-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white transition-all hover:scale-[1.03]"
            >
              Enter Arena
              <ArrowRight className="size-3.5" />
            </Link>
            {management &&
              contest.status !== "cancelled" &&
              new Date(contest.startsAt) > new Date() && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full border-white/15 bg-white/5"
                    onClick={() => void startEdit(contest)}
                  >
                    Edit
                  </Button>
                  {contest.status === "draft" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="rounded-full"
                      onClick={() => void updateStatus(contest, "publish")}
                    >
                      Publish
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full border-white/15 bg-white/5"
                      onClick={() => void updateStatus(contest, "unpublish")}
                    >
                      Unpublish
                    </Button>
                  )}
                </>
              )}
            {management &&
              contest.status !== "cancelled" &&
              new Date(contest.endsAt) > new Date() && (
                <Button
                  variant="destructive"
                  size="sm"
                  className="rounded-full"
                  onClick={() => void updateStatus(contest, "cancel")}
                >
                  Cancel
                </Button>
              )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-3.5 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-3.5 text-[#5B76DB]" />
            {dateLabel(contest.startsAt)} — {dateLabel(contest.endsAt)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-[#ac84eb]">
            <Code2 className="size-3.5" />
            {contest.problemIds.length} problems
          </span>
        </div>
      </article>
    );
  };

  return (
    <main className="relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#09090b] text-foreground">
      {/* Landing-page desk texture + gradient rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src="/landing/desk-surface.jpg"
          alt=""
          className="h-full w-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090b]/80 via-[#0f101a]/85 to-[#07070a]" />
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#5B76DB] via-[#AB82EB] to-[#5B76DB]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl space-y-10 px-4 py-10 sm:px-6 sm:py-12">
        {/* Hero Header */}
        <header className="grid items-center gap-8 border-b border-white/10 pb-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#5B76DB]/40 bg-[#5B76DB]/15 px-3.5 py-1 text-xs font-medium text-[#ac84eb]">
              <Sparkles className="size-3.5 text-[#5B76DB]" />
              Timed Algorithmic Battles
            </div>
            <h1 className="text-4xl font-black uppercase tracking-tight text-white drop-shadow-[0_6px_0_rgba(0,0,0,0.45)] sm:text-5xl">
              ONE ARENA.{" "}
              <span className="codehelp-gradient-text">LIVE RANKS.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
              Compete with your batchmates in timed coding contests, join with
              an access code, and track real-time leaderboards.
            </p>
            {isManager && (
              <Button
                onClick={startCreate}
                className="codehelp-btn-gradient mt-5 rounded-full px-6 text-sm font-semibold text-white"
              >
                <Plus className="mr-1.5 size-4" /> Create Contest
              </Button>
            )}
          </div>

          {/* Tactile Mini Polaroid Card matching landing page */}
          <div className="hidden justify-end lg:flex">
            <div className="w-56 -rotate-2 rounded-2xl border border-white/15 bg-[#121420] p-2.5 shadow-[0_24px_50px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:rotate-0">
              <img
                src="/landing/code-3.jpg"
                alt="Contest Trophy"
                className="aspect-square w-full rounded-xl object-cover"
              />
              <div className="mt-2.5 flex items-center justify-between px-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#5B76DB]">
                  ARENA 2026
                </span>
                <span className="text-[11px] font-semibold text-zinc-200">
                  Live Judge
                </span>
              </div>
            </div>
          </div>
        </header>

        {showForm && (
          <form
            onSubmit={saveContest}
            className="space-y-5 rounded-2xl border border-[#5B76DB]/40 bg-[#0d0f18]/95 p-6 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-bold">
                {editingId ? "Edit Contest" : "Create Contest"}
              </h2>
              <span className="text-xs text-muted-foreground">
                Times are in {timezone}
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1.5 text-xs font-medium">
                Title
                <input
                  required
                  minLength={3}
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm focus:border-[#5B76DB] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium">
                Optional join access code
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={4}
                  maxLength={64}
                  value={form.accessCode}
                  disabled={form.removeAccessCode}
                  onChange={(e) =>
                    setForm({ ...form, accessCode: e.target.value })
                  }
                  placeholder={
                    editingId
                      ? "Leave blank to keep current code"
                      : "Leave blank for open entry"
                  }
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm focus:border-[#5B76DB] focus:outline-none disabled:opacity-60"
                />
                {editingId && (
                  <span className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={form.removeAccessCode}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          removeAccessCode: e.target.checked,
                          accessCode: "",
                        })
                      }
                    />
                    Remove the existing access code
                  </span>
                )}
              </label>
              <label className="space-y-1.5 text-xs font-medium">
                Start date and time ({timezone})
                <input
                  required
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) =>
                    setForm({ ...form, startsAt: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm focus:border-[#5B76DB] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium">
                End date and time ({timezone})
                <input
                  required
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm focus:border-[#5B76DB] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium md:col-span-2">
                Description
                <textarea
                  required
                  maxLength={5000}
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm focus:border-[#5B76DB] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium md:col-span-2">
                Instructions
                <textarea
                  maxLength={10000}
                  rows={3}
                  value={form.instructions}
                  onChange={(e) =>
                    setForm({ ...form, instructions: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm focus:border-[#5B76DB] focus:outline-none"
                />
              </label>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-foreground">
                Problems (each accepted problem is worth 100 points)
              </legend>
              <div className="grid max-h-56 gap-2 overflow-auto rounded-xl border border-white/15 bg-white/5 p-3.5 sm:grid-cols-2">
                {problems.map((problem) => {
                  const id = String(problem._id ?? "");
                  return (
                    <label
                      key={id}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={form.problemIds.includes(id)}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            problemIds: event.target.checked
                              ? [...form.problemIds, id]
                              : form.problemIds.filter(
                                  (problemId) => problemId !== id,
                                ),
                          })
                        }
                      />
                      <span>
                        {problem.title}{" "}
                        <span className="text-muted-foreground">
                          · {problem.level}
                        </span>
                      </span>
                    </label>
                  );
                })}
                {problems.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No problems available to select.
                  </p>
                )}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2.5">
              <Button
                type="submit"
                disabled={saving || problems.length === 0}
                className="codehelp-btn-gradient rounded-full px-6 text-white"
              >
                {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
                {editingId ? "Save Changes" : "Create Draft"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => setShowForm(false)}
              >
                Close
              </Button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex items-center gap-2.5 py-16 text-sm text-muted-foreground">
            <Loader2 className="size-5 animate-spin text-[#ac84eb]" />
            Loading contests…
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/40 bg-rose-950/20 p-6"
          >
            <p className="text-sm text-rose-300">{loadError}</p>
            <Button
              variant="outline"
              className="mt-4 rounded-full"
              onClick={() => void refresh()}
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-10">
            {isManager && (
              <section className="space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  Your Contests
                </h2>
                {myContests.length ? (
                  <div className="grid gap-4">
                    {myContests.map((contest) => renderContest(contest, true))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-[#0d0f18]/70 p-8 text-center text-sm text-muted-foreground">
                    No contests yet. Create a draft to get started.
                  </div>
                )}
              </section>
            )}

            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-muted-foreground">
                <Trophy className="size-4 text-[#ac84eb]" />
                Available Contests
              </h2>
              {contests.filter(
                (contest) =>
                  !myContests.some((owned) => owned.id === contest.id),
              ).length ? (
                <div className="grid gap-4">
                  {contests
                    .filter(
                      (contest) =>
                        !myContests.some((owned) => owned.id === contest.id),
                    )
                    .map((contest) => renderContest(contest, false))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#0d0f18]/70 p-10 text-center">
                  <Trophy className="mx-auto mb-3 size-8 text-[#5B76DB]/70" />
                  <p className="text-sm font-semibold text-foreground">
                    No published contests are available right now.
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Check back soon or practice problems while you wait.
                  </p>
                  <Link
                    href="/problems"
                    className="codehelp-btn-gradient mt-5 inline-flex h-10 items-center gap-1.5 rounded-full px-6 text-xs font-semibold text-white"
                  >
                    Browse Problems
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              )}
            </section>
          </div>
        )}
        {authStatus === "loading" && (
          <p className="text-xs text-muted-foreground">
            Checking your account…
          </p>
        )}
      </div>
    </main>
  );
}
