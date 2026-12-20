# mandarin-flashcards

**Zì Flash** helps you memorize Mandarin words faster. It uses HSK 1–6 flashcards with spaced repetition, pronunciation and daily streaks.

## How it helps you remember

- **Spaced repetition.** Each word sits in a box (Leitner system). Answering "Got it" moves it up a box and pushes its next review further out: 1, 2, 4, 7, 15, 30, then 60 days. Answering "Still learning" sends it back to box 1, so it returns tomorrow.
- **Due words first.** A study set is made of words due for review, then new words. Once a level is fully up to date, it gives you the weakest words you've seen for extra practice.
- **Repeats in the same session.** A missed word comes back 3 cards later, up to twice. Only your first answer changes the schedule.
- **Recall, not recognition.** "Hide pinyin" makes you say the word before you flip the card. The speaker button (or `S`) plays the pronunciation.
- **Streaks and a dashboard.** Shows your current and longest streak, a 26-week activity heatmap, and per-level progress (new → learning → learned → mastered).

Progress is saved in the browser's `localStorage`, so there's no account. Clearing browser data erases it.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # tests for the review schedule and streak logic
npm run build    # static site in dist/, deployable to any static host
```

## Structure

| Path | What it does |
| --- | --- |
| `src/data/words.ts` | Word pools for HSK 1–6 |
| `src/lib/srs.ts` | Spaced-repetition schedule, deck building, level stats |
| `src/lib/streaks.ts` | Current and longest streak |
| `src/lib/store.ts` | Progress saved in `localStorage`, read through `useProgress()` |
| `src/lib/speech.ts` | Pronunciation through the browser's text-to-speech |
| `src/pages/` | Landing, Levels, Study (with results), Dashboard, How to |
| `src/components/Hero3D.tsx` | 3D character on the landing page (react-three-fiber) |
| `src/styles.css` | Styles and palette (Tangerine `#E3792F`, Soft Pistachio `#E9E9C7`, Retro Green `#30673A`) |

## Keyboard

`Space` flips the card · `←` / `→` move between cards · `1` marks "still learning" · `2` marks "got it" · `S` plays the word
