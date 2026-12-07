"use client";

import { ArrowRight, CalendarPlus, FileDown, Flame, Moon, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BlockSheet } from "@/components/block-sheet";
import { CheckInControl } from "@/components/check-in";
import { InstallAppBanner } from "@/components/pwa/install-app";
import { BlockCard, SESSION_LABEL, moduleVar } from "@/components/session";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HealthGauge } from "@/components/ui/gauge";
import { Ring } from "@/components/ui/ring";
import { useToast } from "@/components/ui/toast";
import { site } from "@/config/site";
import { downloadPlanIcs } from "@/lib/ics";
import { downloadTaskListPdf } from "@/lib/task-list-pdf";
import { useCtx } from "@/lib/use-ctx";
import { cn } from "@/lib/utils";
import { useApp } from "@/store";
import {
  examClusters, hhmm, todayOf, selectHealthToDate, selectNowState, selectReadiness, selectReplanTrigger,
  selectStreak, selectTodayBlocks, selectUpcomingReviews, selectWeekHeat,
} from "@/store/selectors";
import type { Block, Module } from "@/schemas";

const fmtDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const H = (n: number) => `${Math.round(n * 10) / 10} h`;

export default function Dashboard() {
  const c = useCtx();
  const toast = useToast();
  const modules = useApp((s) => s.modules);
  const exams = useApp((s) => s.exams);
  const plan = useApp((s) => s.plan);
  const profile = useApp((s) => s.profile);
  const dismissed = useApp((s) => s.dismissedReplanOn);
  const { previewReplan, sickToday, dismissReplanBanner } = useApp.getState();
  const [open, setOpen] = useState<Block | null>(null);
  if (!c || !plan) return <p className="text-muted" role="status">Loading…</p>;

  const mod = (id: string | null) => modules.find((m) => m.id === id) ?? null;
  const now = selectNowState(c);
  const today = selectTodayBlocks(c);
  const ready = selectReadiness(c);
  const clusters = examClusters(ready);
  const health = selectHealthToDate(c);
  const streak = selectStreak(c);
  const trig = selectReplanTrigger(c);
  const reviews = selectUpcomingReviews(c);
  const heat = selectWeekHeat(c);
  const upcoming = ready.filter((r) => !r.passed);
  const next = upcoming[0];
  const todayStr = new Date(c.now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: profile.timezone });
  const showBanner = trig.should && dismissed !== todayOf(c);
  const maxHeat = Math.max(1, ...heat.map((d) => d.plannedH));

  return (
    <div className="space-y-6">
      {/* Dark #082a1c Hero Header (LegacyBridge subpage hero aesthetic) */}
      <header
        className="rounded-[20px] bg-[var(--brand-ink,#082A1C)] p-6 text-white sm:p-8"
        style={{
          backgroundImage: "radial-gradient(rgba(205, 255, 140, 0.08) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full border border-white/25 bg-white/5 px-3 py-1 text-[12px] font-semibold text-[var(--brand-lime,#CDFF8C)]">
              {todayStr}
            </span>
            <h1 className="mt-3 font-display text-2xl font-medium tracking-[-0.03em] text-white sm:text-4xl">
              {next ? (
                <>
                  Next exam: {next.module.code} in{" "}
                  <span className="numeric text-[var(--brand-lime,#CDFF8C)]">{next.daysLeft}</span>{" "}
                  {next.daysLeft === 1 ? "day" : "days"}
                </>
              ) : (
                "Exams done. Well done."
              )}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void previewReplan("manual")}
              className="inline-flex h-11 items-center gap-2 rounded-[12px] bg-[var(--brand-lime,#CDFF8C)] px-4 text-[14px] font-semibold text-[var(--brand-ink,#082A1C)] transition-colors hover:bg-white"
            >
              <RefreshCw size={15} />
              Replan
            </button>
            <button
              type="button"
              onClick={() => void sickToday()}
              className="inline-flex h-11 items-center gap-2 rounded-[12px] border border-white/25 bg-white/5 px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent"
            >
              <Moon size={15} />
              I&apos;m unwell today
            </button>
            <button
              type="button"
              onClick={() => {
                downloadPlanIcs(plan, modules, exams, site.name);
                toast({ message: "Downloaded study-plan.ics — open to import into Calendar" });
              }}
              className="inline-flex h-11 items-center gap-2 rounded-[12px] border border-white/25 bg-white/5 px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent"
            >
              <CalendarPlus size={15} />
              Import to calendar
            </button>
            <button
              type="button"
              onClick={() => {
                downloadTaskListPdf(plan, modules, exams, site.name);
                toast({ message: "Downloaded task-list.pdf" });
              }}
              className="inline-flex h-11 items-center gap-2 rounded-[12px] border border-white/25 bg-white/5 px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent"
            >
              <FileDown size={15} />
              task-list.pdf
            </button>
          </div>
        </div>
      </header>

      {showBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[var(--brand-lime,#CDFF8C)] p-4 text-[var(--brand-ink,#082A1C)]" role="status">
          <p className="text-[15px]"><strong>Want to adjust the plan?</strong> {trig.reason} A quick replan can fit things back in.</p>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => void previewReplan("behind")}>Show me</Button>
            <Button size="sm" variant="ghost" className="text-[var(--brand-ink,#082A1C)] hover:bg-black/10" onClick={dismissReplanBanner}>Not now</Button>
          </div>
        </div>
      )}

      <InstallAppBanner />

      {plan.health.status !== "comfortable" && (
        <Card className="border-warning/50">
          <p className="font-semibold">{plan.health.status === "tight" ? "This plan is tight." : "There's more to cover than time."}</p>
          <p className="mt-1 text-[13px] text-muted">{plan.triage.length ? `Trimmed ${plan.triage.length} module${plan.triage.length > 1 ? "s" : ""} to fit what's realistic. ` : ""}You can add study hours in Settings, or lighten a module&apos;s coverage.</p>
          <Link href="/app/settings" className="mt-2 inline-flex min-h-11 items-center gap-1 text-[13px] font-semibold text-accent">Adjust availability <ArrowRight size={14} /></Link>
        </Card>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {/* W1 Now / Next elevated card */}
          <Card aria-label="Now and next" className="bg-bg shadow-[var(--shadow-md)]">
            {now.kind === "now" && <NowBlock block={now.block} module={mod(now.block.moduleId)} badge={`Now · ${Math.round(now.elapsed)} min in`} />}
            {now.kind === "next" && <NowBlock block={now.block} module={mod(now.block.moduleId)} badge={`Up next · in ${now.inMinutes} min`} />}
            {now.kind === "break" && <div><span className="inline-flex rounded-full bg-surface px-3 py-1 text-[12px] font-semibold text-muted">Break</span><p className="mt-2 text-lg font-semibold">Stretch, water, look away from the screen.</p><p className="mt-1 text-[13px] text-muted">Next session starts at {hhmm(now.until)}.</p></div>}
            {now.kind === "exam" && <div><span className="inline-flex rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-1 text-[12px] font-semibold text-[var(--brand-ink,#082A1C)]">Exam day</span><p className="mt-2 text-lg font-semibold">{mod(now.exam.moduleId)?.name} · {hhmm(now.exam.start)}</p><p className="mt-1 text-[13px] text-muted">You&apos;ve prepared for this. Breathe, read each question twice.</p></div>}
            {now.kind === "done" && <div><span className="inline-flex rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-1 text-[12px] font-semibold text-[var(--brand-ink,#082A1C)]">Done for today</span><p className="mt-2 text-lg font-semibold">Nice work. Rest counts too.</p>{now.tomorrow && <p className="mt-1 text-[13px] text-muted">Next: {fmtDay(now.tomorrow.start.slice(0, 10))} {hhmm(now.tomorrow.start)}, {mod(now.tomorrow.moduleId)?.name ?? "Flex"}.</p>}</div>}
            {now.kind === "none" && <p className="text-lg font-semibold">Nothing planned today. Enjoy the free time.</p>}
          </Card>

          {/* W3 Today timeline */}
          <section aria-labelledby="today-h">
            <h2 id="today-h" className="mb-3 font-display text-lg font-semibold tracking-[-0.02em]">Today</h2>
            {today.length === 0 ? <Card className="text-muted">No sessions today.</Card> : (
              <ul className="space-y-2.5">
                {today.map((b) => (
                  <li key={b.id}>
                    <BlockCard block={b} module={mod(b.moduleId)} onClick={() => setOpen(b)} />
                    {new Date(b.end) <= c.now && b.status === "planned" && b.type !== "buffer" && <div className="mt-1.5 pl-1"><CheckInControl block={b} size="sm" /></div>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* W11 weekly heat */}
          <section aria-labelledby="heat-h">
            <h2 id="heat-h" className="mb-3 font-display text-lg font-semibold tracking-[-0.02em]">Next two weeks</h2>
            <Card>
              <ol className="grid grid-cols-7 gap-2">
                {heat.map((d) => (
                  <li key={d.date} className={cn("rounded-[12px] p-2 text-center", d.isToday && "ring-2 ring-[var(--brand-ink,#082A1C)]")} style={{ background: `color-mix(in srgb, var(--brand-lime, #CDFF8C) ${Math.round((d.plannedH / maxHeat) * 85)}%, var(--bg))` }} aria-label={`${fmtDay(d.date)}: ${H(d.plannedH)} planned${d.exam ? ", exam" : ""}`}>
                    <span className="block text-[11px] text-muted">{new Date(`${d.date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "narrow", timeZone: "UTC" })}</span>
                    <span className="numeric block text-[13px] font-semibold">{d.date.slice(8)}</span>
                    {d.exam && <span className="mt-0.5 inline-block rounded bg-[var(--brand-ink,#082A1C)] px-1 text-[9px] font-bold text-[var(--brand-lime,#CDFF8C)]">EXAM</span>}
                  </li>
                ))}
              </ol>
            </Card>
          </section>
        </div>

        <div className="space-y-5">
          {/* W7 Dark Lead Streak Card (LegacyBridge .cs-stat--lead pattern) */}
          <div className="flex items-center gap-4 rounded-[16px] bg-[var(--brand-ink,#082A1C)] p-5 text-white">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--brand-lime,#CDFF8C)] text-[var(--brand-ink,#082A1C)]">
              <Flame size={24} aria-hidden />
            </span>
            <div>
              <p className="numeric text-xl font-semibold text-[var(--brand-lime,#CDFF8C)]">{streak.days} day{streak.days === 1 ? "" : "s"} in a row</p>
              <p className="numeric text-[13px] text-white/75">{streak.focusMinutesWeek} focused minutes this week</p>
            </div>
          </div>

          {/* W4 health */}
          <Card>
            <h2 className="mb-2 font-display text-lg font-semibold tracking-[-0.02em]">Plan health</h2>
            <HealthGauge status={plan.health.status} ratio={plan.health.totalNeedHours ? plan.health.totalCapacityHours / plan.health.totalNeedHours : 1} />
            <p className="numeric mt-3 text-center text-[13px] text-muted">{H(health.doneH)} done of {H(health.plannedH)} planned so far</p>
          </Card>

          {/* W5 readiness */}
          <section aria-labelledby="ready-h">
            <h2 id="ready-h" className="mb-3 font-display text-lg font-semibold tracking-[-0.02em]">Readiness</h2>
            <Card className="space-y-3">
              {ready.length === 0 && <p className="text-muted">No modules yet.</p>}
              {ready.map((r) => (
                <Link key={r.module.id} href={`/app/modules/${r.module.id}`} className="flex min-h-11 items-center gap-3 rounded-[12px] p-1.5 transition-colors hover:bg-bg">
                  <Ring value={r.readiness} colorVar={moduleVar(r.module)} label={`${r.module.name} readiness ${Math.round(r.readiness * 100)} percent`} size={44}><span className="numeric text-[11px] font-semibold">{Math.round(r.readiness * 100)}</span></Ring>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{r.module.code} {r.module.name}</span><span className="numeric block text-xs text-muted">{r.passed ? "Exam done" : `${fmtDay(r.examDate)} · ${r.daysLeft} d`}{clusters.get(r.module.id) ? ` · ${clusters.get(r.module.id)}` : ""}</span></span>
                </Link>
              ))}
            </Card>
          </section>

          {/* W8 upcoming reviews */}
          {reviews.length > 0 && (
            <section aria-labelledby="rev-h">
              <h2 id="rev-h" className="mb-3 font-display text-lg font-semibold tracking-[-0.02em]">Coming up: reviews</h2>
              <ul className="space-y-2">{reviews.map((b) => <li key={b.id}><BlockCard block={b} module={mod(b.moduleId)} compact onClick={() => setOpen(b)} /><span className="sr-only">{SESSION_LABEL[b.type]}</span></li>)}</ul>
            </section>
          )}
        </div>
      </div>
      <BlockSheet block={open} module={open ? mod(open.moduleId) : null} onClose={() => setOpen(null)} />
    </div>
  );
}

function NowBlock({ block, module, badge }: { block: Block; module: Module | null; badge: string }) {
  const m = module;
  return (
    <div>
      <span className="inline-flex rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-1 text-[12px] font-semibold text-[var(--brand-ink,#082A1C)]">{badge}</span>
      <p className="mt-3 flex items-center gap-2 font-display text-xl font-semibold tracking-[-0.02em]"><span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: moduleVar(m) }} />{m?.name ?? "Flex time"}</p>
      <p className="mt-1 text-[15px] text-muted">{SESSION_LABEL[block.type]} · {block.title}</p>
      <p className="numeric mt-1 text-[13px] font-medium text-muted">{hhmm(block.start)}–{hhmm(block.end)}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {block.type !== "buffer" && <Link href={`/app/focus/${block.id}`} className="inline-flex min-h-11 items-center rounded-[12px] bg-primary px-5 text-[15px] font-semibold text-on-primary transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)]">Start focus</Link>}
      </div>
    </div>
  );
}
