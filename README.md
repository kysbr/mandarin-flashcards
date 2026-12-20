<p align="center">
  <img src="docs/zi.png" alt="Zi, the Zì Flash mascot: a 3D character in a tangerine top waving and saying 你好! (nǐ hǎo, hello!)" width="300">
</p>

<h1 align="center">Zì Flash</h1>

<p align="center">
  <strong>Remember Mandarin. For good.</strong><br>
  HSK 1–6 flashcards with spaced repetition, pronunciation and daily streaks.
</p>

<p align="center">
  <img src="docs/screen-landing.jpg" alt="Landing page" width="32%">
  <img src="docs/screen-study.jpg" alt="Flashcard study page" width="32%">
  <img src="docs/screen-dashboard.jpg" alt="Progress dashboard" width="32%">
</p>

## Meet Zi

**Zi** is the Zì Flash mascot, named after **字 (zì)**, the Mandarin word for *character*. Zi is a 3D model built in code with three.js: toon-shaded, with outlined edges, a 中 badge and a hair bun. There's no 3D file; every part is a simple shape.

- On the **landing page**, Zi waves, follows your pointer with its head, blinks, and says a new phrase every few seconds (你好!, 记住了!, 加油!, 每天学习!). You can drag to spin Zi around.
- On the **How to page**, Zi climbs six numbered stairs, one for each step of using the app. The step Zi is standing on lights up in the list beside the stairs. At the top, Zi turns around and cheers.

<p align="center">
  <img src="docs/zi-stairs.png" alt="Zi cheering on top of six numbered stairs in tangerine and green" width="420">
</p>

## How it helps you remember

- **Spaced repetition.** Each word sits in a box (the Leitner system). "Got it" moves it up a box and pushes its next review further out: 1, 2, 4, 7, 15, 30, then 60 days. "Still learning" sends it back to box 1, so it comes back tomorrow.
- **Due words first.** A set of 15 cards starts with words due for review, then new words. When a level is fully up to date, you get the weakest words you've seen for extra practice.
- **Missed words come back.** A word you miss returns 3 cards later in the same set, up to twice. Only your first answer changes the schedule. The line under the level name shows how many cards are left.
- **Recall, not recognition.** "Hide pinyin" makes you say the word before you flip the card. The speaker button plays the pronunciation.
- **Streaks and a dashboard.** Your current and longest streak, a daily activity heatmap, and progress per level (new → learning → learned → mastered).

There's no account. Progress is saved in your browser (`localStorage`), so clearing browser data or switching browsers starts fresh.

## Stack

| Layer | Tool | Why |
| --- | --- | --- |
| UI | [React 19](https://react.dev) + [TypeScript 7](https://www.typescriptlang.org) | Components for pages, cards and charts, with type checking |
| Build | [Vite 8](https://vite.dev) | Fast dev server; builds a static site that runs on any host |
| Routing | [React Router 7](https://reactrouter.com) (hash routes) | `#/levels`, `#/study/1`… work without server setup |
| 3D | [three.js](https://threejs.org) + [react-three-fiber 9](https://r3f.docs.pmnd.rs) | Zi and the stairs; loaded only when needed so text appears first |
| Speech | Web Speech API | Mandarin (zh-CN) pronunciation from the browser, no audio files |
| Storage | `localStorage` | Progress stays on your device; no backend or database |
| Tests | [Vitest 5](https://vitest.dev) | Review schedule, deck building and streak logic |
| Type | Rubik, Poppins, Noto Sans SC (Google Fonts) | Heavy display type, readable body text, clear characters |

Palette: Tangerine `#E3792F`, Soft Pistachio `#E9E9C7`, Retro Green `#30673A`.

## How we built it

Zì Flash was built in short loops. Each request became a small branch and was checked before it became a pull request. Feedback on the result, often a screenshot, started the next loop.

```mermaid
flowchart LR
    A["Brief<br/>a request or a screenshot<br/>of what to change"] --> B["Design<br/>layout, palette,<br/>data model"]
    B --> C["Build<br/>one branch<br/>per change"]
    C --> D["Check<br/>tests, type check, build,<br/>browser screenshots on<br/>desktop and phone"]
    D -- "something off" --> C
    D --> E["Pull request<br/>with what changed<br/>and how it was tested"]
    E --> F["Merge<br/>to main"]
    F --> G["Feedback<br/>try it, spot what<br/>to improve"]
    G --> A
```

Every change went through the same checks:

1. **Unit tests** (`npm test`) for the review schedule and streaks.
2. **Type check and build** (`npm run build`).
3. **A real browser.** The site was opened headless at desktop and phone sizes (from 320px to 2560px wide) to take screenshots, look for sideways scrolling and console errors, and click through a full study set.

### Timeline

| PR | What changed |
| --- | --- |
| [#1](https://github.com/kysbr/mandarin-flashcards/pull/1) | First version: landing page with Zi, HSK 1–6 levels, flashcards with character, pinyin and meaning |
| [#2](https://github.com/kysbr/mandarin-flashcards/pull/2) | Moved to React + Vite; added spaced repetition, streaks and the progress dashboard |
| [#3](https://github.com/kysbr/mandarin-flashcards/pull/3) | How to page with Zi climbing the stairs; bigger landing hero; levels in a 3 × 2 grid; near-white background |
| [#4](https://github.com/kysbr/mandarin-flashcards/pull/4) | Steps beside the stairs; landing page fits one screen on desktop |
| [#5](https://github.com/kysbr/mandarin-flashcards/pull/5) | Removed the frame around the stairs; Zi stays in view for the whole climb |
| [#6](https://github.com/kysbr/mandarin-flashcards/pull/6) | Tried optional accounts (Supabase) to sync progress across devices |
| [#7](https://github.com/kysbr/mandarin-flashcards/pull/7) | Removed accounts again to keep the site free of a backend; progress stays in the browser |
| [#8](https://github.com/kysbr/mandarin-flashcards/pull/8) | Better phone layout: landing hero, study buttons, dashboard heatmap |
| Next | Simpler flashcards (no arrows or shortcut hints, "N left" on the progress line), a bigger centred card, and this README |

### How the app fits together

```mermaid
flowchart TD
    W["data/words.ts<br/>HSK 1–6 word lists"] --> SRS["lib/srs.ts<br/>schedule and deck building"]
    SRS --> Study["Study page<br/>15-card sets"]
    Study -- "Got it / Still learning" --> Store["lib/store.ts<br/>progress store"]
    Store <--> LS[("localStorage<br/>in your browser")]
    Store --> Dash["Dashboard<br/>streaks, heatmap, levels"]
    Store --> Levels["Levels page<br/>due and learned counts"]
    Streaks["lib/streaks.ts"] --> Dash
```

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # tests for the review schedule and streaks
npm run build    # static site in dist/, deployable to any static host
```

## Structure

| Path | What it does |
| --- | --- |
| `src/data/words.ts` | Word lists for HSK 1–6 |
| `src/lib/srs.ts` | Spaced-repetition schedule, deck building, level stats |
| `src/lib/streaks.ts` | Current and longest streak |
| `src/lib/store.ts` | Progress saved in `localStorage`, read through `useProgress()` |
| `src/lib/speech.ts` | Pronunciation through the browser's text-to-speech |
| `src/pages/` | Landing, Levels, Study (with results), Dashboard, How to |
| `src/components/mascot.tsx` | Zi: the model, poses (wave, walk, cheer) and pointer tracking |
| `src/components/Hero3D.tsx` | Landing scene: Zi waving with a speech bubble |
| `src/components/StairsScene.tsx` | How to scene: Zi climbing the six stairs |
| `src/components/Heatmap.tsx`, `LevelBar.tsx` | Dashboard charts |
| `src/styles.css` | All styles and the palette |
| `docs/` | Images used in this README |

## Keyboard

Optional shortcuts on the study page: `Space` flips the card · `1` still learning · `2` got it · `S` plays the word.
