# mandarin-flashcards

**Zì Flash** helps you memorize Mandarin words faster. It uses HSK 1–6 flashcards with spaced repetition, pronunciation and daily streaks.

## How it helps you remember

- **Spaced repetition.** Each word sits in a box (Leitner system). Answering "Got it" moves it up a box and pushes its next review further out: 1, 2, 4, 7, 15, 30, then 60 days. Answering "Still learning" sends it back to box 1, so it returns tomorrow.
- **Due words first.** A study set is made of words due for review, then new words. Once a level is fully up to date, it gives you the weakest words you've seen for extra practice.
- **Repeats in the same session.** A missed word comes back 3 cards later, up to twice. Only your first answer changes the schedule.
- **Recall, not recognition.** "Hide pinyin" makes you say the word before you flip the card. The speaker button (or `S`) plays the pronunciation.
- **Streaks and a dashboard.** Shows your current and longest streak, a 26-week activity heatmap, and per-level progress (new → learning → learned → mastered).

## Accounts are optional

- **Guests** can study straight away. Progress is saved in this browser only (`localStorage`); clearing browser data erases it.
- **With an account** (email and password, or Google), progress is saved to the account and follows you to any device. When a guest signs up or logs in, the progress they already have on that device moves into the account.

Accounts run on [Supabase](https://supabase.com). Without the Supabase settings below, the site runs in guest mode only.

## Set up accounts (Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. In the dashboard, open **SQL Editor → New query**, paste [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates the `progress` table and the rules that let each person read and write only their own row.
3. Copy `.env.example` to `.env.local` and fill in **Project URL** and the **anon / publishable key** from **Project Settings → API**. Both are safe to use in the browser.
4. Under **Authentication → URL Configuration**, set **Site URL** to where the site is hosted and add these **Redirect URLs**: `http://localhost:5173/` and your production URL (ending in `/`).
5. To turn on Google: in [Google Cloud Console](https://console.cloud.google.com/apis/credentials) create an **OAuth client ID** (type *Web application*) with the authorised redirect URI `https://<your-project>.supabase.co/auth/v1/callback`. Then paste its client ID and secret into **Authentication → Providers → Google** in Supabase.
6. Email confirmation is on by default in Supabase: new users get a link to confirm their email before they can log in. You can turn this off under **Authentication → Providers → Email**.

When you deploy, set the same two `VITE_SUPABASE_…` variables in your host's build settings: they are read when the site is built.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # tests for the review schedule, streaks and progress merging
npm run build    # static site in dist/, deployable to any static host
```

## Structure

| Path | What it does |
| --- | --- |
| `src/data/words.ts` | Word pools for HSK 1–6 |
| `src/lib/srs.ts` | Spaced-repetition schedule, deck building, level stats |
| `src/lib/streaks.ts` | Current and longest streak |
| `src/lib/store.ts` | Progress store, read through `useProgress()`: this browser for guests, synced to the account when signed in |
| `src/lib/merge.ts` | Merges two copies of progress (this device and the account) without losing answers |
| `src/lib/auth.ts` | Sign up, log in (email or Google), password reset, log out |
| `src/lib/supabase.ts` | Supabase client, created only when the env variables are set |
| `supabase/schema.sql` | The `progress` table and its row-level security rules |
| `src/lib/speech.ts` | Pronunciation through the browser's text-to-speech |
| `src/pages/` | Landing, Levels, Study (with results), Dashboard, How to, Log in / Sign up / password reset |
| `src/components/Hero3D.tsx` | 3D character on the landing page (react-three-fiber) |
| `src/styles.css` | Styles and palette (Tangerine `#E3792F`, Soft Pistachio `#E9E9C7`, Retro Green `#30673A`) |

## Keyboard

`Space` flips the card · `←` / `→` move between cards · `1` marks "still learning" · `2` marks "got it" · `S` plays the word
