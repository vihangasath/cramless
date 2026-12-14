"use client";

import { Plus, Trash2 } from "lucide-react";
import { sleepMinute, studyWindow } from "@/engine/calendar";
import { hhmmToMin, minToHHmm } from "@/engine/time";
import type { BlockStyleT, Commitment, Profile } from "@/schemas";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-[16px] border border-border bg-surface p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold tracking-[-0.02em]">{title}</h2>
      {children}
    </section>
  );
}

function DayPreview({ p }: { p: Profile }) {
  const pct = (m: number) => `${(m / 1440) * 100}%`;
  const seg = (s: number, e: number, cls: string, label: string) => (
    <div key={label + s} title={label} className={cn("absolute inset-y-0", cls)} style={{ left: pct(s), width: pct(Math.max(0, e - s)) }} />
  );
  // a bedtime after midnight wraps: the study window runs to 24:00 and on into the early morning
  const wake = hhmmToMin(p.wakeTime), sleepAt = sleepMinute(p);
  const win = studyWindow(p);
  const tail = sleepAt - 1440; // > 0: bedtime is after midnight
  const lateNote = tail > 0 ? " (after midnight)" : "";
  return (
    <div>
      <div
        className="relative h-5 overflow-hidden rounded-full bg-surface-2"
        role="img"
        aria-label={`A typical day: awake ${p.wakeTime} to ${p.sleepTime}${lateNote}, sessions planned ${minToHHmm(win.s)} to ${minToHHmm(win.e % 1440)}`}
      >
        {tail > 0 ? seg(tail, wake, "bg-border", "Sleep") : seg(0, wake, "bg-border", "Sleep")}
        {seg(win.s, Math.min(1440, win.e), "bg-primary opacity-60", "Study window")}
        {win.e > 1440 && seg(0, win.e - 1440, "bg-primary opacity-60", "Study window (after midnight)")}
        {p.commitments.filter((c) => !c.date).map((c) => seg(hhmmToMin(c.start), hhmmToMin(c.end), "bg-accent", c.label))}
        {tail <= 0 && seg(sleepAt, 1440, "bg-border", "Sleep")}
      </div>
      <p className="mt-1 text-[13px] text-muted">
        Sessions can run from <span className="numeric font-semibold text-text">{minToHHmm(win.s)}</span> to{" "}
        <span className="numeric font-semibold text-text">{minToHHmm(win.e % 1440)}</span>
        {win.e > 1440 ? " the next morning" : ""}, leaving time to wind down before bed.
      </p>
      <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted">
        <span>Sleep</span>
        <span><span className="text-primary">■</span> Study window</span>
        <span><span className="text-accent">■</span> Fixed commitments</span>
      </p>
    </div>
  );
}

export function TimeForm({ profile: p, onChange }: { profile: Profile; onChange: (patch: Partial<Profile>) => void }) {
  const addCommitment = () =>
    onChange({ commitments: [...p.commitments, { id: `c${Date.now()}`, label: "Lectures", weekdays: [1, 2, 3, 4, 5], start: "09:00", end: "11:00" }] });
  const upd = (id: string, patch: Partial<Commitment>) =>
    onChange({ commitments: p.commitments.map((c) => (c.id === id ? { ...c, ...patch } : c)) });

  return (
    <div className="space-y-5">
      <DayPreview p={p} />
      <Group title="Start & day shape">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="When do you want to start?">
            <input type="date" className={inputClass} value={p.planStart} onChange={(e) => onChange({ planStart: e.target.value })} />
          </Field>
          <Field label="Wake up">
            <input type="time" className={inputClass} value={p.wakeTime} onChange={(e) => onChange({ wakeTime: e.target.value })} />
          </Field>
          <Field label="Go to sleep" hint="After midnight is fine, like 01:30. We always protect at least 7 hours.">
            <input type="time" className={inputClass} value={p.sleepTime} onChange={(e) => onChange({ sleepTime: e.target.value })} />
          </Field>
        </div>
      </Group>

      <Group title="Session style">
        <Segmented<BlockStyleT>
          label="Session style"
          variant="cards"
          value={p.blockStyle}
          onChange={(v) => onChange({ blockStyle: v })}
          options={[
            { value: "pomodoro-25-5", label: "25 / 5 Pomodoro", hint: "Short bursts" },
            { value: "deep-50-10", label: "50 / 10", hint: "A good default" },
            { value: "ultradian-90-20", label: "90 / 20 deep work", hint: "Long focus" },
          ]}
        />
      </Group>

      <Group title="Fixed commitments">
        <p className="text-[13px] text-muted">Lectures, work, tuition, gym, travel — we&rsquo;ll plan around them.</p>
        {p.commitments.map((c) => (
          <div key={c.id} className="space-y-3 rounded-lg border border-border p-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_8rem_8rem_auto] sm:items-end">
              <Field label="What"><input className={inputClass} value={c.label} onChange={(e) => upd(c.id, { label: e.target.value })} /></Field>
              <Field label="From"><input type="time" className={inputClass} value={c.start} onChange={(e) => upd(c.id, { start: e.target.value })} /></Field>
              <Field label="To"><input type="time" className={inputClass} value={c.end} onChange={(e) => upd(c.id, { end: e.target.value })} /></Field>
              <Button variant="ghost" aria-label={`Remove ${c.label}`} onClick={() => onChange({ commitments: p.commitments.filter((x) => x.id !== c.id) })} className="size-11 px-0"><Trash2 size={16} /></Button>
            </div>
            <div role="group" aria-label="Repeats on" className="flex flex-wrap gap-1.5">
              {DAYS.map((d, i) => {
                const on = c.weekdays?.includes(i);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={!!on}
                    onClick={() => upd(c.id, { weekdays: on ? c.weekdays!.filter((x) => x !== i) : [...(c.weekdays ?? []), i], date: undefined })}
                    className={cn("min-h-11 min-w-11 rounded-md border px-2 text-[13px] font-semibold", on ? "border-primary bg-primary text-on-primary" : "border-border bg-surface")}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <Button variant="secondary" onClick={addCommitment}><Plus size={16} />Add a commitment</Button>
      </Group>

      <Group title="Rest">
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={p.weeklyRestHalfDay} onChange={(e) => onChange({ weeklyRestHalfDay: e.target.checked })} />
          <span className="text-[13px] font-semibold">Take a half day off each week until exams start</span>
        </label>
        {p.weeklyRestHalfDay && (
          <Segmented label="Rest day" value={p.restWeekday ?? 0} onChange={(v) => onChange({ restWeekday: v })} options={DAYS.map((d, i) => ({ value: i, label: d }))} />
        )}
      </Group>
    </div>
  );
}
