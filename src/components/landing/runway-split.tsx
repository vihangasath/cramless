"use client";

import { Moon, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { SmoothView } from "@/components/smooth-view";
import { SCIENCE_CITATIONS } from "./landing-data";

export function RunwaySplitSection() {
  return (
    <section id="study-science" className="lb-reassurance">
      <div className="lb-reassurance-content">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[var(--lb-subtle)] px-3 py-1 text-[12px] font-semibold text-[var(--lb-ink)]">
          <Moon size={14} aria-hidden /> Sleep &amp; recovery protected
        </span>
        <h2 className="lb-h2 mt-5 max-w-[14ch] text-[var(--lb-ink)]">
          Keep your sleep. Lose the panic.
        </h2>
        <p className="lb-text-md mt-4 max-w-[38ch] text-[var(--lb-muted)]">
          Every plan protects at least 7 hours of sleep, 45-minute wind-downs, meals, breaks
          between sessions, an optional weekly half-day off, and a calm night-before-exam checklist.
        </p>
      </div>

      {/* Right Dark Visual Panel showing the Exam Runway & Focus Mode */}
      <div className="flex items-center justify-center border-t border-[var(--lb-dark-border)] bg-[var(--lb-dark-panel)] px-6 py-12 text-white lg:border-t-0 lg:pl-16 lg:pr-12">
        <div className="w-full max-w-[540px] space-y-5">
          {/* Exam Runway Strip */}
          <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
            <div className="flex items-center justify-between text-[12px] text-[#94a3b8]">
              <span className="font-semibold text-white">Exam Runway</span>
              <span className="lb-mono text-[#cdff8c]">Cluster: 4 exams in 4 days</span>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2.5">
              {[
                { code: "CS201", days: "in 14d", pct: 78 },
                { code: "MA104", days: "in 16d", pct: 64 },
                { code: "CS210", days: "in 21d", pct: 86 },
                { code: "CS305", days: "in 22d", pct: 52 },
              ].map((gate) => (
                <div key={gate.code} className="rounded-xl bg-[#082a1c] p-3 ring-1 ring-white/10">
                  <span className="lb-mono block text-[11px] font-semibold text-[#cdff8c]">
                    {gate.code}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-white/75">{gate.days}</span>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-[#cdff8c]"
                      style={{ width: `${gate.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Night-Before-Exam + Focus Timer Cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#f4f7f9] p-4 text-[#082a1c]">
              <span className="lb-sub font-semibold uppercase tracking-wider text-[#64707a]">
                Focus timer
              </span>
              <p className="lb-mono mt-2 text-[28px] font-semibold text-[#082a1c]">42:15</p>
              <p className="mt-1 text-[12px] text-[#64707a]">
                50/10 cadence · Explain graph traversal without notes
              </p>
            </div>

            <div className="rounded-2xl bg-[#cdff8c] p-4 text-[#082a1c]">
              <span className="lb-sub font-semibold uppercase tracking-wider text-[#082a1c]/70">
                Night before exam
              </span>
              <p className="mt-2 text-[15px] font-semibold">
                Sleep is part of the plan
              </p>
              <p className="mt-1 text-[12px] text-[#082a1c]/80">
                ID, pens, calculator checked · Lights out 23:00
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ScienceWallSection() {
  const [activeId, setActiveId] = useState<(typeof SCIENCE_CITATIONS)[number]["id"]>("spacing");
  const active = SCIENCE_CITATIONS.find((c) => c.id === activeId) ?? SCIENCE_CITATIONS[0];

  return (
    <section className="lb-science-wall" aria-labelledby="science-wall-title">
      <div className="lb-container">
        <div className="rounded-[16px] bg-[#082a1c] px-6 py-14 text-white sm:px-12 lg:py-16">
          <h2 id="science-wall-title" className="lb-h3 mx-auto max-w-[26ch] text-center text-white">
            Grounded in cognitive psychology—stated honestly without grade promises.
          </h2>

          {/* Principle selector pills */}
          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            {SCIENCE_CITATIONS.map((c) => {
              const selected = c.id === active.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-colors ${
                    selected
                      ? "bg-[#cdff8c] text-[#082a1c]"
                      : "bg-white/10 text-white/85 hover:bg-white/20"
                  }`}
                >
                  {c.short}
                </button>
              );
            })}
          </div>

          {/* Light Quote Card inside Dark Panel (matching LegacyBridge founder quote card) */}
          <div className="mx-auto mt-8 max-w-[920px] rounded-[16px] bg-[#f4f7f9] p-6 text-[#082a1c] sm:p-10">
            <SmoothView viewKey={active.id}>
              <blockquote className="lb-text-lg text-[#082a1c]">{active.quote}</blockquote>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#082a1c] text-[14px] font-bold text-[#cdff8c]">
                    {active.initials}
                  </span>
                  <div>
                    <p className="lb-body-sb text-[#082a1c]">{active.author}</p>
                    <p className="lb-caption text-[#64707a]">{active.role}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {SCIENCE_CITATIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveId(c.id)}
                      aria-label={`Read research summary: ${c.short}`}
                      className={`flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-bold transition-all ${
                        c.id === active.id
                          ? "bg-[#082a1c] text-[#cdff8c] ring-2 ring-[#082a1c] ring-offset-2"
                          : "bg-[#dde3e7] text-[#082a1c] opacity-70 hover:opacity-100"
                      }`}
                    >
                      {c.initials}
                    </button>
                  ))}
                </div>
              </div>
            </SmoothView>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-center text-[13px] text-white/75">
            <ShieldCheck size={16} className="text-[#cdff8c]" aria-hidden />
            <span>
              Local-first privacy: exams, module inputs, plans, and check-ins stay in your
              browser&apos;s IndexedDB.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
