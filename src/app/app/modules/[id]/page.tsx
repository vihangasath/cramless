"use client";

import Link from "next/link";
import { use, useState } from "react";
import { BlockSheet } from "@/components/block-sheet";
import { BlockCard, moduleVar } from "@/components/session";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Ring } from "@/components/ui/ring";
import { Segmented } from "@/components/ui/segmented";
import { COVERAGE_ANCHORS, DIFFICULTY_ANCHORS, Slider010 } from "@/components/ui/slider";
import { STANCE_LABEL } from "@/engine";
import { useCtx } from "@/lib/use-ctx";
import { useApp } from "@/store";
import { allBlocks, selectReadiness } from "@/store/selectors";
import type { Block, StanceT } from "@/schemas";

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export default function ModulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const c = useCtx(60_000);
  const m = useApp((s) => s.modules.find((x) => x.id === id));
  const patchModule = useApp((s) => s.patchModule);
  const previewReplan = useApp((s) => s.previewReplan);
  const [open, setOpen] = useState<Block | null>(null);
  if (!c) return <p className="text-muted" role="status">Loading…</p>;
  if (!m) return <p>Module not found. <Link href="/app/modules" className="text-accent underline">Back to modules</Link></p>;
  const row = selectReadiness(c).find((r) => r.module.id === id);
  const mine = allBlocks(c.plan).filter((b) => b.moduleId === id).sort((a, b) => a.start.localeCompare(b.start));
  const upcoming = mine.filter((b) => new Date(b.end) > c.now);
  const summary = c.plan?.modules.find((s) => s.moduleId === id);
  const triage = c.plan?.triage.find((t) => t.moduleId === id);
  const change = (patch: Parameters<typeof patchModule>[1]) => { patchModule(id, patch); };

  return (
    <div className="space-y-6">
      {/* Light #f4f7f9 Case-Study-style Hero */}
      <header className="rounded-[20px] bg-surface p-6 sm:p-8">
        <Link href="/app/modules" className="text-[13px] font-semibold text-muted hover:text-text">← Modules</Link>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          {row && (
            <Ring value={row.readiness} colorVar={moduleVar(m)} size={76} stroke={7} label={`Readiness ${Math.round(row.readiness * 100)} percent`}>
              <span className="numeric font-semibold">{Math.round(row.readiness * 100)}%</span>
            </Ring>
          )}
          <div>
            {row && (
              <span className="inline-flex rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-0.5 text-xs font-semibold text-[var(--brand-ink,#082A1C)]">
                {row.passed ? "Exam done" : `Exam ${fmt(row.examDate)} · ${row.daysLeft} days`}
              </span>
            )}
            <h1 className="mt-2 font-display text-2xl font-medium tracking-[-0.03em] sm:text-3xl">
              {m.code} · {m.name}
            </h1>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Dark #082a1c Lead Metric Card */}
        <div className="flex flex-col justify-between rounded-[16px] bg-[var(--brand-ink,#082A1C)] p-6 text-white">
          <div>
            <h2 className="font-display text-lg font-medium text-white/80">Hours &amp; coverage</h2>
            <p className="numeric mt-3 font-display text-[44px] font-semibold leading-none text-[var(--brand-lime,#CDFF8C)]">
              {Math.round((row?.doneH ?? 0) * 10) / 10} h
            </p>
            <p className="numeric mt-2 text-[14px] text-white/80">
              done of {Math.round((summary?.scheduledHours ?? 0) * 10) / 10} h scheduled ({Math.round((summary?.needHours ?? 0) * 10) / 10} h estimated need)
            </p>
          </div>
          <div className="mt-6 space-y-2 border-t border-white/15 pt-4 text-[13px] text-white/80">
            {triage && <p className="rounded-[10px] bg-white/10 p-3 text-white">Trimmed from {triage.fromHours} h to {triage.toHours} h. {triage.why}</p>}
            <p>Spaced across <strong className="numeric text-white">{summary?.distinctDays ?? 0}</strong> separate study days.</p>
          </div>
        </div>

        <Card className="space-y-4">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">How it&apos;s weighted</h2>
          <Segmented<StanceT> label="Goal" value={m.stance} onChange={(stance) => change({ stance })} variant="cards" options={(Object.keys(STANCE_LABEL) as StanceT[]).map((k) => ({ value: k, label: STANCE_LABEL[k] }))} />
          <Slider010 label="Content I've already covered" value={m.coverage} onChange={(coverage) => change({ coverage })} anchors={COVERAGE_ANCHORS} />
          <Slider010 label="Difficulty for me" value={m.difficulty} onChange={(difficulty) => change({ difficulty })} anchors={DIFFICULTY_ANCHORS} />
          <Button variant="secondary" size="sm" onClick={() => void previewReplan("edit")}>Replan with these changes</Button>
        </Card>
      </div>

      <section aria-labelledby="up-h">
        <h2 id="up-h" className="mb-3 font-display text-lg font-semibold tracking-[-0.02em]">Upcoming sessions</h2>
        {upcoming.length === 0 ? <Card className="text-muted">Nothing left to schedule.</Card> : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">{upcoming.slice(0, 12).map((b) => <li key={b.id} className="min-w-0"><p className="mb-1 text-xs font-medium text-muted">{fmt(b.start.slice(0, 10))}</p><BlockCard block={b} module={m} onClick={() => setOpen(b)} /></li>)}</ul>
        )}
      </section>
      <BlockSheet block={open} module={m} onClose={() => setOpen(null)} />
    </div>
  );
}
