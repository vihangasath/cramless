"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { explainReason, STANCE_LABEL, TECHNIQUE_TIP } from "@/engine";
import { daysBetween } from "@/engine/time";
import type { Block, Module } from "@/schemas";
import { Sheet } from "@/components/ui/sheet";
import { buttonVariants } from "@/components/ui/button";
import { CheckInControl } from "@/components/check-in";
import { SESSION_LABEL, SessionIcon, moduleVar } from "@/components/session";
import { useApp } from "@/store";
import { cn } from "@/lib/utils";

const GOAL: Record<Block["type"], string> = {
  learn: "Understand new material well enough to explain it simply.",
  practice: "Solve questions under light time pressure and learn from mistakes.",
  review: "Recall what you studied before, then check what slipped.",
  mock: "Sit a timed paper like the real exam.",
  "final-revision": "Revisit weak spots and key formulas, then rest.",
  buffer: "Catch up on anything that overran, or rest.",
};

export function BlockSheet({ block, module, onClose }: { block: Block | null; module?: Module | null; onClose: () => void }) {
  const exams = useApp((s) => s.exams);
  if (!block) return <Sheet open={false} onClose={onClose} title="Session">{null}</Sheet>;
  const exam = exams.find((e) => e.moduleId === block.moduleId);
  const daysToExam = exam ? daysBetween(block.start.slice(0, 10), exam.start.slice(0, 10)) : undefined;
  return (
    <Sheet open onClose={onClose} title={block.title}>
      <div className="space-y-5">
        <div className="sblock block px-3 py-2" style={{ ["--m" as string]: moduleVar(module) }} data-type={block.type}>
          <p className="flex items-center gap-2 text-[13px] font-semibold"><SessionIcon type={block.type} />{SESSION_LABEL[block.type]}{module ? ` · ${module.code} ${module.name}` : ""}</p>
          <p className="numeric text-[13px] text-muted">{block.start.slice(0, 10)} · {block.start.slice(11, 16)}–{block.end.slice(11, 16)}</p>
        </div>
        <section><h3 className="font-display text-base font-semibold">Goal</h3><p className="text-muted">{GOAL[block.type]}</p></section>
        <section><h3 className="font-display text-base font-semibold">Technique</h3><p className="text-muted">{TECHNIQUE_TIP[block.type]}</p></section>
        {block.reasons.length > 0 && (
          <section>
            <h3 className="font-display text-base font-semibold">Why this?</h3>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              {block.reasons.map((r) => <li key={r}>{explainReason(r, { moduleName: module?.name, daysToExam, credits: module?.credits, stanceLabel: module ? STANCE_LABEL[module.stance] : undefined })}</li>)}
            </ul>
          </section>
        )}
        {block.type !== "buffer" && (
          <section className="space-y-3">
            <Link href={`/app/focus/${encodeURIComponent(block.id)}`} className={cn(buttonVariants({ size: "lg" }), "w-full")}><Play size={18} />Start session</Link>
            <CheckInControl block={block} />
          </section>
        )}
      </div>
    </Sheet>
  );
}
