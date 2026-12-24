# learningpaths

An offline-capable, phone-first reading app that turns a topic into an interactive illustrated reader for a young child. One app, many topics.

**App:** https://jmsrbrt.github.io/learningpaths/

## Add a topic

Open Claude Code in this folder and say what you want, for example:

> Build a topic on volcanoes

Add details if you have them, such as the number of chapters or what to focus on. Claude researches it, writes it, finds or draws the pictures, and opens a pull request.

1. **Review it.** Read the pull request. To see the story, check out its branch and run the preview below.
2. **Make any missing pictures.** If the pull request says "Image prompts needed", open the topic's `IMAGE-PROMPTS.md`. Paste each prompt into an image tool and save the result at the path shown. Then tell Claude "finish the images for volcanoes".
3. **Merge it.** The story appears on the phone the next time the app is opened online.

To fix a story, say what is wrong: "In the volcanoes topic, chapter 2 is too hard."

## Change the app

Ask in the same way: "Make the quiz buttons bigger" or "Add a block for maps". Each change comes as its own pull request.

## Preview it locally

You need [Node](https://nodejs.org) 22 or newer (`brew install node`). There is nothing else to install. Without Node, Docker can run any of these: `docker run --rm -v "$PWD":/w -w /w node:24-alpine node scripts/validate.mjs` (add `-p 8080:8080` for the preview).

```
node scripts/serve.mjs                          # http://localhost:8080/
node scripts/serve.mjs --base /learningpaths/   # same subpath as GitHub Pages
node scripts/validate.mjs                       # check the site before committing
node scripts/test-validator.mjs                 # check the checker, after changing it
node scripts/build-index.mjs                    # run after changing anything in site/
node scripts/serve.mjs --offline                # try offline support, at http://localhost:8081/
```

The server also prints an address you can open on a phone on the same Wi-Fi.

## How it is organized

- `site/` is everything that gets published. `site/engine/` is the app; `site/topics/` holds the topics; `site/schema/topic.schema.md` describes the topic format.
- `scripts/` holds the development tools.
- `.claude/skills/` holds the instructions Claude follows to change the app or add a topic.
- `CLAUDE.md` has the project's ground rules.

Every change goes through a pull request. Merging to `main` publishes the site. Phones that have the app pick up the new version the next time it is opened online, then show it after a tap on the banner or the next launch.
