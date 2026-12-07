"use client";

import { Check } from "lucide-react";
import Link from "next/link";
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
  const hasDraft = useApp((s) => s.draft.rows.length > 0);
  const hasModules = useApp((s) => s.modules.length > 0);

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      {/* Sticky Header matching LegacyBridge navbar (same height, gutter, and logo size/position) */}
      <header className="sticky top-0 z-40 flex h-20 items-center border-b border-border bg-bg/95 backdrop-blur">
        <div className="flex w-full items-center justify-between gap-4 px-[clamp(16px,4.5vw,100px)]">
          <Link href="/" className="shrink-0 text-text no-underline">
            <BrandWordmark size={30} />
          </Link>

          <ol className="flex items-center gap-1.5 sm:gap-2.5" aria-label="Progress">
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
                      "grid size-6 place-items-center rounded-full text-xs font-semibold transition-colors",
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
                      "hidden text-[13px] tracking-[-0.02em] sm:inline",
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
                    "flex items-center gap-1.5 rounded-full px-1.5 py-1 transition-colors sm:px-2.5",
                    current && "bg-surface",
                  )}
                >
                  {reachable && !current ? (
                    <Link
                      href={s.href}
                      className="flex items-center gap-1.5 rounded-full transition-opacity hover:opacity-80"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-1.5">{content}</div>
                  )}
                </li>
              );
            })}
          </ol>

          <div className="flex items-center gap-2">
            <ThemeToggle className="h-9 w-9 rounded-[10px]" />
            <Link
              href="/"
              className="inline-flex h-9 shrink-0 whitespace-nowrap items-center rounded-[10px] border border-border px-3 text-[13px] font-semibold text-text transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent"
            >
              Save &amp; exit
            </Link>
          </div>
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
        <div className="sticky bottom-0 z-30 border-t border-border bg-bg/95 backdrop-blur">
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
