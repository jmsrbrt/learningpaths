# learningpaths

An offline-capable, phone-first reading app that turns a topic into an interactive illustrated reader for a young child. One app, many topics.

**App:** https://jmsrbrt.github.io/learningpaths/

Anyone is welcome to use it, copy it, and suggest changes. You can work with [Claude Code](https://claude.com/claude-code), which does most of the job, or edit the files by hand.

## Use the app

Open the link above. On an iPhone, use Safari and choose **Share > Add to Home Screen**. After you open it online once, it works without internet.

## Get your own copy

You need [Git](https://git-scm.com), the [GitHub CLI](https://cli.github.com) (`gh`), and a GitHub account. For the previews and checks you also need [Node](https://nodejs.org) 22 or newer. To use the skills, install Claude Code.

```
gh auth login
gh repo fork jmsrbrt/learningpaths --clone
cd learningpaths
```

This makes a copy (a fork) in your GitHub account and downloads it. You can change anything there. Nothing reaches the real app until the owner merges your pull request.

Without `gh`, press **Fork** on GitHub, clone your fork, and run `git remote add upstream https://github.com/jmsrbrt/learningpaths.git`.

## Use the Claude skills

Skills are instructions that Claude follows for a certain kind of job. They come with the repo, so there is nothing to install. Run `claude` in the project folder and say what you want. Claude picks the right skill, or you can name it yourself.

| Skill | What it does | Try saying |
|---|---|---|
| `new-topic` | Researches and writes a story, finds or draws its pictures, checks it, and opens a pull request | "Build a topic on volcanoes" or `/new-topic volcanoes` |
| `learning-app-dev` | Changes the app itself: how it looks, how it works, new kinds of blocks | "Make the quiz buttons bigger" or `/learning-app-dev add a block for maps` |

**Tips for a new topic**

- Add details if you have them, such as the number of chapters or what to focus on: "Build a short topic on volcanoes, mostly about Hawaii."
- Claude opens a pull request when it is done. If you want to look first, add "show me before you open a pull request".
- To fix a story, say what is wrong: "In the volcanoes topic, chapter 2 is too hard."
- If the pull request says "Image prompts needed", open the topic's `IMAGE-PROMPTS.md`. Paste each prompt into an image tool and save the result at the path shown. Then tell Claude "finish the images for volcanoes".
- Read the story yourself. Claude lists where its facts came from in the topic's `SOURCES.md`, but it can still get things wrong.

## Contribute a change

1. **Start from the latest version.** Do this before each new change:
   ```
   git switch main
   git pull upstream main
   ```
2. **Make one change on its own branch.** Claude does this for you. By hand: `git switch -c topic/volcanoes`. Start the name with `topic/`, `feat/`, `fix/`, or `docs/`.
3. **Preview and check it** with the commands below. After changing anything in `site/`, run `build-index.mjs` and commit the files it updates.
4. **Open a pull request.** Claude does this too. By hand: commit, then run `gh pr create --repo jmsrbrt/learningpaths`. Say what changed and what you checked.
5. **Wait for the review.** Checks run on every pull request. On your first one, they wait until the owner approves them. The owner may ask for changes; push to the same branch and the pull request updates itself.

The owner decides what gets merged. For a big change to the app, open an issue first to talk it over.

**Please keep to these rules** (the full list is in [CLAUDE.md](CLAUDE.md)):

- One topic or one change per pull request. A new topic should not change the app's code.
- Keep everything right for young children, and list a source for each number, date, or surprising claim.
- Use only pictures you drew or that have an open license, with credit.
- The repo is public, so leave out names, photos, and details of real children. Never add passwords or keys.
- Add no outside libraries, and nothing that needs the internet while reading.

## Review a pull request

For the owner, or anyone who wants to try a change:

```
gh pr checkout 12        # the pull request's number
node scripts/serve.mjs   # then open http://localhost:8080/
```

Look through the changed files before you run anything from someone else's branch, above all `scripts/`, `.claude/`, `.github/`, and `CLAUDE.md`. Merging to `main` publishes the change.

## Preview it locally

You need Node 22 or newer (on a Mac: `brew install node`). There are no packages to install. Without Node, Docker can run any of these: `docker run --rm -v "$PWD":/w -w /w node:24-alpine node scripts/validate.mjs` (add `-p 8080:8080` for the preview).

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
