# mandarin-flashcards

**Zì Flash** is a Mandarin flashcard site built on the HSK 1–6 levels. Pick a level and you get 15 words drawn at random. Each card shows the character and its pinyin, and you flip it to see the English meaning.

## Run it

The page uses ES modules, so it needs a local web server. Opening `index.html` straight from disk won't work.

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Structure

| File | What it does |
| --- | --- |
| `index.html` | Markup for the four views: landing, levels, study, results |
| `css/styles.css` | Styles and the palette (Tangerine `#E3792F`, Soft Pistachio `#E9E9C7`, Retro Green `#30673A`) |
| `js/words.js` | Word pools for HSK 1–6, plus `DECK_SIZE` |
| `js/app.js` | Hash routing, random deck sampling, card flipping, results |
| `js/scene.js` | Three.js character and speech bubble on the landing page |

To add words, append `[hanzi, pinyin, english]` entries to a level in `js/words.js`.

## Keyboard

`Space` flips the card · `←` / `→` move between cards · `1` marks "still learning" · `2` marks "got it"
