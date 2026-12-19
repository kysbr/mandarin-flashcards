// Calendar days as "YYYY-MM-DD" strings in the user's local time zone.
// Day arithmetic goes through UTC so daylight-saving changes never shift a day.

export type DayKey = string;

const pad = (n: number) => String(n).padStart(2, "0");

export function dayKey(d: Date = new Date()): DayKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toUtcDays(key: DayKey): number {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

function fromUtcDays(days: number): DayKey {
  const d = new Date(days * 86_400_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export const addDays = (key: DayKey, n: number): DayKey => fromUtcDays(toUtcDays(key) + n);

/** Whole days from `a` to `b` (positive when b is later). */
export const diffDays = (a: DayKey, b: DayKey): number => toUtcDays(b) - toUtcDays(a);

/** 0 = Sunday … 6 = Saturday */
export const weekday = (key: DayKey): number => new Date(toUtcDays(key) * 86_400_000).getUTCDay();

export function formatDay(key: DayKey, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, opts);
}

/** "today", "tomorrow", "in 4 days" */
export function relativeDay(from: DayKey, to: DayKey): string {
  const n = diffDays(from, to);
  if (n <= 0) return "today";
  if (n === 1) return "tomorrow";
  return `in ${n} days`;
}
