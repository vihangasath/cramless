"use client";

import { ArrowRight, Check, Eye, EyeOff, Lock, ShieldCheck, Sparkles, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandWordmark } from "@/components/brand-logo";
import { LandingFooter } from "@/components/landing/landing-footer";
import { ThemeToggle } from "@/components/theme-toggle";
import { safeNextPath } from "@/lib/session-cookie";
import { useApp } from "@/store";
import type { AuthUser, ProfileSnapshotPayload } from "@/schemas";
import { cn } from "@/lib/utils";

const HIGHLIGHTS = [
  {
    title: "Personalised to your profile",
    detail: "Your wake/sleep schedule, module difficulty, and exam dates stay synced to your account.",
  },
  {
    title: "Deterministic exam planning",
    detail: "Same inputs always build the same clear schedule — no mystery shifts or dropped courses.",
  },
  {
    title: "One-click calendar & PDF exports",
    detail: "Download your study-plan.ics feed and printable task-list.pdf anytime you sign back in.",
  },
  {
    title: "Ready for Pro upgrades later",
    detail: "Your account includes a profile tier and billing status ready for upcoming paid tools.",
  },
];

export function AuthScreen({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next");
  const nextUrl = safeNextPath(nextRaw, mode === "register" ? "/start" : "/app");

  const user = useApp((s) => s.user);
  const hydrated = useApp((s) => s.hydrated);
  const applyAuthSession = useApp((s) => s.applyAuthSession);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated || !user) return;
    if (nextRaw) {
      router.replace(safeNextPath(nextRaw, "/app"));
      return;
    }
    const hasPlan = Boolean(useApp.getState().plan);
    router.replace(hasPlan ? "/app" : "/start");
  }, [hydrated, user, nextRaw, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "register") {
      if (name.trim().length < 2) {
        setError("Please enter at least 2 characters for your name.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { name: name.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        user?: AuthUser;
        hasPlan?: boolean;
        profile?: ProfileSnapshotPayload | null;
        updatedAt?: string | null;
        message?: string;
      };

      if (!res.ok || !json.user) {
        setError(json.message || "Could not authenticate. Please check your details.");
        setSubmitting(false);
        return;
      }

      await applyAuthSession(json.user, json.profile ?? null, json.updatedAt ?? null);

      const destination = nextRaw
        ? safeNextPath(nextRaw, json.hasPlan ? "/app" : "/start")
        : json.hasPlan
          ? "/app"
          : "/start";

      router.replace(destination);
      router.refresh();
    } catch {
      setError("Network error while connecting to your account. Please try again.");
      setSubmitting(false);
    }
  };

  const altHref =
    mode === "login"
      ? `/register${nextRaw ? `?next=${encodeURIComponent(nextRaw)}` : ""}`
      : `/login${nextRaw ? `?next=${encodeURIComponent(nextRaw)}` : ""}`;

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      {/* Sticky Header matching Landing & Onboarding */}
      <header className="sticky top-0 z-40 flex h-20 items-center border-b border-border bg-bg/95 backdrop-blur">
        <div className="flex w-full items-center justify-between gap-3 px-4 sm:px-6 md:px-[clamp(16px,4.5vw,100px)]">
          <Link href="/" className="shrink-0 text-text no-underline">
            <BrandWordmark size={30} />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle className="h-10 w-10 rounded-[10px]" />
            <Link
              href={altHref}
              className="inline-flex h-10 shrink-0 whitespace-nowrap items-center rounded-[10px] border border-border px-3.5 text-[13px] font-semibold text-text transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent"
            >
              {mode === "login" ? "Create account" : "Sign in"}
            </Link>
          </div>
        </div>
      </header>

      {/* Dark #082a1c Dotted Subpage Hero (LegacyBridge pattern) */}
      <section
        className="bg-[var(--brand-ink,#082A1C)] pb-14 pt-10 text-white sm:pb-16 sm:pt-14"
        style={{
          backgroundImage: "radial-gradient(rgba(205, 255, 140, 0.08) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[12px] font-semibold text-[var(--brand-lime,#CDFF8C)]">
            {mode === "login" ? <Lock size={13} aria-hidden /> : <UserPlus size={13} aria-hidden />}
            {mode === "login" ? "Student sign in" : "Free student profile"}
          </span>
          <h1 className="mt-3 max-w-2xl font-display text-[32px] font-medium leading-[38px] tracking-[-0.03em] text-white sm:text-[46px] sm:leading-[52px]">
            {mode === "login"
              ? "Sign in to build and view your study plan."
              : "Create your profile to save your personalised schedule."}
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/75 sm:text-[17px]">
            {mode === "login"
              ? "Pick up right where you left off with your exam dates, module targets, and study hours."
              : "Set up your account in seconds so your timetables, study preferences, and plan exports stay saved."}
          </p>
        </div>
      </section>

      {/* Overlapping Content Sheet */}
      <main className="-mt-6 flex-1 rounded-t-[24px] bg-bg pb-16 pt-8 sm:-mt-8 sm:rounded-t-[32px] sm:pt-12">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
          {/* Dark #082A1C Benefits Card */}
          <aside className="flex min-w-0 flex-col justify-between rounded-[20px] bg-[var(--brand-ink,#082A1C)] p-6 text-white sm:p-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-1 text-[12px] font-semibold text-[var(--brand-ink,#082A1C)]">
                <Sparkles size={13} aria-hidden />
                Saved to your profile
              </span>
              <h2 className="mt-4 font-display text-2xl font-medium leading-tight tracking-[-0.02em] text-white">
                One personal workspace for every exam period.
              </h2>
              <ul className="mt-6 space-y-4">
                {HIGHLIGHTS.map((item) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[var(--brand-lime,#CDFF8C)] text-[var(--brand-ink,#082A1C)]">
                      <Check size={14} strokeWidth={2.5} aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-white">{item.title}</p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-white/75">{item.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex items-center gap-2.5 border-t border-white/15 pt-5 text-[13px] text-white/75">
              <ShieldCheck size={16} className="shrink-0 text-[var(--brand-lime,#CDFF8C)]" aria-hidden />
              <span>Scrypt-hashed passwords and isolated profile schedules per user.</span>
            </div>
          </aside>

          {/* Form Card */}
          <section
            aria-label={mode === "login" ? "Sign in form" : "Registration form"}
            className="min-w-0 rounded-[20px] border border-border bg-surface p-6 shadow-[var(--shadow-sm)] sm:p-8"
          >
            {/* Mode Switcher */}
            <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-[12px] border border-border bg-bg p-1">
              <Link
                href={`/login${nextRaw ? `?next=${encodeURIComponent(nextRaw)}` : ""}`}
                className={cn(
                  "flex min-h-10 items-center justify-center rounded-[9px] text-[14px] font-semibold transition-colors",
                  mode === "login"
                    ? "bg-[var(--brand-ink,#082A1C)] text-[var(--brand-lime,#CDFF8C)]"
                    : "text-muted hover:text-text",
                )}
              >
                Sign in
              </Link>
              <Link
                href={`/register${nextRaw ? `?next=${encodeURIComponent(nextRaw)}` : ""}`}
                className={cn(
                  "flex min-h-10 items-center justify-center rounded-[9px] text-[14px] font-semibold transition-colors",
                  mode === "register"
                    ? "bg-[var(--brand-ink,#082A1C)] text-[var(--brand-lime,#CDFF8C)]"
                    : "text-muted hover:text-text",
                )}
              >
                Create account
              </Link>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="rounded-[12px] border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-4 py-3 text-[13px] font-medium text-[var(--danger)]"
                >
                  {error}
                </div>
              )}

              {mode === "register" && (
                <label className="block space-y-1.5">
                  <span className="text-[13px] font-semibold text-text">Full name</span>
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    required
                    placeholder="Alex Perera"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11 w-full rounded-[12px] border border-border bg-bg px-3.5 text-[15px] text-text placeholder:text-muted focus:border-[var(--brand-ink,#082A1C)] focus:outline-none"
                  />
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="text-[13px] font-semibold text-text">Email address</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-[12px] border border-border bg-bg px-3.5 text-[15px] text-text placeholder:text-muted focus:border-[var(--brand-ink,#082A1C)] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[13px] font-semibold text-text">Password</span>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    name="password"
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    required
                    placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-[12px] border border-border bg-bg pl-3.5 pr-11 text-[15px] text-text placeholder:text-muted focus:border-[var(--brand-ink,#082A1C)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-text"
                  >
                    {showPw ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                  </button>
                </div>
              </label>

              {mode === "register" && (
                <label className="block space-y-1.5">
                  <span className="text-[13px] font-semibold text-text">Confirm password</span>
                  <input
                    type={showPw ? "text" : "password"}
                    name="confirmPassword"
                    autoComplete="new-password"
                    required
                    placeholder="Repeat your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11 w-full rounded-[12px] border border-border bg-bg px-3.5 text-[15px] text-text placeholder:text-muted focus:border-[var(--brand-ink,#082A1C)] focus:outline-none"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--brand-lime,#CDFF8C)] px-5 text-[15px] font-semibold text-[var(--brand-ink,#082A1C)] transition-colors hover:bg-[var(--brand-ink,#082A1C)] hover:text-white disabled:opacity-60"
              >
                {submitting
                  ? mode === "register"
                    ? "Creating your profile…"
                    : "Signing you in…"
                  : mode === "register"
                    ? "Create account & continue"
                    : "Sign in to workspace"}
                <ArrowRight size={17} aria-hidden />
              </button>
            </form>

            <div className="mt-6 border-t border-border pt-4 text-center text-[13px] text-muted">
              {mode === "login" ? (
                <>
                  New to Cramless?{" "}
                  <Link href={altHref} className="font-semibold text-text underline underline-offset-2 hover:text-accent">
                    Create a free account
                  </Link>
                </>
              ) : (
                <>
                  Already have a profile?{" "}
                  <Link href={altHref} className="font-semibold text-text underline underline-offset-2 hover:text-accent">
                    Sign in here
                  </Link>
                </>
              )}
              {nextRaw && (
                <p className="mt-2 text-xs text-muted">
                  You&apos;ll continue directly to <span className="font-mono">{nextUrl}</span> after signing in.
                </p>
              )}
            </div>
          </section>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
