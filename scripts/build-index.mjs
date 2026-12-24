// Writes site/topics/index.json, the list of topics on the home page.
// Usage: node scripts/build-index.mjs [--check] [site-directory]
//   --check  write nothing; exit 1 if the file is out of date
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const check = args.includes('--check');
const site = resolve(args.find((arg) => !arg.startsWith('--')) ?? fileURLToPath(new URL('../site', import.meta.url)));
const topicsDir = join(site, 'topics');

const slugs = readdirSync(topicsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(topicsDir, entry.name, 'topic.json')))
  .map((entry) => entry.name)
  .sort();
// The demo is only listed until there is a real topic.
const real = slugs.filter((slug) => slug !== '_demo');

const topics = (real.length ? real : slugs).map((slug) => {
  const topic = JSON.parse(readFileSync(join(topicsDir, slug, 'topic.json'), 'utf8'));
  return {
    id: slug,
    title: topic.title,
    subtitle: topic.subtitle,
    cover: `topics/${slug}/${topic.cover}`,
    accent: topic.accent,
    collection: topic.collection,
    tags: topic.tags ?? [],
    chapters: topic.chapters.map(({ id, title }) => ({ id, title })),
  };
}).sort((a, b) => a.title.localeCompare(b.title, 'en'));

const file = join(topicsDir, 'index.json');
const content = `${JSON.stringify({ topics }, null, 2)}\n`;
const current = existsSync(file) ? readFileSync(file, 'utf8') : '';

if (content === current) console.log(`topics/index.json is up to date (${topics.length} topic(s))`);
else if (check) {
  console.error('ERROR  topics/index.json is out of date. Run: node scripts/build-index.mjs');
  process.exit(1);
} else {
  writeFileSync(file, content);
  console.log(`Wrote topics/index.json (${topics.length} topic(s))`);
}
