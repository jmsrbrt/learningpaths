// Checks the validator itself: each broken topic in fixtures/cases.mjs must be caught,
// and every block type must be known everywhere. Usage: node scripts/test-validator.mjs
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cases } from './fixtures/cases.mjs';
import { BLOCKS, validateTopic } from './validate-topic.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const demo = read('scripts/fixtures/_demo/topic.json');
const scratch = mkdtempSync(join(tmpdir(), 'validator-'));
const failures = [];

function run({ change, files = {}, noSources }, i) {
  const folder = join(scratch, String(i), 'sample');
  cpSync(join(root, 'scripts/fixtures/_demo'), folder, { recursive: true });
  const topic = { ...JSON.parse(demo), id: 'sample' };
  change?.(topic);
  writeFileSync(join(folder, 'topic.json'), JSON.stringify(topic));
  if (!noSources) writeFileSync(join(folder, 'SOURCES.md'), '# Sources\n');
  for (const [path, content] of Object.entries(files)) writeFileSync(join(folder, path), content);
  return validateTopic(folder, 'sample');
}

try {
  const good = run({}, 'good');
  if (good.errors.length) failures.push(`the unbroken topic has errors: ${good.errors.join('; ')}`);
  cases.forEach((test, i) => {
    const { errors, warnings } = run(test, i);
    const expected = test.error ?? test.warning;
    const list = (test.error ? errors : warnings).filter((text) => !good.warnings.includes(text));
    if (!list.some((text) => text.includes(expected))) {
      failures.push(`${test.name}: expected "${expected}", got ${JSON.stringify({ errors, warnings })}`);
    } else if (test.error === undefined && errors.length) {
      failures.push(`${test.name}: should only warn, but got ${errors.join('; ')}`);
    }
  });
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

const registry = read('site/engine/registry.js').match(/Object\.entries\(\{([^}]*)\}/)[1].match(/\w+/g);
const places = {
  'the validator': Object.keys(BLOCKS),
  'registry.js': registry,
  'the demo topic': JSON.parse(demo).chapters.flatMap(({ blocks }) => blocks.map(({ type }) => type)),
  'topic.schema.md': [...read('site/schema/topic.schema.md').split('## Blocks')[1].matchAll(/^\| `(\w+)` \|/gm)].map((m) => m[1]),
  'content-schema.md': [...read('.claude/skills/new-topic/references/content-schema.md').matchAll(/^### `(\w+)`/gm)].map((m) => m[1]),
};
for (const type of new Set(Object.values(places).flat())) {
  for (const [place, types] of Object.entries(places)) {
    if (!types.includes(type)) failures.push(`block type "${type}" is missing from ${place}`);
  }
}

for (const failure of failures) console.error(`FAIL  ${failure}`);
console.log(`${cases.length} broken topics and ${Object.keys(BLOCKS).length} block types: ${failures.length} failure(s)`);
process.exit(failures.length ? 1 : 0);
