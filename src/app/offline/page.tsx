import type { Metadata } from "next";
import { BrandWordmark } from "@/components/brand-logo";
import { OfflineActions } from "@/components/pwa/offline-actions";
import { Card } from "@/components/ui/card";
import { NOINDEX_NOFOLLOW_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Offline",
  description: "Reconnect to the internet to open your Cramless study plan.",
  robots: NOINDEX_NOFOLLOW_ROBOTS,
};

export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-4 py-10 text-text">
      <div className="w-full max-w-lg space-y-6">
        <div className="rounded-[20px] bg-[var(--brand-ink)] p-6 text-white sm:p-8">
          <BrandWordmark size={30} onDark />
          <span className="mt-6 inline-flex rounded-full bg-[var(--brand-lime)] px-3 py-1 text-[12px] font-semibold text-[var(--brand-ink)]">
            Offline mode
          </span>
          <h1 className="mt-3 font-display text-2xl font-medium tracking-[-0.03em] text-white sm:text-3xl">
            You&apos;re offline right now.
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-white/80">
            Reconnect to open your personalised study schedule and keep your progress synced across
            your devices.
          </p>
        </div>

        <Card className="space-y-4">
          <p className="text-[14px] leading-relaxed text-muted">
            Your timetable, exam dates, and check-ins stay safely saved on your profile while
            you&apos;re away. Once Wi-Fi or mobile data returns, tap Try again to pick up right
            where you left off.
          </p>
          <OfflineActions />
        </Card>
      </div>
    </main>
  );
}
