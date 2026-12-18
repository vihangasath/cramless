"use client";

import { Check, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { BrandWordmark } from "@/components/brand-logo";
import { SmoothView } from "@/components/smooth-view";
import { ThemeToggle } from "@/components/theme-toggle";
import { useApp } from "@/store";
import { cn } from "@/lib/utils";

const STEPS = [
  { label: "Exams", href: "/start" },
  { label: "Check", href: "/start/review" },
  { label: "Modules", href: "/start/modules" },
  { label: "Your time", href: "/start/time" },
  { label: "Plan", href: "/start/generating" },
] as const;

export function OnboardingShell({
  step,
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  wide,
}: {
  step: 1 | 2 | 3 | 4 | 5;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useApp((s) => s.hydrated);
  const user = useApp((s) => s.user);
  const signOut = useApp((s) => s.signOut);
  const hasDraft = useApp((s) => s.draft.rows.length > 0);
  const hasModules = useApp((s) => s.modules.length > 0);

  useEffect(() => {
    if (hydrated && !user) {
      void signOut().then(() => {
        router.replace(`/login?next=${encodeURIComponent(pathname || "/start")}`);
      });
    }
  }, [hydrated, user, signOut, router, pathname]);

  if (!hydrated || !user) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg px-4 text-center text-muted" role="status">
        Loading your workspace…
      </div>
    );
  }

  const renderStepList = (compactMobile: boolean) => (
    <ol
      className={cn(
        "items-center",
        compactMobile
          ? "mx-auto flex w-full max-w-sm justify-between gap-1 md:hidden"
          : "hidden gap-1.5 md:flex lg:gap-2.5",
      )}
      aria-label={compactMobile ? undefined : "Progress"}
    >
      {STEPS.map((s, i) => {
        const stepNum = i + 1;
        const done = stepNum < step;
        const current = stepNum === step;
        const reachable =
          stepNum === 1 ||
          (stepNum === 2 && hasDraft) ||
          (stepNum >= 3 && hasModules);

        const content = (
          <>
            <span
              className={cn(
                "grid place-items-center rounded-full text-xs font-semibold transition-colors",
                compactMobile ? "size-7" : "size-6",
                done
                  ? "bg-[var(--brand-lime,#CDFF8C)] text-[var(--brand-ink,#082A1C)]"
                  : current
                    ? "bg-[var(--brand-ink,#082A1C)] text-[var(--brand-lime,#CDFF8C)]"
                    : "border border-border bg-bg text-muted",
              )}
            >
              {done ? <Check size={13} strokeWidth={2.5} aria-hidden /> : stepNum}
            </span>
            <span
              className={cn(
                "text-[13px] tracking-[-0.02em]",
                compactMobile ? (current ? "inline font-semibold text-text" : "hidden") : "hidden lg:inline",
                current ? "font-semibold text-text" : "text-muted",
              )}
            >
              {s.label}
            </span>
          </>
        );

        return (
          <li
            key={s.label}
            aria-current={current ? "step" : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-full py-1 transition-colors",
              compactMobile ? "px-1.5" : "px-1.5 lg:px-2.5",
              current && "bg-surface",
            )}
          >
            {reachable && !current ? (
              <Link
                href={s.href}
                aria-label={`Step ${stepNum}: ${s.label}`}
                className="flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-full transition-opacity hover:opacity-80"
              >
                {content}
              </Link>
            ) : (
              <div className="flex min-h-8 items-center gap-1.5">{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      {/* Sticky Header matching LegacyBridge navbar (same height, gutter, and logo size/position) */}
      <header className="sticky top-0 z-40 border-b border-border bg-bg/95 pt-safe backdrop-blur">
        <div className="flex h-16 w-full items-center justify-between gap-2 px-4 sm:px-6 md:h-20 md:gap-4 md:px-[clamp(16px,4.5vw,100px)]">
          <Link href="/" className="shrink-0 text-text no-underline">
            <BrandWordmark size={30} />
          </Link>

          {renderStepList(false)}

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="hidden max-w-28 truncate rounded-full bg-surface px-2.5 py-1 text-[12px] font-medium text-muted lg:inline">
              {user.name}
            </span>
            <ThemeToggle className="h-9 w-9 rounded-[10px]" />
            <Link
              href="/"
              className="inline-flex h-9 shrink-0 whitespace-nowrap items-center rounded-[10px] border border-border px-2.5 text-[12px] font-semibold text-text transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent sm:px-3 sm:text-[13px]"
            >
              Save &amp; exit
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-border text-muted transition-colors hover:border-transparent hover:bg-surface hover:text-text"
            >
              <LogOut size={15} aria-hidden />
            </button>
          </div>
        </div>
        <div className="border-t border-border/50 px-4 py-1.5 md:hidden">
          {renderStepList(true)}
        </div>
      </header>

      {/* Dark #082a1c Subpage Hero + Overlapping Rounded Content Sheet (LegacyBridge /solutions/ & /use-cases/ pattern) */}
      {title && (
        <div
          className="bg-[var(--brand-ink,#082A1C)] pb-12 pt-8 text-white sm:pb-14 sm:pt-11"
          style={{
            backgroundImage: "radial-gradient(rgba(205, 255, 140, 0.08) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        >
          <div className={cn("mx-auto w-full px-4 sm:px-6", wide ? "max-w-5xl" : "max-w-3xl")}>
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/5 px-3 py-1 text-[12px] font-semibold text-[var(--brand-lime,#CDFF8C)]">
              {eyebrow ?? `Step ${step} of ${STEPS.length}`}
            </span>
            <h1 className="mt-3 font-display text-[28px] font-medium leading-[34px] tracking-[-0.03em] text-white sm:text-[40px] sm:leading-[44px]">
              {title}
            </h1>
            {subtitle && <p className="mt-2 max-w-[56ch] text-[15px] text-white/75 sm:text-[17px]">{subtitle}</p>}
          </div>
        </div>
      )}

      <main
        className={cn(
          "mx-auto w-full flex-1 bg-bg px-4 pb-10 transition-colors duration-200 sm:px-6",
          title ? "-mt-6 rounded-t-[24px] pt-7 sm:rounded-t-[32px] sm:pt-9" : "py-6 sm:py-8",
          wide ? "max-w-5xl" : "max-w-3xl",
        )}
      >
        <SmoothView viewKey={String(step)}>{children}</SmoothView>
      </main>

      {footer && (
        <div className="sticky bottom-0 z-30 border-t border-border bg-bg/95 pb-safe backdrop-blur">
          <div
            className={cn(
              "mx-auto flex w-full items-center justify-between gap-3 px-4 py-3.5 sm:px-6",
              wide ? "max-w-5xl" : "max-w-3xl",
            )}
          >
            {footer}
          </div>
        </div>
      )}
    </div>
  );
}
