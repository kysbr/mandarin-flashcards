// Combining two copies of someone's progress: the one in this browser and the
// one saved in their account (or a guest's progress joining a new account).
//
// Merging is idempotent: merging the same data twice changes nothing, so it is
// safe to merge on every log-in, every focus and before every save.

import type { CardState } from "./srs";
import type { Activity } from "./streaks";

export interface Progress {
  version: 1;
  cards: Record<string, CardState>;
  activity: Activity;
  hidePinyin: boolean;
  /** When the user last pressed "Reset progress" (ms since epoch). */
  resetAt?: number;
}

export const emptyProgress = (): Progress => ({ version: 1, cards: {}, activity: {}, hidePinyin: false });

export const hasProgress = (p: Progress) =>
  Object.keys(p.cards).length > 0 || Object.keys(p.activity).length > 0;

/** Read stored JSON, falling back to empty progress for anything unexpected. */
export function parseProgress(data: unknown): Progress {
  if (!data || typeof data !== "object" || (data as Progress).version !== 1) return emptyProgress();
  const p = data as Partial<Progress>;
  return {
    ...emptyProgress(),
    ...p,
    cards: p.cards && typeof p.cards === "object" ? p.cards : {},
    activity: p.activity && typeof p.activity === "object" ? p.activity : {},
  };
}

/** The more recent review of the same word wins; on a tie, the one with more reviews. */
function newerCard(a: CardState, b: CardState): CardState {
  if (a.last !== b.last) return a.last > b.last ? a : b;
  return b.reviews > a.reviews ? b : a;
}

/**
 * Merge `incoming` into `base`. `base` keeps its settings (hide pinyin).
 *
 * If either side was reset more recently than the other, the newer side wins
 * outright, so a reset on one device isn't undone by old data on another.
 */
export function mergeProgress(base: Progress, incoming: Progress): Progress {
  const ra = base.resetAt ?? 0;
  const rb = incoming.resetAt ?? 0;
  if (ra !== rb) return ra > rb ? base : { ...incoming, hidePinyin: base.hidePinyin };

  const cards = { ...base.cards };
  for (const [id, card] of Object.entries(incoming.cards)) {
    cards[id] = cards[id] ? newerCard(cards[id], card) : card;
  }

  // The same day's count can come from both sides; the larger one is kept so
  // repeated merges never inflate it.
  const activity = { ...base.activity };
  for (const [day, n] of Object.entries(incoming.activity)) {
    activity[day] = Math.max(activity[day] ?? 0, n);
  }

  return { ...base, cards, activity };
}

/** A guest's progress joining an account: the guest's reset history doesn't apply there. */
export const adoptGuest = (account: Progress, guest: Progress): Progress =>
  mergeProgress(account, { ...guest, resetAt: account.resetAt });

/** Cheap equality check used to skip redundant saves. */
export const sameProgress = (a: Progress, b: Progress) => JSON.stringify(a) === JSON.stringify(b);
