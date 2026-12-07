import type { ReasonCodeT } from "@/schemas";

export interface ReasonCtx {
  moduleName?: string;
  daysToExam?: number;
  credits?: number;
  stanceLabel?: string;
  daysSinceLearn?: number;
  clusterSize?: number;
}

export const STANCE_LABEL: Record<string, string> = {
  ace: "ace it",
  solid: "get a solid grade",
  pass: "just pass",
  "drop-if-needed": "drop it if needed",
};

/** Plain-language "Why this?" text for each reason code (docs/04 §9). */
export function explainReason(code: ReasonCodeT, c: ReasonCtx = {}): string {
  switch (code) {
    case "EXAM_SOON": return `${c.moduleName ?? "This"} exam is in ${c.daysToExam ?? "a few"} day${c.daysToExam === 1 ? "" : "s"}`;
    case "HIGH_WEIGHT": return `${c.credits ?? ""} credits and you want to ${c.stanceLabel ?? "do well"}`.trim();
    case "SPACED_REVIEW": return "Quick recall of what you learned recently — strengthens memory";
    case "INTERLEAVE": return "Switching subjects keeps your brain fresh";
    case "PEAK_ENERGY": return "Hard material at your best time of day";
    case "CLUSTER_PRELOAD": return `${c.clusterSize ?? "Several"} exams close together later — getting ahead now`;
    case "FINAL_REVISION": return "Right before the exam: recall, weak spots, early night";
    case "MOCK": return "Timed past paper at the real exam time";
    case "HIGH_YIELD": return "Short on time: focusing on what earns the most marks";
    case "BUFFER": return "Flex time for overruns — use it to catch up or rest";
  }
}

export const TECHNIQUE_TIP: Record<string, string> = {
  learn: "Read a section, close the notes, then write what you remember in your own words. Explaining it simply beats re-reading.",
  practice: "Attempt the question before looking at any solution. Getting it wrong first helps you remember the fix.",
  review: "Test yourself without notes first, then check. Short, effortful recall beats re-reading.",
  mock: "Treat it like the real thing: timer on, phone away, no notes. Mark it afterwards and list what slipped.",
  "final-revision": "Go through weak spots and formulas, recall key ideas out loud, then stop early and sleep well.",
  buffer: "Use this to catch up on anything that overran, or simply rest. Rest counts too.",
};
