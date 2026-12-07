"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandWordmark } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useApp } from "@/store";
import { NAV_LINKS } from "./landing-data";
import { WipeLink } from "./wipe-button";

export function LandingHeader() {
  const user = useApp((s) => s.user);
  const hasPlan = useApp((s) => Boolean(s.plan));
  const [announceOpen, setAnnounceOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tucked, setTucked] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 140 && y > lastY.current + 6) {
        setTucked(true);
      } else if (y < lastY.current - 6 || y <= 80) {
        setTucked(false);
      }
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={`lb-top-chrome ${tucked && !menuOpen ? "is-tucked" : ""}`}>
      {announceOpen && (
        <div className="lb-announce" role="region" aria-label="Product highlight">
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center font-medium">
            <span>Free, deterministic exam planner · Built on spaced repetition &amp; local storage</span>
            <Link
              href="/start"
              className="inline-flex items-center gap-1 font-semibold underline decoration-current/50 underline-offset-2 hover:decoration-current"
            >
              Try sample timetable <ArrowRight size={14} aria-hidden />
            </Link>
          </p>
          <button
            type="button"
            onClick={() => setAnnounceOpen(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#082a1c] transition-colors hover:bg-[#082a1c]/10"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      )}

      <header className="lb-header">
        <div className="lb-header-inner">
          <Link href="/" className="text-[var(--lb-ink)] no-underline">
            <BrandWordmark size={30} />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 xl:flex">
            {NAV_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="lb-nav-link">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle className="h-11 w-11 rounded-[12px] border-[var(--lb-card-border)] bg-[var(--lb-surface)] text-[var(--lb-ink)]" />
            <div className="hidden items-center gap-2.5 sm:flex">
              {user ? (
                <>
                  <WipeLink href="/start" label="Build my plan" variant="primary" />
                  <WipeLink href={hasPlan ? "/app" : "/start"} label={hasPlan ? "Open my plan" : user.name.split(" ")[0]!} variant="outline" />
                </>
              ) : (
                <>
                  <WipeLink href="/register?next=/start" label="Build my plan" variant="primary" />
                  <WipeLink href="/login" label="Sign in" variant="outline" />
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="lb-mobile-nav"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--lb-card-border)] text-[var(--lb-ink)] xl:hidden"
            >
              {menuOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <nav
          id="lb-mobile-nav"
          aria-label="Mobile navigation"
          className="border-b border-[var(--lb-subtle)] bg-[var(--lb-white)] px-5 py-5 shadow-lg xl:hidden"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-[16px] font-medium text-[var(--lb-ink)] hover:bg-[var(--lb-surface)]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-2.5 sm:hidden">
            {user ? (
              <>
                <WipeLink href="/start" label="Build my plan" variant="primary" className="w-full" />
                <WipeLink href={hasPlan ? "/app" : "/app/settings"} label="Open my plan" variant="outline" className="w-full" />
              </>
            ) : (
              <>
                <WipeLink href="/register?next=/start" label="Build my plan" variant="primary" className="w-full" />
                <WipeLink href="/login" label="Sign in" variant="outline" className="w-full" />
              </>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
