import { addDays, diffDays, type DayKey } from "./dates";

/** Reviews answered per day. A day counts toward a streak if it has at least one. */
export type Activity = Record<DayKey, number>;

/**
 * Consecutive active days ending today. If today has no reviews yet, the
 * streak is still alive as long as yesterday had some.
 */
export function currentStreak(activity: Activity, today: DayKey): number {
  let day = activity[today] ? today : addDays(today, -1);
  let n = 0;
  while (activity[day]) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function longestStreak(activity: Activity): number {
  const days = Object.keys(activity).filter((d) => activity[d] > 0).sort();
  let best = 0, run = 0;
  days.forEach((d, i) => {
    run = i > 0 && diffDays(days[i - 1], d) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/** True if the user has reviewed today, so the streak is safe. */
export const practicedToday = (activity: Activity, today: DayKey) => (activity[today] ?? 0) > 0;
