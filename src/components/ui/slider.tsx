"use client";

import { useId } from "react";

/** 0–10 slider with anchored labels; aria-valuetext uses the anchor ("5 — about half"). */
export function Slider010({ label, value, onChange, anchors }: { label: string; value: number; onChange: (v: number) => void; anchors: Record<number, string> }) {
  const id = useId();
  const nearest = Object.keys(anchors).map(Number).filter((k) => k <= value).pop() ?? 0;
  const text = `${value} — ${anchors[nearest]}`;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-semibold">{label}</label>
        <output htmlFor={id} className="numeric text-[13px] text-muted">{text}</output>
      </div>
      <input id={id} type="range" min={0} max={10} step={1} value={value} onChange={(e) => { onChange(Number(e.target.value)); if (typeof navigator !== "undefined") navigator.vibrate?.(5); }} aria-valuetext={text} />
      <div className="flex justify-between text-xs text-muted" aria-hidden><span>{anchors[0]}</span><span>{anchors[10]}</span></div>
    </div>
  );
}

export const COVERAGE_ANCHORS: Record<number, string> = { 0: "Haven't started", 2: "Went to some lectures", 4: "Understand some parts", 5: "About half", 7: "Could probably pass now", 9: "Just need revision", 10: "Exam-ready" };
export const DIFFICULTY_ANCHORS: Record<number, string> = { 0: "Very easy for me", 3: "Fine", 5: "Average", 7: "Tough", 10: "Very hard for me" };
