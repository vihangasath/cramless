"use client";

import { ClipboardPaste, Keyboard, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { OnboardingShell } from "@/components/onboarding/shell";
import { SmoothView } from "@/components/smooth-view";
import { TimetableUpload, useAcceptExtraction } from "@/components/onboarding/upload";
import { ExamEditor } from "@/components/onboarding/exam-editor";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { todayIn } from "@/engine/time";
import { ExtractionResultSchema } from "@/schemas";
import { blankRow, parsePastedTable } from "@/lib/exams";
import { buildSampleTimetable } from "@/lib/sample-timetable";
import { useApp } from "@/store";

type Mode = "upload" | "type" | "paste";

export default function StartPage() {
  const router = useRouter();
  const tz = useApp((s) => s.profile.timezone);
  const rows = useApp((s) => s.draft.rows);
  const setDraftRows = useApp((s) => s.setDraftRows);
  const acceptExtraction = useAcceptExtraction();
  const [mode, setMode] = useState<Mode>("upload");
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const manualRows = mode === "type" && rows.length === 0 ? [blankRow()] : rows;
  const valid = manualRows.filter((r) => r.code && r.date);

  const loadDemo = () => {
    setDemoLoading(true);
    acceptExtraction(buildSampleTimetable(todayIn(tz)));
  };

  const parsePaste = async () => {
    const { rows: parsed, skipped } = parsePastedTable(text, tz);
    if (parsed.length) {
      setDraftRows(parsed, { programme: null, programmes: [], ambiguity: null, warnings: [] });
      setNote(skipped ? `Read ${parsed.length} exams. ${skipped} line(s) were skipped — check the table.` : null);
      setMode("type");
      return;
    }
    // not a table we can read locally: ask the reader (needs the server to be set up)
    try {
      const res = await fetch("/api/extract-timetable", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      acceptExtraction(ExtractionResultSchema.parse(json.result));
    } catch (e) {
      setNote((e as Error).message || "We couldn't read that. Try typing the exams in.");
    }
  };

  return (
    <OnboardingShell
      step={1}
      eyebrow="Step 1 · Timetable intake"
      title="Let’s start with your exams"
      subtitle="Upload your timetable and we’ll find your exams. Takes about a minute."
      footer={mode !== "upload" && (
        <>
          <span className="text-[13px] font-medium text-muted numeric">{valid.length} exam{valid.length === 1 ? "" : "s"} ready</span>
          <Button disabled={!valid.length} onClick={() => { setDraftRows(manualRows.map((r) => ({ ...r, selected: true })), { programmes: [], programme: null }); router.push("/start/review"); }}>Continue</Button>
        </>
      )}
    >
      <div>
        <Segmented<Mode> label="How do you want to add exams?" value={mode} onChange={(m) => { setMode(m); setNote(null); }} variant="tiles" options={[
          { value: "upload", label: "Upload", icon: <Upload size={18} /> },
          { value: "type", label: "Type them", icon: <Keyboard size={18} /> },
          { value: "paste", label: "Paste a table", icon: <ClipboardPaste size={18} /> },
        ]} />
      </div>
      <SmoothView viewKey={mode} className="mt-6 space-y-4">
        {mode === "upload" && (
          <>
            <TimetableUpload onFallback={() => setMode("type")} />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-surface px-4 py-3 text-[13px]">
              <span className="text-muted">No timetable handy right now?</span>
              <button className="inline-flex min-h-10 items-center rounded-full bg-[var(--brand-lime,#CDFF8C)] px-4 font-semibold text-[var(--brand-ink,#082A1C)] transition-colors hover:bg-[var(--brand-ink,#082A1C)] hover:text-white" onClick={loadDemo} disabled={demoLoading}>Try the sample timetable →</button>
            </div>
          </>
        )}
        {mode === "type" && (
          <>
            {note && <p role="status" className="text-[13px] text-muted">{note}</p>}
            <ExamEditor rows={manualRows} onChange={(r) => setDraftRows(r)} today={todayIn(tz)} />
          </>
        )}
        {mode === "paste" && (
          <div className="space-y-3 rounded-[16px] border border-border bg-surface p-5">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-semibold">Paste your timetable</span>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder={"CS201  Data Structures & Algorithms  12/05/2027  09:00  12:00\nMA104  Linear Algebra  14/05/2027  09:00  12:00"} className="w-full rounded-[12px] border border-border bg-bg p-3.5 font-mono text-[13px]" />
            </label>
            {note && <p role="alert" className="text-[13px] text-warning">{note}</p>}
            <Button onClick={parsePaste} disabled={!text.trim()}>Read my exams</Button>
          </div>
        )}
      </SmoothView>
    </OnboardingShell>
  );
}
