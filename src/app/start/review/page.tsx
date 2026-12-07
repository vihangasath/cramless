"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { OnboardingShell } from "@/components/onboarding/shell";
import { ExamEditor } from "@/components/onboarding/exam-editor";
import { Button } from "@/components/ui/button";
import { todayIn } from "@/engine/time";
import { findClashes, flagRow, isOldProgramme, selectForProgramme, swapDayMonth } from "@/lib/exams";
import { useApp } from "@/store";
import { cn } from "@/lib/utils";

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export default function ReviewPage() {
  const router = useRouter();
  const hydrated = useApp((s) => s.hydrated);
  const tz = useApp((s) => s.profile.timezone);
  const { rows, programme, programmes, ambiguity, warnings } = useApp((s) => s.draft);
  const setDraftRows = useApp((s) => s.setDraftRows);
  const initModules = useApp((s) => s.initModulesFromDraft);
  const today = todayIn(tz);

  const selected = rows.filter((r) => r.selected);
  const clashes = useMemo(() => findClashes(rows), [rows]);
  const problems = selected.filter((r) => flagRow(r, today).some((f) => !f.startsWith("We weren't sure") && !f.includes("far from") && !f.includes("Sunday") && !f.includes("1–4 hours")));
  const unsure = selected.filter((r) => r.confidence < 0.8);
  const dates = selected.map((r) => r.date).filter(Boolean).sort() as string[];

  if (hydrated && rows.length === 0) {
    return <OnboardingShell step={2}><p className="text-muted">No exams yet.</p><Link href="/start" className="font-semibold text-accent">Add your exams</Link></OnboardingShell>;
  }

  const pickProgramme = (p: string | null) => setDraftRows(p ? selectForProgramme(rows, p) : rows.map((r) => ({ ...r, selected: true, elective: false })), { programme: p });
  const canContinue = selected.length > 0 && clashes.length === 0 && problems.length === 0;

  return (
    <OnboardingShell
      step={2}
      wide
      eyebrow="Step 2 · Confirm extracted rows"
      title="Check your exams"
      subtitle="Tick the modules you’re taking. Fix anything that looks off — tap any field to edit."
      footer={
        <>
          <p className="text-[13px] font-medium text-muted numeric">{selected.length} module{selected.length === 1 ? "" : "s"}{dates.length ? ` · first exam ${fmt(dates[0])} · last ${fmt(dates[dates.length - 1])}` : ""}</p>
          <div className="flex gap-2"><Link href="/start" className="inline-flex h-11 items-center rounded-[12px] px-4 text-[13px] font-semibold text-muted hover:bg-surface hover:text-text">Back</Link>
            <Button disabled={!canContinue} onClick={() => { initModules(); router.push("/start/modules"); }}>Continue</Button></div>
        </>
      }
    >
      {programmes.length > 1 && (
        <section className="rounded-[16px] border border-border bg-surface p-5" aria-labelledby="prog">
          <h2 id="prog" className="mb-3 font-display text-lg font-semibold tracking-[-0.02em]">Which programme are you in?</h2>
          <div role="radiogroup" aria-label="Programme" className="flex flex-wrap gap-2">
            {programmes.map((p) => (
              <button key={p} role="radio" aria-checked={programme === p} onClick={() => pickProgramme(p)} className={cn("min-h-11 rounded-full border px-4 text-[13px] font-semibold transition-colors", programme === p ? "border-primary bg-primary text-on-primary" : "border-border bg-bg hover:bg-surface-2")}>
                {p}{isOldProgramme(p) ? " · older syllabus" : ""}
              </button>
            ))}
            <button role="radio" aria-checked={programme === null && selected.length === rows.length} onClick={() => pickProgramme(null)} className="min-h-11 rounded-full border border-dashed border-border bg-bg px-4 text-[13px] font-semibold hover:bg-surface-2">Mine isn&rsquo;t listed — show all</button>
          </div>
        </section>
      )}

      <div className="mt-6 space-y-3">
        {ambiguity && (
          <div role="alert" className="rounded-lg border border-warning bg-surface p-3 text-[13px]">
            <p className="font-semibold">Is {ambiguity} the {fmt(`${ambiguity.slice(6)}-${ambiguity.slice(3, 5)}-${ambiguity.slice(0, 2)}`)}?</p>
            <p className="text-muted">The timetable doesn&rsquo;t say which order it uses, and every date could be read both ways.</p>
            <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => setDraftRows(rows, { ambiguity: null })}>Yes, day first</Button><Button size="sm" variant="secondary" onClick={() => setDraftRows(swapDayMonth(rows), { ambiguity: null })}>No, month first</Button></div>
          </div>
        )}
        {clashes.length > 0 && (
          <div role="alert" className="rounded-lg border border-danger bg-surface p-3 text-[13px]">
            <p className="flex items-center gap-2 font-semibold"><TriangleAlert size={16} />Two of your exams overlap</p>
            {clashes.map(([a, b]) => <p key={a.id + b.id} className="text-muted">{a.code} and {b.code} on {a.date && fmt(a.date)} — untick one, or fix a time below.</p>)}
          </div>
        )}
        {unsure.length > 0 && <p className="rounded-lg bg-surface-2 p-3 text-[13px] text-muted">{unsure.length} row{unsure.length === 1 ? "" : "s"} marked amber — we weren&rsquo;t sure about {unsure.length === 1 ? "it" : "them"}. Check, then edit anything wrong.</p>}
        {warnings.map((w) => <p key={w} className="rounded-lg bg-surface-2 p-3 text-[13px] text-muted">{w}</p>)}
        {problems.length > 0 && <p className="text-[13px] text-warning">Fill in the missing details on the highlighted rows to continue.</p>}
      </div>

      <div className="mt-4"><ExamEditor rows={rows} onChange={(r) => setDraftRows(r)} today={today} showSelect /></div>
    </OnboardingShell>
  );
}
