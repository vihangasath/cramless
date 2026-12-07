"use client";

import { BookOpen, PencilLine, RotateCcw, Timer, Flag, Coffee } from "lucide-react";
import { PALETTES, useTheme, type ThemeMode } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const roles = ["bg", "surface", "surface-2", "border", "text", "muted", "primary", "accent", "success", "warning", "danger", "info"];
const roleClass: Record<string, string> = {
  bg: "bg-bg", surface: "bg-surface", "surface-2": "bg-surface-2", border: "bg-border", text: "bg-text",
  muted: "bg-muted", primary: "bg-primary", accent: "bg-accent", success: "bg-success", warning: "bg-warning",
  danger: "bg-danger", info: "bg-info",
};
const moduleClass = ["bg-module-0","bg-module-1","bg-module-2","bg-module-3","bg-module-4","bg-module-5","bg-module-6","bg-module-7","bg-module-8","bg-module-9","bg-module-10","bg-module-11"];
const types = [
  { t: "learn", label: "Learn", Icon: BookOpen },
  { t: "practice", label: "Practice", Icon: PencilLine },
  { t: "review", label: "Review", Icon: RotateCcw },
  { t: "mock", label: "Mock", Icon: Timer },
  { t: "final-revision", label: "Final revision", Icon: Flag },
  { t: "buffer", label: "Flex time", Icon: Coffee },
] as const;

export default function TokensPage() {
  const { mode, palette, setMode, setPalette } = useTheme();
  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6">
      <header className="space-y-4">
        <h1 className="font-display text-[28px] font-bold leading-[34px]">Design tokens</h1>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-[13px] font-medium text-muted">
            Theme{" "}
            <select value={mode} onChange={(e) => setMode(e.target.value as ThemeMode)} className="ml-1 h-11 rounded-md border border-border bg-surface px-3 text-text">
              <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
            </select>
          </label>
        </div>
        <div role="radiogroup" aria-label="Palette" className="flex flex-wrap gap-2">
          {PALETTES.map((p) => (
            <button key={p} role="radio" aria-checked={palette === p} onClick={() => setPalette(p)}
              className={`h-11 rounded-full border px-4 text-[13px] font-semibold ${palette === p ? "border-primary bg-primary text-on-primary" : "border-border bg-surface text-text hover:bg-surface-2"}`}>
              {p}
            </button>
          ))}
        </div>
      </header>

      <section aria-labelledby="roles" className="space-y-3">
        <h2 id="roles" className="font-display text-xl font-semibold">Color roles</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {roles.map((r) => (
            <div key={r} className="overflow-hidden rounded-md border border-border">
              <div className={`h-12 ${roleClass[r]}`} />
              <p className="bg-surface px-2 py-1 text-xs font-semibold">{r}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="modules" className="space-y-3">
        <h2 id="modules" className="font-display text-xl font-semibold">Module scale</h2>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
          {moduleClass.map((c, i) => (
            <div key={c} className="space-y-1 text-center">
              <div className={`h-10 rounded-md ${c}`} /><span className="text-xs text-muted">{i}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="type" className="space-y-3">
        <h2 id="type" className="font-display text-xl font-semibold">Typography</h2>
        <Card className="space-y-2">
          <p className="font-display text-4xl font-bold leading-10">Display 36/40</p>
          <p className="font-display text-[28px] font-bold leading-[34px]">H1 28/34</p>
          <p className="font-display text-xl font-semibold leading-7">H2 20/28</p>
          <p className="font-display text-base font-semibold">H3 16/24</p>
          <p>Body 15/24. Study at 09:00–10:30 · <span className="numeric">21 days · ≈ 18 h</span></p>
          <p className="text-[13px] font-medium text-muted">Small 13/20 muted</p>
        </Card>
      </section>

      <section aria-labelledby="buttons" className="space-y-3">
        <h2 id="buttons" className="font-display text-xl font-semibold">Buttons &amp; badges</h2>
        <Card className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button>Build my plan</Button>
            <Button variant="secondary">Keep as is</Button>
            <Button variant="ghost">Skip</Button>
            <Button variant="destructive">Reset plan</Button>
            <Button variant="link">How we estimate</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>Neutral</Badge><Badge tone="success">Done</Badge><Badge tone="warning">Tight</Badge>
            <Badge tone="danger">Needs attention</Badge><Badge tone="info">Info</Badge>
          </div>
        </Card>
      </section>

      <section aria-labelledby="blocks" className="space-y-3">
        <h2 id="blocks" className="font-display text-xl font-semibold">Session blocks</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {types.map(({ t, label, Icon }, i) => (
            <div key={t} className="sblock block p-3" data-type={t} style={{ ["--m" as string]: `var(--module-${i})` }}>
              <p className="flex items-center gap-2 text-[13px] font-semibold"><Icon size={16} strokeWidth={1.75} aria-hidden />{label} · CS201</p>
              <p className="numeric text-[13px] text-muted">09:00–10:30 · Data Structures &amp; Algorithms</p>
            </div>
          ))}
          <div className="sblock block p-3" data-type="learn" data-status="done"><p className="text-[13px] font-semibold">Done (72%)</p></div>
          <div className="sblock block p-3" data-type="learn" data-status="skipped"><p className="text-[13px] font-semibold">Skipped (50%)</p></div>
        </div>
      </section>
    </main>
  );
}
