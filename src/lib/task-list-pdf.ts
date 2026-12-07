import type { Block, Exam, Module, Plan } from "@/schemas";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 40;
const CONTENT_W = PAGE_W - MARGIN * 2;

const SESSION_NAME: Record<Block["type"], string> = {
  learn: "LEARN",
  practice: "PRACTICE",
  review: "REVIEW",
  mock: "MOCK EXAM",
  "final-revision": "FINAL REV",
  buffer: "FLEX",
};

const HEALTH_NAME: Record<Plan["health"]["status"], string> = {
  comfortable: "Comfortable",
  tight: "Tight",
  "over-capacity": "Over capacity",
};

/** Normalize non-ASCII punctuation to ASCII so built-in PDF Helvetica renders cleanly. */
function cleanText(s: string): string {
  return s
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u2248/g, "~")
    .replace(/\u00B7/g, "-")
    .replace(/[^\x20-\x7E]/g, " ");
}

function pdfStr(s: string): string {
  return `(${cleanText(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")})`;
}

function fmtDate(d: string): string {
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function truncate(s: string, maxChars: number): string {
  const c = cleanText(s);
  return c.length <= maxChars ? c : `${c.slice(0, maxChars - 3)}...`;
}

/**
 * Pure client-side PDF 1.4 generator producing a multi-page A4 `task-list.pdf`
 * styled in the site's forest-green (#082A1C) and electric-lime (#CDFF8C) theme.
 */
export function planToTaskListPdf(
  plan: Plan,
  modules: Module[],
  exams: Exam[],
  productName: string,
): Uint8Array {
  const modMap = new Map(modules.map((m) => [m.id, m]));
  const pages: string[][] = [];
  let ops: string[] = [];
  let y = PAGE_H - MARGIN;

  const newPage = () => {
    ops = [];
    pages.push(ops);
    y = PAGE_H - MARGIN;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN + 24) newPage();
  };

  const rect = (x: number, bottomY: number, w: number, h: number, rgb: string) => {
    ops.push(`q ${rgb} rg ${x.toFixed(2)} ${bottomY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f Q`);
  };

  const strokeRect = (x: number, bottomY: number, w: number, h: number, rgb: string, lw = 0.8) => {
    ops.push(`q ${rgb} RG ${lw} w ${x.toFixed(2)} ${bottomY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S Q`);
  };

  const text = (str: string, x: number, baselineY: number, size: number, bold = false, rgb = "0.031 0.165 0.110") => {
    const font = bold ? "F2" : "F1";
    ops.push(`BT /${font} ${size} Tf ${rgb} rg 1 0 0 1 ${x.toFixed(2)} ${baselineY.toFixed(2)} Tm ${pdfStr(str)} Tj ET`);
  };

  newPage();

  // Dark forest green header banner (#082A1C) with electric lime accent bar (#CDFF8C)
  const bannerH = 74;
  rect(MARGIN, y - bannerH, CONTENT_W, bannerH, "0.031 0.165 0.110");
  rect(MARGIN, y - bannerH, 6, bannerH, "0.804 1.000 0.549");
  text(`${productName} - Study Task List`, MARGIN + 18, y - 28, 18, true, "1 1 1");
  const totalHours = Math.round(
    plan.days.reduce(
      (a, d) =>
        a +
        d.blocks.reduce(
          (x, b) => x + (b.type === "buffer" ? 0 : (new Date(b.end).getTime() - new Date(b.start).getTime()) / 3.6e6),
          0,
        ),
      0,
    ),
  );
  const studyDays = plan.days.filter((d) => d.blocks.some((b) => b.type !== "buffer")).length;
  text(
    `${totalHours} h planned across ${studyDays} study days  |  ${exams.length} exams  |  Health: ${HEALTH_NAME[plan.health.status]}`,
    MARGIN + 18,
    y - 52,
    9.5,
    false,
    "0.804 1.000 0.549",
  );
  y -= bannerH + 18;

  // Upcoming exams summary section
  const sortedExams = [...exams].sort((a, b) => a.start.localeCompare(b.start));
  if (sortedExams.length > 0) {
    const boxH = 26 + sortedExams.length * 15 + 8;
    ensureSpace(boxH + 10);
    rect(MARGIN, y - boxH, CONTENT_W, boxH, "0.957 0.969 0.976");
    strokeRect(MARGIN, y - boxH, CONTENT_W, boxH, "0.867 0.890 0.906", 0.8);
    text("UPCOMING EXAMS", MARGIN + 12, y - 18, 9, true, "0.392 0.439 0.478");
    let ey = y - 34;
    for (const ex of sortedExams) {
      const m = modMap.get(ex.moduleId);
      const line = `${fmtDate(ex.start.slice(0, 10))}  ${ex.start.slice(11, 16)}-${ex.end.slice(11, 16)}   ${m?.code ?? ""} ${m?.name ?? ""}${ex.venue ? ` (${ex.venue})` : ""}`;
      text(truncate(line, 92), MARGIN + 12, ey, 9, false);
      ey -= 15;
    }
    y -= boxH + 18;
  }

  // Day-by-day checklist
  for (const day of plan.days) {
    if (day.blocks.length === 0) continue;
    const dayBlocks = [...day.blocks].sort((a, b) => a.start.localeCompare(b.start));
    const dayH = Math.round(
      (dayBlocks.reduce((s, b) => s + (new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000, 0) / 60) * 10,
    ) / 10;

    // Ensure at least header + first block fit on the same page
    ensureSpace(44);

    // Day section bar (#DDE3E7)
    rect(MARGIN, y - 22, CONTENT_W, 22, "0.867 0.890 0.906");
    text(fmtDate(day.date), MARGIN + 10, y - 14.5, 10, true);
    text(`${dayBlocks.length} tasks  |  ${dayH} h`, MARGIN + CONTENT_W - 105, y - 14.5, 9, false, "0.392 0.439 0.478");
    y -= 28;

    for (const b of dayBlocks) {
      ensureSpace(22);
      const m = b.moduleId ? modMap.get(b.moduleId) : undefined;
      const mins = Math.round((new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000);
      const timeRange = `${b.start.slice(11, 16)}-${b.end.slice(11, 16)} (${mins}m)`;

      // Checkbox square
      strokeRect(MARGIN + 6, y - 11, 9, 9, "0.031 0.165 0.110", 0.9);
      if (b.status === "done") {
        rect(MARGIN + 8, y - 9, 5, 5, "0.031 0.165 0.110");
      }

      // Time + session tag + task title
      text(timeRange, MARGIN + 22, y - 9.5, 8.5, true, "0.392 0.439 0.478");
      text(SESSION_NAME[b.type], MARGIN + 102, y - 9.5, 8, true, "0.031 0.165 0.110");
      const taskLabel = `${m ? `${m.code} - ` : ""}${b.title}`;
      text(truncate(taskLabel, 68), MARGIN + 160, y - 9.5, 9, false);

      // Subtle row divider
      ops.push(`q 0.910 0.925 0.935 RG 0.5 w ${MARGIN} ${(y - 15).toFixed(2)} m ${MARGIN + CONTENT_W} ${(y - 15).toFixed(2)} l S Q`);
      y -= 20;
    }

    y -= 8;
  }

  // Add page footers
  const totalPages = pages.length;
  pages.forEach((pOps, idx) => {
    const footer = `Page ${idx + 1} of ${totalPages}  -  Generated locally by ${cleanText(productName)}`;
    pOps.push(`BT /F1 8 Tf 0.392 0.439 0.478 rg 1 0 0 1 ${MARGIN} 20 Tm ${pdfStr(footer)} Tj ET`);
  });

  // Assemble PDF 1.4 objects with exact byte offsets
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLen = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteLen += bytes.length;
  };

  pushStr("%PDF-1.4\n");

  const objStart = () => {
    offsets.push(byteLen);
  };

  // Obj 1: Catalog
  objStart();
  pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // Obj 2: Pages (kids populated below)
  const firstPageObj = 5;
  const pageKids = pages.map((_, i) => `${firstPageObj + i * 2} 0 R`).join(" ");
  objStart();
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageKids}] /Count ${pages.length} >>\nendobj\n`);

  // Obj 3 & 4: Fonts (Helvetica & Helvetica-Bold)
  objStart();
  pushStr("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objStart();
  pushStr("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  // Page & Content objects
  pages.forEach((pOps, i) => {
    const pageObjNum = firstPageObj + i * 2;
    const contentObjNum = pageObjNum + 1;
    const streamStr = pOps.join("\n");
    const streamBytes = encoder.encode(streamStr);

    objStart();
    pushStr(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`,
    );

    objStart();
    pushStr(`${contentObjNum} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
    chunks.push(streamBytes);
    byteLen += streamBytes.length;
    pushStr("\nendstream\nendobj\n");
  });

  const xrefOffset = byteLen;
  pushStr(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const out = new Uint8Array(byteLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export function downloadTaskListPdf(plan: Plan, modules: Module[], exams: Exam[], productName: string) {
  const bytes = planToTaskListPdf(plan, modules, exams, productName);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "task-list.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
