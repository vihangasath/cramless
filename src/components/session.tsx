import { BookOpen, Coffee, Flag, GraduationCap, PencilLine, RotateCcw, Timer } from "lucide-react";
import type { Block, Module, SessionTypeT } from "@/schemas";
import { cn } from "@/lib/utils";

export const SESSION_LABEL: Record<SessionTypeT, string> = { learn: "Learn", practice: "Practice", review: "Review", mock: "Mock", "final-revision": "Final revision", buffer: "Flex time" };
const ICONS = { learn: BookOpen, practice: PencilLine, review: RotateCcw, mock: Timer, "final-revision": Flag, buffer: Coffee } as const;

export function SessionIcon({ type, size = 16, className }: { type: SessionTypeT | "exam"; size?: number; className?: string }) {
  const Icon = type === "exam" ? GraduationCap : ICONS[type];
  return <Icon size={size} strokeWidth={1.75} aria-hidden className={className} />;
}

export const moduleVar = (m?: Pick<Module, "colorIndex"> | null) => (m ? `var(--module-${m.colorIndex})` : "var(--text-muted)");

export function statusLabel(s: Block["status"]) {
  return s === "done" ? "done" : s === "partial" ? "partly done" : s === "skipped" ? "skipped" : "planned";
}

/** "Learn, Automata Theory, 09:00 to 10:30, planned" (docs/08 §3). */
export const blockAriaLabel = (b: Block, m?: Module | null) => `${SESSION_LABEL[b.type]}, ${m?.name ?? "Flex time"}, ${b.start.slice(11, 16)} to ${b.end.slice(11, 16)}, ${statusLabel(b.status)}`;

export function BlockCard({ block, module, onClick, compact, className, selected }: { block: Block; module?: Module | null; onClick?: () => void; compact?: boolean; className?: string; selected?: boolean }) {
  const style = { ["--m" as string]: moduleVar(module) } as React.CSSProperties;
  const mins = Math.round((new Date(block.end).getTime() - new Date(block.start).getTime()) / 60000);
  const inner = (
    <>
      <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold">
        <SessionIcon type={block.type} />
        <span className="truncate">{module ? module.code : "Flex"}</span>
        {block.status !== "planned" && <span className="rounded-full bg-surface px-1.5 text-[11px] font-semibold">{statusLabel(block.status)}</span>}
      </span>
      {!compact && <span className="mt-0.5 block truncate text-[13px]">{block.title}</span>}
      <span className="numeric mt-0.5 block text-xs text-muted">{block.start.slice(11, 16)}–{block.end.slice(11, 16)} · {mins} min</span>
    </>
  );
  const cls = cn("sblock block w-full min-w-0 max-w-full overflow-hidden px-3 py-2 text-left", selected && "ring-2 ring-ring", className);
  return onClick ? (
    <button type="button" className={cn(cls, "min-h-11")} style={style} data-type={block.type} data-status={block.status} onClick={onClick} aria-label={blockAriaLabel(block, module)}>{inner}</button>
  ) : (
    <div className={cls} style={style} data-type={block.type} data-status={block.status} aria-label={blockAriaLabel(block, module)}>{inner}</div>
  );
}
