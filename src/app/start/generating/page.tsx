"use client";

import { CalendarPlus, ExternalLink, FileDown, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BlockSheet } from "@/components/block-sheet";
import { OnboardingShell } from "@/components/onboarding/shell";
import { BlockCard } from "@/components/session";
import { SmoothView } from "@/components/smooth-view";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HealthGauge } from "@/components/ui/gauge";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { site } from "@/config/site";
import { localParts } from "@/engine/time";
import { downloadPlanIcs } from "@/lib/ics";
import { downloadTaskListPdf } from "@/lib/task-list-pdf";
import { useApp } from "@/store";
import { hhmm } from "@/store/selectors";
import type { Block } from "@/schemas";

const fmtDay = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

export default function GeneratingPage() {
  const router = useRouter();
  const toast = useToast();
  const { hydrated, modules, exams, profile, plan, generating, error } = useApp();
  const setProfile = useApp((s) => s.setProfile);
  const patchModule = useApp((s) => s.patchModule);
  const generate = useApp((s) => s.generate);
  const [open, setOpen] = useState<Block | null>(null);
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const autoKey = useRef<string | null>(null);

  // Auto-generate the deterministic schedule as soon as we arrive or inputs change
  const sig = useMemo(
    () =>
      JSON.stringify({
        p: profile,
        m: modules.map((x) => [x.id, x.credits, x.type, x.size, x.coverage, x.difficulty, x.stance]),
        e: exams.map((x) => [x.id, x.start, x.end]),
      }),
    [profile, modules, exams],
  );

  useEffect(() => {
    if (!hydrated || !modules.length || generating) return;
    // Once per set of inputs. Re-running after a failure would loop forever (generating flips back to false
    // with plan still null); fixing the inputs changes `sig`, and leaving the page resets the key.
    if (autoKey.current === sig) return;
    autoKey.current = sig;
    void generate();
  }, [hydrated, modules.length, generating, sig, plan, generate]);

  const name = useMemo(() => new Map(modules.map((m) => [m.id, m])), [modules]);
  const mod = (id: string | null) => (id ? name.get(id) ?? null : null);

  if (hydrated && !modules.length) {
    return (
      <OnboardingShell step={5}>
        <p className="text-muted">Pick your exams first.</p>
        <Link href="/start" className="font-semibold text-accent">
          Add exams
        </Link>
      </OnboardingShell>
    );
  }

  // Show the problem even when an older plan exists: that plan was built from different inputs, so showing it
  // here would look like the new settings worked. (generate() clears `error` when it starts.)
  if (error && !generating) {
    return (
      <OnboardingShell step={5}>
        <Card role="alert" className="space-y-3">
          <h1 className="font-display text-xl font-semibold">We can&rsquo;t build a plan from these yet</h1>
          <p className="text-muted">{error}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/start/review" className="font-semibold text-accent">
              Fix your exams
            </Link>
            <Link href="/start/time" className="font-semibold text-accent">
              Change your time
            </Link>
          </div>
        </Card>
      </OnboardingShell>
    );
  }

  if (!plan) {
    return (
      <OnboardingShell step={5} eyebrow="Step 5 · Building your plan" title="Building your study schedule">
        <p className="flex items-center gap-2 text-muted" role="status">
          <Loader2 className="animate-spin" size={18} />
          Calculating deterministic study blocks…
        </p>
      </OnboardingShell>
    );
  }

  const h = plan.health;
  const hoursPlanned = plan.days.reduce(
    (a, d) =>
      a +
      d.blocks.reduce(
        (x, b) => x + (b.type === "buffer" ? 0 : (new Date(b.end).getTime() - new Date(b.start).getTime()) / 3.6e6),
        0,
      ),
    0,
  );
  const studyDays = plan.days.filter((d) => d.blocks.some((b) => b.type !== "buffer")).length;
  const allRevised = plan.modules.every((m) =>
    plan.days.some((d) => d.blocks.some((b) => b.moduleId === m.moduleId && b.type === "final-revision")),
  );
  const examsByDate = exams.reduce<Record<string, typeof exams>>((acc, e) => {
    const d = localParts(e.start, profile.timezone).date;
    (acc[d] ??= []).push(e);
    return acc;
  }, {});
  const visibleDays = plan.days.filter((d) => {
    const hasExam = (examsByDate[d.date]?.length ?? 0) > 0;
    const filteredBlocks =
      moduleFilter === "all" ? d.blocks : d.blocks.filter((b) => b.moduleId === moduleFilter);
    return filteredBlocks.length > 0 || (moduleFilter === "all" && hasExam);
  });

  const handleIcs = () => {
    downloadPlanIcs(plan, modules, exams, site.name);
    toast({ message: "Downloaded study-plan.ics — open it to import into Calendar" });
  };

  const handlePdf = () => {
    downloadTaskListPdf(plan, modules, exams, site.name);
    toast({ message: "Downloaded task-list.pdf" });
  };

  return (
    <OnboardingShell
      step={5}
      wide
      eyebrow="Step 5 · Your complete plan"
      title="Your study schedule is ready"
      subtitle="Review your full day-by-day schedule, import it to your calendar, or download task-list.pdf — all in one place."
      footer={
        <>
          <div className="flex items-center gap-2">
            <Link
              href="/start/time"
              className="inline-flex h-11 items-center rounded-[12px] px-3 text-[13px] font-semibold text-muted hover:bg-surface hover:text-text sm:px-4"
            >
              Back
            </Link>
            <Button variant="secondary" size="sm" onClick={handleIcs} className="hidden sm:inline-flex">
              <CalendarPlus size={15} />
              Import to calendar
            </Button>
            <Button variant="secondary" size="sm" onClick={handlePdf} className="hidden sm:inline-flex">
              <FileDown size={15} />
              task-list.pdf
            </Button>
          </div>
          <Button size="lg" onClick={() => router.push("/app")} className="shrink-0">
            <span>Open Today<span className="hidden sm:inline"> dashboard</span></span>
          </Button>
        </>
      }
    >
      <div className="min-w-0 space-y-6">
        {/* Summary + Health + 1-click exports in one view */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          {/* Dark #082a1c Lead Hours & Quick Export Card */}
          <div className="flex min-w-0 flex-col justify-between rounded-[16px] bg-[var(--brand-ink,#082A1C)] p-5 text-white sm:p-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-1 text-xs font-semibold text-[var(--brand-ink,#082A1C)]">
                  Deterministic plan
                </span>
                {allRevised && (
                  <span className="rounded-full border border-white/20 px-2.5 py-0.5 text-[11px] font-medium text-white/85">
                    Revision protected before every exam
                  </span>
                )}
              </div>
              <p className="numeric mt-4 font-display text-[44px] font-semibold leading-none text-[var(--brand-lime,#CDFF8C)]">
                {Math.round(hoursPlanned)} h
              </p>
              <p className="mt-2 text-[15px] text-white/85">
                planned across <strong className="numeric text-white">{studyDays}</strong> study days ·{" "}
                <strong className="numeric text-white">{exams.length}</strong> exams
              </p>
            </div>

            <div className="mt-6 space-y-3 border-t border-white/15 pt-4">
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleIcs}
                  className="inline-flex h-11 items-center gap-2 rounded-[12px] bg-[var(--brand-lime,#CDFF8C)] px-4 text-[13px] font-semibold text-[var(--brand-ink,#082A1C)] transition-colors hover:bg-white"
                >
                  <CalendarPlus size={16} />
                  Import to calendar (.ics)
                </button>
                <button
                  type="button"
                  onClick={handlePdf}
                  className="inline-flex h-11 items-center gap-2 rounded-[12px] border border-white/25 bg-white/5 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent"
                >
                  <FileDown size={16} />
                  Download task-list.pdf
                </button>
              </div>
              <a
                href="https://calendar.google.com/calendar/u/0/r/settings/export"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[12px] text-white/75 underline decoration-white/30 underline-offset-2 hover:text-[var(--brand-lime,#CDFF8C)]"
              >
                Using Google Calendar? Import study-plan.ics here <ExternalLink size={12} aria-hidden />
              </a>
            </div>
          </div>

          {/* Right Health Gauge + Live Triage Options */}
          <Card className="min-w-0 space-y-4 bg-bg shadow-[var(--shadow-md)]">
            <HealthGauge
              status={h.status}
              ratio={h.totalCapacityHours ? h.totalNeedHours / h.totalCapacityHours : 1}
            />
            <p className="numeric text-center text-[13px] text-muted">
              ≈ {Math.round(h.totalNeedHours)} h estimated need · {Math.round(h.totalCapacityHours)} h available capacity
            </p>
            {(h.status === "over-capacity" || plan.triage.length > 0) && (
              <div className="space-y-3 rounded-[12px] bg-surface p-4">
                <p className="font-semibold">
                  {h.status === "over-capacity"
                    ? "There’s more to do than time available. Options:"
                    : "What was trimmed to fit:"}
                </p>
                <ul className="space-y-2 text-[13px]">
                  {plan.triage.map((t) => (
                    <li key={t.moduleId}>
                      <strong>{name.get(t.moduleId)?.name}</strong>: {t.toHours} h of {t.fromHours} h.{" "}
                      <span className="text-muted">{t.why}</span>{" "}
                      <button
                        type="button"
                        className="min-h-9 font-semibold text-accent hover:underline"
                        onClick={() => patchModule(t.moduleId, { stance: "ace" })}
                      >
                        Protect it
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setProfile({
                        normalMaxHours: Math.min(12, profile.normalMaxHours + 1),
                        crunchMaxHours: Math.min(13, profile.crunchMaxHours + 1),
                      })
                    }
                  >
                    Add 1 h a day
                  </Button>
                  <Link href="/start/time" className="inline-flex h-9 items-center px-2 text-[13px] font-semibold text-accent hover:underline">
                    Adjust hours
                  </Link>
                </div>
              </div>
            )}
            {h.status === "tight" && plan.triage.length === 0 && (
              <p className="text-center text-[13px] text-muted">
                It fits, with little spare time. Your plan keeps a 12% daily buffer for overruns.
              </p>
            )}
            {plan.warnings
              .filter((w) => w.code === "ESTIMATE" || w.code === "EXAM_TOO_SOON")
              .map((w) => (
                <p key={w.message} className="text-[13px] text-muted">
                  {w.message}
                </p>
              ))}
          </Card>
        </div>

        {/* Complete Day-by-Day Planned Schedule right on the Plan page */}
        <section aria-labelledby="full-sched-h" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="full-sched-h" className="font-display text-xl font-semibold tracking-[-0.02em]">
                Planned schedule ({visibleDays.length} days)
              </h2>
              <p className="text-[13px] text-muted">
                Tap any session to see its goal, study technique, and why it was placed there.
              </p>
            </div>
            <Segmented
              label="Filter by module"
              value={moduleFilter}
              onChange={setModuleFilter}
              options={[
                { value: "all", label: "All modules" },
                ...modules.map((m) => ({ value: m.id, label: m.code })),
              ]}
            />
          </div>

          <SmoothView viewKey={moduleFilter} className="space-y-4">
            {visibleDays.map((day) => {
              const dayBlocks = (
                moduleFilter === "all"
                  ? day.blocks
                  : day.blocks.filter((b) => b.moduleId === moduleFilter)
              ).sort((a, b) => a.start.localeCompare(b.start));
              const dayExams = moduleFilter === "all" ? examsByDate[day.date] ?? [] : [];
              return (
                <article
                  key={day.date}
                  className="min-w-0 rounded-[16px] border border-border bg-surface p-4 sm:p-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[14px] font-semibold">{fmtDay(day.date)}</h3>
                    <span className="numeric text-xs font-medium text-muted">
                      {dayBlocks.length} session{dayBlocks.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  {dayExams.map((e) => (
                    <div
                      key={e.id}
                      className="mb-2.5 min-w-0 break-words rounded-[12px] bg-[var(--brand-ink,#082A1C)] px-3.5 py-2.5 text-[13px] font-semibold text-white"
                    >
                      <span className="text-[var(--brand-lime,#CDFF8C)]">Exam</span> ·{" "}
                      {mod(e.moduleId)?.code} {mod(e.moduleId)?.name} ({hhmm(e.start)}–{hhmm(e.end)})
                    </div>
                  ))}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {dayBlocks.map((b) => (
                      <BlockCard
                        key={b.id}
                        block={b}
                        module={mod(b.moduleId)}
                        onClick={() => setOpen(b)}
                      />
                    ))}
                  </div>
                </article>
              );
            })}
          </SmoothView>
        </section>
      </div>
      <BlockSheet block={open} module={open ? mod(open.moduleId) : null} onClose={() => setOpen(null)} />
    </OnboardingShell>
  );
}
