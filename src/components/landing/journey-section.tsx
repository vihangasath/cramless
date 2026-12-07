"use client";

import { CheckCircle2, FileSearch, Play, SlidersHorizontal, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { JOURNEY_STEPS } from "./landing-data";
import { WipeLink } from "./wipe-button";

const STEP_ICONS = [FileSearch, SlidersHorizontal, Sparkles, Play, CheckCircle2] as const;

export function JourneySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0.55);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.4;
      if (total <= 0) return;
      const p = Math.min(1, Math.max(0.15, (window.innerHeight * 0.65 - rect.top) / total));
      setProgress(p);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section id="how-it-works" ref={sectionRef} className="lb-journey-section">
      <div className="lb-container">
        <div className="mx-auto max-w-[780px] text-center">
          <h2 className="lb-h2 text-[var(--lb-ink)]">From messy timetable to calm daily blocks</h2>
          <p className="lb-text-md mt-4 text-[var(--lb-muted)]">
            Five clear steps from upload to exam day—no black-box prompts, and every block tells you
            why it is there.
          </p>
        </div>

        {/* Winding SVG Center Spine + Alternating Step Cards */}
        <div className="relative mx-auto mt-16 max-w-[1100px]">
          {/* Vertical Spine on Desktop */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-4 left-1/2 hidden w-1 -translate-x-1/2 overflow-hidden rounded-full bg-[var(--lb-subtle)] lg:block"
          >
            <div
              className="w-full rounded-full bg-[#cdff8c] shadow-[0_0_16px_rgba(205,255,140,0.85)] transition-[height] duration-150"
              style={{ height: `${Math.round(progress * 100)}%` }}
            />
          </div>

          <ol className="space-y-10 lg:space-y-16">
            {JOURNEY_STEPS.map((item, idx) => {
              const Icon = STEP_ICONS[idx];
              const isRight = idx % 2 === 1;
              return (
                <li
                  key={item.step}
                  className="relative grid items-center gap-6 lg:grid-cols-[1fr_80px_1fr]"
                >
                  {/* Left Slot */}
                  <div className={isRight ? "lg:order-3" : "lg:order-1"}>
                    <article className={`lb-journey-card ${item.active ? "is-active" : ""}`}>
                      {/* Card Visual Header */}
                      <div className="rounded-xl border border-[#dde3e7] bg-[#f4f7f9] p-4">
                        {item.step === 1 && "rows" in item.preview && (
                          <div className="space-y-2">
                            {item.preview.rows.map((r) => (
                              <div
                                key={r.code}
                                className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-[12px]"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="lb-mono font-semibold text-[#082a1c]">
                                    {r.code}
                                  </span>
                                  <span className="text-[#64707a]">{r.name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="lb-mono text-[#082a1c]">{r.date}</span>
                                  <span className="rounded bg-[#cdff8c] px-1.5 py-0.5 text-[10px] font-semibold text-[#082a1c]">
                                    {r.conf}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {item.step === 2 && "moduleCode" in item.preview && (
                          <div className="rounded-lg bg-white p-3.5">
                            <div className="flex items-center justify-between">
                              <span className="lb-caption-sb text-[#082a1c]">
                                {item.preview.moduleCode} · {item.preview.moduleName}
                              </span>
                              <span className="lb-mono rounded-full bg-[#cdff8c] px-2.5 py-0.5 text-[11px] font-semibold text-[#082a1c]">
                                {item.preview.estimate}
                              </span>
                            </div>
                            <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] text-[#64707a]">
                              <span className="rounded bg-[#f4f7f9] px-2 py-1">{item.preview.coverage}</span>
                              <span className="rounded bg-[#f4f7f9] px-2 py-1">Diff: {item.preview.difficulty}</span>
                              <span className="rounded bg-[#082a1c] px-2 py-1 font-medium text-white">
                                {item.preview.stance}
                              </span>
                            </div>
                          </div>
                        )}

                        {item.step === 3 && "wake" in item.preview && (
                          <div className="grid grid-cols-2 gap-2 text-[12px]">
                            <div className="rounded-lg bg-white p-2.5">
                              <span className="block text-[10px] uppercase tracking-wider text-[#64707a]">
                                Sleep protected
                              </span>
                              <span className="lb-mono font-semibold text-[#082a1c]">
                                {item.preview.wake}
                              </span>
                            </div>
                            <div className="rounded-lg bg-white p-2.5">
                              <span className="block text-[10px] uppercase tracking-wider text-[#64707a]">
                                Block cadence
                              </span>
                              <span className="font-semibold text-[#082a1c]">
                                {item.preview.style}
                              </span>
                            </div>
                            <div className="rounded-lg bg-white p-2.5">
                              <span className="block text-[10px] uppercase tracking-wider text-[#64707a]">
                                Crunch mode
                              </span>
                              <span className="font-semibold text-[#082a1c]">
                                {item.preview.crunch}
                              </span>
                            </div>
                            <div className="rounded-lg bg-[#cdff8c] p-2.5">
                              <span className="block text-[10px] uppercase tracking-wider text-[#082a1c]/70">
                                Planning safety
                              </span>
                              <span className="font-semibold text-[#082a1c]">
                                {item.preview.buffer}
                              </span>
                            </div>
                          </div>
                        )}

                        {item.step === 4 && "lines" in item.preview && (
                          <div className="rounded-lg bg-[#082a1c] p-4 text-white">
                            <div className="lb-mono flex items-center justify-between text-[10px] text-[#94a3b8]">
                              <span>{item.preview.host}</span>
                              <span className="text-[#cdff8c]">{item.preview.progress}</span>
                            </div>
                            <div className="lb-mono mt-3 space-y-2 text-[11px]">
                              {item.preview.lines.map((l) => (
                                <div
                                  key={l.time}
                                  className="flex items-center justify-between border-b border-white/10 pb-1.5 last:border-0 last:pb-0"
                                >
                                  <span className="text-[#cdff8c]">
                                    {l.time} · {l.label}
                                  </span>
                                  <span className="text-white/75">{l.meta}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {item.step === 5 && "changes" in item.preview && (
                          <div className="rounded-lg bg-white p-3.5">
                            <p className="lb-caption-sb text-[#082a1c]">{item.preview.summary}</p>
                            <ul className="mt-2 space-y-1 text-[12px] text-[#64707a]">
                              {item.preview.changes.map((c) => (
                                <li key={c} className="flex items-center gap-2">
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#082a1c]" aria-hidden />
                                  <span>{c}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <p className="lb-caption mt-4 font-semibold text-[var(--lb-muted)]">{item.badge}</p>
                      <h3 className="lb-h5 mt-1 text-[var(--lb-ink)]">{item.title}</h3>
                      <p className="lb-body mt-2 text-[var(--lb-muted)]">{item.description}</p>
                    </article>
                  </div>

                  {/* Center Node */}
                  <div className="hidden justify-center lg:order-2 lg:flex">
                    <span
                      className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full border-4 border-[var(--lb-surface)] shadow-md ${
                        item.active
                          ? "bg-[#082a1c] text-[#cdff8c] ring-4 ring-[#cdff8c]/50"
                          : "bg-[#94a3b8] text-white"
                      }`}
                    >
                      <Icon size={20} aria-hidden />
                    </span>
                  </div>

                  {/* Spacer Column */}
                  <div className={`hidden lg:block ${isRight ? "lg:order-1" : "lg:order-3"}`} />
                </li>
              );
            })}
          </ol>
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 flex flex-col items-center text-center">
          <div className="flex flex-wrap justify-center gap-3">
            <WipeLink href="/start" label="Build my plan" variant="primary" />
            <WipeLink href="#why-cramless" label="See engine stages" variant="outline" />
          </div>
          <p className="lb-caption mt-3 text-[var(--lb-muted)]">
            One timetable. Transparent maths. Every block explained.
          </p>
        </div>
      </div>
    </section>
  );
}
