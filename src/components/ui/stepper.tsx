"use client";

import { Minus, Plus } from "lucide-react";

export function NumberStepper({ label, value, onChange, min = 0, max = 100, step = 1 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" aria-label={`Decrease ${label}`} onClick={() => set(value - step)} disabled={value <= min} className="grid size-11 place-items-center rounded-[12px] border border-border bg-surface transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] disabled:opacity-40"><Minus size={16} /></button>
      <input aria-label={label} inputMode="numeric" value={value} onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, "")); if (!Number.isNaN(n)) set(n); }} className="numeric h-11 w-16 rounded-[12px] border border-border bg-bg text-center font-semibold" />
      <button type="button" aria-label={`Increase ${label}`} onClick={() => set(value + step)} disabled={value >= max} className="grid size-11 place-items-center rounded-[12px] border border-border bg-surface transition-colors hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] disabled:opacity-40"><Plus size={16} /></button>
    </div>
  );
}
