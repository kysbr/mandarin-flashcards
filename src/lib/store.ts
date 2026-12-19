// Progress lives in localStorage so it survives reloads with no account needed.
// Components read it through useProgress(), which re-renders on every change.

import { useSyncExternalStore } from "react";
import { dayKey } from "./dates";
import { review, type CardState } from "./srs";
import type { Activity } from "./streaks";

export interface Progress {
  version: 1;
  cards: Record<string, CardState>;
  activity: Activity;
  hidePinyin: boolean;
}

const KEY = "ziflash:progress";
const empty = (): Progress => ({ version: 1, cards: {}, activity: {}, hidePinyin: false });

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const data = JSON.parse(raw);
    return data?.version === 1 ? { ...empty(), ...data } : empty();
  } catch {
    return empty();
  }
}

let state: Progress = load();
const listeners = new Set<() => void>();

function set(next: Progress) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  listeners.forEach((l) => l());
}

// Keep several open tabs in sync.
window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    state = load();
    listeners.forEach((l) => l());
  }
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useProgress = () => useSyncExternalStore(subscribe, () => state);
export const getProgress = () => state;

/**
 * Record an answer. `updateSchedule` is false for repeats within a session:
 * only the first answer moves a word between boxes, but every answer counts
 * toward the day's activity.
 */
export function recordAnswer(id: string, knew: boolean, updateSchedule: boolean) {
  const today = dayKey();
  set({
    ...state,
    cards: updateSchedule ? { ...state.cards, [id]: review(state.cards[id], knew, today) } : state.cards,
    activity: { ...state.activity, [today]: (state.activity[today] ?? 0) + 1 },
  });
}

export const setHidePinyin = (hidePinyin: boolean) => set({ ...state, hidePinyin });

export const resetProgress = () => set({ ...empty(), hidePinyin: state.hidePinyin });
