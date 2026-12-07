import { cn } from "@/lib/utils";

export const inputClass = "h-11 w-full rounded-[12px] border border-border bg-bg px-3.5 text-[15px] text-text placeholder:text-muted";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-[13px] font-semibold">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}
