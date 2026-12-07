"use client";

import { BookText, Brain, Code2, Shapes, Sigma, Wrench } from "lucide-react";
import { useState } from "react";
import { estimateWorkload } from "@/engine";
import type { Exam, Module, ModuleTypeT, StanceT } from "@/schemas";
import { Segmented } from "@/components/ui/segmented";
import { COVERAGE_ANCHORS, DIFFICULTY_ANCHORS, Slider010 } from "@/components/ui/slider";
import { NumberStepper } from "@/components/ui/stepper";
import { moduleVar } from "@/components/session";
import { daysBetween, localParts, todayIn } from "@/engine/time";
import { NotesCounter } from "./notes-counter";

const TYPES: Array<{ value: ModuleTypeT; label: string; icon: React.ReactNode }> = [
  { value: "theory", label: "Theory", icon: <BookText size={20} /> },
  { value: "math", label: "Maths / problems", icon: <Sigma size={20} /> },
  { value: "programming", label: "Programming", icon: <Code2 size={20} /> },
  { value: "mixed", label: "Mixed", icon: <Shapes size={20} /> },
  { value: "memorization", label: "Memorise lots", icon: <Brain size={20} /> },
  { value: "practical", label: "Practical / case studies", icon: <Wrench size={20} /> },
];
const STANCES: Array<{ value: StanceT; label: string; hint: string }> = [
  { value: "ace", label: "Ace it", hint: "Top priority. Full coverage, mock exam, extra review." },
  { value: "solid", label: "Solid grade", hint: "Cover everything properly." },
  { value: "pass", label: "Just pass", hint: "Focus on high-yield topics and past papers." },
  { value: "drop-if-needed", label: "Drop if needed", hint: "Only gets time if there's room. You'll see exactly what's cut." },
];
type SizeTab = "lectures" | "slides" | "notes" | "hours";

export function ModuleCard({ module: m, exam, tz, onChange, onApplyRemaining, isLast }: { module: Module; exam?: Exam; tz: string; onChange: (p: Partial<Module>) => void; onApplyRemaining?: () => void; isLast: boolean }) {
  const [tab, setTab] = useState<SizeTab>(m.size.hoursOverride ? "hours" : m.size.slideCount || m.size.pageCount ? "slides" : "lectures");
  const examHours = exam ? (new Date(exam.end).getTime() - new Date(exam.start).getTime()) / 3600000 : 3;
  const est = estimateWorkload(m, examHours);
  const inDays = exam ? daysBetween(todayIn(tz), localParts(exam.start, tz).date) : null;
  const setSize = (p: Partial<Module["size"]>) => onChange({ size: { ...m.size, ...p } });
  const credits = [1, 2, 3, 4];
  return (
    <section className="overflow-hidden rounded-[16px] border border-border bg-surface" aria-label={`${m.code} ${m.name}`}>
      <div className="h-3 w-full" style={{ background: moduleVar(m) }} aria-hidden />
      <div className="p-4 sm:p-6">
        <header className="flex items-start gap-3">
          <span className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: moduleVar(m) }} aria-hidden />
          <div className="min-w-0 flex-1"><h2 className="font-display text-xl font-semibold leading-7 tracking-[-0.02em]">{m.code} <span className="font-medium text-muted">{m.name}</span></h2></div>
          {inDays !== null && <span className="numeric shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-on-primary">in {inDays} d</span>}
        </header>

      <div className="mt-5 space-y-6">
        <div>
          <p className="mb-1.5 text-[13px] font-semibold">Credits <span className="font-normal text-muted">— higher credits affect your GPA more</span></p>
          <div className="flex flex-wrap items-center gap-3">
            <Segmented label="Credits" value={m.credits} onChange={(v) => onChange({ credits: v, ...(v === 0 && m.stance === "solid" ? { stance: "pass" as const } : {}) })} options={[...credits.map((c) => ({ value: c, label: String(c) })), { value: 0, label: "Non-GPA" }]} />
            <NumberStepper label="Credits (other)" value={m.credits} onChange={(v) => onChange({ credits: v })} min={0} max={20} />
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[13px] font-semibold">What kind of module is it? <span className="font-normal text-muted">— different modules need different study styles</span></p>
          <Segmented label="Module type" variant="tiles" value={m.type} onChange={(v) => onChange({ type: v })} options={TYPES.map((t) => ({ value: t.value, label: t.label, icon: t.icon }))} />
        </div>

        <div>
          <p className="mb-1.5 text-[13px] font-semibold">How big is it? <span className="font-normal text-muted">— so we know how much there is to learn</span></p>
          <Segmented<SizeTab> label="Size input" value={tab} onChange={setTab} options={[{ value: "lectures", label: "Lectures" }, { value: "slides", label: "Slides / pages" }, { value: "notes", label: "Upload notes" }, { value: "hours", label: "I know the hours" }]} />
          <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-3">
            {tab === "lectures" && <NumberStepper label="Lectures" value={m.size.lectureCount ?? 12} onChange={(v) => setSize({ lectureCount: v, hoursOverride: undefined })} max={100} />}
            {tab === "slides" && (<><label className="text-[13px] font-semibold">Slides<NumberStepper label="Slides" value={m.size.slideCount ?? 0} onChange={(v) => setSize({ slideCount: v || undefined, hoursOverride: undefined })} max={5000} step={10} /></label><label className="text-[13px] font-semibold">Pages<NumberStepper label="Pages" value={m.size.pageCount ?? 0} onChange={(v) => setSize({ pageCount: v || undefined, hoursOverride: undefined })} max={5000} step={10} /></label></>)}
            {tab === "notes" && <NotesCounter onCounted={(c) => { setSize({ slideCount: c.slides || undefined, pageCount: c.pages || undefined, lectureCount: c.lectures || m.size.lectureCount, hoursOverride: undefined }); }} />}
            {tab === "hours" && <NumberStepper label="Hours needed" value={m.size.hoursOverride ?? 20} onChange={(v) => setSize({ hoursOverride: v })} max={300} />}
            <label className="text-[13px] font-semibold">Past papers available<NumberStepper label="Past papers" value={m.size.pastPapersAvailable ?? 0} onChange={(v) => setSize({ pastPapersAvailable: v })} max={10} /></label>
          </div>
        </div>

        <Slider010 label="How much have you covered?" value={m.coverage} onChange={(v) => onChange({ coverage: v })} anchors={COVERAGE_ANCHORS} />
        <Slider010 label="How hard is it for you?" value={m.difficulty} onChange={(v) => onChange({ difficulty: v })} anchors={DIFFICULTY_ANCHORS} />

        <div>
          <p className="mb-1.5 text-[13px] font-semibold">What&rsquo;s your goal for it? <span className="font-normal text-muted">— when time is short, we protect what matters most</span></p>
          <Segmented<StanceT> label="Goal" variant="cards" value={m.stance} onChange={(v) => onChange({ stance: v })} options={STANCES} />
        </div>
      </div>

      <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        {onApplyRemaining && !isLast ? <button type="button" onClick={onApplyRemaining} className="min-h-11 text-[13px] font-semibold text-accent hover:underline">Apply these answers to all remaining modules</button> : <span />}
        <p className="numeric rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3.5 py-1 text-[13px] font-semibold text-[var(--brand-ink,#082A1C)]" aria-live="polite">≈ {Math.round(est.need)} h of study{est.lowConfidence ? " (rough estimate)" : ""}</p>
      </footer>
      </div>
    </section>
  );
}
