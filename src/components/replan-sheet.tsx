"use client";

import { ArrowRight } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useApp } from "@/store";

const day = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const HEALTH = { comfortable: "Comfortable", tight: "Tight", "over-capacity": "More to do than time" } as const;

/** The diff of a replan: confirm before anything changes (docs/09 wireframe). */
export function ReplanSheet() {
  const pending = useApp((s) => s.pending);
  const modules = useApp((s) => s.modules);
  const apply = useApp((s) => s.applyPending);
  const discard = useApp((s) => s.discardPending);
  const code = (id: string | null) => modules.find((m) => m.id === id)?.code ?? "Flex";
  const d = pending?.diff;
  return (
    <Sheet open={!!pending} onClose={discard} title="Your plan, updated">
      {pending && d && (
        <div className="space-y-4">
          <p className="numeric font-semibold">{d.moved.length} moved · {d.added.length} added · {d.removed.length} removed</p>
          <p className="text-[13px] text-muted">Health: {HEALTH[d.healthBefore]} {d.healthBefore !== d.healthAfter && <><ArrowRight size={12} className="inline" /> {HEALTH[d.healthAfter]}</>}</p>
          <ul className="space-y-1.5 text-[13px]">
            {d.moved.slice(0, 8).map((m) => <li key={m.after.id}>• {m.before.type} · {code(m.before.moduleId)} moved {day(m.before.start)} {m.before.start.slice(11, 16)} → {day(m.after.start)} {m.after.start.slice(11, 16)}</li>)}
            {d.added.slice(0, 6).map((b) => <li key={b.id}>• {b.type} · {code(b.moduleId)} added {day(b.start)} {b.start.slice(11, 16)}</li>)}
            {d.removed.slice(0, 4).map((b) => <li key={b.id} className="text-muted">• {b.type} · {code(b.moduleId)} removed ({day(b.start)})</li>)}
            {d.triageChanged.map((t) => <li key={t.moduleId}>• {code(t.moduleId)} now {t.toHours} h (was {t.fromHours} h)</li>)}
            {d.moved.length + d.added.length + d.removed.length + d.triageChanged.length === 0 && <li className="text-muted">Nothing needs to change. Your plan already fits.</li>}
          </ul>
          <div className="flex gap-2 pt-2"><Button variant="secondary" onClick={discard}>Keep old plan</Button><Button onClick={apply}>Apply</Button></div>
        </div>
      )}
    </Sheet>
  );
}
