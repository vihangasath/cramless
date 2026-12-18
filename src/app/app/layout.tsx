"use client";

import { ArrowUpRight, CalendarDays, Layers, LogOut, Settings, SunMedium } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { BrandWordmark } from "@/components/brand-logo";
import { CommandPalette } from "@/components/command-palette";
import { SidebarInstallButton } from "@/components/pwa/install-app";
import { ReplanSheet } from "@/components/replan-sheet";
import { SmoothView } from "@/components/smooth-view";
import { ThemeToggle } from "@/components/theme-toggle";
import { useToast } from "@/components/ui/toast";
import { useApp } from "@/store";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/app", label: "Today", Icon: SunMedium },
  { href: "/app/calendar", label: "Calendar", Icon: CalendarDays },
  { href: "/app/modules", label: "Modules", Icon: Layers },
  { href: "/app/settings", label: "Me", Icon: Settings },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const hydrated = useApp((s) => s.hydrated);
  const user = useApp((s) => s.user);
  const signOut = useApp((s) => s.signOut);
  const plan = useApp((s) => s.plan);
  const modules = useApp((s) => s.modules);
  const undo = useApp((s) => s.undo);
  const undoLast = useApp((s) => s.undoLast);
  const toast = useToast();
  const focus = path.startsWith("/app/focus");

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      void signOut().then(() => {
        router.replace(`/login?next=${encodeURIComponent(path || "/app")}`);
      });
      return;
    }
    if (!plan) router.replace("/start");
  }, [hydrated, user, plan, path, router, signOut]);
  useEffect(() => { if (undo && undo.until > Date.now()) toast({ message: undo.label, action: { label: "Undo", run: () => void undoLast() } }); }, [undo, toast, undoLast]);

  if (!hydrated || !user || !plan) return <div className="grid min-h-dvh place-items-center text-muted" role="status">Loading your plan…</div>;
  if (focus) return <>{children}<ReplanSheet /></>;
  const active = (h: string) => (h === "/app" ? path === "/app" : path.startsWith(h));
  return (
    <div className="min-h-dvh bg-bg text-text lg:grid lg:grid-cols-[16rem_1fr]">
      {/* Dark Forest Sidebar matching LegacyBridge #082a1c anchor panels */}
      <aside className="no-print hidden bg-[var(--brand-ink,#082A1C)] text-white lg:block">
        <div className="sticky top-0 flex h-dvh flex-col gap-2 p-5 pt-[calc(1.25rem+var(--safe-top))] pb-[calc(1.25rem+var(--safe-bottom))]">
          <Link href="/" className="mb-6 px-2 text-white no-underline">
            <BrandWordmark size={30} onDark />
          </Link>

          <nav aria-label="Main" className="space-y-1.5">
            {TABS.map(({ href, label, Icon }) => {
              const isOn = active(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isOn ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-[12px] px-3.5 text-[15px] font-medium transition-colors",
                    isOn
                      ? "bg-[var(--brand-lime,#CDFF8C)] font-semibold text-[var(--brand-ink,#082A1C)]"
                      : "text-white/80 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon size={19} strokeWidth={1.8} aria-hidden />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto space-y-2.5 border-t border-white/10 pt-4">
            <div className="rounded-[12px] bg-white/5 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[13px] font-semibold text-white">{user.name}</p>
                <span className="shrink-0 rounded-full bg-[var(--brand-lime,#CDFF8C)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--brand-ink,#082A1C)]">
                  {user.planTier}
                </span>
              </div>
              <p className="truncate text-[11px] text-white/65">{user.email}</p>
            </div>
            <ThemeToggle variant="dark" showLabel className="h-10 w-full justify-start" />
            <SidebarInstallButton />
            <Link
              href="/"
              className="flex items-center justify-between rounded-[10px] px-3 py-2 text-[13px] text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <span>Overview site</span>
              <ArrowUpRight size={14} aria-hidden />
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
              className="flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-[13px] text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <span>Sign out</span>
              <LogOut size={14} aria-hidden />
            </button>
            <p className="px-3 text-xs text-white/60">
              Press <kbd className="rounded border border-white/20 bg-white/5 px-1.5 py-0.5 text-[11px] text-[var(--brand-lime,#CDFF8C)]">⌘K</kbd> for commands
            </p>
          </div>
        </div>
      </aside>

      <div className="pb-[calc(5rem+var(--safe-bottom))] lg:pb-0">
        {/* Compact mobile top bar with ThemeToggle & Sign out */}
        <header className="no-print sticky top-0 z-30 border-b border-border bg-bg/95 pt-safe backdrop-blur lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
          <Link href="/" className="text-text no-underline">
            <BrandWordmark size={26} textClassName="text-[18px]" />
          </Link>
          <div className="flex items-center gap-1.5">
            <span className="max-w-28 truncate rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
              {user.name}
            </span>
            <ThemeToggle className="h-9 w-9 rounded-[10px]" />
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
              aria-label="Sign out"
              className="grid h-9 w-9 place-items-center rounded-[10px] border border-border text-muted hover:text-text"
            >
              <LogOut size={15} aria-hidden />
            </button>
          </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] px-4 py-5 sm:px-8 sm:py-8">
          {modules.length === 0 ? <p>No modules.</p> : <SmoothView viewKey={path}>{children}</SmoothView>}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-bg/95 px-safe pb-safe backdrop-blur lg:hidden">
        {TABS.map(({ href, label, Icon }) => {
          const isOn = active(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isOn ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-semibold",
                isOn ? "text-text" : "text-muted",
              )}
            >
              <span className={cn("grid h-7 w-12 place-items-center rounded-full", isOn && "bg-[var(--brand-lime,#CDFF8C)] text-[var(--brand-ink,#082A1C)]")}>
                <Icon size={18} strokeWidth={1.8} aria-hidden />
              </span>
              {label}
            </Link>
          );
        })}
      </nav>
      <ReplanSheet />
      <CommandPalette />
    </div>
  );
}
