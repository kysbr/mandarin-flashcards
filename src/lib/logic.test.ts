import { describe, expect, it } from "vitest";
import { addDays, diffDays, relativeDay } from "./dates";
import { buildDeck, levelStats, review, type CardState, type Word } from "./srs";
import { currentStreak, longestStreak } from "./streaks";

const T = "2026-03-08"; // the day US clocks change, to catch DST bugs

describe("dates", () => {
  it("adds days across month, year and DST boundaries", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays(T, 1)).toBe("2026-03-09");
    expect(diffDays("2026-03-07", "2026-03-10")).toBe(3);
  });
  it("describes relative days", () => {
    expect(relativeDay(T, T)).toBe("today");
    expect(relativeDay(T, addDays(T, 1))).toBe("tomorrow");
    expect(relativeDay(T, addDays(T, 7))).toBe("in 7 days");
  });
});

describe("review", () => {
  it("promotes on success with growing intervals", () => {
    let s = review(undefined, true, T);
    expect(s).toMatchObject({ box: 1, due: addDays(T, 1), reviews: 1, lapses: 0 });
    s = review(s, true, T);
    expect(s).toMatchObject({ box: 2, due: addDays(T, 2) });
    s = review(s, true, T);
    expect(s).toMatchObject({ box: 3, due: addDays(T, 4) });
  });
  it("drops back to box 1 on a miss", () => {
    const s = review({ box: 5, due: T, reviews: 6, lapses: 0, last: T }, false, T);
    expect(s).toMatchObject({ box: 1, due: addDays(T, 1), lapses: 1, reviews: 7 });
  });
  it("caps at the top box", () => {
    let s: CardState | undefined;
    for (let i = 0; i < 20; i++) s = review(s, true, T);
    expect(s!.box).toBe(7);
    expect(s!.due).toBe(addDays(T, 60));
  });
});

const words: Word[] = Array.from({ length: 30 }, (_, i) => ({
  id: `1:w${i}`, level: 1, hanzi: `w${i}`, pinyin: "", english: "",
}));

describe("buildDeck", () => {
  it("returns the requested number of unique words", () => {
    const deck = buildDeck(words, {}, T, 15);
    expect(deck).toHaveLength(15);
    expect(new Set(deck.map((w) => w.id)).size).toBe(15);
  });
  it("puts every due word in the deck before new ones", () => {
    const cards: Record<string, CardState> = {};
    for (let i = 0; i < 5; i++) cards[`1:w${i}`] = { box: 2, due: addDays(T, -1), reviews: 2, lapses: 0, last: T };
    for (let i = 5; i < 25; i++) cards[`1:w${i}`] = { box: 4, due: addDays(T, 5), reviews: 4, lapses: 0, last: T };
    const ids = buildDeck(words, cards, T, 10).map((w) => w.id);
    for (let i = 0; i < 5; i++) expect(ids).toContain(`1:w${i}`);
    // the other 5 slots go to the 5 never-seen words, not to words not yet due
    for (let i = 25; i < 30; i++) expect(ids).toContain(`1:w${i}`);
  });
  it("still fills a deck when everything is learned and nothing is due", () => {
    const cards: Record<string, CardState> = {};
    words.forEach((w) => (cards[w.id] = { box: 6, due: addDays(T, 9), reviews: 6, lapses: 0, last: T }));
    expect(buildDeck(words, cards, T, 15)).toHaveLength(15);
  });
});

describe("levelStats", () => {
  it("buckets words by box", () => {
    const cards: Record<string, CardState> = {
      "1:w0": { box: 1, due: T, reviews: 1, lapses: 0, last: T },
      "1:w1": { box: 3, due: addDays(T, 2), reviews: 3, lapses: 0, last: T },
      "1:w2": { box: 6, due: addDays(T, 20), reviews: 6, lapses: 0, last: T },
    };
    expect(levelStats(words, cards, T)).toEqual({
      total: 30, fresh: 27, learning: 1, learned: 1, mastered: 1, due: 1,
    });
  });
});

describe("streaks", () => {
  it("counts back from today", () => {
    const a = { [T]: 3, [addDays(T, -1)]: 5, [addDays(T, -2)]: 1, [addDays(T, -4)]: 9 };
    expect(currentStreak(a, T)).toBe(3);
  });
  it("stays alive if only yesterday was practised", () => {
    expect(currentStreak({ [addDays(T, -1)]: 2, [addDays(T, -2)]: 2 }, T)).toBe(2);
  });
  it("is zero after a missed day", () => {
    expect(currentStreak({ [addDays(T, -2)]: 2 }, T)).toBe(0);
  });
  it("finds the longest run", () => {
    const a = { "2026-01-01": 1, "2026-01-02": 1, "2026-01-05": 1, "2026-01-06": 1, "2026-01-07": 1 };
    expect(longestStreak(a)).toBe(3);
    expect(longestStreak({})).toBe(0);
  });
});
