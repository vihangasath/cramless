"use client";

import { Check, SkipForward } from "lucide-react";
import { useState } from "react";
import type { Block } from "@/schemas";
import { Button } from "@/components/ui/button";
import { useApp } from "@/store";
import { cn } from "@/lib/utils";

const FACES = ["😣", "😕", "😐", "🙂", "😄"];
const FACE_LABEL = ["Really hard", "Tough", "OK", "Good", "Great"];

/** Done / Partial / Skip + optional "How did it go?" (docs/10 W3). Optimistic; replan decides later. */
export function CheckInControl({ block, size = "md" }: { block: Block; size?: "sm" | "md" }) {
  const checkIn = useApp((s) => s.checkIn);
  const existing = useApp((s) => s.checkIns.find((c) => c.blockId === block.id));
  const [partial, setPartial] = useState(false);
  const [frac, setFrac] = useState(50);
  const [rate, setRate] = useState(false);
  if (block.type === "buffer") return null;
  const bsize = size === "sm" ? "sm" : "md";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Check in">
        <Button size={bsize} variant={existing?.status === "done" ? "primary" : "secondary"} onClick={() => { checkIn(block.id, "done"); setRate(true); setPartial(false); }}><Check size={16} />Done</Button>
        <Button size={bsize} variant={existing?.status === "partial" ? "primary" : "secondary"} onClick={() => setPartial((p) => !p)} aria-expanded={partial}>Partly</Button>
        <Button size={bsize} variant={existing?.status === "skipped" ? "primary" : "ghost"} onClick={() => { checkIn(block.id, "skipped"); setPartial(false); setRate(false); }}><SkipForward size={16} />Skip</Button>
      </div>
      {partial && (
        <div className="rounded-md bg-surface-2 p-3">
          <label className="flex items-baseline justify-between text-[13px] font-semibold">How much did you get through?<span className="numeric text-muted">{frac}%</span></label>
          <input type="range" min={10} max={90} step={10} value={frac} onChange={(e) => setFrac(Number(e.target.value))} aria-valuetext={`${frac} percent`} />
          <Button size="sm" onClick={() => { checkIn(block.id, "partial", frac / 100); setPartial(false); setRate(true); }}>Save</Button>
        </div>
      )}
      {(rate || (existing && existing.status !== "skipped" && existing.understanding === undefined && false)) && (
        <fieldset>
          <legend className="mb-1 text-[13px] font-semibold">How did it go?</legend>
          <div className="flex gap-1.5">
            {FACES.map((f, i) => (
              <button key={i} type="button" aria-label={FACE_LABEL[i]} title={FACE_LABEL[i]} onClick={() => { const c = useApp.getState().checkIns.find((x) => x.blockId === block.id); if (c) checkIn(block.id, c.status, c.completedFraction, i + 1, c.actualMinutes); setRate(false); }}
                className={cn("grid size-11 place-items-center rounded-md border border-border bg-surface text-xl hover:bg-surface-2")}>{f}</button>
            ))}
            <Button size="sm" variant="ghost" onClick={() => setRate(false)}>Skip</Button>
          </div>
        </fieldset>
      )}
      {existing?.understanding !== undefined && !rate && <p className="text-xs text-muted">You rated this {FACE_LABEL[existing.understanding - 1].toLowerCase()}.</p>}
    </div>
  );
}
