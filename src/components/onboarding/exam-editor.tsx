"use client";

import { Plus, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { blankRow, flagRow, type DraftRow } from "@/lib/exams";
import { cn } from "@/lib/utils";

/** Editable exam table. Low-confidence / problem rows get an amber outline with the reason. */
export function ExamEditor({ rows, onChange, today, showSelect }: { rows: DraftRow[]; onChange: (rows: DraftRow[]) => void; today: string; showSelect?: boolean }) {
  const patch = (id: string, p: Partial<DraftRow>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...p, confidence: p.confidence ?? Math.max(r.confidence, 0.95) } : r)));
  const sorted = [...rows].sort((a, b) => (a.date ?? "9").localeCompare(b.date ?? "9") || (a.start ?? "").localeCompare(b.start ?? ""));
  return (
    <div className="space-y-3">
      {sorted.length === 0 && <p className="rounded-lg border border-dashed border-border p-6 text-center text-muted">No exams yet. Add one below.</p>}
      {sorted.map((r) => {
        const flags = r.selected || !showSelect ? flagRow(r, today) : [];
        return (
          <div key={r.id} className={cn("rounded-[16px] border bg-surface p-3.5", flags.length ? "border-warning" : "border-border", showSelect && !r.selected && "opacity-70")}>
            <div className="grid gap-2 sm:grid-cols-[auto_8rem_1fr_9rem_6rem_6rem_auto] sm:items-center">
              {showSelect && (
                <label className="flex min-h-11 items-center gap-2 sm:justify-center">
                  <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={r.selected} onChange={(e) => patch(r.id, { selected: e.target.checked })} aria-label={`Include ${r.code || "this module"}`} />
                  <span className="text-[13px] sm:sr-only">Include</span>
                </label>
              )}
              <input className={inputClass} aria-label="Module code" placeholder="CS201" value={r.code} onChange={(e) => patch(r.id, { code: e.target.value.toUpperCase() })} />
              <input className={inputClass} aria-label="Module name" placeholder="Module name" value={r.name} onChange={(e) => patch(r.id, { name: e.target.value })} />
              <input className={cn(inputClass, "numeric")} type="date" aria-label="Exam date" value={r.date ?? ""} onChange={(e) => patch(r.id, { date: e.target.value || null })} />
              <input className={cn(inputClass, "numeric")} type="time" aria-label="Start time" value={r.start ?? ""} onChange={(e) => patch(r.id, { start: e.target.value || null })} />
              <input className={cn(inputClass, "numeric")} type="time" aria-label="End time" value={r.end ?? ""} onChange={(e) => patch(r.id, { end: e.target.value || null })} />
              <Button variant="ghost" size="sm" aria-label={`Remove ${r.code || "row"}`} onClick={() => onChange(rows.filter((x) => x.id !== r.id))} className="size-11 px-0"><Trash2 size={16} /></Button>
            </div>
            {(r.elective || flags.length > 0) && (
              <div className="mt-2 space-y-1 text-xs">
                {r.elective && <p className="text-muted">Looks like an elective — tick it if you take it.</p>}
                {flags.map((f) => <p key={f} className="flex items-center gap-1.5 text-warning"><TriangleAlert size={14} aria-hidden />{f}</p>)}
              </div>
            )}
          </div>
        );
      })}
      <Button variant="secondary" onClick={() => onChange([...rows, blankRow()])}><Plus size={16} />Add an exam</Button>
    </div>
  );
}
