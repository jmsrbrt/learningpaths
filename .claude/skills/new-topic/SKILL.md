---
name: new-topic
description: Research and build a new learning topic (a complete interactive illustrated reader for a young child) from a short prompt such as "build a topic on volcanoes". Does the research, writes age-appropriate content, sources or creates images, assembles topic.json, validates, and opens a PR. Use whenever the owner asks to add, create, or build a new topic, lesson, or learning page. Do NOT use to change the app's code or components; use learning-app-dev for that.
---

# new-topic

Turn a short prompt into a finished, reviewed-ready topic in `site/topics/<slug>/`, using only the existing engine. Read `CLAUDE.md` first. Then read:

- `references/content-schema.md`: the exact `topic.json` shape and every block type, with authoring guidance.
- `references/writing-guide.md`: reading level, voice, structure, glossary rules.
- `references/image-sourcing.md`: where images come from, licensing, SVG creation, file rules.

> **Status:** the writing guide and block-use guidance are drafts. They get refined from the first sample topic content. Follow them, but if a rule produces clearly poor content, note it in the PR under "Skill feedback" rather than silently working around it.

## Inputs

The prompt gives a topic. Everything else has defaults. Parse any of these if the owner includes them, otherwise use the default:

| Parameter | Default |
|---|---|
| Reader | early 2nd grade reading level with stretch (Flesch-Kincaid roughly 2.0-4.0; harder terms are supported by the glossary) |
| Length | 5-7 chapters, 150-300 words per chapter, 15-25 minutes total. If asked for a short or brief topic: 3-4 chapters of 150-220 words |
| Depth | one core story, with side details as callouts |
| Interactive mix | at least one timeline (if the topic has a chronology), one hotspot image or labeled diagram, one stats/compare block if there are numbers, a glossary of 8-15 terms, and a short quiz per chapter |
| Tone | warm, curious, concrete; a friendly guide, not a lecture |

If the owner supplies a file, treat it as a guide to what to cover and check its facts like any other. The repo is public, so never copy personal details from it (names, ages, family) into the topic, `SOURCES.md`, or the PR.

Do not ask clarifying questions for ordinary topics. Choose the most sensible kid-friendly framing and note it in the PR. Ask once only if the topic is genuinely ambiguous (for example "mercury" or "Washington") or sensitive enough that framing matters (war, death, disasters). For sensitive topics, state the framing you chose.

## Workflow

1. **Setup.** Confirm you are on a clean tree. `git switch main && git pull`, then `git switch -c topic/<slug>`. Slug is lowercase-hyphenated. Check `site/topics/` to avoid a collision.
2. **Engine check.** Confirm the schema reference matches `site/schema/topic.schema.md` and the registered components in `site/engine/registry.js`. If they differ, trust the code, and note the drift in the PR. If the topic needs a component that does not exist, do not build it here: finish the topic with the closest existing blocks and list the wished-for feature in the PR as a follow-up for `learning-app-dev`.
3. **Research.** Use web search and fetch. Prefer encyclopedic and museum/educational sources (Britannica Kids, National Geographic Kids, Smithsonian, NASA, museum sites, university pages, Wikipedia as a map, not as the sole source). Gather: the main story, a clear timeline, key numbers, vocabulary, vivid concrete details, common misconceptions, and image candidates. Write `site/topics/<slug>/SOURCES.md` as you go: each fact that is a number, date, or contested claim gets a source URL. Many of these sites block automated reading. Do not work around a block: try another source, such as original texts on Project Gutenberg, official museum or site pages, or the Wikipedia API. If a fact ends up resting on Wikipedia alone, mark it so in `SOURCES.md` and tell the owner in the PR. Where reputable sources disagree, choose the best-supported version, phrase carefully ("about", "historians think"), and note the disagreement in `SOURCES.md`.
4. **Outline.** Write the chapter outline into `SOURCES.md` (not shown to the owner for approval; the PR is the review step). Each chapter: title, one-sentence purpose, which blocks it uses, which image(s).
5. **Write the content** following the writing guide. Draft in `topic.json` directly. Keep text blocks short (2-5 sentences each) so pages feel light, and alternate text with interactive blocks.
6. **Images.** Follow `references/image-sourcing.md`. Every image needs: file in `images/`, alt text, and a `credits` entry. Order: draw SVG, then open-license sources, then, if neither works, a placeholder plus an entry in `IMAGE-PROMPTS.md` containing a ready-to-paste prompt for an OpenAI or Gemini image model (with save path, size, style, and accuracy notes). Never use something unlicensed. The topic must work and be reviewable with placeholders in place.
7. **Validate and fix.** Run `node scripts/validate.mjs` and `node scripts/build-index.mjs`. Fix every error. Treat readability warnings seriously: rewrite, do not suppress. The output lists each chapter's grade and its hardest text block, so start there. Below grade 2 is too easy: these topics should stretch the reader a little.
8. **Fact-check pass.** Re-read the finished topic as a skeptical editor. For every number, date, name, and cause-and-effect claim, confirm it against `SOURCES.md`. Check that nothing is stated more certainly than the sources allow, that nothing is frightening beyond what a thoughtful teacher would say, and that glossary definitions are correct and in child language.
9. **Preview.** Run `node scripts/serve.mjs`; open the topic in a 390px-wide viewport (browser tools if available). Walk every chapter: word taps, glossary cards, each interactive block, quizzes. Fix anything broken or awkward. Look at screenshots of the library card and every chapter. `gh` cannot attach images, so describe what you checked in the PR.
10. **Commit and PR.** Commits: one for the topic folder, one for the generated files. `gh pr create` with: topic summary, chapter list, framing choices, sources highlights, image licenses summary, "Image prompts needed" (count, chapters affected, reminder to upload files to the exact paths in `IMAGE-PROMPTS.md`, and to check generated images against `SOURCES.md`), "Skill feedback", and "Engine follow-ups". Do not merge.
11. **Report.** In a few lines: PR link, the URL path to preview, what to check on the phone, and open items.

## Quality bar (self-check before opening the PR)

- A 7-year-old reading at grade level can read most sentences alone; the hard words are either marked in the glossary or are names/terms worth stretching for.
- Every chapter has a hook (a question or striking fact), a body, and a one-line takeaway.
- Interactive blocks teach something the text does not repeat verbatim.
- All numbers are sourced; approximate values are labeled as approximate.
- All images are licensed, credited, alt-texted, and under size budget.
- `validate.mjs` passes with no new warnings left unexplained.
- No engine files were changed in this PR.

## Never

- Copy text from sources. Paraphrase and simplify in your own words.
- Use unlicensed or unattributed images, or photos of living people.
- Edit files outside `site/topics/<slug>/` except the files `build-index.mjs` generates (`site/topics/index.json`, `site/precache.json`, and the version line in `site/sw.js`). If they conflict with `main`, merge and run the script again; do not fix them by hand.
- Invent facts, quotes, or dates to make a story nicer.
- Add scripts, links to external sites inside the reader, or any network dependency.
- Commit to `main` or merge the PR.
