"use client";

import { cn } from "@/lib/utils";

export interface Option<T extends string | number> { value: T; label: React.ReactNode; hint?: string; icon?: React.ReactNode }

/** Radio-group semantics. `cards` variant shows the hint under the label. */
export function Segmented<T extends string | number>({ label, value, onChange, options, variant = "pills", className }: { label: string; value: T; onChange: (v: T) => void; options: Option<T>[]; variant?: "pills" | "cards" | "tiles"; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn(variant === "pills" ? "flex flex-wrap gap-1.5" : variant === "tiles" ? "grid grid-cols-3 gap-2" : "grid gap-2 sm:grid-cols-2", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={String(o.value)} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={cn(
              "text-left transition-colors duration-[var(--dur-fast)]",
              variant === "pills" ? "min-h-11 min-w-11 rounded-full border px-4 text-[13px] font-semibold" : "flex min-h-11 flex-col gap-1 rounded-[12px] border p-3.5",
              variant === "tiles" && "items-center text-center",
              on ? "border-primary bg-primary text-on-primary" : "border-border bg-surface hover:bg-surface-2",
            )}>
            {o.icon && <span aria-hidden>{o.icon}</span>}
            <span className={cn("font-semibold", variant !== "pills" && "text-[13px]")}>{o.label}</span>
            {o.hint && variant === "cards" && <span className={cn("text-xs", on ? "opacity-90" : "text-muted")}>{o.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}
