"use client";

import { useEffect } from "react";
import { useApp } from "@/store";
import { ToastProvider } from "@/components/ui/toast";

/** Loads the saved plan once, applies the readable-font setting, and mounts the toast host. */
export function StoreBoot({ children }: { children: React.ReactNode }) {
  const hydrate = useApp((s) => s.hydrate);
  const readable = useApp((s) => s.settings.readableFont);
  useEffect(() => { void hydrate(); }, [hydrate]);
  useEffect(() => { document.documentElement.dataset.readable = String(readable); }, [readable]);
  return <ToastProvider>{children}</ToastProvider>;
}
