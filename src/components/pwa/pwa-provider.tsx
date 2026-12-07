"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

export type PwaPlatform =
  | "android"
  | "ios-safari"
  | "mac-safari"
  | "mac-chromium"
  | "windows"
  | "desktop";

interface PwaContextValue {
  canInstall: boolean;
  installed: boolean;
  platform: PwaPlatform;
  bannerDismissed: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
  dismissBanner: () => void;
}

const DISMISS_KEY = "cramless:pwa-install-dismissed";
const PwaContext = createContext<PwaContextValue | null>(null);

function subscribeDisplayMode(cb: () => void) {
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", cb);
  window.addEventListener("appinstalled", cb);
  return () => {
    mq.removeEventListener("change", cb);
    window.removeEventListener("appinstalled", cb);
  };
}

function getInstalledSnapshot(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

const noopSubscribe = () => () => {};

function detectPlatform(): PwaPlatform {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "android";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (isIOS) return "ios-safari";
  const isMac = /Macintosh|Mac OS X/.test(ua);
  const isSafari =
    /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|FxiOS|CriOS/i.test(ua);
  if (isMac) return isSafari ? "mac-safari" : "mac-chromium";
  if (/Windows/i.test(ua)) return "windows";
  return "desktop";
}

function getDismissedSnapshot(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissOverride, setDismissOverride] = useState<boolean | null>(null);

  const installed = useSyncExternalStore(subscribeDisplayMode, getInstalledSnapshot, () => false);
  const platform = useSyncExternalStore(noopSubscribe, detectPlatform, () => "desktop" as PwaPlatform);
  const storedDismissed = useSyncExternalStore(noopSubscribe, getDismissedSnapshot, () => false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {
          /* Non-blocking: browsers in restricted/private contexts may reject SW registration */
        });
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return "unavailable" as const;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return choice.outcome;
    } catch {
      return "unavailable" as const;
    }
  }, [deferredPrompt]);

  const dismissBanner = useCallback(() => {
    setDismissOverride(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const value = useMemo<PwaContextValue>(
    () => ({
      canInstall: Boolean(deferredPrompt),
      installed,
      platform,
      bannerDismissed: dismissOverride ?? storedDismissed,
      promptInstall,
      dismissBanner,
    }),
    [deferredPrompt, installed, platform, dismissOverride, storedDismissed, promptInstall, dismissBanner],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error("usePwa must be used inside PwaProvider");
  }
  return ctx;
}
