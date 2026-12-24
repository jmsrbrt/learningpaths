# Learning App

An offline-capable, phone-first reading app that turns a topic (e.g. the Roman Colosseum) into an interactive illustrated reader for a young child (early 2nd grade reading level, with stretch). One app, many topics.

- **Repo:** https://github.com/jmsrbrt/learningpaths (the single repo for all topics; never create a repo per topic)
- **Published at:** `https://jmsrbrt.github.io/learningpaths/` (GitHub Pages, deployed from `site/` by GitHub Actions)
- **Primary device:** iPhone, Safari, installed via "Add to Home Screen" (PWA)

## Two jobs, two skills

| Job | Skill | Use when |
|---|---|---|
| Build or change the app itself (engine, UI, components, PWA, schema, tooling) | `learning-app-dev` | Initial build, feature requests, bug fixes, refactors |
| Add a new topic | `new-topic` | "Build a topic on X" |

Topics are content only. A new topic must never require engine changes. If it seems to, stop and use `learning-app-dev` in a separate PR first.

## One repo, many topics

- **Shared (change only via `learning-app-dev`):** engine code, styles, schema, scripts, service worker, deploy workflow, skills.
- **Per topic (created by `new-topic`):** everything inside `site/topics/<slug>/` (`topic.json`, `images/`, `SOURCES.md`). Topics are self-contained: they reference only their own files, so one can be added, edited, or deleted without affecting another. Copying a small image into a second topic is fine.
- **Registration is automatic.** `scripts/build-index.mjs` discovers topic folders and updates the library and offline cache. Adding a topic never means editing shared code.
- **Grouping:** topics can set optional `tags` and `collection` (a learning path, e.g. "Ancient Rome") so the library can group them. New topics should reuse an existing collection name when one fits (check other `topic.json` files) rather than inventing near-duplicates.
- **Slugs are permanent** (they are URLs and saved-progress keys). Do not rename a published topic.
- **New kind of learning experience** (a format that the current blocks cannot express): add the capability to the engine as a new block type or topic `layout` via `learning-app-dev`, then use it from topics. Do not fork code per topic.

## Ground rules (apply to everything)

1. **Never commit to `main`.** One branch and one PR per change. Small, incremental PRs. Branch names: `feat/...`, `fix/...`, `topic/<slug>`, `docs/...`.
2. **Engine and content are separate.** Engine: `site/engine/`. Content: `site/topics/<slug>/`. Nothing topic-specific in engine code.
3. **No runtime dependencies, no bundler, no framework.** Plain HTML/CSS/ES modules. Dev scripts in `scripts/` are dependency-free Node (`.mjs`).
4. **Everything works offline** after first load. No CDN, web font, or API calls at runtime.
5. **All paths are relative.** GitHub Pages serves from a subpath; absolute `/` paths break.
6. **Run `node scripts/validate.mjs` before every commit.** It must pass.
7. **Schema is a contract.** `site/schema/topic.schema.md` (human) and `scripts/validate.mjs` (machine) define it. Changing it means: bump `schemaVersion`, migrate existing topics, update `.claude/skills/new-topic/references/content-schema.md`, all in one PR.
8. **Keep the skills in sync with the code.** If a PR changes behavior a skill describes, update the skill in that same PR.
9. **Secrets:** none are needed. Never add API keys or tokens to the repo or ask for them in chat.
10. **Child-appropriate content only.** Accurate, age-appropriate, no scary detail beyond what a thoughtful teacher would include.

## Out of scope for now

AI Q&A and voice input/interaction. Leave the architecture open to it (components are data-driven) but build nothing for it.

## Quick commands

```
node scripts/validate.mjs            # validate all topics + site integrity
node scripts/test-validator.mjs      # check the validator itself; run after changing it, a block type, or the demo
node scripts/build-index.mjs         # regenerate topics index, precache list, and sw.js version; run after ANY change in site/ (--check: only report if out of date)
node scripts/serve.mjs               # local preview at http://localhost:8080 (also reachable on LAN for phone testing)
node scripts/serve.mjs --offline     # same with offline support on, at http://localhost:8081 (run build-index first)
```
