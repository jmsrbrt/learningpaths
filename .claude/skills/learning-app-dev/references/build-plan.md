# Initial build plan

Ship as a sequence of small PRs, each independently reviewable and deployable. Do one PR at a time, wait for the owner to merge before starting the next unless told otherwise. Mark progress by checking which items exist in the repo (git log and file tree), not by trusting this list.

Before PR 1, confirm with the owner: repo remote is set, GitHub Pages source is set to "GitHub Actions", `gh` is authenticated.

| # | PR | Contents | Done when |
|---|---|---|---|
| 1 | `feat/scaffold` | Repo layout, `CLAUDE.md` check, README, `scripts/serve.mjs`, minimal `site/index.html` shell, deploy workflow, PR validation workflow | Merged site loads at the Pages URL on the phone; subpath test passes |
| 2 | `feat/reader-core` | Topic loader, hash router, chapter reader, progress bar, tokens/base CSS, text-size control, light/warm theme, `localStorage` wrapper, `_demo` topic with text, heading, and image blocks | Demo reads smoothly on a 390px viewport; progress persists |
| 3 | `feat/word-tap-and-tts` | Tokenizer, tap-to-speak, glossary markup and card, read-this-paragraph, speech settings, iOS speech handling | Tapping words speaks them on a real iPhone; glossary card works |
| 4 | `feat/image-blocks` | `image`, `hotspots`, `callout` components | Hotspots usable by touch; alt text and captions render |
| 5 | `feat/timeline` | `timeline` component (horizontal scroll, snap, tap to expand, era labels, BCE/CE handling) | Works at 320px; keyboard operable |
| 6 | `feat/compare-and-stats` | `compare` slider, `stats` cards with simple bar comparisons, `flipcards` | Slider via Pointer Events; stats readable at a glance |
| 7 | `feat/quiz` | `quiz` component, gentle feedback, explanations, chapter completion state | No punitive states; retry allowed |
| 8 | `feat/library-home` | Library home listing topics from `topics/index.json`, cover cards grouped by `collection` with tag filter, continue-reading, `build-index.mjs` | Adding a topic folder + rebuilding index adds a card with no code change |
| 9 | `feat/pwa-offline` | Manifest, icons, service worker, versioned precache, update banner | Airplane-mode test passes after Add to Home Screen |
| 10 | `feat/validator` | Full `validate.mjs` per architecture reference, readability checks, license checks, config file | Fails on seeded bad fixtures (add them under `scripts/fixtures/`) |
| 11 | `docs/authoring` | `site/schema/topic.schema.md`, README for owner (add a topic, update the app), sync `new-topic` schema reference | A fresh Claude session can build a topic from the docs alone |

Order notes: 10 may move earlier if schema churn is causing bugs. Component PRs (4-7) can be reordered by the owner's priorities. Each component PR adds its block to the `_demo` topic.

After PR 11, run a **dry run**: use the `new-topic` skill to build a small test topic in a branch, note every point where the skill or schema was unclear, and fix those in a `docs/` PR.
