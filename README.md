# learningpaths

An offline-capable, phone-first reading app that turns a topic into an interactive illustrated reader for a young child. One app, many topics.

**App:** https://jmsrbrt.github.io/learningpaths/

## Status

The app is being built in small steps. The order is in [build-plan.md](.claude/skills/learning-app-dev/references/build-plan.md).

## Preview it locally

You need [Node](https://nodejs.org) 22 or newer (`brew install node`). There is nothing else to install.

```
node scripts/serve.mjs                          # http://localhost:8080/
node scripts/serve.mjs --base /learningpaths/   # same subpath as GitHub Pages
node scripts/validate.mjs                       # check the site before committing
node scripts/build-index.mjs                    # run after changing anything in site/
node scripts/serve.mjs --offline                # try offline support, at http://localhost:8081/
```

The server also prints an address you can open on a phone on the same Wi-Fi.

## How it is organized

- `site/` is everything that gets published. `site/engine/` is the app; `site/topics/` holds the topics.
- `scripts/` holds the development tools.
- `.claude/skills/` holds the instructions Claude follows to change the app or add a topic.
- `CLAUDE.md` has the project's ground rules.

Every change goes through a pull request. Merging to `main` publishes the site. Phones that have the app pick up the new version the next time it is opened online, then show it after a tap on the banner or the next launch.
