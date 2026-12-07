"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { hhmmToMin } from "@/engine/time";
import type { BlockStyleT, ChronotypeT, Commitment, Profile } from "@/schemas";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-4 rounded-[16px] border border-border bg-surface p-5 sm:p-6"><h2 className="font-display text-xl font-semibold tracking-[-0.02em]">{title}</h2>{children}</section>;
}

function DayPreview({ p }: { p: Profile }) {
  const pct = (m: number) => `${(m / 1440) * 100}%`;
  const seg = (s: number, e: number, cls: string, label: string) => <div key={label + s} title={label} className={cn("absolute inset-y-0", cls)} style={{ left: pct(s), width: pct(Math.max(0, e - s)) }} />;
  const wake = hhmmToMin(p.wakeTime), sleep = hhmmToMin(p.sleepTime);
  return (
    <div>
      <div className="relative h-5 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`A typical day: sleep until ${p.wakeTime}, study window ${p.wakeTime} to ${p.sleepTime}, meals at ${p.mealTimes.map((m) => m.start).join(" and ")}`}>
        {seg(0, wake, "bg-border", "Sleep")}
        {seg(wake + 30, sleep - 45, "bg-primary opacity-60", "Study window")}
        {p.mealTimes.map((m) => seg(hhmmToMin(m.start), hhmmToMin(m.start) + m.minutes, "bg-warning", "Meal"))}
        {p.commitments.filter((c) => !c.date).map((c) => seg(hhmmToMin(c.start), hhmmToMin(c.end), "bg-accent", c.label))}
        {seg(sleep, 1440, "bg-border", "Sleep")}
      </div>
      <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted"><span>Sleep</span><span><span className="text-primary">■</span> Study window</span><span><span className="text-warning">■</span> Meals</span><span><span className="text-accent">■</span> Fixed commitments</span></p>
    </div>
  );
}

function ChronoQuiz({ onResult }: { onResult: (c: ChronotypeT) => void }) {
  const qs = ["If you had no obligations, when would you wake up?", "When do you feel sharpest?", "When is studying hardest for you?"];
  const opts = [["Early (before 7)", "Around 8", "Late morning or later"], ["Morning", "Afternoon", "Evening / night"], ["Early morning", "Mid-afternoon", "Late at night"]];
  const [a, setA] = useState<(number | null)[]>([null, null, null]);
  const done = a.every((x) => x !== null);
  return (
    <details className="rounded-md bg-surface-2 p-3">
      <summary className="min-h-11 cursor-pointer py-2 text-[13px] font-semibold">Not sure? Take the 3-question quiz</summary>
      <div className="space-y-3 pt-2">
        {qs.map((q, qi) => (
          <fieldset key={q}><legend className="text-[13px] font-semibold">{q}</legend>
            <Segmented label={q} value={a[qi] ?? -1} onChange={(v) => setA(a.map((x, i) => (i === qi ? v : x)))} options={opts[qi].map((o, oi) => ({ value: oi, label: o }))} /></fieldset>
        ))}
        <Button size="sm" disabled={!done} onClick={() => { const s = (a[0] as number) + (a[1] as number) - (a[2] as number); onResult(s <= 0 ? "morning" : s >= 2 ? "evening" : "neutral"); }}>Use my result</Button>
      </div>
    </details>
  );
}

export function TimeForm({ profile: p, onChange }: { profile: Profile; onChange: (patch: Partial<Profile>) => void }) {
  const addCommitment = () => onChange({ commitments: [...p.commitments, { id: `c${Date.now()}`, label: "Lectures", weekdays: [1, 2, 3, 4, 5], start: "09:00", end: "11:00" }] });
  const upd = (id: string, patch: Partial<Commitment>) => onChange({ commitments: p.commitments.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  const meal = (i: number, patch: Partial<{ start: string; minutes: number }>) => onChange({ mealTimes: p.mealTimes.map((m, k) => (k === i ? { ...m, ...patch } : m)) });
  return (
    <div className="space-y-5">
      <DayPreview p={p} />
      <Group title="Start & day shape">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="When do you want to start?"><input type="date" className={inputClass} value={p.planStart} onChange={(e) => onChange({ planStart: e.target.value })} /></Field>
          <Field label="Wake up"><input type="time" className={inputClass} value={p.wakeTime} onChange={(e) => onChange({ wakeTime: e.target.value })} /></Field>
          <Field label="Sleep" hint="We always protect at least 7 hours."><input type="time" className={inputClass} value={p.sleepTime} onChange={(e) => onChange({ sleepTime: e.target.value })} /></Field>
        </div>
      </Group>
      <Group title="Energy">
        <p className="text-[13px] font-semibold">When do you focus best?</p>
        <Segmented<ChronotypeT> label="Chronotype" value={p.chronotype} onChange={(v) => onChange({ chronotype: v })} options={[{ value: "morning", label: "Morning" }, { value: "neutral", label: "Afternoon / neutral" }, { value: "evening", label: "Night" }]} />
        <ChronoQuiz onResult={(c) => onChange({ chronotype: c })} />
      </Group>
      <Group title="Hours">
        <div>
          <label className="flex items-baseline justify-between text-[13px] font-semibold">On normal days, how many hours can you really study?<span className="numeric text-muted">{p.normalMaxHours} h</span></label>
          <input type="range" min={2} max={10} step={0.5} value={p.normalMaxHours} onChange={(e) => onChange({ normalMaxHours: Number(e.target.value), crunchMaxHours: Math.max(p.crunchMaxHours, Number(e.target.value)) })} aria-valuetext={`${p.normalMaxHours} hours`} />
        </div>
        <div>
          <label className="flex items-baseline justify-between text-[13px] font-semibold">In the last week before exams?<span className="numeric text-muted">{p.crunchMaxHours} h</span></label>
          <input type="range" min={4} max={12} step={0.5} value={p.crunchMaxHours} onChange={(e) => onChange({ crunchMaxHours: Math.max(Number(e.target.value), p.normalMaxHours) })} aria-valuetext={`${p.crunchMaxHours} hours`} />
          <p className="text-xs text-muted">Most students study most of the day near exams — we&rsquo;ll still protect breaks and sleep.</p>
        </div>
        <div><p className="mb-1.5 text-[13px] font-semibold">Session style</p>
          <Segmented<BlockStyleT> label="Session style" variant="cards" value={p.blockStyle} onChange={(v) => onChange({ blockStyle: v })} options={[{ value: "pomodoro-25-5", label: "25 / 5 Pomodoro", hint: "Short bursts" }, { value: "deep-50-10", label: "50 / 10", hint: "A good default" }, { value: "ultradian-90-20", label: "90 / 20 deep work", hint: "Long focus" }]} /></div>
      </Group>
      <Group title="Meals">
        {p.mealTimes.map((m, i) => (
          <div key={i} className="grid gap-3 sm:grid-cols-2"><Field label={i === 0 ? "Lunch" : i === 1 ? "Dinner" : `Meal ${i + 1}`}><input type="time" className={inputClass} value={m.start} onChange={(e) => meal(i, { start: e.target.value })} /></Field>
            <Field label="Minutes"><input type="number" min={15} max={120} step={5} className={inputClass} value={m.minutes} onChange={(e) => meal(i, { minutes: Number(e.target.value) })} /></Field></div>
        ))}
      </Group>
      <Group title="Fixed commitments">
        <p className="text-[13px] text-muted">Lectures, a job, tuition, prayer, gym, travel — we&rsquo;ll plan around them.</p>
        {p.commitments.map((c) => (
          <div key={c.id} className="space-y-3 rounded-lg border border-border p-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_8rem_8rem_auto] sm:items-end">
              <Field label="What"><input className={inputClass} value={c.label} onChange={(e) => upd(c.id, { label: e.target.value })} /></Field>
              <Field label="From"><input type="time" className={inputClass} value={c.start} onChange={(e) => upd(c.id, { start: e.target.value })} /></Field>
              <Field label="To"><input type="time" className={inputClass} value={c.end} onChange={(e) => upd(c.id, { end: e.target.value })} /></Field>
              <Button variant="ghost" aria-label={`Remove ${c.label}`} onClick={() => onChange({ commitments: p.commitments.filter((x) => x.id !== c.id) })} className="size-11 px-0"><Trash2 size={16} /></Button>
            </div>
            <div role="group" aria-label="Repeats on" className="flex flex-wrap gap-1.5">
              {DAYS.map((d, i) => { const on = c.weekdays?.includes(i); return <button key={d} type="button" aria-pressed={!!on} onClick={() => upd(c.id, { weekdays: on ? c.weekdays!.filter((x) => x !== i) : [...(c.weekdays ?? []), i], date: undefined })} className={cn("min-h-11 min-w-11 rounded-md border px-2 text-[13px] font-semibold", on ? "border-primary bg-primary text-on-primary" : "border-border bg-surface")}>{d}</button>; })}
            </div>
          </div>
        ))}
        <Button variant="secondary" onClick={addCommitment}><Plus size={16} />Add a commitment</Button>
      </Group>
      <Group title="Rest">
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-[var(--primary)]" checked={p.weeklyRestHalfDay} onChange={(e) => onChange({ weeklyRestHalfDay: e.target.checked })} /><span className="text-[13px] font-semibold">Take a half day off each week until exams start</span></label>
        {p.weeklyRestHalfDay && <Segmented label="Rest day" value={p.restWeekday ?? 0} onChange={(v) => onChange({ restWeekday: v })} options={DAYS.map((d, i) => ({ value: i, label: d }))} />}
      </Group>
    </div>
  );
}
