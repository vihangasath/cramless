"use client";

import { CalendarPlus, Check, CreditCard, Download, FileDown, LogOut, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { TimeForm } from "@/components/onboarding/time-form";
import { InstallAppCard } from "@/components/pwa/install-app";
import { PALETTES, useTheme, type ThemeMode } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { site } from "@/config/site";
import { downloadPlanIcs } from "@/lib/ics";
import { downloadTaskListPdf } from "@/lib/task-list-pdf";
import type { AuthUser } from "@/schemas";
import { useApp } from "@/store";

const PALETTE_LABEL: Record<string, string> = { "forest-lime": "Forest & Lime", "focus-indigo": "Focus Indigo", "fresh-growth": "Fresh Growth", "warm-calm": "Warm Calm", "paper-minimal": "Paper", "night-owl": "Night Owl", "ocean-coral": "Ocean Coral" };

function save(name: string, text: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export default function SettingsPage() {
  const router = useRouter();
  const { mode, setMode, palette, setPalette } = useTheme();
  const s = useApp();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [draftName, setDraftName] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const displayName = draftName ?? s.user?.name ?? "";

  const saveAccountName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || displayName.trim().length < 2) return;
    setSavingName(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: displayName.trim() }),
      });
      const json = (await res.json()) as { user?: AuthUser; message?: string };
      if (!res.ok || !json.user) {
        toast({ message: json.message || "Could not update profile name." });
        return;
      }
      s.setUser(json.user);
      setDraftName(null);
      toast({ message: "Profile name updated" });
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <header className="rounded-[20px] bg-surface p-6 sm:p-7">
        <span className="inline-flex rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-0.5 text-[12px] font-semibold text-[var(--brand-ink,#082A1C)]">
          Preferences &amp; exports
        </span>
        <h1 className="mt-2 font-display text-2xl font-medium tracking-[-0.03em] sm:text-3xl">Settings</h1>
      </header>

      {s.user && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">Profile &amp; membership</h2>
              <p className="mt-0.5 text-[13px] text-muted">{s.user.email}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-lime,#CDFF8C)] px-3 py-1 text-[12px] font-semibold text-[var(--brand-ink,#082A1C)] uppercase">
                <CreditCard size={13} aria-hidden />
                {s.user.planTier} plan
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[12px] font-medium text-muted">
                <Check size={12} aria-hidden />
                {s.syncStatus === "saving" ? "Saving…" : s.syncStatus === "error" ? "Sync retry pending" : "Saved to profile"}
              </span>
            </div>
          </div>

          <form onSubmit={saveAccountName} className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
            <label className="flex-1 space-y-1.5">
              <span className="text-[13px] font-semibold">Display name</span>
              <input
                type="text"
                minLength={2}
                maxLength={80}
                value={displayName}
                onChange={(e) => setDraftName(e.target.value)}
                className="h-11 w-full rounded-[12px] border border-border bg-bg px-3.5 text-[15px]"
              />
            </label>
            <Button type="submit" variant="secondary" disabled={savingName || displayName.trim() === s.user.name}>
              {savingName ? "Saving…" : "Update name"}
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-[13px] text-muted">
            <span>Billing tier ({s.user.planTier}) &amp; subscription upgrades will connect cleanly to this profile.</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await s.signOut();
                router.replace("/login");
              }}
            >
              <LogOut size={15} />
              Sign out
            </Button>
          </div>
        </Card>
      )}

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Look and feel</h2>
        <Segmented<ThemeMode> label="Theme" value={mode} onChange={setMode} options={[{ value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
        <Segmented label="Colour palette" value={palette} onChange={setPalette} options={PALETTES.map((p) => ({ value: p, label: PALETTE_LABEL[p] ?? p }))} />
        <label className="flex min-h-11 items-center gap-3 text-[15px]"><input type="checkbox" className="size-5" checked={s.settings.readableFont} onChange={(e) => s.setSettings({ readableFont: e.target.checked })} />Easier-to-read font</label>
      </Card>

      <InstallAppCard />

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Your time</h2>
        <TimeForm profile={s.profile} onChange={s.setProfile} />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void s.previewReplan("edit")}>Replan with these changes</Button>
        </div>
        <p className="text-[13px] text-muted">Changes only touch future days. Past sessions and locked ones stay put.</p>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Your data</h2>
        <p className="text-[13px] text-muted">Your exam schedule, availability, and check-ins stay synced to your signed-in profile.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={!s.plan} onClick={() => s.plan && downloadPlanIcs(s.plan, s.modules, s.exams, site.name)}><CalendarPlus size={16} />Import to calendar (.ics)</Button>
          <Button variant="secondary" disabled={!s.plan} onClick={() => s.plan && downloadTaskListPdf(s.plan, s.modules, s.exams, site.name)}><FileDown size={16} />Download task-list.pdf</Button>
          <Button variant="secondary" onClick={() => save("study-plan.json", s.exportJson(), "application/json")}><Download size={16} />Export JSON</Button>
          <Button variant="secondary" onClick={() => file.current?.click()}><Upload size={16} />Import JSON</Button>
          <input ref={file} type="file" accept="application/json,.json" hidden aria-label="Import plan JSON" onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            try { s.importJson(await f.text()); setErr(null); toast({ message: "Plan imported" }); } catch { setErr("That file isn't a plan this app can read."); }
            e.target.value = "";
          }} />
          <Button variant="secondary" onClick={() => window.print()}>Print plan</Button>
        </div>
        {err && <p className="text-[13px] text-danger" role="alert">{err}</p>}
        <div className="border-t border-border pt-3">
          {!confirmReset ? <Button variant="ghost" onClick={() => setConfirmReset(true)}><Trash2 size={16} />Start over…</Button> : (
            <div className="space-y-2" role="alertdialog" aria-label="Confirm reset">
              <p className="text-[15px]">This clears your timetable, modules and plan from your profile. You&apos;ll have 10 seconds to undo.</p>
              <div className="flex gap-2"><Button variant="secondary" onClick={() => setConfirmReset(false)}>Keep my plan</Button><Button onClick={() => { s.reset(); }}>Clear everything</Button></div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
