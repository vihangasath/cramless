"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useDropzone } from "react-dropzone";

export interface NotesCount { slides: number; pages: number; lectures: number; files: number }

/** Counts slides/pages in the browser. Files are never uploaded. */
async function countFile(file: File): Promise<{ slides: number; pages: number }> {
  if (/\.pptx$/i.test(file.name)) {
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    return { slides: Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length, pages: 0 };
  }
  if (/\.pdf$/i.test(file.name)) {
    const text = new TextDecoder("latin1").decode(await file.arrayBuffer());
    const n = (text.match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    return { slides: 0, pages: n };
  }
  if (/\.docx$/i.test(file.name)) {
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const app = await zip.file("docProps/app.xml")?.async("string");
    return { slides: 0, pages: Number(/<Pages>(\d+)<\/Pages>/.exec(app ?? "")?.[1] ?? 0) };
  }
  return { slides: 0, pages: 0 };
}

export function NotesCounter({ onCounted }: { onCounted: (c: NotesCount) => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<NotesCount | null>(null);
  const dz = useDropzone({
    accept: { "application/pdf": [".pdf"], "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"] },
    onDrop: async (files) => {
      setBusy(true);
      let slides = 0, pages = 0;
      for (const f of files) { const c = await countFile(f).catch(() => ({ slides: 0, pages: 0 })); slides += c.slides; pages += c.pages; }
      const lectures = Math.max(1, Math.round(slides ? slides / 25 : pages / 12));
      const r = { slides, pages, lectures, files: files.length };
      setResult(r); onCounted(r); setBusy(false);
    },
  });
  return (
    <div className="w-full">
      <div {...dz.getRootProps()} className="grid min-h-24 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-border p-4 text-center text-[13px] hover:bg-surface-2">
        <input {...dz.getInputProps()} aria-label="Upload lecture notes" />
        {busy ? <Loader2 className="animate-spin" /> : <p>Drop PDF, PPTX or DOCX notes here. <span className="text-muted">We count them on your device — nothing is uploaded.</span></p>}
      </div>
      {result && <p role="status" className="mt-2 text-[13px]">{result.slides || result.pages ? `We found ${result.slides ? `${result.slides} slides` : `${result.pages} pages`} across ${result.files} file${result.files === 1 ? "" : "s"} ≈ ${result.lectures} lectures.` : "We couldn't count those files — use the Lectures tab instead."}</p>}
    </div>
  );
}
