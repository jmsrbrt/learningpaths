# Image sourcing

Goal: lots of engaging imagery, all legally usable, all credited, all light enough for a phone.

## Order of preference

1. **Original SVG you draw** for diagrams, cutaways, maps, labeled illustrations, timelines art, glossary icons. Best for hotspots and anything that needs to be exact. Keep them simple, flat, friendly, high contrast, with a consistent palette across the topic (use the topic's accent plus 3-4 supporting colors). Set `viewBox`, no external references, no scripts, readable text at phone width.
2. **Public domain or CC0** photos and artwork: Wikimedia Commons (filter to PD/CC0), Smithsonian Open Access, NASA, Library of Congress, The Met Open Access, Rijksmuseum, Biodiversity Heritage Library.
3. **Creative Commons with attribution** (CC BY, CC BY-SA): allowed. Record author and license exactly. Avoid NC and ND licenses.
4. **Owner-generated images via a prompt file** when no suitable open-license image exists and an SVG cannot do the job (scenes, reconstructions, illustrations, atmospheric art). See the next section. Never fill the gap with an unlicensed image.

You cannot generate raster images in this environment.

## Image prompt file (when open-license images are not available)

For every image you could not source or draw, do all of the following:

1. **Create a placeholder at the final path.** Reference the image in `topic.json` by its intended final name, saved as `.png` (what OpenAI and Gemini produce), for example `images/arena-crowd.png`. Create a valid placeholder PNG at that exact path (a flat neutral gray 3:2 or the requested ratio; generate it with Python's standard library, no installs) so the app and validator work before the real image exists. The owner replaces it by uploading a file with the same name over it.
2. **Add a `credits` entry** with `"license": "placeholder"`, `"author": "pending"` (no `source` needed yet). The validator reports these as warnings listing every pending image; the owner's upload plus changing the entry to `"author": "Owner-generated (<tool name>)", "license": "owner", "source": "original"` clears it.
3. **Write `site/topics/<slug>/IMAGE-PROMPTS.md`** (not used by the app or saved offline, but visible in the public repo and site, so keep it free of anything private). Structure:

```
# Image prompts for <topic title>

## How to use
Paste each prompt into an image model (OpenAI or Gemini). Generate a few options, pick the best,
check the accuracy notes, save it at the exact path shown (overwrite the placeholder), then update
the credits entry in topic.json (author: "Owner-generated (<tool>)", license: "owner").
Aim for the size and format listed. If it is large, resize to the longest edge listed.

## Shared style (paste at the start of every prompt)
<One paragraph defining the topic's look: medium (e.g. warm flat illustration / soft watercolor),
palette, line quality, lighting, level of detail, friendly and child-appropriate, no text in the image.>

## 1. <short title>
- Save as: site/topics/<slug>/images/<file>
- Used in: Chapter N, <block type>
- Size/ratio: e.g. 3:2, 1200x800 (or 1:1, 800x800)
- Alt text (already in topic.json): "<alt>"
- Prompt: <full prompt, standalone, starting with the shared style>
- Accuracy notes: <specific facts the image must get right and common errors to check for,
  e.g. "Colosseum has 80 arched entrances on the ground level and three arcade tiers; check the tier count",
  "gladiators wore no modern armor, shields are rectangular or round, not medieval">
- Avoid: <things to exclude: text or lettering, modern objects, gore, real people's faces, logos>
- For hotspots/compare images: <framing and layout requirements (see below)>
```

4. **Write prompts that work.** Each prompt is self-contained (the owner will paste it alone), concrete (subject, composition, setting, time period, clothing/objects, mood, camera angle, lighting), consistent in style with the other prompts in the topic, and child-appropriate. Request: no text, lettering, or captions in the image; no watermarks. For hotspot images, ask for a clean, uncluttered view with clearly separated parts at the positions the hotspots reference, and list where each hotspot's subject should land (approximately, in percent). For `compare` images, specify identical framing, angle, and aspect ratio for the pair and generate them in the same style. For glossary icons, ask for a single centered subject on a plain background.
5. **Accuracy warning.** AI image tools get historical and scientific details wrong. In each prompt's accuracy notes, list the details that matter, and in the PR tell the owner to check generated images against `SOURCES.md` before uploading. Prefer SVG or real open-license images for anything where exactness is the lesson (diagrams, anatomy, maps, labeled parts).
6. **In the PR description** include an "Image prompts needed" section: the count, which chapters they affect, and a reminder to upload images to the exact paths in `IMAGE-PROMPTS.md`, then update the credits entries. The topic must still be fully usable and reviewable with placeholders in place.

## Verifying a license

Open the file's source page (not just a search snippet). Confirm the license text and author on that page. For Wikimedia Commons, use the file page's "Licensing" section and the "Permission/Author" fields. Record the file page URL as `source`. The validator accepts `CC0`, `Public domain`, `CC BY 4.0`, and `CC BY-SA 4.0` (or other version numbers) written exactly like that; CC BY and CC BY-SA also need `licenseUrl`. If the license is unclear, skip the image.

## Do not use

- Images with unclear provenance, logos, or branded characters.
- Photos of living people, or identifiable private individuals.
- Images with embedded watermarks or visible copyright notices.
- Distressing or graphic imagery.

## File rules

- Location: `site/topics/<slug>/images/`, glossary art in `images/glossary/`.
- Names: lowercase-hyphenated, descriptive (`arena-floor-cutaway.svg`).
- Photos: use JPEG, or WebP if a tool for it is installed (macOS `sips` cannot write WebP), longest edge at most 1200px, quality about 80, target under 200 KB (the validator warns above 200 KB and fails above 500 KB). On macOS, `sips` can resize and convert (`sips -Z 1200 in.jpg --out out.jpg`); use any tool already installed, and do not add dependencies to the repo.
- Cover image: 1200x800 or similar 3:2, reads well when shrunk to a card.
- Every file in `images/` must be referenced by the topic and have a `credits` entry. Delete unused images.
- Every use has alt text describing what is visible, written for a listener who cannot see it.

## Downloading

Use the file's original-resolution or a reasonable thumbnail URL from the source page. For Wikimedia, `https://commons.wikimedia.org/wiki/Special:FilePath/<File_name>?width=960` gives a phone-sized copy, and the Commons API returns author and license (`prop=imageinfo&iiprop=url|extmetadata`). The images used in related Wikipedia articles are often better than search results. Wait a few seconds between requests, or it starts refusing them. Do not scrape in bulk. Keep a note in `SOURCES.md` listing each image's source page.

## After the owner uploads generated images

When the owner says generated images have been added (or asks you to "finish the images"):

1. Find every `credits` entry with `"license": "placeholder"` and confirm the file at that path is no longer the placeholder (changed size/hash).
2. Resize and compress each to the file rules above (macOS `sips`; convert large PNGs to JPEG or WebP). If the extension changes, update the path in `topic.json` and the credits entry, and remove the old PNG.
3. Update each credits entry to `"author": "Owner-generated (<tool if known, else AI image model>)"`, `"license": "owner"`, `"source": "original"`.
4. Re-run `node scripts/validate.mjs` and `node scripts/build-index.mjs`, spot check in the preview, and open a PR (`topic/<slug>-images`). Do not delete `IMAGE-PROMPTS.md` until all images are done; then remove it in the same PR.
