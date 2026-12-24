# Topic schema, version 1

The exact shape of `site/topics/<slug>/topic.json`. `scripts/validate.mjs` enforces it. For advice on when and how to use each block, with examples, see `.claude/skills/new-topic/references/content-schema.md`.

Conventions:

- **Bold** fields are required. Fields not listed here are errors, which catches misspellings.
- Text fields must not be empty. They may use `[[key]]`, `[[key|shown text]]`, `*italic*`, and `**bold**`. HTML is an error.
- Image paths are relative to the topic folder and start with `images/`. Types: `.svg`, `.webp`, `.jpg`, `.jpeg`, `.png`.
- Ids are lowercase words joined by hyphens.

## Topic folder

| File | |
|---|---|
| **`topic.json`** | The content |
| **`images/`** | Every file needs a credit and a use |
| **`SOURCES.md`** | Research notes. Not used by the app |
| `IMAGE-PROMPTS.md` | Prompts for images still to be made. Not used by the app |

## Topic

| Field | Type | Notes |
|---|---|---|
| **`schemaVersion`** | `1` | |
| **`id`** | id | Same as the folder name. Never changes once published |
| **`title`** | text | |
| `subtitle` | text | Shown on the home page |
| **`summary`** | text | One or two sentences. Not shown yet |
| **`cover`**, **`coverAlt`** | image, text | About 3:2 |
| `accent` | `#rrggbb` | At least 4.5:1 contrast on both page colors |
| `collection` | text | Groups stories on the home page |
| `tags` | list of text | Up to 4, lowercase |
| `readingLevel` | object | A note for authors. The app and validator ignore it |
| **`chapters`** | list of chapters | At least 1 |
| `glossary` | object of key to entry | |
| `credits` | list of credits | One per image file |

## Chapter

| Field | Type | Notes |
|---|---|---|
| **`id`** | id | Unique in the topic |
| **`title`** | text | |
| `hook` | text | Shown first |
| **`blocks`** | list of blocks | At least 1 |
| `takeaway` | text | Shown last, after "Remember:" |

## Glossary entry

| Field | Type | Notes |
|---|---|---|
| **`term`** | text | |
| **`definition`** | text | |
| `say` | text | Pronunciation, shown and spoken in place of the term |
| `image`, `imageAlt` | image, text | Both or neither |
| `aliases` | list of text | Other forms of the word that open the same card |

## Credit

| Field | Type | Notes |
|---|---|---|
| **`file`** | image | Must exist |
| `title` | text | The file name shows without it |
| **`author`** | text | |
| **`license`** | see below | |
| `licenseUrl` | web address | Required for CC BY and CC BY-SA |
| **`source`** | web address or `"original"` | Not needed for placeholders |

Licenses: `CC0`, `Public domain`, `CC BY 4.0`, `CC BY-SA 4.0` (any version number), `owner` (made by the owner), `placeholder` (real image still to come; gives a warning).

## Blocks

Every block has a **`type`**.

| Type | Fields |
|---|---|
| `text` | **`body`** |
| `heading` | **`text`** |
| `image` | **`src`**, **`alt`**, `caption` |
| `callout` | **`kind`** (`didYouKnow`, `think`, `careful`), **`body`** |
| `hotspots` | **`src`**, **`alt`**, `caption`, **`spots`** (3-7): **`x`**, **`y`** (0-100), **`label`**, **`body`**, `image` + `imageAlt` |
| `timeline` | **`title`**, **`events`** (4-9, in time order): **`year`** (whole number, negative for BCE, never 0), **`date`** (says BCE exactly when `year` is negative), **`label`**, **`body`**, `image` + `imageAlt` |
| `compare` | **`before`** and **`after`** (each **`src`**, **`label`**), **`alt`**, `caption` |
| `stats` | **`title`**, **`items`** (2-4): **`value`** (text), **`label`**, `note`; `bars`: **`title`**, **`unit`**, **`items`** (2-5): **`label`**, **`value`** (number above 0) |
| `flipcards` | **`title`**, **`cards`** (3-6): **`front`**, **`back`** |
| `quiz` | **`questions`** (2-4): **`prompt`**, **`choices`** (2-4, all different), **`answer`** (index from 0), **`explanation`** |

## Changing the schema

Use the `learning-app-dev` skill. New optional fields and block types keep version 1. A change that breaks existing topics raises `schemaVersion` and updates every topic in the same PR. Update this file, `scripts/validate-topic.mjs`, and `content-schema.md` together.
