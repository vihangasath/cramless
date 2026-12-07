import { CheckCircle2, Clock3, Layers, ShieldAlert } from "lucide-react";
import { site } from "@/config/site";
import { WipeLink } from "./wipe-button";

export function BentoSection() {
  return (
    <section id="why-cramless" className="lb-bento-section">
      <div className="lb-container space-y-6">
        {/* Card 1: Wide (Determinism / 10-stage pipeline) */}
        <article className="lb-bento-card grid items-center gap-6 bg-[#dde3e7] lg:grid-cols-[0.78fr_1fr]">
          <div>
            <p className="lb-caption-sb inline-flex items-center gap-1.5 text-[#082a1c]">
              <Layers size={15} aria-hidden /> Determinism
            </p>
            <h2 className="lb-h3 mt-3 text-[#082a1c]">
              Math you can inspect, not black-box AI guesses
            </h2>
            <p className="lb-body mt-3 text-[#64707a]">
              LLMs only read messy timetable files. {site.name} builds your schedule with 10
              deterministic TypeScript stages—workload, weights, EDF feasibility, allocation, and
              15-minute slot placement inside a Web Worker.
            </p>
          </div>

          <div className="lb-bento-stage">
            <div className="grid items-center gap-3 md:grid-cols-[0.9fr_0.9fr_1.2fr]">
              {/* Source */}
              <div className="rounded-lg border border-[#dde3e7] bg-[#f4f7f9] p-3">
                <span className="lb-sub font-semibold text-[#64707a]">INPUTS</span>
                <div className="lb-mono mt-2 space-y-1.5 text-[11px] text-[#082a1c]">
                  <div className="rounded bg-[#cdff8c] px-2 py-1 font-semibold">CS201 · 12 lec</div>
                  <div className="rounded bg-white px-2 py-1">cov 3/10 · diff 6</div>
                  <div className="rounded bg-white px-2 py-1">stance: solid</div>
                </div>
              </div>

              {/* Engine steps */}
              <div className="rounded-lg border border-[#dde3e7] bg-white p-3">
                <div className="flex items-center gap-2">
                  <span className="lb-mono inline-flex h-6 w-6 items-center justify-center rounded bg-[#082a1c] text-[10px] font-bold text-[#cdff8c]">
                    TS
                  </span>
                  <span className="lb-caption-sb text-[#082a1c]">ENGINE</span>
                </div>
                <ul className="lb-mono mt-2.5 space-y-1 text-[11px] text-[#64707a]">
                  <li className="text-[#082a1c]">1. Estimate need (20.25h)</li>
                  <li className="text-[#082a1c]">2. EDF prefix check</li>
                  <li className="text-[#082a1c]">3. Place 15m slots</li>
                </ul>
              </div>

              {/* Output terminal */}
              <div className="rounded-lg bg-[#082a1c] p-3.5 text-white">
                <div className="lb-mono flex justify-between text-[10px] text-[#94a3b8]">
                  <span>PLAN OUTPUT</span>
                  <span className="text-[#cdff8c]">&lt; 300ms</span>
                </div>
                <div className="lb-mono mt-2.5 space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-[#cdff8c]">
                    <span>08:30 LEARN</span>
                    <span>90m</span>
                  </div>
                  <div className="flex justify-between text-white/85">
                    <span>+1d REVIEW</span>
                    <span>45m</span>
                  </div>
                  <div className="flex justify-between text-white/85">
                    <span>-3d MOCK</span>
                    <span>180m</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* Middle 2-Column Asymmetric Row */}
        <div className="grid gap-6 lg:grid-cols-[0.78fr_1fr]">
          {/* Card 2: Triage & Stances */}
          <article className="lb-bento-card flex flex-col justify-between bg-[#94a3b8]">
            <div className="lb-bento-stage">
              <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <div className="space-y-1.5">
                  <div className="rounded-md border border-[#dde3e7] bg-[#f4f7f9] px-2.5 py-2 text-[11px]">
                    <span className="lb-mono font-semibold text-[#082a1c]">CS201 · Ace</span>
                    <span className="ml-2 rounded bg-[#cdff8c] px-1.5 py-0.5 text-[10px] font-semibold text-[#082a1c]">
                      100% floor
                    </span>
                  </div>
                  <div className="rounded-md border border-[#dde3e7] bg-[#f4f7f9] px-2.5 py-2 text-[11px]">
                    <span className="lb-mono font-semibold text-[#082a1c]">MA104 · Solid</span>
                    <span className="ml-2 text-[#64707a]">85% floor</span>
                  </div>
                  <div className="rounded-md border border-[#dde3e7] bg-[#f4f7f9] px-2.5 py-2 text-[11px]">
                    <span className="lb-mono font-semibold text-[#082a1c]">EC101 · Pass</span>
                    <span className="ml-2 text-[#64707a]">55% floor</span>
                  </div>
                </div>

                <span className="hidden text-[#64707a] sm:inline" aria-hidden>
                  →
                </span>

                <div className="rounded-lg bg-[#082a1c] p-4 text-center text-white">
                  <p className="lb-mono text-[26px] font-semibold text-[#cdff8c]">100%</p>
                  <p className="lb-mono mt-1 text-[10px] uppercase tracking-wider text-white/80">
                    FLOORS PROTECTED
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#cdff8c] px-2.5 py-1 text-[11px] font-semibold text-[#082a1c]">
                    <CheckCircle2 size={12} aria-hidden /> Triage clear
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <p className="lb-caption-sb inline-flex items-center gap-1.5 text-[#082a1c]">
                <ShieldAlert size={15} aria-hidden /> Honest Triage
              </p>
              <h3 className="lb-h4 mt-2 text-[#082a1c]">Honest when you&apos;re short on time</h3>
              <p className="lb-body mt-2 text-[#082a1c]/85">
                Modules are weighed by credits × stance (Ace 1.35×, Solid 1.0×, Pass 0.7×, Drop
                0.35×). If hours run short, low-priority modules trim down to their floor—and we
                show you exactly why.
              </p>
            </div>
          </article>

          {/* Card 3: Chronotype & Exam Clusters */}
          <article className="lb-bento-card flex flex-col justify-between bg-[#f4f7f9]">
            <div className="lb-bento-stage">
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 12 }).map((_, i) => {
                  const isCluster = i === 5 || i === 6 || i === 7;
                  const isPeak = i === 1 || i === 2;
                  return (
                    <div
                      key={i}
                      className={`rounded-lg border p-2.5 text-center ${
                        isCluster
                          ? "border-[#082a1c] bg-[#082a1c] text-white shadow-md"
                          : isPeak
                            ? "border-[#cdff8c] bg-[#cdff8c]/55 text-[#082a1c]"
                            : "border-[#dde3e7] bg-[#f4f7f9] text-[#64707a]"
                      }`}
                    >
                      <span className="lb-mono block text-[10px] font-semibold">
                        D{i + 1}
                      </span>
                      <span className="mt-1 block text-[10px]">
                        {isCluster ? "EXAM" : isPeak ? "PEAK" : "STUDY"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#cdff8c] px-3 py-2 text-[12px] font-semibold text-[#082a1c]">
                <span>Cluster detected: 3+ exams within 4 days</span>
                <span className="lb-mono">70% preloaded early</span>
              </div>
            </div>

            <div className="mt-6">
              <p className="lb-caption-sb inline-flex items-center gap-1.5 text-[#082a1c]">
                <Clock3 size={15} aria-hidden /> Chronotype &amp; Clusters
              </p>
              <h3 className="lb-h4 mt-2 text-[#082a1c]">Fits your energy and exam clusters</h3>
              <p className="lb-body mt-2 text-[#64707a]">
                Hardest Learn and Practice blocks land in your peak chronotype window, spaced
                reviews sit in afternoon dips, and clustered exam weeks trigger automatic early
                preloading.
              </p>
            </div>
          </article>
        </div>

        {/* Card 4: Wide (Replan with Diff & Undo) */}
        <article className="lb-bento-card grid items-center gap-6 bg-[#dde3e7] lg:grid-cols-[0.78fr_1fr]">
          <div>
            <p className="lb-caption-sb inline-flex items-center gap-1.5 text-[#082a1c]">
              <CheckCircle2 size={15} aria-hidden /> Kind Replanning
            </p>
            <h3 className="lb-h3 mt-3 text-[#082a1c]">
              Fall behind? One tap reshuffles the rest
            </h3>
            <p className="lb-body mt-3 text-[#64707a]">
              Completed sessions stay frozen. Skip a block or tap &ldquo;I&apos;m unwell
              today&rdquo; to preview the exact before/after diff—with Undo and zero streak guilt.
            </p>
          </div>

          <div className="lb-bento-stage">
            <div className="grid items-center gap-3 sm:grid-cols-[1fr_1.15fr_0.9fr]">
              <div className="rounded-lg border border-[#dde3e7] bg-[#f4f7f9] p-3">
                <span className="lb-mono rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-[#64707a]">
                  CHECK-IN
                </span>
                <p className="mt-2 text-[13px] font-semibold text-[#082a1c]">
                  Skipped 1 block today
                </p>
                <p className="mt-1 text-[11px] text-[#64707a]">
                  Done blocks stay locked
                </p>
              </div>

              <div className="rounded-lg border border-[#082a1c]/15 bg-white p-3.5 shadow-sm">
                <p className="lb-caption-sb text-[#082a1c]">Plan diff preview</p>
                <p className="lb-mono mt-1 text-[11px] text-[#64707a]">
                  2 moved · 0 cut · buffer used
                </p>
                <div className="mt-3 flex gap-2">
                  <span className="rounded-md bg-[#cdff8c] px-3 py-1 text-[11px] font-semibold text-[#082a1c]">
                    Apply
                  </span>
                  <span className="rounded-md border border-[#dde3e7] px-3 py-1 text-[11px] font-medium text-[#64707a]">
                    Keep old
                  </span>
                </div>
              </div>

              <div className="rounded-lg bg-[#082a1c] p-3.5 text-center text-white">
                <span className="lb-mono text-[10px] text-[#94a3b8]">HEALTH</span>
                <p className="mt-1 text-[15px] font-semibold text-[#cdff8c]">ON TRACK</p>
                <p className="mt-1 text-[11px] text-white/75">Undo ready</p>
              </div>
            </div>
          </div>
        </article>

        {/* Bottom Callout + CTAs */}
        <div className="pt-8 text-center">
          <p className="lb-text-lg mx-auto max-w-[44ch] text-white/90">
            Built around proven study science—spaced practice, retrieval testing, interleaving,
            protected sleep, and planning-fallacy buffers—not vague to-do lists.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <WipeLink href="/start" label="Build my plan" variant="inverse" />
            <WipeLink href="/app" label="Open my plan" variant="inverse-outline" />
          </div>
        </div>
      </div>
    </section>
  );
}
