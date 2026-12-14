/** Date/time helpers. All plan math is done in the profile timezone. Dates are "YYYY-MM-DD" strings. */

export const hhmmToMin = (s: string): number => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};
export const minToHHmm = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

const utc = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return Date.UTC(y, m - 1, day);
};
export const addDays = (d: string, n: number): string => new Date(utc(d) + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string): number => Math.round((utc(b) - utc(a)) / 86400000);
export const weekdayOf = (d: string): number => new Date(utc(d)).getUTCDay(); // 0 = Sunday

const offsetCache = new Map<string, number>();
/** UTC offset in minutes for a timezone on a given local date (evaluated at local noon). */
export function offsetMinutes(tz: string, date: string): number {
  const key = `${tz}|${date}`;
  const hit = offsetCache.get(key);
  if (hit !== undefined) return hit;
  let off = 0;
  try {
    const fmt = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" });
    const part = fmt.formatToParts(new Date(utc(date) + 12 * 3600000)).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
    const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(part);
    if (m) off = (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
  } catch {
    off = 0;
  }
  offsetCache.set(key, off);
  return off;
}

/** Build an ISO datetime with offset for a local date + minute-of-day (minute may be 1440+). */
export function toIso(date: string, minute: number, tz: string): string {
  let d = date;
  let m = minute;
  while (m >= 1440) { d = addDays(d, 1); m -= 1440; }
  const off = offsetMinutes(tz, d);
  const sign = off < 0 ? "-" : "+";
  const a = Math.abs(off);
  return `${d}T${minToHHmm(m)}:00${sign}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}

/** Local date + minute-of-day of an ISO datetime in a timezone. */
export function localParts(iso: string, tz: string): { date: string; minute: number } {
  const ms = new Date(iso).getTime();
  const guess = new Date(ms).toISOString().slice(0, 10);
  const off = offsetMinutes(tz, guess);
  const local = new Date(ms + off * 60000);
  return { date: local.toISOString().slice(0, 10), minute: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

/** Minutes from local midnight of `date` to an ISO moment (1470 = 00:30 the next day). */
export function minuteOn(iso: string, date: string, tz: string): number {
  return Math.round((new Date(iso).getTime() - new Date(toIso(date, 0, tz)).getTime()) / 60000);
}

export const round15h = (hours: number): number => Math.round(hours * 4) / 4;

/** Stable hash (FNV-1a) of any JSON-able value. */
export function hashOf(value: unknown): string {
  const s = stable(value);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, "0");
}
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v) ?? "null";
}

/** ISO datetime (with the timezone's offset) for a JS Date. */
export function isoNow(d: Date, tz: string): string {
  const p = localParts(d.toISOString(), tz);
  return toIso(p.date, p.minute, tz);
}
export const todayIn = (tz: string, d = new Date()): string => localParts(d.toISOString(), tz).date;
