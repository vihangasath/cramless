"use client";

import { FileUp, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { ExtractionResultSchema, type ExtractionResult } from "@/schemas";
import { site } from "@/config/site";
import { dateAmbiguity, rowsFromExtraction, selectForProgramme } from "@/lib/exams";
import { useApp } from "@/store";
import { cn } from "@/lib/utils";

const STAGES = ["Reading your timetable…", "Finding exam dates…", "Almost there…"];

/** Downscale to ≤ 2000 px and re-encode: also strips EXIF/location data. Falls back to the original file. */
async function preprocessImage(file: File): Promise<File | Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    return blob ?? file;
  } catch { return file; }
}

/** Puts an extraction result into the draft and goes to the review step. */
export function useAcceptExtraction() {
  const router = useRouter();
  const setDraftRows = useApp((s) => s.setDraftRows);
  return useCallback((res: ExtractionResult) => {
    let rows = rowsFromExtraction(res);
    const programme = res.programmes.length === 1 ? res.programmes[0] : null;
    rows = programme ? selectForProgramme(rows, programme) : res.programmes.length > 1 ? rows : rows.map((r) => ({ ...r, selected: true }));
    setDraftRows(rows, { programme, programmes: res.programmes, periodLabel: res.examPeriodLabel, ambiguity: dateAmbiguity(res), warnings: res.warnings });
    router.push("/start/review");
  }, [router, setDraftRows]);
}

export function TimetableUpload({ onFallback }: { onFallback: () => void }) {
  const accept = useAcceptExtraction();
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 4000);
    return () => clearInterval(id);
  }, [busy]);

  const send = useCallback(async (file: File) => {
    setError(null);
    if (file.size > site.limits.maxUploadMb * 1024 * 1024) return setError(`That file is over ${site.limits.maxUploadMb} MB. Try a smaller screenshot.`);
    const isPdf = file.type === "application/pdf" || (!file.type && /\.pdf$/i.test(file.name));
    const isImage =
      /^image\/(png|jpe?g|webp|heic|heif|gif)$/i.test(file.type) ||
      (!file.type && /\.(png|jpe?g|webp|heic|heif|gif)$/i.test(file.name));
    if (!isPdf && !isImage) return setError("We can't read this file type. Try a PDF, a screenshot, or type your exams in.");
    setBusy(true); setStage(0);
    setThumb(isImage ? URL.createObjectURL(file) : null);
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const body = new FormData();
      const payload = isImage ? await preprocessImage(file) : file;
      body.append("file", payload, file.name);
      const res = await fetch("/api/extract-timetable", { method: "POST", body, signal: ctrl.signal });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message ?? "This one's hard to read. Typing the exams takes about 2 minutes.");
      accept(ExtractionResultSchema.parse(json.result));
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError(!navigator.onLine ? "You seem to be offline. You can still type your exams in." : (e as Error).message || "This one's hard to read. Typing the exams takes about 2 minutes.");
      setBusy(false);
    }
  }, [accept]);

  // paste a screenshot straight from the clipboard
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/"));
      if (f) { e.preventDefault(); void send(f); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [send]);

  const dz = useDropzone({ onDrop: (f) => f[0] && void send(f[0]), multiple: false, disabled: busy, noClick: false, accept: { "application/pdf": [], "image/*": [] } });

  return (
    <div className="space-y-3">
      <div {...dz.getRootProps()} className={cn("relative grid min-h-60 cursor-pointer place-items-center overflow-hidden rounded-[16px] border-2 border-dashed p-6 text-center transition-colors", dz.isDragActive ? "border-[var(--brand-ink,#082A1C)] bg-[var(--brand-lime,#CDFF8C)]/25" : "border-border bg-surface hover:border-[var(--brand-ink,#082A1C)]/40", busy && "cursor-wait")}>
        <input {...dz.getInputProps()} aria-label="Upload your exam timetable" />
        {busy ? (
          <div className="space-y-3" role="status" aria-live="polite">
            {thumb ? <div className="relative mx-auto h-32 w-48 overflow-hidden rounded-[12px] border border-border"><img src={thumb} alt="" className="size-full object-cover" /><span className="absolute inset-x-0 top-0 h-1.5 animate-pulse bg-[var(--brand-lime,#CDFF8C)]" /></div> : <Loader2 className="mx-auto animate-spin text-primary" />}
            <p className="font-semibold">{STAGES[stage]}</p>
            <button type="button" className="min-h-11 text-[13px] font-semibold text-muted hover:text-text" onClick={(e) => { e.stopPropagation(); abort.current?.abort(); setBusy(false); }}>Cancel</button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-[var(--brand-ink,#082A1C)] text-[var(--brand-lime,#CDFF8C)]">
              <FileUp size={26} strokeWidth={1.75} aria-hidden />
            </span>
            <p className="font-display text-xl font-semibold tracking-[-0.02em]">Drop your exam timetable here</p>
            <p className="text-muted">PDF, screenshot or photo — or paste an image. Up to {site.limits.maxUploadMb} MB.</p>
            <p className="text-xs text-muted">Your file is read once to find the exams, then discarded.</p>
          </div>
        )}
      </div>
      {error && (
        <div role="alert" className="rounded-lg border border-warning bg-surface p-3 text-[13px]">
          <p>{error}</p>
          <button type="button" onClick={onFallback} className="mt-1 min-h-11 font-semibold text-accent hover:underline">Type my exams instead</button>
        </div>
      )}
    </div>
  );
}
