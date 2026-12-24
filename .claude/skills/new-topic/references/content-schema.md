# Content schema (version 1)

This is the contract between topics and the engine. The source of truth is `scripts/validate.mjs` and `site/schema/topic.schema.md` (every field, briefly); this file explains how to use each part well. `learning-app-dev` keeps it in sync.

## Top level: `site/topics/<slug>/topic.json`

```json
{
  "schemaVersion": 1,
  "id": "roman-colosseum",
  "title": "The Roman Colosseum",
  "subtitle": "The giant arena that still stands",
  "summary": "One or two sentences for the library card.",
  "cover": "images/cover.webp",
  "coverAlt": "Description of the cover image",
  "accent": "#b5532f",
  "collection": "Ancient Rome",
  "tags": ["history", "architecture"],
  "readingLevel": { "grade": 2, "stretch": true },
  "chapters": [ /* Chapter */ ],
  "glossary": { /* key -> GlossaryEntry */ },
  "credits": [ /* Credit */ ]
}
```

Paths are relative to the topic folder. `id` equals the folder slug and never changes after publishing.

`collection` (optional) groups topics into a learning path in the library. Before choosing one, list the `collection` values already used in `site/topics/*/topic.json` and reuse a matching one; create a new name only if none fits. `tags` (optional) are 1-4 lowercase words for filtering; reuse existing ones so the home page filter stays short. The home page shows the cover, `title`, and `subtitle`. Run `node scripts/build-index.mjs` after changing any of these or the chapter list; CI fails if the index is out of date.

## Chapter

```json
{
  "id": "ch1-a-giant-arena",
  "title": "A Giant Arena",
  "hook": "Imagine a stadium so big that 50,000 people could fit inside.",
  "blocks": [ /* Block */ ],
  "takeaway": "The Colosseum was the biggest arena in the Roman world."
}
```

## Glossary entry

```json
"amphitheater": {
  "term": "amphitheater",
  "definition": "A big round building with seats all around the middle, used for shows.",
  "say": "AM-fuh-THEE-uh-ter",
  "image": "images/glossary/amphitheater.svg",
  "imageAlt": "A round building with rows of seats",
  "aliases": ["amphitheaters", "amphitheatre"]
}
```

- `definition`: one or two sentences at about grade 1-2 level. No circular definitions.
- `say`: optional phonetic text, for words the default speech mispronounces (names, Latin terms). The card shows it and speaks it in place of the term, so leave it out when the voice already gets the word right.
- `image`: optional. Include if it helps.
- `aliases`: plural and variant forms that should map to this entry. Any single word in the text that matches `term` or an alias opens the card when tapped, even without markup.

## Credit

```json
{ "file": "images/cover.webp", "title": "Colosseum in Rome", "author": "Name", "license": "CC BY-SA 4.0", "licenseUrl": "https://...", "source": "https://commons.wikimedia.org/wiki/File:..." }
```

The story page lists every credit under "Picture credits" (title, author, license, and both addresses as plain text), so write them for a reader to see. `title` is optional but should be there: without it the file name shows.

Self-drawn SVGs: `"author": "Learning App (original)"`, `"license": "CC0"`, `"source": "original"`.

## Blocks

Every block has `"type"`. Text may use `[[key]]` or `[[key|display]]` to mark a glossary term. `[[key]]` shows the entry's `term`. Plain `*italic*` and `**bold**` are allowed in text; no other markup.

### `text`
```json
{ "type": "text", "body": "The [[gladiator|gladiators]] walked onto the sand." }
```
2-5 sentences. One idea per block.

### `heading`
```json
{ "type": "heading", "text": "Who Sat Where?" }
```

### `image`
```json
{ "type": "image", "src": "images/arena.webp", "alt": "...", "caption": "..." }
```
`alt` required, describes what is visible. `caption` should add information, not repeat the alt.

### `hotspots` (labeled image or diagram)
```json
{
  "type": "hotspots",
  "src": "images/cutaway.svg", "alt": "...", "caption": "Tap the dots to explore.",
  "spots": [
    { "x": 42, "y": 61, "label": "The Arena Floor", "body": "Sand covered the wooden floor.", "image": "images/sand.webp", "imageAlt": "..." }
  ]
}
```
`x`, `y` are percentages (0-100) of the image. 3-7 spots (validated). `body` 1-3 short sentences. `image` is optional and needs `imageAlt`. The dots are numbered in list order and are finger-sized, so keep spots about 20 points apart or they overlap on a phone. A dot covers what is under it: place it beside small details.

### `timeline`
```json
{
  "type": "timeline", "title": "Colosseum Through Time",
  "events": [
    { "year": 70, "date": "70 CE", "label": "Building starts", "body": "Emperor Vespasian begins the Colosseum.", "image": "images/vespasian.webp", "imageAlt": "..." }
  ]
}
```
`year` is an integer (negative for BCE) and drives ordering and spacing. `date` is the display string and must say BCE when `year` is negative; there is no year 0. `title` is required. 4-9 events, chronological (validated). Keep `label` to about 2-5 words. `image` is optional and needs `imageAlt`. The app adds how long passed between events ("about 740 years later") and, when a timeline has both BCE and CE dates, a label where each begins, so do not repeat these in `body`.

### `compare` (before/after slider)
```json
{
  "type": "compare",
  "before": { "src": "images/reconstruction.webp", "label": "Then" },
  "after":  { "src": "images/today.webp", "label": "Now" },
  "alt": "...", "caption": "..."
}
```
Both images should have the same aspect ratio and framing. Use only when a true same-view pair exists. `alt` is required and describes both pictures. Labels are one or two words.

### `stats`
```json
{
  "type": "stats", "title": "By the Numbers",
  "items": [ { "value": "50,000", "label": "people could fit inside", "note": "about" } ],
  "bars": { "title": "How big?", "unit": "people", "items": [ { "label": "Colosseum", "value": 50000 }, { "label": "Modern stadium", "value": 70000 } ] }
}
```
`title` is required. `items` 2-4 big numbers; `value` is a string and the optional `note` shows before it ("about 50,000 people..."). Write each so note, value, and label read as one sentence. `bars` optional, 2-5 items on a shared scale; each `value` is a number above 0. Avoid pairs where the smallest is under about 2% of the largest, since its bar nearly vanishes.

### `callout`
```json
{ "type": "callout", "kind": "didYouKnow", "body": "..." }
```
`kind`: `didYouKnow`, `think` (a question to ponder), `careful` (clarify a misconception). The app adds the heading ("Did you know?", "Think about it", "Look closer"), so do not repeat it in `body`. At most 2 per chapter.

### `flipcards`
```json
{ "type": "flipcards", "title": "Who was who?", "cards": [ { "front": "Emperor", "back": "The ruler of Rome." } ] }
```
3-6 cards, short text (`back` under about 12 words). `title` is required. Tapping a card flips it, so its words cannot be tapped to hear them: keep them easy to read. (The same goes for quiz choices.) If the reader turned on "Read whole sections aloud", the new side is read out. Glossary markup shows as plain text here, because the whole card is one button.

### `quiz`
```json
{
  "type": "quiz",
  "questions": [
    { "prompt": "What was the floor covered with?", "choices": ["Grass", "Sand", "Stone"], "answer": 1, "explanation": "Sand soaked up spills and made the floor less slippery." }
  ]
}
```
2-4 questions at the end of a chapter. 3 choices (occasionally 2 or 4). `answer` is a zero-based index. Every question has an `explanation`. Questions test understanding of the chapter, not trivia. Vary the correct position. The app adds the heading ("What did you learn?") and says "Yes!" before the `explanation`, so do not start it with "Yes" or "Correct". A wrong pick gets "Not quite. Try another one!". Answering every question marks the chapter finished, so use one quiz per chapter at most.

## Limits and conventions

The validator warns when a chapter breaks the first two.

- Chapter: 4-10 blocks, at most 2 callouts and 1 quiz. Never two interactive blocks of the same type back to back.
- Text per chapter: 150-300 words, counting the hook, `text` blocks, callouts, and takeaway.
- Every image has `alt`; decorative images are not allowed in v1.
- Ids are lowercase-hyphenated and unique within the topic.
- No raw HTML in any string.

## Changing this file

Only `learning-app-dev` changes the schema. If you are building a topic and the schema blocks you, record it under "Engine follow-ups" in your PR.
