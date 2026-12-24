// Writes the generated files:
//   site/topics/index.json  the list of topics on the home page
//   site/precache.json      every file the app needs offline, with checksums
//   site/sw.js              only its VERSION line, so browsers notice the update
// Usage: node scripts/build-index.mjs [--check] [site-directory]
//   --check  write nothing; exit 1 if a file is out of date
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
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

const listed = (real.length ? real : slugs).map((slug) => (
  { slug, topic: JSON.parse(readFileSync(join(topicsDir, slug, 'topic.json'), 'utf8')) }));

const topics = listed.map(({ slug, topic }) => {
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

const indexContent = `${JSON.stringify({ topics }, null, 2)}\n`;

// The app itself: everything outside topics/ that a page can load.
const NOT_CACHED = ['sw.js', 'precache.json'];
const shell = readdirSync(site, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && !entry.name.startsWith('.') && extname(entry.name) !== '.md')
  .map((entry) => relative(site, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((path) => !path.startsWith('topics/') && !NOT_CACHED.includes(path));

// Every image a topic uses. Credits are skipped: they may list images no chapter shows.
function imagesIn(value, folder) {
  if (typeof value === 'string') {
    return /^[^:]+\.(svg|webp|jpe?g|png)$/i.test(value) && existsSync(join(folder, value)) ? [value] : [];
  }
  if (value === null || typeof value !== 'object') return [];
  return Object.values(value).flatMap((inner) => imagesIn(inner, folder));
}
const topicFiles = listed.flatMap(({ slug, topic }) => {
  const images = imagesIn({ ...topic, credits: null }, join(topicsDir, slug));
  return ['topic.json', ...images].map((path) => `topics/${slug}/${path}`);
});

const hash = (data) => createHash('sha256').update(data);
const checksum = (path) => {
  const data = path === 'topics/index.json' ? indexContent : readFileSync(join(site, path));
  return `sha256-${hash(data).digest('base64')}`;
};
const paths = [...new Set([...shell, 'topics/index.json', ...topicFiles])].sort();
const files = Object.fromEntries(paths.map((path) => [path, checksum(path)]));
const version = hash(JSON.stringify(files)).digest('hex').slice(0, 12);

const worker = readFileSync(join(site, 'sw.js'), 'utf8');
const VERSION_LINE = /^const VERSION = '.*';$/m;
if (!VERSION_LINE.test(worker)) {
  console.error('ERROR  sw.js has no "const VERSION" line');
  process.exit(1);
}

const outputs = {
  'topics/index.json': indexContent,
  'precache.json': `${JSON.stringify({ version, files }, null, 2)}\n`,
  'sw.js': worker.replace(VERSION_LINE, `const VERSION = '${version}';`),
};
const stale = Object.keys(outputs).filter((path) => {
  const file = join(site, path);
  return !existsSync(file) || readFileSync(file, 'utf8') !== outputs[path];
});

if (check && stale.length) {
  console.error(`ERROR  out of date: ${stale.join(', ')}. Run: node scripts/build-index.mjs`);
  process.exit(1);
}
for (const path of stale) writeFileSync(join(site, path), outputs[path]);
console.log(`${stale.length ? `Wrote ${stale.join(', ')}` : 'Up to date'} (${topics.length} topic(s), ${paths.length} offline files)`);
