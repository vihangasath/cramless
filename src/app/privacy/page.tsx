import type { Metadata } from "next";
import Link from "next/link";
import "@/styles/landing.css";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";
import { JsonLd } from "@/components/seo/json-ld";
import { site } from "@/config/site";
import { buildPrivacyJsonLd } from "@/lib/seo";

const PRIVACY_DESCRIPTION =
  "How Cramless stores your exam timetable, study schedule, and check-ins locally in IndexedDB with memory-only timetable extraction.";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: PRIVACY_DESCRIPTION,
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: `Privacy Policy | ${site.name}`,
    description: PRIVACY_DESCRIPTION,
    url: "/privacy",
  },
  twitter: {
    card: "summary_large_image",
    title: `Privacy Policy | ${site.name}`,
    description: PRIVACY_DESCRIPTION,
  },
};

const SECTIONS = [
  {
    num: "01",
    id: "on-device",
    title: "What stays on your device",
    body: "Your exam timetable rows, module ratings (credits, type, content size, coverage, difficulty, and stance), availability preferences, generated study plan, and daily check-ins are stored locally in your browser via IndexedDB.",
    bullets: [
      "No user accounts, passwords, or sign-up forms are required.",
      "Plan generation and replanning run 100% locally in a Web Worker using deterministic TypeScript.",
      "Once loaded, your schedule works even when you are offline.",
    ],
  },
  {
    num: "02",
    id: "extraction",
    title: "What is sent for timetable extraction",
    body: "Only when you upload an image or PDF timetable—or paste unstructured text that cannot be parsed locally—is that timetable payload sent to our extraction endpoint so a language model can read the exam dates, times, and module codes.",
    bullets: [
      "Images are downscaled client-side to ≤ 2000 px and re-encoded before upload, stripping EXIF and location metadata.",
      "Typing exams manually or pasting structured spreadsheet rows sends nothing to any server.",
      "Lecture-notes slide/page counting (PDF, PPTX, DOCX) runs entirely inside your browser via JSZip/text decoding.",
    ],
  },
  {
    num: "03",
    id: "memory-only",
    title: "Memory-only processing & caching",
    body: "Uploaded timetable files are processed in memory and discarded immediately after extraction. We never write your uploaded files or personal schedule data to server logs.",
    bullets: [
      "No uploaded PDF or screenshot is ever persisted on disk or in object storage.",
      "If extraction caching is enabled for identical file hashes, only the structured timetable JSON is cached—never the original document or personal details.",
    ],
  },
  {
    num: "04",
    id: "exports",
    title: "Exports & portability",
    body: "Your study data belongs to you. You can export your full plan anytime from Settings without creating an account.",
    bullets: [
      "Download an .ics calendar file to import study blocks and exams into Google Calendar or Apple Calendar.",
      "Export or import your full workspace snapshot as portable JSON.",
      "Print a clean weekly or daily schedule directly from your browser.",
    ],
  },
  {
    num: "05",
    id: "reset",
    title: "Deleting & resetting your data",
    body: "Clearing your browser site data or clicking \"Start over\" in Settings removes your timetable, modules, plan, and check-in history from this device (with a brief 10-second undo window for accidental clicks).",
    bullets: [],
  },
  {
    num: "06",
    id: "never",
    title: "What we never do",
    body: `${site.name} is built to reduce exam stress, not monetize student attention.`,
    bullets: [
      "No advertisements or sponsored placements.",
      "No selling or sharing student schedules with third parties.",
      "No behavioral tracking pixels or third-party analytics SDKs.",
    ],
  },
] as const;

export default function Privacy() {
  return (
    <div className="lb-landing">
      <JsonLd data={buildPrivacyJsonLd()} />
      <LandingHeader />

      <main className="bg-[var(--lb-white)] py-[clamp(56px,7vw,120px)] transition-colors duration-300">
        <div className="lb-container">
          <div className="grid gap-12 lg:grid-cols-[minmax(280px,5fr)_minmax(0,7fr)] lg:gap-24">
            {/* Sticky Left Rail matching LegacyBridge /privacy */}
            <aside className="lg:sticky lg:top-28 lg:self-start">
              <p className="lb-caption-sb text-[var(--lb-muted)]">Legal &amp; Privacy</p>
              <h1 className="lb-h2 mt-2 text-[var(--lb-ink)]">Privacy</h1>
              <p className="lb-caption mt-3 text-[var(--lb-muted)]">
                Short version: your study plan stays on your device, and we don&apos;t keep your
                timetable file.
              </p>

              <nav aria-label="Privacy sections" className="mt-8 max-w-[360px] border-t border-[var(--lb-subtle)]">
                <ol className="divide-y divide-[var(--lb-subtle)] border-b border-[var(--lb-subtle)]">
                  {SECTIONS.map((s) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        className="group flex items-center gap-3.5 py-3.5 text-[14px] font-medium text-[var(--lb-muted)] transition-all hover:pl-1.5 hover:text-[var(--lb-ink)]"
                      >
                        <span className="lb-mono text-[12px] text-[#94a3b8] group-hover:text-[var(--lb-ink)]">
                          {s.num}
                        </span>
                        <span>{s.title}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>

              <div className="mt-8">
                <Link
                  href="/start"
                  className="inline-flex items-center gap-2 rounded-[12px] bg-[#cdff8c] px-4 py-2.5 text-[14px] font-semibold text-[#082a1c] transition-colors hover:bg-[var(--lb-ink)] hover:text-[var(--lb-on-ink)]"
                >
                  Build my plan →
                </Link>
              </div>
            </aside>

            {/* Right Reading Column */}
            <div className="max-w-[760px] space-y-14">
              {SECTIONS.map((s) => (
                <section key={s.id} id={s.id} className="scroll-mt-28">
                  <div className="flex items-baseline gap-3">
                    <span className="lb-mono rounded-full bg-[var(--lb-surface)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--lb-ink)]">
                      {s.num}
                    </span>
                    <h2 className="lb-h4 text-[var(--lb-ink)]">{s.title}</h2>
                  </div>
                  <p className="mt-4 text-[16px] leading-[26px] text-[var(--lb-ink)]/85">{s.body}</p>
                  {s.bullets.length > 0 && (
                    <ul className="mt-4 list-disc space-y-2 pl-7 text-[15px] leading-[24px] text-[var(--lb-muted)]">
                      {s.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              <div className="rounded-[16px] border border-[var(--lb-card-border)] bg-[var(--lb-surface)] p-6 transition-colors sm:p-8">
                <p className="lb-body-sb text-[var(--lb-ink)]">Ready to plan without giving up your data?</p>
                <p className="mt-1.5 text-[14px] text-[var(--lb-muted)]">
                  Start from a timetable upload, pasted table, or the built-in sample timetable.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    href="/start"
                    className="inline-flex h-11 items-center rounded-[12px] bg-[var(--lb-ink)] px-5 text-[14px] font-semibold text-[var(--lb-on-ink)] transition-colors hover:bg-[#cdff8c] hover:text-[#082a1c]"
                  >
                    Build my plan
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex h-11 items-center rounded-[12px] border border-[var(--lb-subtle)] bg-[var(--lb-white)] px-5 text-[14px] font-semibold text-[var(--lb-ink)] transition-colors hover:bg-[var(--lb-subtle)]"
                  >
                    ← Back to home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
