"use client";

import { BookText, Brain, Code2, Shapes, Sigma, Wrench } from "lucide-react";
import { estimateWorkload } from "@/engine";
import type { Exam, Module, ModuleTypeT } from "@/schemas";
import { Segmented } from "@/components/ui/segmented";
import { COVERAGE_ANCHORS, DIFFICULTY_ANCHORS, Slider010 } from "@/components/ui/slider";
import { NumberStepper } from "@/components/ui/stepper";
import { moduleVar } from "@/components/session";
import { daysBetween, localParts, todayIn } from "@/engine/time";

const TYPES: Array<{ value: ModuleTypeT; label: string; icon: React.ReactNode }> = [
  { value: "theory", label: "Theory", icon: <BookText size={20} /> },
  { value: "math", label: "Maths / problems", icon: <Sigma size={20} /> },
  { value: "programming", label: "Programming", icon: <Code2 size={20} /> },
  { value: "mixed", label: "Mixed", icon: <Shapes size={20} /> },
  { value: "memorization", label: "Memorise lots", icon: <Brain size={20} /> },
  { value: "practical", label: "Practical / case studies", icon: <Wrench size={20} /> },
];

export function ModuleCard({
  module: m,
  exam,
  tz,
  onChange,
  onApplyRemaining,
  isLast,
}: {
  module: Module;
  exam?: Exam;
  tz: string;
  onChange: (p: Partial<Module>) => void;
  onApplyRemaining?: () => void;
  isLast: boolean;
}) {
  const examHours = exam ? (new Date(exam.end).getTime() - new Date(exam.start).getTime()) / 3600000 : 3;
  const est = estimateWorkload(m, examHours);
  const inDays = exam ? daysBetween(todayIn(tz), localParts(exam.start, tz).date) : null;
  const setSize = (p: Partial<Module["size"]>) =>
    onChange({ size: { ...m.size, lectureCount: undefined, pageCount: undefined, hoursOverride: undefined, ...p } });
  const credits = [1, 2, 3, 4];

  return (
    <section className="overflow-hidden rounded-[16px] border border-border bg-surface" aria-label={`${m.code} ${m.name}`}>
      <div className="h-3 w-full" style={{ background: moduleVar(m) }} aria-hidden />
      <div className="p-4 sm:p-6">
        <header className="flex items-start gap-3">
          <span className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: moduleVar(m) }} aria-hidden />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold leading-7 tracking-[-0.02em]">
              {m.code} <span className="font-medium text-muted">{m.name}</span>
            </h2>
          </div>
          {inDays !== null && (
            <span className="numeric shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-on-primary">
              in {inDays} d
            </span>
          )}
        </header>

        <div className="mt-5 space-y-5">
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">Credits</p>
            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                label="Credits"
                value={m.credits}
                onChange={(v) => onChange({ credits: v })}
                options={[...credits.map((c) => ({ value: c, label: String(c) })), { value: 0, label: "Non-GPA" }]}
              />
              <NumberStepper label="Credits (other)" value={m.credits} onChange={(v) => onChange({ credits: v })} min={0} max={20} />
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[13px] font-semibold">Module type</p>
            <Segmented
              label="Module type"
              variant="tiles"
              value={m.type}
              onChange={(v) => onChange({ type: v })}
              options={TYPES.map((t) => ({ value: t.value, label: t.label, icon: t.icon }))}
            />
          </div>

          <div>
            <p className="mb-2 text-[13px] font-semibold">How big is it?</p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              <label className="space-y-1 text-[13px] font-semibold">
                <span className="block">Lecture slides</span>
                <NumberStepper
                  label="Lecture slides"
                  value={m.size.slideCount ?? 0}
                  onChange={(v) => setSize({ slideCount: v || undefined })}
                  max={5000}
                  step={10}
                />
              </label>
              <label className="space-y-1 text-[13px] font-semibold">
                <span className="block">Past papers available</span>
                <NumberStepper
                  label="Past papers"
                  value={m.size.pastPapersAvailable ?? 0}
                  onChange={(v) => setSize({ pastPapersAvailable: v })}
                  max={10}
                />
              </label>
            </div>
          </div>

          <Slider010 label="Covered so far" value={m.coverage} onChange={(v) => onChange({ coverage: v })} anchors={COVERAGE_ANCHORS} />
          <Slider010 label="Difficulty" value={m.difficulty} onChange={(v) => onChange({ difficulty: v })} anchors={DIFFICULTY_ANCHORS} />
        </div>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {onApplyRemaining && !isLast ? (
            <button type="button" onClick={onApplyRemaining} className="min-h-11 text-[13px] font-semibold text-accent hover:underline">
              Apply to remaining modules
            </button>
          ) : (
            <span />
          )}
          <p className="numeric rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3.5 py-1 text-[13px] font-semibold text-[var(--brand-ink,#082A1C)]" aria-live="polite">
            ≈ {Math.round(est.need)} h of study{est.lowConfidence ? " (rough estimate)" : ""}
          </p>
        </footer>
      </div>
    </section>
  );
}
