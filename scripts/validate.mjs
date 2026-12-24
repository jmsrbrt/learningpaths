// Site integrity checks. Exits 1 on any error. No dependencies.
// Usage: node scripts/validate.mjs [site-directory]
// Topic checks are in validate-topic.mjs. Limits are in validate.config.json.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateTopic } from './validate-topic.mjs';

const ROOT = resolve(process.argv[2] ?? fileURLToPath(new URL('../site', import.meta.url)));
const errors = [];
const warnings = [];
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

if (!existsSync(join(ROOT, 'index.html'))) {
  console.error(`ERROR  no index.html in ${ROOT}`);
  process.exit(1);
}

const files = readdirSync(ROOT, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name));

// Patterns that capture a file reference in each source type.
const REFERENCES = {
  '.html': [/\s(?:src|href|poster)\s*=\s*["']([^"']*)["']/gi],
  '.css': [/url\(\s*["']?([^"')]+)["']?\s*\)/gi, /@import\s+["']([^"']+)["']/gi],
  '.webmanifest': [/"src"\s*:\s*"([^"]*)"/g],
  '.js': [
    /\b(?:import|export)\s[^'";]*?\bfrom\s*["']([^"']+)["']/g,
    /\bimport\s*\(?\s*["']([^"']+)["']/g,
  ],
};

function checkReference(file, ref) {
  const name = relative(ROOT, file);
  if (ref === '' || ref.startsWith('#') || ref.startsWith('data:')) return;
  if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(ref)) {
    errors.push(`${name}: external reference "${ref}" (everything must work offline)`);
    return;
  }
  if (ref.startsWith('/')) {
    errors.push(`${name}: absolute path "${ref}" (breaks under the GitHub Pages subpath)`);
    return;
  }
  const target = resolve(dirname(file), decodeURIComponent(ref.split(/[?#]/)[0]));
  if (target !== ROOT && !target.startsWith(ROOT + sep)) {
    errors.push(`${name}: "${ref}" points outside the site`);
  } else if (!existsSync(target)) {
    errors.push(`${name}: missing file "${ref}"`);
  }
}

for (const file of files) {
  const ext = extname(file).toLowerCase();
  if (ext === '.json' || ext === '.webmanifest') {
    try {
      JSON.parse(readFileSync(file, 'utf8'));
    } catch (err) {
      errors.push(`${relative(ROOT, file)}: invalid JSON (${err.message})`);
    }
  }
  if (!REFERENCES[ext]) continue;
  const source = readFileSync(file, 'utf8');
  for (const pattern of REFERENCES[ext]) {
    for (const match of source.matchAll(pattern)) checkReference(file, match[1]);
  }
}

const topicsDir = join(ROOT, 'topics');
const slugs = existsSync(topicsDir)
  ? readdirSync(topicsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
  : [];
for (const slug of slugs) {
  const topic = validateTopic(join(topicsDir, slug), slug);
  for (const error of topic.errors) errors.push(`topics/${slug}: ${error}`);
  for (const warning of topic.warnings) warnings.push(`topics/${slug}: ${warning}`);
  if (!topic.stats) continue;
  const { chapters, words, images, bytes } = topic.stats;
  console.log(`${slug}: ${chapters.length} chapters, ${words} words, ${images} images, ${mb(bytes)}`);
  for (const { id, words: count, grade, hardest } of chapters) {
    const hard = hardest ? `, hardest text ${hardest.grade.toFixed(1)}: "${hardest.body.slice(0, 40)}..."` : '';
    console.log(`  ${id}: ${count} words, grade ${grade.toFixed(1)}${hard}`);
  }
}

const total = files.reduce((sum, file) => sum + statSync(file).size, 0);
const { siteMaxMB } = JSON.parse(readFileSync(new URL('./validate.config.json', import.meta.url), 'utf8')).size;
if (total > siteMaxMB * 1024 * 1024) errors.push(`site is ${mb(total)}, over the ${siteMaxMB} MB limit`);

for (const warning of warnings) console.warn(`WARN   ${warning}`);
for (const error of errors) console.error(`ERROR  ${error}`);
console.log(`Checked ${files.length} files, ${slugs.length} topic(s), ${mb(total)}: ${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
