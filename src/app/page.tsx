import {
  BookOpen,
  BookText,
  Brain,
  CheckCircle2,
  Code2,
  Flag,
  PencilLine,
  RotateCcw,
  Shapes,
  Sigma,
  Timer,
  Wrench,
  XCircle,
  Zap,
} from "lucide-react";
import "@/styles/landing.css";
import { site } from "@/config/site";
import { BentoSection } from "@/components/landing/bento-section";
import { FaqSection } from "@/components/landing/faq-section";
import { HeroSection } from "@/components/landing/hero-visual";
import { JourneySection } from "@/components/landing/journey-section";
import {
  COMPARISON_ROWS,
  MODULE_TYPES,
  PROBLEM_ITEMS,
  SESSION_COLLAGE,
  SOLUTION_ITEMS,
} from "@/components/landing/landing-data";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";
import { Reveal } from "@/components/landing/reveal";
import { RunwaySplitSection, ScienceWallSection } from "@/components/landing/runway-split";
import { WipeLink } from "@/components/landing/wipe-button";

const SESSION_ICONS = {
  learn: BookOpen,
  practice: PencilLine,
  review: RotateCcw,
  mock: Timer,
  final: Flag,
} as const;

const MODULE_ICONS = {
  theory: BookText,
  math: Sigma,
  programming: Code2,
  mixed: Shapes,
  memorization: Brain,
  practical: Wrench,
} as const;

export default function Home() {
  return (
    <div className="lb-landing">
      <LandingHeader />

      <main>
        <HeroSection />

        {/* Problem vs. Solution Compare Cards */}
        <section id="problem" className="lb-compare-section">
          <Reveal className="lb-container">
            <div className="mx-auto max-w-[820px] text-center">
              <h2 className="lb-h2 text-[var(--lb-ink)]">
                Your exam timetable is not the problem. Planning it by hand is
              </h2>
              <p className="lb-text-md mx-auto mt-5 max-w-[58ch] text-[var(--lb-muted)]">
                University exam periods bring 6–10 modules, tight paper clusters, and uneven
                syllabi. Spreadsheets underestimate hours and collapse the first day you fall
                behind.
              </p>
            </div>

            <div className="lb-compare-grid mt-12">
              {/* Left Card: Manual */}
              <article className="flex flex-col justify-between rounded-[16px] border border-[var(--lb-card-border)] bg-[var(--lb-white)] p-7 transition-colors duration-300 sm:p-9">
                <div>
                  <p className="lb-caption text-[var(--lb-muted)]">Manual planning</p>
                  <h3 className="lb-h4 mt-1 text-[var(--lb-ink)]">Hours guessing &amp; re-juggling</h3>
                  <hr className="my-5 border-[var(--lb-subtle)]" />
                  <ul className="space-y-3.5 text-[15px] text-[var(--lb-muted)]">
                    {PROBLEM_ITEMS.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <XCircle size={18} className="mt-0.5 shrink-0 text-[var(--lb-muted)]" aria-hidden />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-7 rounded-[12px] bg-[var(--lb-subtle)] p-4 text-[14px] font-medium text-[var(--lb-ink)]">
                  <strong>The result:</strong> planning fallacy, night-before cramming, and wasted
                  study energy.
                </div>
              </article>

              {/* Right Card: Cramless */}
              <article className="flex flex-col justify-between rounded-[16px] border border-[var(--lb-dark-border)] bg-[var(--lb-dark-panel)] p-7 text-white sm:p-9">
                <div>
                  <p className="lb-caption text-[#94a3b8]">With {site.name}</p>
                  <h3 className="lb-h4 mt-1 text-white">Seconds to a realistic plan</h3>
                  <hr className="my-5 border-white/15" />
                  <ul className="space-y-4 text-[15px] text-white/90">
                    {SOLUTION_ITEMS.map((item, idx) => (
                      <li key={item} className="flex items-start gap-2.5">
                        {idx === 0 ? (
                          <Zap size={18} className="mt-0.5 shrink-0 text-[#cdff8c]" aria-hidden />
                        ) : (
                          <CheckCircle2
                            size={18}
                            className="mt-0.5 shrink-0 text-[#cdff8c]"
                            aria-hidden
                          />
                        )}
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-7 rounded-[12px] bg-[#cdff8c] p-4 text-[14px] font-medium text-[#082a1c]">
                  <strong>The result:</strong> clear daily blocks, spaced recall before every paper,
                  and calm recovery when life happens.
                </div>
              </article>
            </div>
          </Reveal>
        </section>

        <JourneySection />

        {/* Sample Student Benchmark Showcase */}
        <section id="example-plan" className="bg-[var(--lb-white)] py-[var(--lb-section-pad)] transition-colors duration-300">
          <Reveal className="lb-container">
            <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
              <div>
                <span className="inline-flex items-center rounded-full bg-[#cdff8c] px-3.5 py-1 text-[13px] font-semibold text-[#082a1c]">
                  Included sample · Multi-programme exam period
                </span>
                <h2 className="lb-h2 mt-5 text-[var(--lb-ink)]">
                  6–10 modules, tight exam clusters, scheduled down to 15-minute blocks
                </h2>
                <p className="lb-body mt-5 max-w-[50ch] text-[var(--lb-muted)]">
                  Built and verified on realistic multi-programme university timetables.{" "}
                  {site.name} filters your degree programme, unticks electives by default, weighs
                  each module by credits and stance, and preloads study ahead of clustered exam
                  days.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <WipeLink href="/start" label="Try sample timetable" variant="primary" />
                  <WipeLink href="#compare" label="Compare approaches" variant="outline" />
                </div>
              </div>

              {/* 3 Metric Cards matching LegacyBridge layout */}
              <div className="grid gap-4 sm:grid-cols-2">
                <article className="rounded-[16px] border border-[var(--lb-dark-border)] bg-[var(--lb-dark-panel)] p-7 text-white sm:col-span-2">
                  <p className="lb-mono text-[44px] font-semibold leading-none text-[#cdff8c] sm:text-[54px]">
                    &lt; 300 ms
                  </p>
                  <p className="mt-3 text-[16px] font-medium text-white">
                    to generate or replan a full 60-day multi-module schedule locally in your browser
                  </p>
                  <p className="mt-1.5 text-[13px] text-[#94a3b8]">
                    Pure deterministic TypeScript in a Web Worker — zero server latency
                  </p>
                </article>

                <article className="rounded-[16px] border border-[var(--lb-card-border)] bg-[var(--lb-surface)] p-6 text-[var(--lb-ink)]">
                  <p className="lb-mono text-[40px] font-semibold leading-none text-[var(--lb-ink)]">
                    12%
                  </p>
                  <p className="mt-3 text-[15px] font-semibold text-[var(--lb-ink)]">
                    daily buffer reserved automatically for overruns and missed sessions
                  </p>
                  <p className="mt-1.5 text-[13px] text-[var(--lb-muted)]">
                    First thing absorbed when you tap Replan
                  </p>
                </article>

                <article className="rounded-[16px] border border-[var(--lb-card-border)] bg-[var(--lb-surface)] p-6 text-[var(--lb-ink)]">
                  <p className="lb-mono text-[40px] font-semibold leading-none text-[var(--lb-ink)]">
                    0
                  </p>
                  <p className="mt-3 text-[15px] font-semibold text-[var(--lb-ink)]">
                    silent drops when time is tight
                  </p>
                  <p className="mt-1.5 text-[13px] text-[var(--lb-muted)]">
                    EDF triage trims only lowest priority-per-hour modules toward their stance floor
                  </p>
                </article>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Session Types Collage */}
        <section id="sessions" className="lb-collage-section">
          <Reveal className="lb-container">
            <div className="grid gap-5 lg:grid-cols-3 lg:items-center">
              {/* Left 2 Cards */}
              <div className="space-y-5">
                {SESSION_COLLAGE.slice(0, 2).map((card) => {
                  const Icon = SESSION_ICONS[card.type];
                  return (
                    <article key={card.title} className="lb-collage-card">
                      <Icon size={24} className="text-[#cdff8c]" strokeWidth={1.75} aria-hidden />
                      <h3 className="lb-h5 mt-4 text-white">{card.title}</h3>
                      <p className="lb-caption mt-2 text-white/75">{card.description}</p>
                    </article>
                  );
                })}
              </div>

              {/* Center Headline + CTAs + Bottom 5th Card */}
              <div className="space-y-5">
                <div className="px-2 py-8 text-center">
                  <h2 className="lb-h2 text-[var(--lb-ink)]">every block has a purpose...</h2>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <WipeLink href="/start" label="Build my plan" variant="primary" />
                    <WipeLink href="/app" label="Open my plan" variant="outline" />
                  </div>
                  <p className="lb-caption mt-4 text-[var(--lb-muted)]">
                    Learn · Practice · Spaced Review · Timed Mock · Final Revision + 12% Buffer.
                  </p>
                </div>

                {(() => {
                  const bottom = SESSION_COLLAGE[4];
                  const Icon = SESSION_ICONS[bottom.type];
                  return (
                    <article className="lb-collage-card">
                      <Icon size={24} className="text-[#cdff8c]" strokeWidth={1.75} aria-hidden />
                      <h3 className="lb-h5 mt-4 text-white">{bottom.title}</h3>
                      <p className="lb-caption mt-2 text-white/75">{bottom.description}</p>
                    </article>
                  );
                })()}
              </div>

              {/* Right 2 Cards */}
              <div className="space-y-5">
                {SESSION_COLLAGE.slice(2, 4).map((card) => {
                  const Icon = SESSION_ICONS[card.type];
                  return (
                    <article key={card.title} className="lb-collage-card">
                      <Icon size={24} className="text-[#cdff8c]" strokeWidth={1.75} aria-hidden />
                      <h3 className="lb-h5 mt-4 text-white">{card.title}</h3>
                      <p className="lb-caption mt-2 text-white/75">{card.description}</p>
                    </article>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </section>

        <BentoSection />

        <RunwaySplitSection />

        {/* Horizontal Module Types Strip */}
        <section id="modules" className="bg-[var(--lb-white)] py-[var(--lb-section-pad)] transition-colors duration-300">
          <Reveal className="lb-container mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 className="lb-h2 text-[var(--lb-ink)]">Where {site.name} fits</h2>
            <p className="lb-body max-w-[42ch] text-[var(--lb-muted)]">
              Six calibrated module types adjust lecture time, practice ratio, and spaced review
              frequency automatically.
            </p>
          </Reveal>

          <div className="lb-strip-track">
            {MODULE_TYPES.map((m) => {
              const Icon = MODULE_ICONS[m.key];
              const topBg =
                m.tone === "accent"
                  ? "bg-[#cdff8c]"
                  : m.tone === "ink"
                    ? "bg-[#082a1c]"
                    : "bg-[var(--lb-subtle)]";
              return (
                <article key={m.key} className="lb-strip-card">
                  <div className={`lb-strip-top ${topBg}`} />
                  <div className="lb-strip-body">
                    <div className="flex items-start justify-between gap-3">
                      <span className="lb-strip-icon">
                        <Icon size={22} strokeWidth={1.75} aria-hidden />
                      </span>
                      <span className="lb-mono rounded-full bg-[var(--lb-white)] px-2.5 py-1 text-[11px] font-medium text-[var(--lb-muted)]">
                        {m.rates}
                      </span>
                    </div>
                    <div className="mt-8">
                      <h3 className="lb-h5 text-[var(--lb-ink)]">{m.name}</h3>
                      <hr className="my-3 border-[var(--lb-subtle)]" />
                      <p className="lb-caption text-[var(--lb-muted)]">{m.description}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 3-Column Comparison Table */}
        <section id="compare" className="lb-comparison-section">
          <Reveal className="lb-container">
            <div className="mx-auto max-w-[780px] text-center">
              <h2 className="lb-h2 text-[var(--lb-ink)]">Compare the plan you get</h2>
              <p className="lb-text-md mx-auto mt-4 max-w-[54ch] text-[var(--lb-muted)]">
                Go beyond generic to-do lists and hallucinated AI schedules with deterministic
                exam-period planning.
              </p>
            </div>

            <div className="lb-comp-grid mt-12">
              <div className="hidden lg:block" />
              <div className="rounded-t-[16px] bg-[#cdff8c] px-6 py-5 text-center text-[18px] font-semibold text-[#082a1c]">
                {site.name} plan
              </div>
              <div className="hidden rounded-tr-[16px] bg-[var(--lb-surface)] px-6 py-5 text-center text-[18px] font-medium text-[var(--lb-muted)] lg:block">
                Spreadsheets &amp; AI chats
              </div>

              {COMPARISON_ROWS.map((row, i) => {
                const isFirst = i === 0;
                const isLast = i === COMPARISON_ROWS.length - 1;
                return (
                  <div key={row.attr} className="contents">
                    <div
                      className={`flex items-center border-b border-[var(--lb-subtle)] bg-[var(--lb-white)] px-6 py-4 text-[15px] font-semibold text-[var(--lb-ink)] transition-colors ${
                        isFirst ? "lg:rounded-tl-[16px]" : ""
                      } ${isLast ? "lg:rounded-bl-[16px] lg:border-b-0" : ""}`}
                    >
                      {row.attr}
                    </div>
                    <div
                      className={`flex items-start gap-2.5 border-b border-white/10 bg-[#082a1c] px-6 py-4 text-[14px] text-white ${
                        isLast ? "lg:rounded-b-[16px] lg:border-b-0" : ""
                      }`}
                    >
                      <CheckCircle2
                        size={18}
                        className="mt-0.5 shrink-0 text-[#cdff8c]"
                        aria-hidden
                      />
                      <span>{row.cramless}</span>
                    </div>
                    <div
                      className={`mb-4 flex items-start gap-2.5 border-b border-[var(--lb-subtle)] bg-[var(--lb-surface)] px-6 py-4 text-[14px] text-[var(--lb-muted)] transition-colors lg:mb-0 ${
                        isLast ? "rounded-b-[16px] border-b-0 lg:rounded-bl-none" : ""
                      }`}
                    >
                      <XCircle size={18} className="mt-0.5 shrink-0 text-[#94a3b8]" aria-hidden />
                      <span>{row.other}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </section>

        <ScienceWallSection />

        <FaqSection />
      </main>

      <LandingFooter />
    </div>
  );
}
