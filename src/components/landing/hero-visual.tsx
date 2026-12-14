import { CalendarCheck2, Cpu, ShieldCheck, Sparkles } from "lucide-react";
import { site } from "@/config/site";
import { GUARANTEES } from "./landing-data";
import { WipeLink } from "./wipe-button";

const GUARANTEE_ICONS = [Cpu, CalendarCheck2, Sparkles, ShieldCheck] as const;

export function HeroSection() {
  return (
    <section id="product" className="lb-hero">
      <div className="lb-hero-split">
        {/* Dark Forest Left Column */}
        <div className="lb-hero-left">
          <span className="lb-hero-pill">{site.name} · Exam-timetable → study-schedule planner</span>
          <h1 className="lb-h1 mt-6 max-w-[14ch]">
            Stop cramming blind. Turn your exam timetable into a calm plan
          </h1>
          <p className="lb-text-md mt-6 max-w-[44ch] text-white/80">
            {site.name} reads your PDF, screenshot, or pasted timetable, weighs every module by
            credits, size, and personal goal, and builds a day-by-day schedule that re-plans when
            life happens.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <WipeLink href="/start" label="Build my plan" variant="inverse" />
            <WipeLink href="/app" label="Open my plan" variant="inverse-outline" />
          </div>
        </div>

        {/* Light Subtle Grid Right Column (LegacyBridge Document -> Stream -> Terminal Visual adapted to Cramless) */}
        <div className="lb-hero-right" aria-label="Animated preview of timetable extraction into a structured study plan">
          <div className="relative flex w-full max-w-[540px] flex-col items-center gap-4 sm:flex-row sm:gap-0">
            {/* Incoming Timetable Card */}
            <div className="lb-doc-float relative z-10 w-full max-w-[215px] rounded-xl border border-[#dde3e7] bg-white p-4 shadow-[0_16px_40px_rgba(8,42,28,0.08)]">
              <div className="flex items-center justify-between border-b border-[#dde3e7] pb-2">
                <span className="text-[14px] font-semibold text-[#082a1c]">Timetable.pdf</span>
                <span className="rounded bg-[#cdff8c] px-1.5 py-0.5 text-[10px] font-semibold text-[#082a1c]">
                  12 rows
                </span>
              </div>
              <div className="lb-mono mt-3 space-y-2 text-[11px] text-[#64707a]">
                <div className="flex justify-between rounded bg-[#f4f7f9] px-2 py-1 text-[#082a1c]">
                  <span>CS201 Algorithms</span>
                  <span>12 May</span>
                </div>
                <div className="flex justify-between rounded bg-[#f4f7f9] px-2 py-1 text-[#082a1c]">
                  <span>MA104 Linear Alg</span>
                  <span>14 May</span>
                </div>
                <div className="flex justify-between rounded bg-[#f4f7f9] px-2 py-1 text-[#082a1c]">
                  <span>CS210 Databases</span>
                  <span>17 May</span>
                </div>
                <div className="flex justify-between px-2 py-0.5 opacity-60">
                  <span>EC101 Economics</span>
                  <span>19 May</span>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] text-[#64707a]">
                <span className="inline-block h-3.5 w-3.5 rounded-full border-2 border-[#cdff8c] border-t-[#082a1c]" />
                <span>BSc Computer Science</span>
              </div>
            </div>

            {/* Glowing Lime Data Stream Connector */}
            <div className="relative flex h-10 w-full max-w-[90px] items-center justify-center sm:h-16 sm:w-[76px]">
              <div
                className="lb-stream-bar h-9 w-full rounded-md border border-[#cdff8c] px-2 py-1 shadow-[0_0_24px_rgba(205,255,140,0.65)]"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, rgba(205,255,140,0.45), rgba(205,255,140,0.95), rgba(205,255,140,0.45))",
                }}
              >
                <div className="lb-mono flex flex-col justify-center text-[9px] font-semibold leading-[13px] text-[#082a1c]">
                  <span>EDF · 15m</span>
                  <span>+1 +3 +7d</span>
                </div>
              </div>
            </div>

            {/* Dark Terminal / Deterministic Schedule Output */}
            <div className="relative z-10 w-full max-w-[270px] rounded-xl bg-[#082a1c] p-5 text-white shadow-[0_24px_50px_rgba(8,42,28,0.28)]">
              <div className="lb-mono flex items-center justify-between border-b border-white/10 pb-2.5 text-[10px] text-[#94a3b8]">
                <span>TODAY · 08:30–17:30</span>
                <span className="text-[#cdff8c]">ON TRACK</span>
              </div>
              <div className="lb-mono mt-3.5 space-y-2.5 text-[11px]">
                <div>
                  <div className="flex justify-between text-[#cdff8c]">
                    <span>08:30 LEARN · CS201</span>
                    <span>90m</span>
                  </div>
                  <div className="lb-bar-pulse mt-1 h-1.5 w-[88%] rounded-full bg-[#cdff8c]" />
                </div>
                <div>
                  <div className="flex justify-between text-white/90">
                    <span>10:20 PRACTICE · MA104</span>
                    <span>90m</span>
                  </div>
                  <div className="lb-bar-pulse mt-1 h-1.5 w-[74%] rounded-full bg-[#cdff8c]/75" />
                </div>
                <div>
                  <div className="flex justify-between text-white/80">
                    <span>14:00 REVIEW · CS210</span>
                    <span>45m</span>
                  </div>
                  <div className="lb-bar-pulse mt-1 h-1.5 w-[56%] rounded-full bg-[#cdff8c]/55" />
                </div>
                <div>
                  <div className="flex justify-between text-[#94a3b8]">
                    <span>16:00 BUFFER (12%)</span>
                    <span>45m</span>
                  </div>
                  <div className="mt-1 h-1.5 w-[42%] rounded-full bg-white/25" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 4-Pillar Strip (matching LegacyBridge Certifications strip rhythm) */}
      <div className="lb-cert-strip">
        <div className="grid items-center gap-6 lg:grid-cols-[1.1fr_2fr]">
          <p className="lb-body-sb max-w-[34ch] text-[var(--lb-ink)]">
            Built for university exam weeks when time is short and every hour matters
          </p>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {GUARANTEES.map((g, idx) => {
              const Icon = GUARANTEE_ICONS[idx];
              return (
                <li key={g.title} className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[var(--lb-ink)] bg-[var(--lb-surface)] text-[var(--lb-ink)] transition-colors">
                    <Icon size={18} strokeWidth={1.8} aria-hidden />
                  </span>
                  <div>
                    <p className="lb-caption-sb text-[var(--lb-ink)]">{g.title}</p>
                    <p className="lb-sub text-[var(--lb-muted)]">{g.sub}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
