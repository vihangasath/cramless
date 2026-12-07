"use client";

import { Check, Download, Laptop, Smartphone, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { site } from "@/config/site";
import { usePwa, type PwaPlatform } from "./pwa-provider";

const PLATFORM_HINT: Record<PwaPlatform, { title: string; steps: string }> = {
  android: {
    title: "Android (Chrome / Edge)",
    steps: "Tap Install above when available, or open your browser menu (⋮) and choose “Install app” or “Add to Home screen”.",
  },
  "mac-safari": {
    title: "macOS (Safari)",
    steps: "In Safari’s menu bar, choose File → Add to Dock… (or click Share → Add to Dock) to open it like a Mac app.",
  },
  "mac-chromium": {
    title: "macOS (Chrome / Edge)",
    steps: "Click the install icon in the right side of the address bar, or open the browser menu → Cast, save, and share → Install.",
  },
  windows: {
    title: "Windows (Edge / Chrome)",
    steps: "Click the install icon in the address bar, or open the browser menu → Apps → Install this site as an app.",
  },
  "ios-safari": {
    title: "iPhone / iPad (Safari)",
    steps: "Tap the Share button in Safari’s toolbar and choose “Add to Home Screen”.",
  },
  desktop: {
    title: "Desktop browser",
    steps: "Use your browser’s install icon in the address bar or menu (Apps / Add to Dock) to run in a standalone window.",
  },
};

export function InstallAppCard() {
  const { canInstall, installed, platform, promptInstall } = usePwa();
  const hint = PLATFORM_HINT[platform];

  return (
    <Card id="install-app" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Install {site.name} as an app</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Launch directly from your home screen, Dock, or Start menu in a focused window.
          </p>
        </div>
        {installed && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-lime)] px-3 py-1 text-[12px] font-semibold text-[var(--brand-ink)]">
            <Check size={13} aria-hidden />
            Installed on this device
          </span>
        )}
      </div>

      {!installed && canInstall && (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => void promptInstall()}>
            <Download size={16} aria-hidden />
            Install {site.name}
          </Button>
          <span className="text-[13px] text-muted">Works on Android, macOS, and Windows.</span>
        </div>
      )}

      {!installed && (
        <div className="rounded-[12px] border border-border bg-bg p-4 text-[13px]">
          <p className="flex items-center gap-2 font-semibold text-text">
            {platform === "android" || platform === "ios-safari" ? (
              <Smartphone size={15} className="text-accent" aria-hidden />
            ) : (
              <Laptop size={15} className="text-accent" aria-hidden />
            )}
            {hint.title}
          </p>
          <p className="mt-1 text-muted">{hint.steps}</p>
        </div>
      )}
    </Card>
  );
}

export function InstallAppBanner() {
  const { canInstall, installed, platform, bannerDismissed, promptInstall, dismissBanner } = usePwa();

  const shouldOffer =
    !installed &&
    !bannerDismissed &&
    (canInstall || platform === "mac-safari" || platform === "ios-safari");

  if (!shouldOffer) return null;

  return (
    <div
      role="region"
      aria-label={`Install ${site.name}`}
      className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-surface p-4"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-[var(--brand-ink)] text-[var(--brand-lime)]">
          <Download size={18} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-text">
            Use {site.name} as a standalone app
          </p>
          <p className="mt-0.5 text-[13px] text-muted">
            {canInstall
              ? "Install on Android, macOS, or Windows for quick one-tap access."
              : platform === "mac-safari"
                ? "In Safari, open File → Add to Dock… to keep your plan one click away."
                : "Tap Share → Add to Home Screen in Safari for quick access."}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {canInstall ? (
          <Button size="sm" type="button" onClick={() => void promptInstall()}>
            Install app
          </Button>
        ) : (
          <Link
            href="/app/settings#install-app"
            className="inline-flex min-h-9 items-center rounded-[10px] border border-border bg-bg px-3 text-[13px] font-semibold text-text transition-colors hover:bg-surface-2"
          >
            How to install
          </Link>
        )}
        <button
          type="button"
          onClick={dismissBanner}
          aria-label="Dismiss install prompt"
          className="grid size-9 place-items-center rounded-[10px] text-muted transition-colors hover:bg-surface-2 hover:text-text"
        >
          <X size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}

export function SidebarInstallButton() {
  const { canInstall, installed, platform, promptInstall } = usePwa();
  if (installed) return null;
  if (!canInstall && platform !== "mac-safari" && platform !== "windows" && platform !== "mac-chromium") {
    return null;
  }

  if (canInstall) {
    return (
      <button
        type="button"
        onClick={() => void promptInstall()}
        className="flex w-full items-center justify-between rounded-[10px] bg-white/10 px-3 py-2 text-[13px] font-medium text-[var(--brand-lime)] transition-colors hover:bg-[var(--brand-lime)] hover:text-[var(--brand-ink)]"
      >
        <span>Install app</span>
        <Download size={14} aria-hidden />
      </button>
    );
  }

  return (
    <Link
      href="/app/settings#install-app"
      className="flex items-center justify-between rounded-[10px] px-3 py-2 text-[13px] text-white/75 transition-colors hover:bg-white/10 hover:text-white"
    >
      <span>Install app</span>
      <Download size={14} aria-hidden />
    </Link>
  );
}

export function LandingInstallButton() {
  const { canInstall, installed, promptInstall } = usePwa();
  if (installed || !canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      className="inline-flex items-center gap-1.5 text-left transition-colors hover:text-[var(--brand-lime)]"
    >
      <Download size={14} aria-hidden />
      Install app
    </button>
  );
}
