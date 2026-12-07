import type { Exam, Module, Plan } from "@/schemas";

/** Wall-clock "YYYY-MM-DDTHH:mm" -> floating local time "YYYYMMDDTHHmm00" (opens in the user's own calendar timezone). */
const stamp = (iso: string) => `${iso.slice(0, 4)}${iso.slice(5, 7)}${iso.slice(8, 10)}T${iso.slice(11, 13)}${iso.slice(14, 16)}00`;
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const fold = (l: string) => (l.length <= 74 ? l : l.match(/.{1,73}/g)!.join("\r\n "));

/** Plan + exams as an iCalendar file. Pure and local: nothing leaves the device. */
export function planToIcs(plan: Plan, modules: Module[], exams: Exam[], productName: string): string {
  const name = (id: string | null) => modules.find((m) => m.id === id)?.name ?? "Flex time";
  const code = (id: string | null) => modules.find((m) => m.id === id)?.code;
  const L: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${productName}//Study plan//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(productName)} Study Plan`,
  ];
  const add = (uid: string, start: string, end: string, summary: string, desc?: string, location?: string | null) =>
    L.push(
      "BEGIN:VEVENT",
      `UID:${uid}@local`,
      `DTSTAMP:${stamp(plan.generatedAt)}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      "STATUS:CONFIRMED",
      `SUMMARY:${esc(summary)}`,
      ...(desc ? [`DESCRIPTION:${esc(desc)}`] : []),
      ...(location ? [`LOCATION:${esc(location)}`] : []),
      "END:VEVENT",
    );
  for (const d of plan.days) {
    for (const b of d.blocks) {
      const c = code(b.moduleId);
      const typeLabel = b.type === "buffer" ? "Flex" : b.type === "final-revision" ? "Final revision" : b.type[0]!.toUpperCase() + b.type.slice(1);
      add(b.id, b.start, b.end, `${typeLabel}: ${c ? `${c} ` : ""}${name(b.moduleId)}`, b.title);
    }
  }
  for (const e of exams) {
    const c = code(e.moduleId);
    add(`exam-${e.id}`, e.start, e.end, `EXAM: ${c ? `${c} ` : ""}${name(e.moduleId)}`, e.venue ? `Venue: ${e.venue}` : undefined, e.venue);
  }
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}

export function downloadPlanIcs(plan: Plan, modules: Module[], exams: Exam[], productName: string) {
  const ics = planToIcs(plan, modules, exams, productName);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "study-plan.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
