"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { site } from "@/config/site";

export const PALETTES = [
  "forest-lime",
  "focus-indigo",
  "fresh-growth",
  "warm-calm",
  "paper-minimal",
  "night-owl",
  "ocean-coral",
] as const;
export type Palette = (typeof PALETTES)[number];
export type ThemeMode = "system" | "light" | "dark";

const KEY = "cramless:theme";

type Ctx = {
  mode: ThemeMode;
  palette: Palette;
  resolved: "light" | "dark";
  setMode: (m: ThemeMode) => void;
  setPalette: (p: Palette) => void;
};
const ThemeCtx = createContext<Ctx | null>(null);

/** Runs before paint (inlined in <head>) so there is no flash of the wrong theme. */
export const themeInitScript = `(function(){try{var s=JSON.parse(localStorage.getItem("${KEY}")||"{}");var m=s.mode||"light";var p=s.palette||"${site.defaultPalette}";var d=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.dataset.theme=d?"dark":"light";e.dataset.palette=p;}catch(e){document.documentElement.dataset.theme="light";document.documentElement.dataset.palette="${site.defaultPalette}";}})();`;

function systemDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("light");
  const [palette, setPaletteState] = useState<Palette>(site.defaultPalette);
  const [resolved, setResolved] = useState<"light" | "dark">("light");

  // Hydrate from storage once on mount (reading it during render would mismatch SSR markup).
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      /* eslint-disable react-hooks/set-state-in-effect */
      if (s.mode) setModeState(s.mode);
      if (s.palette && PALETTES.includes(s.palette)) setPaletteState(s.palette);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {}
  }, []);

  useEffect(() => {
    const apply = () => {
      const dark = mode === "dark" || (mode === "system" && systemDark());
      setResolved(dark ? "dark" : "light");
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.documentElement.dataset.palette = palette;
    };
    apply();
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [mode, palette]);

  // Persist on user action only, so defaults can never overwrite a saved choice during hydration.
  const setMode = useCallback((m: ThemeMode) => { setModeState(m); try { localStorage.setItem(KEY, JSON.stringify({ mode: m, palette })); } catch {} }, [palette]);
  const setPalette = useCallback((p: Palette) => { setPaletteState(p); try { localStorage.setItem(KEY, JSON.stringify({ mode, palette: p })); } catch {} }, [mode]);
  const value = useMemo(
    () => ({ mode, palette, resolved, setMode, setPalette }),
    [mode, palette, resolved, setMode, setPalette],
  );
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  const c = useContext(ThemeCtx);
  if (!c) throw new Error("useTheme must be used inside ThemeProvider");
  return c;
}
