"use client";

import { ArrowUp } from "lucide-react";
import Link from "next/link";
import { LandingInstallButton } from "@/components/pwa/install-app";
import { site } from "@/config/site";
import { WipeLink } from "./wipe-button";

export function LandingFooter() {
  const scrollToTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <footer id="footer" className="bg-[var(--lb-white)] pt-6 transition-colors duration-300">
      <div className="lb-container">
        <div className="rounded-[16px] border border-[var(--lb-dark-border)] bg-[var(--lb-dark-panel)] p-8 text-white sm:p-14">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <ul className="space-y-2.5 text-[18px] font-medium">
              <li>
                <Link href="/start" className="transition-colors hover:text-[#cdff8c]">
                  Build my plan
                </Link>
              </li>
              <li>
                <Link href="/app" className="transition-colors hover:text-[#cdff8c]">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/app/calendar" className="transition-colors hover:text-[#cdff8c]">
                  Calendar
                </Link>
              </li>
              <li>
                <Link href="/app/modules" className="transition-colors hover:text-[#cdff8c]">
                  Modules
                </Link>
              </li>
              <li>
                <Link href="/app/settings" className="transition-colors hover:text-[#cdff8c]">
                  Settings
                </Link>
              </li>
            </ul>

            <ul className="space-y-2.5 text-[18px] font-medium">
              <li>
                <Link href="/#how-it-works" className="transition-colors hover:text-[#cdff8c]">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/#why-cramless" className="transition-colors hover:text-[#cdff8c]">
                  Why it works
                </Link>
              </li>
              <li>
                <Link href="/#study-science" className="transition-colors hover:text-[#cdff8c]">
                  Study science
                </Link>
              </li>
              <li>
                <Link href="/#compare" className="transition-colors hover:text-[#cdff8c]">
                  Compare
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition-colors hover:text-[#cdff8c]">
                  FAQ
                </Link>
              </li>
            </ul>

            <ul className="space-y-2.5 text-[14px] text-white/80">
              <li>
                <Link href="/#modules" className="transition-colors hover:text-[#cdff8c]">
                  Module types
                </Link>
              </li>
              <li>
                <Link href="/#example-plan" className="transition-colors hover:text-[#cdff8c]">
                  Sample benchmark
                </Link>
              </li>
              <li className="pt-3">
                <Link href="/privacy" className="transition-colors hover:text-[#cdff8c]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <LandingInstallButton />
              </li>
            </ul>

            <div className="space-y-3 text-[14px]">
              <p className="font-semibold text-white">
                {site.name} turns exam chaos into calm daily study blocks.
              </p>
              <ul className="space-y-1.5 text-white/75">
                <li>Deterministic TypeScript engine</li>
                <li>Spaced reviews (+1 / +3 / +7 days)</li>
                <li>15-minute slot placement</li>
                <li>Local-first IndexedDB persistence</li>
                <li>.ics calendar &amp; JSON export</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-[12px] text-white/60 sm:flex-row sm:items-end">
            <p className="max-w-[46ch]">
              Study-science rules are grounded in cognitive psychology literature and support
              effective revision without promising grades. Your plan and check-ins remain on your
              device.
            </p>
            <p>© {new Date().getFullYear()} {site.name}. Local-first student planner.</p>
          </div>
        </div>
      </div>

      {/* Giant Cropped Wordmark + Overlaid CTAs + Back-to-top */}
      <div className="lb-footer-wordmark-wrap">
        <span aria-hidden className="lb-footer-wordmark lowercase">
          {site.name} · {site.name} · {site.name}
        </span>

        <div className="relative z-10 flex flex-wrap justify-center gap-3 px-4">
          <WipeLink href="/start" label="Build my plan" variant="lime" />
          <WipeLink href="/app" label="Open my plan" variant="inverse" className="border-[#082a1c]/15 shadow-md" />
        </div>

        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          className="lb-back-to-top absolute bottom-5 right-6 z-10"
        >
          <ArrowUp size={18} aria-hidden />
        </button>
      </div>
    </footer>
  );
}
