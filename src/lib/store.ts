// Progress store. Components read it through useProgress(), which re-renders on every change.
//
// Guests: progress lives in this browser only (localStorage).
// Signed in: progress is cached in this browser per account and saved to the
// account in Supabase, so it follows the user to other devices. When a guest
// logs in or signs up, their guest progress moves into the account.
//
// The browser copy is always written first, so an answer given just before
// the tab closes is never lost: it is merged into the account on the next visit.

import { useSyncExternalStore } from "react";
import { dayKey } from "./dates";
import { adoptGuest, emptyProgress, hasProgress, mergeProgress, parseProgress, sameProgress, type Progress } from "./merge";
import { review } from "./srs";
import { supabase } from "./supabase";

export type { Progress } from "./merge";

const GUEST_KEY = "ziflash:progress";
const userKey = (id: string) => `ziflash:progress:user:${id}`;
const SAVE_DELAY = 1200;

/** The signed-in user's id, or null for a guest. */
let owner: string | null = null;
const storageKey = () => (owner ? userKey(owner) : GUEST_KEY);

function load(key: string): Progress {
  try {
    const raw = localStorage.getItem(key);
    return raw ? parseProgress(JSON.parse(raw)) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

function save(key: string, p: Progress) {
  try {
    localStorage.setItem(key, JSON.stringify(p));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

let state: Progress = load(GUEST_KEY);
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Replace the progress. `toCloud` is false when the change came from the cloud itself. */
function set(next: Progress, toCloud = true) {
  state = next;
  save(storageKey(), state);
  notify();
  if (toCloud && owner) scheduleSave();
}

// Keep several open tabs in sync.
window.addEventListener("storage", (e) => {
  if (e.key === storageKey()) {
    state = load(storageKey());
    notify();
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

export const resetProgress = () => set({ ...emptyProgress(), hidePinyin: state.hidePinyin, resetAt: Date.now() });

// ---------- Cloud sync (signed-in users only) ----------

export type SyncStatus = "idle" | "syncing" | "saved" | "error";
let syncStatus: SyncStatus = "idle";
const syncListeners = new Set<() => void>();
function setSyncStatus(s: SyncStatus) {
  syncStatus = s;
  syncListeners.forEach((l) => l());
}
export const useSyncStatus = () =>
  useSyncExternalStore(
    (l) => {
      syncListeners.add(l);
      return () => syncListeners.delete(l);
    },
    () => syncStatus,
  );

async function fetchRemote(id: string): Promise<Progress> {
  const { data, error } = await supabase!.from("progress").select("data").eq("user_id", id).maybeSingle();
  if (error) throw error;
  return parseProgress(data?.data);
}

async function upload(id: string, p: Progress) {
  const { error } = await supabase!
    .from("progress")
    .upsert({ user_id: id, data: p, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/**
 * Pull the account's progress, merge it with this browser's copy (and any
 * guest progress waiting to be adopted), then save the result back. Merging
 * first means two devices saving around the same time don't overwrite each other.
 */
async function sync(id: string) {
  setSyncStatus("syncing");
  try {
    const remote = await fetchRemote(id);
    if (owner !== id) return; // signed out or switched account meanwhile

    let merged = mergeProgress(state, remote);
    const guest = load(GUEST_KEY);
    if (hasProgress(guest)) merged = adoptGuest(merged, guest);

    if (!sameProgress(merged, state)) set(merged, false);
    if (!sameProgress(merged, remote)) await upload(id, merged);
    if (hasProgress(guest)) localStorage.removeItem(GUEST_KEY); // only once it's safely in the account
    setSyncStatus("saved");
  } catch {
    if (owner === id) setSyncStatus("error");
  }
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
// Syncs run one after another, never in parallel.
let queue: Promise<void> = Promise.resolve();
const queueSync = (id: string) => (queue = queue.then(() => sync(id)));

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => owner && queueSync(owner), SAVE_DELAY);
}

/** Called by the auth layer whenever the signed-in user changes. */
export function switchAccount(id: string | null) {
  if (id === owner) return;
  clearTimeout(saveTimer);
  owner = id;
  state = load(storageKey());
  notify();
  setSyncStatus("idle");
  if (id) queueSync(id);
}

// Pick up progress made on another device when the user comes back to this tab.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && owner) queueSync(owner);
});

/** Before signing out: save anything not yet in the account. Resolves to whether that worked. */
export async function flushSync(): Promise<boolean> {
  if (!owner) return true;
  clearTimeout(saveTimer);
  await queueSync(owner);
  return syncStatus !== "error";
}

/** After signing out: remove that account's copy from this browser (it stays in the account). */
export const forgetLocalCopy = (id: string) => localStorage.removeItem(userKey(id));
