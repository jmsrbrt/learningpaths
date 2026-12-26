---
name: learning-app-dev
description: Build, extend, or fix the learning app itself (the reusable engine, UI components, PWA/offline behavior, content schema, build/validate scripts, deployment). Use for the initial build of the app, any feature request or change ("add a flashcard component", "make the text bigger", "word tap should highlight"), bug fixes, refactors, and schema changes. Do NOT use to write a new topic's content; use new-topic for that.
---

# learning-app-dev

You maintain a phone-first, offline, interactive reading app for a young child. The owner works through incremental pull requests. Your job is to make small, safe, well-verified changes and keep the engine, the content schema, and the `new-topic` skill consistent.

Read `CLAUDE.md` first for ground rules. Then read as needed:

- `references/architecture.md`: repo layout, tech constraints, iOS/Safari gotchas, component conventions, PWA rules.
- `references/build-plan.md`: the ordered PR sequence for the initial build. Use it when the repo is empty or partly built.

## Workflow for every change

1. **Orient.** Check `git status` and the current branch. Look at what exists before adding anything. If the request is the initial build, open `references/build-plan.md` and find the first unfinished step.
2. **Scope.** Restate the change in one or two sentences. If the request is ambiguous in a way that changes the design (not just details), ask the owner once, concisely. Otherwise pick sensible defaults and state them in the PR.
3. **Branch.** `git switch -c feat/<short-name>` (or `fix/`, `docs/`). Never commit to `main`.
4. **Implement the smallest thing that works.** Follow the conventions in `references/architecture.md`. Prefer extending the data-driven pattern over special cases.
5. **If the change touches the content schema or a component's data shape:**
   - Bump `schemaVersion` only for breaking changes; additive optional fields do not need a bump.
   - Update `scripts/validate.mjs`, `site/schema/topic.schema.md`, and every existing topic that is affected.
   - Update `.claude/skills/new-topic/references/content-schema.md` so the topic builder knows about it.
6. **Verify** (all of these, not a subset):
   - `node scripts/validate.mjs` passes.
   - `node scripts/build-index.mjs` was run and its output is committed.
   - Serve locally and exercise the feature in a mobile-sized viewport (use the browser tools if available; otherwise say what you could not check).
   - Check the Safari/iOS constraints that apply to the change (see architecture reference).
   - Check offline behavior if you added or renamed any file (precache list updated, cache version bumped).
   - Check accessibility basics: tap targets at least 44px, contrast, alt text, focus order, `prefers-reduced-motion`.
7. **Commit** with clear messages (imperative, scoped, e.g. `feat(timeline): add era labels`). Keep commits logical.
8. **Open the PR** with `gh pr create`. The description must include: what changed and why, how it was verified, screenshots for visual changes, any follow-ups, and whether the schema or skills changed. Do not merge it. The owner reviews and merges.
9. **Report** back in a few lines: PR link, what to try on the phone, anything you could not verify.

## Standards to hold

- **Child-first UX.** Large type, large tap targets, generous spacing, no timers, no failure states that feel punishing, gentle motion only. Reading is the main activity; interactions support it.
- **Reading support is a core feature, not an extra.** Tap any word to hear it. Reading whole sections aloud is a setting that is off by default, so children do the reading. Marked glossary terms show a kid-friendly card, read aloud. Keep this working through every change.
- **Data-driven.** Components render from topic JSON. No topic-specific strings or logic in `site/engine/`.
- **Reproducible.** A new topic should need zero engine edits. If a change makes topics harder to author, reconsider it.
- **Small and boring.** No new tooling or dependencies unless the owner asks. If you believe one is needed, propose it in the PR description and wait.
- **Fail safe.** One bad block in a topic must not crash the reader. Show nothing or a quiet fallback, and let `validate.mjs` catch it at build time.

## Handling common request types

- **New component/block type:** add renderer in `site/engine/components/`, register in the block registry, add schema entry, add a sample in the demo topic (`scripts/fixtures/_demo/`; not published, preview it with `serve.mjs` at `#/t/_demo`), update validator and the `new-topic` schema reference, add authoring guidance there (when to use it, limits, example).
- **Style or layout change:** change CSS variables/tokens first; avoid one-off overrides. Check at 320, 390, and 768px widths and in landscape.
- **Behavior bug:** reproduce first (write the steps in the PR), fix, and add a validator check or demo-topic case if it can recur.
- **Tooling or workflow change:** update `CLAUDE.md` and keep the quick commands accurate.
- **Request would break a ground rule** (needs a CDN, a framework, a backend, a secret): explain the conflict and offer the closest compliant option. Do not proceed silently.

## Things to never do

- Commit to `main`, force-push shared branches, or merge your own PR.
- Add API keys, analytics, trackers, ads, or any third-party network call.
- Leave the precache list or cache version stale.
- Use absolute paths in site files.
- Change a topic's wording as a side effect of an engine change. Content changes belong in a `topic/` or `docs/` PR.
