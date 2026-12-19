// Spaced repetition (Leitner boxes).
//
// Each word sits in a box. Answering "got it" moves it up one box and pushes
// its next review further out; "still learning" drops it back to box 1 so it
// returns tomorrow. Reviews land just before a word is likely to be forgotten,
// which is what makes memorising faster than re-reading random lists.

import { addDays, diffDays, type DayKey } from "./dates";
import { LEVELS, type Level, type RawWord } from "../data/words";

/** Days until the next review, indexed by box. */
export const INTERVALS = [0, 1, 2, 4, 7, 15, 30, 60] as const;
export const MAX_BOX = INTERVALS.length - 1;
/** Box at which a word counts as "learned" (remembered across a few days). */
export const LEARNED_BOX = 3;
/** Box at which a word counts as "mastered" (survived a two-week gap). */
export const MASTERED_BOX = 5;

export interface CardState {
  box: number;
  due: DayKey;
  reviews: number;
  lapses: number;
  last: DayKey;
}

export interface Word {
  id: string;
  level: number;
  hanzi: string;
  pinyin: string;
  english: string;
}

export const wordId = (level: number, hanzi: string) => `${level}:${hanzi}`;

export const toWord = (level: number, [hanzi, pinyin, english]: RawWord): Word => ({
  id: wordId(level, hanzi),
  level,
  hanzi,
  pinyin,
  english,
});

export const levelWords = (level: Level): Word[] => level.words.map((w) => toWord(level.id, w));

export const ALL_WORDS: Word[] = LEVELS.flatMap(levelWords);

export function review(prev: CardState | undefined, knew: boolean, today: DayKey): CardState {
  const box = knew ? Math.min((prev?.box ?? 0) + 1, MAX_BOX) : 1;
  return {
    box,
    due: addDays(today, INTERVALS[box]),
    reviews: (prev?.reviews ?? 0) + 1,
    lapses: (prev?.lapses ?? 0) + (knew ? 0 : 1),
    last: today,
  };
}

export const isDue = (s: CardState | undefined, today: DayKey) => !!s && diffDays(s.due, today) >= 0;

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pick a study deck: words due for review first (most overdue, weakest box
 * first), then brand-new words in random order, then — if the level is fully
 * up to date — the weakest words seen so far, for extra practice.
 */
export function buildDeck(
  words: Word[],
  cards: Record<string, CardState>,
  today: DayKey,
  size: number,
): Word[] {
  const due = words
    .filter((w) => isDue(cards[w.id], today))
    .sort((a, b) => {
      const sa = cards[a.id], sb = cards[b.id];
      return diffDays(sb.due, sa.due) || sa.box - sb.box;
    });
  const fresh = shuffle(words.filter((w) => !cards[w.id]));
  const extra = shuffle(words.filter((w) => cards[w.id] && !isDue(cards[w.id], today))).sort(
    (a, b) => cards[a.id].box - cards[b.id].box,
  );
  // Mix due words into the deck in random order so reviews don't feel rote.
  return shuffle([...due, ...fresh, ...extra].slice(0, size));
}

export interface LevelStats {
  total: number;
  fresh: number;
  learning: number;
  learned: number;
  mastered: number;
  due: number;
}

export function levelStats(words: Word[], cards: Record<string, CardState>, today: DayKey): LevelStats {
  const s: LevelStats = { total: words.length, fresh: 0, learning: 0, learned: 0, mastered: 0, due: 0 };
  for (const w of words) {
    const c = cards[w.id];
    if (!c) { s.fresh++; continue; }
    if (isDue(c, today)) s.due++;
    if (c.box >= MASTERED_BOX) s.mastered++;
    else if (c.box >= LEARNED_BOX) s.learned++;
    else s.learning++;
  }
  return s;
}
