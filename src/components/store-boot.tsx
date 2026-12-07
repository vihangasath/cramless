"use client";

import { useEffect } from "react";
import { useApp } from "@/store";
import { PwaProvider } from "@/components/pwa/pwa-provider";
import { ToastProvider } from "@/components/ui/toast";

/** Loads the saved plan once, applies the readable-font setting, registers the PWA service worker, and mounts the toast host. */
export function StoreBoot({ children }: { children: React.ReactNode }) {
  const hydrate = useApp((s) => s.hydrate);
  const readable = useApp((s) => s.settings.readableFont);
  useEffect(() => { void hydrate(); }, [hydrate]);
  useEffect(() => { document.documentElement.dataset.readable = String(readable); }, [readable]);
  return (
    <PwaProvider>
      <ToastProvider>{children}</ToastProvider>
    </PwaProvider>
  );
}
