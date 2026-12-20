import { describe, expect, it } from "vitest";
import { adoptGuest, emptyProgress, hasProgress, mergeProgress, parseProgress, type Progress } from "./merge";
import type { CardState } from "./srs";

const card = (last: string, reviews = 1, box = 1): CardState => ({ box, due: last, reviews, lapses: 0, last });
const prog = (p: Partial<Progress>): Progress => ({ ...emptyProgress(), ...p });

describe("mergeProgress", () => {
  it("keeps words from both sides and the more recent review of shared words", () => {
    const a = prog({ cards: { x: card("2026-12-01"), y: card("2026-12-10", 3, 2) } });
    const b = prog({ cards: { y: card("2026-12-12", 4, 3), z: card("2026-12-05") } });
    const m = mergeProgress(a, b);
    expect(Object.keys(m.cards).sort()).toEqual(["x", "y", "z"]);
    expect(m.cards.y.box).toBe(3);
  });

  it("breaks a same-day tie by number of reviews", () => {
    const a = prog({ cards: { y: card("2026-12-10", 5, 4) } });
    const b = prog({ cards: { y: card("2026-12-10", 2, 1) } });
    expect(mergeProgress(a, b).cards.y.box).toBe(4);
    expect(mergeProgress(b, a).cards.y.box).toBe(4);
  });

  it("keeps the larger count for a day so repeated merges never inflate it", () => {
    const a = prog({ activity: { "2026-12-10": 5, "2026-12-11": 2 } });
    const b = prog({ activity: { "2026-12-10": 8 } });
    const once = mergeProgress(a, b);
    expect(once.activity).toEqual({ "2026-12-10": 8, "2026-12-11": 2 });
    expect(mergeProgress(once, b)).toEqual(once);
  });

  it("keeps the base side's settings", () => {
    expect(mergeProgress(prog({ hidePinyin: true }), prog({ hidePinyin: false })).hidePinyin).toBe(true);
  });

  it("lets a newer reset win over older data from another device", () => {
    const resetHere = prog({ resetAt: 2000 });
    const oldThere = prog({ resetAt: 1000, cards: { x: card("2026-12-01") } });
    expect(mergeProgress(resetHere, oldThere).cards).toEqual({});
    expect(mergeProgress(oldThere, resetHere).cards).toEqual({});
  });
});

describe("adoptGuest", () => {
  it("adds guest progress to an account even if the guest reset more recently", () => {
    const account = prog({ resetAt: 1000, cards: { x: card("2026-12-01") } });
    const guest = prog({ resetAt: 5000, cards: { y: card("2026-12-02") } });
    const m = adoptGuest(account, guest);
    expect(Object.keys(m.cards).sort()).toEqual(["x", "y"]);
    expect(m.resetAt).toBe(1000);
  });
});

describe("parseProgress", () => {
  it("falls back to empty progress for missing or unknown data", () => {
    expect(parseProgress(null)).toEqual(emptyProgress());
    expect(parseProgress({ version: 99 })).toEqual(emptyProgress());
    expect(hasProgress(parseProgress(undefined))).toBe(false);
  });
});
