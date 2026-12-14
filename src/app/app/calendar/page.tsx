"use client";

import { CalendarPlus, ChevronLeft, ChevronRight, FileDown } from "lucide-react";
import { useMemo, useState } from "react";
import { BlockSheet } from "@/components/block-sheet";
import { BlockCard } from "@/components/session";
import { SmoothView } from "@/components/smooth-view";
import { Segmented } from "@/components/ui/segmented";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { site } from "@/config/site";
import { addDays, localParts } from "@/engine/time";
import { downloadPlanIcs } from "@/lib/ics";
import { downloadTaskListPdf } from "@/lib/task-list-pdf";
import { useCtx } from "@/lib/use-ctx";
import { useApp } from "@/store";
import { allBlocks, blockDate, hhmm, todayOf } from "@/store/selectors";
import { cn } from "@/lib/utils";
import type { Block } from "@/schemas";

type View = "day" | "week" | "agenda";
const label = (d: string, o: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const mondayOf = (d: string) => { const wd = (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7; return addDays(d, -wd); };

export default function CalendarPage() {
  const c = useCtx(60_000);
  const toast = useToast();
  const modules = useApp((s) => s.modules);
  const [view, setView] = useState<View>("week");
  const [cursor, setCursor] = useState<string | null>(null);
  const [open, setOpen] = useState<Block | null>(null);
  const blocks = useMemo(() => allBlocks(c?.plan ?? null).sort((a, b) => a.start.localeCompare(b.start)), [c?.plan]);
  if (!c) return <p className="text-muted" role="status">Loading…</p>;
  const today = todayOf(c);
  const cur = cursor ?? today;
  const mod = (id: string | null) => modules.find((m) => m.id === id) ?? null;
  const examsOn = (d: string) => c.exams.filter((e) => localParts(e.start, c.tz).date === d);
  const step = view === "week" ? 7 : 1;
  const days = view === "week" ? Array.from({ length: 7 }, (_, i) => addDays(mondayOf(cur), i)) : [cur];
  // a session after midnight (late bedtime) is listed under the evening it belongs to
  const dayOf = (b: Block) => blockDate(c.plan, b);
  const agenda = blocks.filter((b) => dayOf(b) >= today).reduce<Record<string, Block[]>>((acc, b) => { (acc[dayOf(b)] ??= []).push(b); return acc; }, {});

  const dayColumn = (d: string) => (
    <section
      key={d}
      aria-label={label(d)}
      className={cn(
        "min-w-0 space-y-2.5 rounded-[16px] border p-3",
        d === today ? "border-[var(--brand-ink,#082A1C)] bg-surface" : "border-border bg-bg",
      )}
    >
      <div className="flex items-center justify-between gap-1.5">
        <h3 className={cn("whitespace-nowrap text-[12px] font-semibold", d === today ? "text-text" : "text-muted")}>{label(d)}</h3>
        {d === today && (
          <span className="shrink-0 rounded-full bg-[var(--brand-lime,#CDFF8C)] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand-ink,#082A1C)]">
            Today
          </span>
        )}
      </div>
      {examsOn(d).map((e) => (
        <div key={e.id} className="rounded-[12px] bg-[var(--brand-ink,#082A1C)] px-3 py-2 text-[13px] font-semibold text-white">
          <span className="text-[var(--brand-lime,#CDFF8C)]">Exam</span> · {mod(e.moduleId)?.code} {hhmm(e.start)}–{hhmm(e.end)}
        </div>
      ))}
      {blocks.filter((b) => dayOf(b) === d).map((b) => <BlockCard key={b.id} block={b} module={mod(b.moduleId)} compact={view === "week"} onClick={() => setOpen(b)} />)}
      {!blocks.some((b) => dayOf(b) === d) && !examsOn(d).length && <p className="text-[13px] text-muted">Free</p>}
    </section>
  );

  return (
    <div className="space-y-5">
      {/* Light #f4f7f9 hero band matching LegacyBridge .cs-hero */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-surface p-5 sm:p-7">
        <div>
          <span className="inline-flex rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-0.5 text-[12px] font-semibold text-[var(--brand-ink,#082A1C)]">
            Schedule view
          </span>
          <h1 className="mt-2 font-display text-2xl font-medium tracking-[-0.03em] sm:text-3xl">Calendar</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {c.plan && (
            <>
              <Button
                variant="secondary"
                size="sm"
                className="min-h-10 sm:min-h-9"
                onClick={() => {
                  if (!c.plan) return;
                  downloadPlanIcs(c.plan, modules, c.exams, site.name);
                  toast({ message: "Downloaded study-plan.ics — open to import into Calendar" });
                }}
              >
                <CalendarPlus size={15} />
                Import to calendar
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="min-h-10 sm:min-h-9"
                onClick={() => {
                  if (!c.plan) return;
                  downloadTaskListPdf(c.plan, modules, c.exams, site.name);
                  toast({ message: "Downloaded task-list.pdf" });
                }}
              >
                <FileDown size={15} />
                task-list.pdf
              </Button>
            </>
          )}
          <Segmented<View> label="View" value={view} onChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "agenda", label: "Agenda" }]} />
        </div>
      </header>

      {view !== "agenda" && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" className="min-h-10 sm:min-h-9" aria-label="Previous" onClick={() => setCursor(addDays(cur, -step))}><ChevronLeft size={16} /></Button>
          <Button variant="secondary" size="sm" className="min-h-10 sm:min-h-9" onClick={() => setCursor(null)}>Today</Button>
          <Button variant="secondary" size="sm" className="min-h-10 sm:min-h-9" aria-label="Next" onClick={() => setCursor(addDays(cur, step))}><ChevronRight size={16} /></Button>
          <span className="numeric ml-1 text-[14px] font-medium text-muted sm:ml-2">{view === "week" ? `${label(days[0]!)} – ${label(days[6]!)}` : label(cur, { weekday: "long", day: "numeric", month: "long" })}</span>
        </div>
      )}
      <SmoothView viewKey={view}>
        {view === "week" && <div className="grid grid-cols-1 gap-3 md:grid-cols-7">{days.map(dayColumn)}</div>}
        {view === "day" && <div className="max-w-xl">{dayColumn(cur)}</div>}
        {view === "agenda" && (
          <div className="space-y-5">
            {Object.keys(agenda).length === 0 && <Card className="text-muted">Nothing upcoming.</Card>}
            {Object.entries(agenda).map(([d, bs]) => (
              <section key={d} aria-label={label(d)} className="min-w-0 rounded-[16px] border border-border bg-surface p-4 sm:p-5">
                <h3 className="mb-3 text-[14px] font-semibold">{label(d, { weekday: "long", day: "numeric", month: "long" })}</h3>
                <ul className="space-y-2">{bs.map((b) => <li key={b.id} className="min-w-0"><BlockCard block={b} module={mod(b.moduleId)} onClick={() => setOpen(b)} /></li>)}</ul>
              </section>
            ))}
          </div>
        )}
      </SmoothView>
      <BlockSheet block={open} module={open ? mod(open.moduleId) : null} onClose={() => setOpen(null)} />
    </div>
  );
}
