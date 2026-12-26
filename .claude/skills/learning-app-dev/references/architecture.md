# Architecture reference

## Repo layout

```
CLAUDE.md
README.md
.claude/skills/
  learning-app-dev/        # this skill
  new-topic/               # topic builder skill
.github/workflows/deploy.yml   # deploy site/ to GitHub Pages on merge to main
scripts/
  validate.mjs             # schema + integrity + readability + license checks
  validate-topic.mjs       # per-topic schema checks used by validate.mjs (block field rules live here)
  validate.config.json     # limits for sizes, reading level, and chapter shape
  readability.mjs          # reading-grade estimate
  test-validator.mjs       # checks the validator against scripts/fixtures/
  fixtures/
    cases.mjs              # ways to break the demo that must be caught
    _demo/                 # small topic exercising every block type; not published
  build-index.mjs          # writes site/topics/index.json, site/precache.json, and the VERSION line in site/sw.js
  serve.mjs                # static server with LAN access for phone testing
site/                      # everything here is published
  index.html               # app shell (library home + reader, hash-routed)
  manifest.webmanifest
  sw.js                    # service worker (reads precache.json, versioned cache; VERSION is generated)
  precache.json            # generated
  icons/
  schema/topic.schema.md   # human-readable schema (source of truth with validate.mjs)
  engine/
    app.js                 # router, state, boot
    library.js             # home page: story cards, tag filter, keep reading
    reader.js              # topic page, chapter flow, progress
    topic.js               # topic loader, block ctx, saved progress
    settings.js            # text size and page color
    offline.js             # service worker registration and update banner
    storage.js             # localStorage wrapper with in-memory fallback
    dom.js                 # element helper
    speech.js              # text-to-speech wrapper
    words.js               # tappable-word tokenizer, highlighting, listen button
    card.js                # glossary card dialog
    registry.js            # block type -> renderer map
    components/            # one file per block type, plus note.js (tap-to-open details they share)
    styles/                # tokens.css, base.css, components.css
  topics/
    index.json             # generated list of topics for the library
    <slug>/
      topic.json
      images/
      SOURCES.md           # research notes + citations (not precached)
```

## Hard constraints

- Plain HTML, CSS, ES modules. No framework, bundler, or npm runtime deps.
- Dev scripts: dependency-free Node 20+ `.mjs`. If image conversion is needed, use macOS `sips` or documented optional tools; never require them to run the site.
- Relative paths everywhere (`./`, `../`). Verify the site works under a subpath: serve from `/some-repo/` in the local server test.
- No network calls at runtime. Fonts: system font stack only (a rounded/readable stack such as `ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; reading text may use a serif option via a toggle). Any bundled font must be a local file with its license in `site/fonts/`.
- Total published size target: under 40 MB for the whole app, under 8 MB per topic. Images: SVG for diagrams, WebP/JPEG for photos, max 1200px on the long edge, ideally under 200 KB each.
- Persistence is `localStorage` only (progress, text size, last position), wrapped in try/catch. The app must work fully when storage is unavailable.

## Data-driven components

- A topic is `topic.json` (see `new-topic/references/content-schema.md`).
- `registry.js` maps `block.type` to a renderer `(block, ctx) => HTMLElement`. `ctx` (built in `topic.js`) provides: `topic`, `asset(path)`, `inline(text)` (tappable words and glossary terms; use it for all topic text outside links and buttons), `label(text)` (the same for text inside a button, where the tap belongs to the button), `listenButton(node)` (play button, or null without speech; hidden while the setting is off), `readAloud(node)` (call only from a tap; silent while the setting is off), and `stopSpeech()` (call before removing text that may be being read). A block that completes a chapter fires a bubbling `chapterdone` event; `reader.js` saves it. Taps are handled once per page by `ctx.enableWords`, so blocks need no word listeners.
- Unknown block types render nothing and log a console warning; validation fails them at build time.
- Every renderer must: be keyboard operable, expose labels for screen readers, respect `prefers-reduced-motion`, use design tokens, and work in a narrow viewport first.
- Design tokens (colors, type scale, spacing, radius) live in `tokens.css`. A topic can set only `accent` color and cover; it cannot inject CSS.

## Reading support

- **Tokenizer:** body text is split into word spans at render time. Punctuation is not part of the word. Tapping a word: highlight, speak it, and if the word (or its lemma, via `glossary.aliases`) is in the topic glossary, open the glossary card.
- **Glossary markup in text:** `[[key]]` or `[[key|display text]]`. Marked words get a subtle underline and open the card on tap.
- **Card:** word, kid-friendly definition, optional image, "hear it again" button. Dismiss by tapping outside or a close button.
- **Read aloud (off by default):** the app is meant to build reading skill, so reading whole sections is a setting, "Read whole sections aloud". When on, each section has a listen button that highlights the current word (or the sentence, if the voice sends no boundary events), and quiz feedback and flipped cards are read out. When off, only single tapped words and glossary cards speak. Do not add other ways to have long text read out while it is off.
- **Speech settings:** rate default about 0.85, adjustable (slow/normal). Voice picker prefers an enhanced en-US voice if present.

## iOS / Safari gotchas to check on every relevant change

- `speechSynthesis.speak()` must be triggered from a user gesture. `getVoices()` loads asynchronously (listen for `voiceschanged`). Cancel before speaking to avoid queue pileups. Long utterances can stall: chunk by sentence.
- No autoplay audio or video.
- Use `100dvh`, not `100vh`. Respect safe areas with `env(safe-area-inset-*)`. Set `viewport-fit=cover`.
- Tap highlight and text selection: disable selection on interactive controls, but keep body text selectable only if it doesn't interfere with word taps (prefer tap handling over long-press selection; set `-webkit-touch-callout: none` on word spans).
- Add `touch-action: manipulation` to controls to remove tap delay.
- Home-screen PWAs have separate storage from Safari tabs; progress will not carry over. Acceptable.
- Service worker updates: the new worker activates on next launch. A small "Updated! Tap to reload" banner shows on the home page when a waiting worker exists, never during a story.
- Pinch zoom must stay enabled (accessibility).
- Test hotspot and slider gestures with touch events (Pointer Events preferred); avoid hover-only interactions.

## PWA / offline

- `manifest.webmanifest`: name, short_name, start_url `./`, scope `./`, display `standalone`, theme/background colors, icons (192, 512, maskable, apple-touch-icon 180).
- `sw.js`: precache the shell plus everything in `precache.json`; cache-first for same-origin GETs with network fallback; versioned cache name `learning-app-<VERSION>`. `build-index.mjs` derives `VERSION` from the checksums in `precache.json` and writes it into `sw.js`, because browsers only notice an update when `sw.js` itself changes. Never edit it by hand. Each download is checked against its checksum, and unchanged files are copied from the old cache. Old caches are deleted on activate, but only ones starting with `learning-app-`: other sites on the same `github.io` address share the storage.
- `serve.mjs` refuses `sw.js` unless run with `--offline` (port 8081), so the normal preview always shows the latest edits. Service workers need HTTPS or `localhost`, so a phone on the LAN preview never gets offline support; test that on the published site.
- `build-index.mjs` must exclude `SOURCES.md`, `IMAGE-PROMPTS.md`, and anything not referenced by a topic.

## Validation (`scripts/validate.mjs`)

`validate.mjs` checks the site; `validate-topic.mjs` checks one topic; `readability.mjs` estimates grades. Limits are in `scripts/validate.config.json`.

**Errors (exit 1):**

- Invalid JSON, wrong `schemaVersion`, unknown block types, missing required fields, unknown (misspelled) fields.
- Absolute or external paths, missing files, images outside `images/`, missing alt text.
- An image with no `credits` entry, a credit with no file, a license not on the allowed list, CC BY without `licenseUrl`, a `source` that is neither a web address nor `"original"`.
- An image over 500 KB, a topic over 8 MB, the site over 40 MB, an SVG with scripts, web references, or no `viewBox`.
- Glossary terms used but not defined, broken `[[...]]` or `*` markup, HTML in text.
- Quiz `answer` out of range, timeline out of order or disagreeing about BCE, hotspots outside 0-100.
- No `SOURCES.md`.

**Warnings (reported, do not fail):**

- Placeholder images still waiting for the real one, images over 200 KB, unused images, unused glossary entries.
- A chapter outside grade 1.5-4.5, or a sentence over 25 words. Glossary terms and names count as two syllables at most, since the app helps with those.
- Chapter shape: 4-10 blocks, 150-300 words (hook, text, callouts, and takeaway), at most 2 callouts and 1 quiz, no two interactive blocks of one type in a row.

It also prints chapters, words, images, size, and the hardest text block of each chapter.

The demo topic lives in `scripts/fixtures/_demo/`, outside the published site. `serve.mjs` shows it at `#/t/_demo`. `test-validator.mjs` breaks a copy of it in each way listed in `scripts/fixtures/cases.mjs` and checks that it is caught. It also checks that every block type appears in the validator, registry, demo, and docs. Add a case with every new rule.

## CI

`.github/workflows/deploy.yml`: on push to `main`, run `validate.mjs` and `build-index.mjs` (fail if the generated files are out of date), then deploy `site/` with `actions/upload-pages-artifact` and `actions/deploy-pages`. A second workflow runs the same checks plus `test-validator.mjs` on pull requests.

## Reserved for later (do not build now)

- AI question-and-answer and voice interaction. If a future PR adds it, it will need an external proxy; keep components free of assumptions that would block it (e.g., expose current page text through `ctx`).
