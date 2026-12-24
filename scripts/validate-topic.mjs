// Checks one topic folder against the content schema (site/schema/topic.schema.md).
// Returns { errors, warnings, stats }. Errors fail the build; warnings are for the author.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { measure, wordsIn } from './readability.mjs';

const CONFIG = JSON.parse(readFileSync(new URL('./validate.config.json', import.meta.url), 'utf8'));

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const BACKGROUNDS = ['#fff8ec', '#ffffff']; // --color-bg of each theme

// Field rules for each block type. Add an entry with each new component.
//   strings   required text          images    required strings that are image paths
//   numbers   numbers above 0        percents  numbers from 0 to 100
//   optional  text that may be left out
//   picture   true if an optional image + imageAlt pair is allowed
//   oneOf     { field: [allowed values] }
//   objects   { field: rules }, add `isOptional: true` inside if it may be left out
//   lists     { field: { min, max, ...rules for each item } }
//   check     for list items: (item, previousItem) => problem or null
const IMAGE = { strings: ['src', 'label'], images: ['src'] };
export const BLOCKS = {
  text: { strings: ['body'] },
  heading: { strings: ['text'] },
  image: { strings: ['src', 'alt'], images: ['src'], optional: ['caption'] },
  callout: { strings: ['body'], oneOf: { kind: ['didYouKnow', 'think', 'careful'] } },
  hotspots: {
    strings: ['src', 'alt'],
    images: ['src'],
    optional: ['caption'],
    lists: { spots: { min: 3, max: 7, strings: ['label', 'body'], percents: ['x', 'y'], picture: true } },
  },
  timeline: {
    strings: ['title'],
    lists: {
      events: { min: 4, max: 9, strings: ['date', 'label', 'body'], picture: true, check: checkEvent },
    },
  },
  compare: { strings: ['alt'], optional: ['caption'], objects: { before: IMAGE, after: IMAGE } },
  stats: {
    strings: ['title'],
    lists: { items: { min: 2, max: 4, strings: ['value', 'label'], optional: ['note'] } },
    objects: {
      bars: {
        isOptional: true,
        strings: ['title', 'unit'],
        lists: { items: { min: 2, max: 5, strings: ['label'], numbers: ['value'] } },
      },
    },
  },
  quiz: {
    lists: { questions: { min: 2, max: 4, strings: ['prompt', 'explanation'], check: checkQuestion } },
  },
  flipcards: {
    strings: ['title'],
    lists: { cards: { min: 3, max: 6, strings: ['front', 'back'] } },
  },
};

const FIELDS = {
  topic: ['schemaVersion', 'id', 'title', 'subtitle', 'summary', 'cover', 'coverAlt', 'accent', 'collection',
    'tags', 'readingLevel', 'chapters', 'glossary', 'credits'],
  chapter: ['id', 'title', 'hook', 'blocks', 'takeaway'],
  glossary: ['term', 'definition', 'say', 'image', 'imageAlt', 'aliases'],
  credit: ['file', 'title', 'author', 'license', 'licenseUrl', 'source'],
};
// Fields that only a `check` function knows about.
const CHECKED = new Map([[checkEvent, ['year']], [checkQuestion, ['choices', 'answer']]]);

function fieldsOf(rules) {
  return [
    ...(rules.strings ?? []), ...(rules.optional ?? []), ...(rules.numbers ?? []), ...(rules.percents ?? []),
    ...(rules.picture ? ['image', 'imageAlt'] : []), ...(CHECKED.get(rules.check) ?? []),
    ...Object.keys({ ...rules.oneOf, ...rules.objects, ...rules.lists }),
  ];
}

const IMAGE_TYPES = ['.svg', '.webp', '.jpg', '.jpeg', '.png'];
// Non-commercial (NC) and no-derivatives (ND) licenses are left out on purpose.
const LICENSE = /^(CC0( 1\.0)?|Public domain|CC BY(-SA)? \d\.\d( [a-z]{2,4})?|owner|placeholder)$/i;
const INTERACTIVE = ['hotspots', 'timeline', 'compare', 'stats', 'flipcards', 'quiz'];

// Every string in a value, with where it was found.
function stringsIn(value, at = '') {
  if (typeof value === 'string') return [{ text: value, at }];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, inner]) => stringsIn(inner, at ? `${at}.${key}` : key));
}

// Returns what is wrong with the markup in a piece of text, if anything.
function markupProblem(text) {
  if (/<\/?[a-z!]/i.test(text)) return 'HTML is not allowed';
  const rest = text.replace(/\[\[[^\[\]|]+(\|[^\[\]|]+)?\]\]/g, '');
  if (rest.includes('[[') || rest.includes(']]')) return 'broken [[glossary]] markup';
  if (rest.replace(/\*\*(.+?)\*\*|\*(.+?)\*/g, '').includes('*')) return 'a * without its partner';
  return null;
}

// Returns what is unsafe or online-only in an SVG, if anything.
function svgProblem(source) {
  if (/<script|<foreignObject|\son[a-z]+\s*=/i.test(source)) return 'must not contain scripts or foreignObject';
  if (/(?:href\s*=\s*["']|url\(\s*["']?)\s*(?:https?:|\/\/)/i.test(source)) return 'must not load anything from the web';
  if (!/<svg[^>]*\sviewBox\s*=/i.test(source)) return 'needs a viewBox';
  return null;
}

// Returns what is wrong with a timeline event, if anything.
function checkEvent(event, previous) {
  if (!Number.isInteger(event?.year) || event.year === 0) {
    return '"year" must be a whole number, negative for BCE (there is no year 0)';
  }
  if (event.year < previous?.year) return 'events must be in time order';
  if (/\bBCE\b/.test(event.date) !== event.year < 0) {
    return `"date" ("${event.date}") and "year" (${event.year}) disagree about BCE`;
  }
  return null;
}

// Returns what is wrong with a quiz question, if anything.
function checkQuestion(question) {
  const { choices, answer } = question ?? {};
  if (!Array.isArray(choices) || choices.length < 2 || choices.length > 4) return '"choices" needs 2-4 items';
  if (choices.some((choice) => typeof choice !== 'string' || !choice.trim())) return '"choices" must all be text';
  if (new Set(choices).size !== choices.length) return '"choices" must all be different';
  if (!Number.isInteger(answer) || answer < 0 || answer >= choices.length) {
    return `"answer" must be a whole number from 0 to ${choices.length - 1}`;
  }
  return null;
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

export function validateTopic(folder, slug) {
  const errors = [];
  const warnings = [];
  const result = { errors, warnings, stats: null };
  let topic;
  try {
    topic = JSON.parse(readFileSync(join(folder, 'topic.json'), 'utf8'));
  } catch (err) {
    errors.push(`cannot read topic.json (${err.message})`);
    return result;
  }
  if (topic === null || typeof topic !== 'object') {
    errors.push('topic.json must be an object');
    return result;
  }

  const isText = (value) => typeof value === 'string' && value.trim() !== '';
  const needText = (object, field, where) => {
    if (!isText(object?.[field])) errors.push(`${where}: missing "${field}"`);
  };
  const onlyFields = (object, allowed, where) => {
    if (object === null || typeof object !== 'object') return;
    const unknown = Object.keys(object).filter((field) => !allowed.includes(field));
    if (unknown.length) errors.push(`${where}: unknown field "${unknown.join('", "')}"`);
  };
  const credits = Array.isArray(topic.credits) ? topic.credits : [];
  const credited = new Set(credits.map((credit) => credit?.file));
  const used = new Set();
  const checkImage = (path, where) => {
    if (!isText(path)) return; // reported as a missing field
    const file = resolve(folder, path);
    if (path.startsWith('/') || path.includes(':') || !file.startsWith(resolve(folder) + sep)) {
      errors.push(`${where}: image path must be inside the topic folder: "${path}"`);
    } else if (!existsSync(file) || !statSync(file).isFile()) {
      errors.push(`${where}: missing image "${path}"`);
    }
    used.add(path);
  };

  const checkFields = (object, rules, at) => {
    onlyFields(object, rules.type ? ['type', ...fieldsOf(rules)] : fieldsOf(rules), at);
    for (const field of rules.strings ?? []) needText(object, field, at);
    for (const field of rules.optional ?? []) {
      if (object?.[field] !== undefined) needText(object, field, at);
    }
    for (const field of rules.images ?? []) checkImage(object?.[field], at);
    for (const field of rules.numbers ?? []) {
      if (!(Number.isFinite(object?.[field]) && object[field] > 0)) {
        errors.push(`${at}: "${field}" must be a number above 0`);
      }
    }
    for (const field of rules.percents ?? []) {
      const value = object?.[field];
      if (!(Number.isFinite(value) && value >= 0 && value <= 100)) {
        errors.push(`${at}: "${field}" must be a number from 0 to 100`);
      }
    }
    if (rules.picture && object?.image !== undefined) {
      needText(object, 'image', at);
      needText(object, 'imageAlt', at);
      checkImage(object.image, at);
    }
    for (const [field, values] of Object.entries(rules.oneOf ?? {})) {
      if (!values.includes(object?.[field])) errors.push(`${at}: "${field}" must be one of ${values.join(', ')}`);
    }
    for (const [field, inner] of Object.entries(rules.objects ?? {})) {
      if (object?.[field] !== undefined || !inner.isOptional) checkFields(object?.[field], inner, `${at}, ${field}`);
    }
    for (const [field, list] of Object.entries(rules.lists ?? {})) {
      const items = Array.isArray(object?.[field]) ? object[field] : [];
      if (items.length < list.min || items.length > list.max) {
        errors.push(`${at}: "${field}" needs ${list.min}-${list.max} items`);
      }
      items.forEach((item, k) => {
        const itemAt = `${at}, ${field}[${k}]`;
        checkFields(item, list, itemAt);
        const problem = list.check?.(item, items[k - 1]);
        if (problem) errors.push(`${itemAt}: ${problem}`);
      });
    }
  };

  onlyFields(topic, FIELDS.topic, 'topic');
  if (topic.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  if (topic.id !== slug) errors.push(`id "${topic.id}" must match the folder name`);
  if (slug !== '_demo' && !ID.test(slug)) errors.push('folder name must be lowercase-hyphenated');
  for (const field of ['title', 'summary', 'cover', 'coverAlt']) needText(topic, field, 'topic');
  checkImage(topic.cover, 'cover');
  if (topic.accent !== undefined) {
    if (!/^#[0-9a-f]{6}$/i.test(topic.accent)) errors.push('accent must look like "#a1b2c3"');
    else if (BACKGROUNDS.some((bg) => contrast(topic.accent, bg) < 4.5)) {
      errors.push(`accent ${topic.accent} is too light to read (needs 4.5:1 contrast)`);
    }
  }

  for (const field of ['subtitle', 'collection']) {
    if (topic[field] !== undefined) needText(topic, field, 'topic');
  }
  if (topic.tags !== undefined && !(Array.isArray(topic.tags) && topic.tags.length <= 4
    && topic.tags.every((tag) => isText(tag) && tag === tag.toLowerCase()))) {
    errors.push('tags must be a list of up to 4 lowercase words');
  }

  credits.forEach((credit, i) => {
    const where = `credits[${i}]${isText(credit?.file) ? ` (${credit.file})` : ''}`;
    onlyFields(credit, FIELDS.credit, where);
    for (const field of ['file', 'author', 'license']) needText(credit, field, where);
    if (isText(credit?.file) && !existsSync(join(folder, credit.file))) errors.push(`${where}: no such file`);
    if (isText(credit?.license) && !LICENSE.test(credit.license)) {
      errors.push(`${where}: license "${credit.license}" is not one we can use (see image-sourcing.md)`);
    }
    if (credit?.license === 'placeholder') {
      warnings.push(`waiting for a real image: ${credit.file}`);
      return;
    }
    if (credit?.source !== 'original' && !/^https?:\/\//.test(credit?.source ?? '')) {
      errors.push(`${where}: "source" must be a web address or "original"`);
    }
    if (/^CC BY/i.test(credit?.license ?? '') && !/^https?:\/\//.test(credit.licenseUrl ?? '')) {
      errors.push(`${where}: a CC BY license needs a "licenseUrl"`);
    }
  });

  for (const [key, entry] of Object.entries(topic.glossary ?? {})) {
    const where = `glossary "${key}"`;
    onlyFields(entry, FIELDS.glossary, where);
    for (const field of ['term', 'definition']) needText(entry, field, where);
    if (entry?.say !== undefined) needText(entry, 'say', where);
    if (entry?.image !== undefined) {
      needText(entry, 'image', where);
      needText(entry, 'imageAlt', where);
      checkImage(entry.image, where);
    }
    if (entry?.aliases !== undefined && !(Array.isArray(entry.aliases) && entry.aliases.every(isText))) {
      errors.push(`${where}: "aliases" must be a list of words`);
    }
  }

  if (!Array.isArray(topic.chapters) || !topic.chapters.length) {
    errors.push('topic needs at least one chapter');
    return result;
  }
  const ids = new Set();
  topic.chapters.forEach((chapter, i) => {
    const where = `chapter ${chapter?.id ?? i + 1}`;
    if (!ID.test(chapter?.id ?? '')) errors.push(`${where}: id must be lowercase-hyphenated`);
    if (ids.has(chapter?.id)) errors.push(`${where}: duplicate id`);
    ids.add(chapter?.id);
    onlyFields(chapter, FIELDS.chapter, where);
    needText(chapter, 'title', where);
    for (const field of ['hook', 'takeaway']) {
      if (chapter?.[field] !== undefined) needText(chapter, field, where);
    }
    if (!Array.isArray(chapter?.blocks) || !chapter.blocks.length) {
      errors.push(`${where}: needs at least one block`);
      return;
    }
    chapter.blocks.forEach((block, j) => {
      const at = `${where}, block ${j + 1} (${block?.type})`;
      const rules = Object.hasOwn(BLOCKS, block?.type) ? BLOCKS[block.type] : null;
      if (!rules) {
        errors.push(`${at}: unknown block type`);
        return;
      }
      checkFields(block, { ...rules, type: true }, at);
    });
  });

  const glossary = topic.glossary ?? {};
  const marked = new Set();
  const { credits: _, ...content } = topic;
  for (const { text, at } of stringsIn(content)) {
    const problem = markupProblem(text);
    if (problem) errors.push(`${at}: ${problem}`);
    for (const [, key] of text.matchAll(/\[\[([^\]|]+)/g)) {
      marked.add(key);
      if (!Object.hasOwn(glossary, key)) errors.push(`${at}: glossary term "${key}" is used but not defined`);
    }
  }

  // Files on disk: every image needs a credit, a sensible size, and a use.
  const imagesDir = join(folder, 'images');
  const images = !existsSync(imagesDir) ? [] : readdirSync(imagesDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => join(entry.parentPath, entry.name));
  let bytes = statSync(join(folder, 'topic.json')).size;
  for (const file of images) {
    const path = relative(folder, file).split(sep).join('/');
    const { size } = statSync(file);
    const kb = Math.round(size / 1024);
    bytes += size;
    if (!IMAGE_TYPES.includes(extname(path).toLowerCase())) {
      errors.push(`${path}: images must be ${IMAGE_TYPES.join(', ')}`);
      continue;
    }
    if (!credited.has(path)) errors.push(`${path}: no credits entry`);
    if (!used.has(path)) warnings.push(`${path}: not used by the topic, so delete it`);
    if (kb > CONFIG.size.imageMaxKB) errors.push(`${path}: ${kb} KB is over the ${CONFIG.size.imageMaxKB} KB limit`);
    else if (kb > CONFIG.size.imageWarnKB) warnings.push(`${path}: ${kb} KB (aim for ${CONFIG.size.imageWarnKB} or less)`);
    const problem = extname(path).toLowerCase() === '.svg' && svgProblem(readFileSync(file, 'utf8'));
    if (problem) errors.push(`${path}: SVG ${problem}`);
  }
  for (const path of used) {
    if (!path.startsWith('images/')) errors.push(`${path}: images belong in the images/ folder`);
  }
  if (bytes > CONFIG.size.topicMaxMB * 1024 * 1024) errors.push(`topic is over ${CONFIG.size.topicMaxMB} MB`);

  // Writing advice only makes sense once the structure is right.
  if (!errors.length) {
    const all = ` ${wordsIn(stringsIn(topic.chapters).map(({ text }) => text).join(' ')).join(' ').toLowerCase()} `;
    for (const [key, { term, aliases = [] }] of Object.entries(glossary)) {
      const seen = [term, ...aliases].some((name) => all.includes(` ${name.toLowerCase()} `));
      if (!marked.has(key) && !seen) warnings.push(`glossary "${key}" is never used`);
    }
    const chapters = topic.chapters.map((chapter) => checkWriting(chapter, glossary, slug === '_demo', warnings));
    if (slug !== '_demo' && !existsSync(join(folder, 'SOURCES.md'))) errors.push('missing SOURCES.md');
    result.stats = { chapters, words: chapters.reduce((sum, { words }) => sum + words, 0), images: images.length, bytes };
  }
  return result;
}

// Reading level and shape of one chapter. The demo only shows what the blocks do, so it is
// measured but not judged on either.
function checkWriting({ id, hook, blocks, takeaway }, glossary, isDemo, warnings) {
  const where = `chapter ${id}`;
  const warn = (text) => warnings.push(`${where}: ${text}`);
  const limits = { ...CONFIG.readability, ...CONFIG.chapter };
  // The running text: what a child reads without tapping anything.
  const prose = [hook, ...blocks.filter(({ type }) => type === 'text' || type === 'callout').map(({ body }) => body), takeaway]
    .filter(Boolean);
  const { words, grade } = measure(prose, glossary);
  if (!isDemo && (grade < limits.minGrade || grade > limits.maxGrade)) {
    warn(`reading level is about grade ${grade.toFixed(1)} (aim for ${limits.minGrade}-${limits.maxGrade})`);
  }
  const everything = stringsIn({ hook, blocks, takeaway }).map(({ text }) => text);
  for (const sentence of measure(everything, glossary).sentences) {
    if (sentence.words.length > limits.maxSentenceWords) {
      warn(`${sentence.words.length}-word sentence: "${sentence.text.slice(0, 60)}..."`);
    }
  }
  if (!isDemo) {
    const count = (type) => blocks.filter((block) => block.type === type).length;
    if (blocks.length < limits.minBlocks || blocks.length > limits.maxBlocks) {
      warn(`${blocks.length} blocks (aim for ${limits.minBlocks}-${limits.maxBlocks})`);
    }
    if (words < limits.minWords || words > limits.maxWords) {
      warn(`${words} words of text (aim for ${limits.minWords}-${limits.maxWords})`);
    }
    if (count('callout') > limits.maxCallouts) warn(`more than ${limits.maxCallouts} callouts`);
    if (count('quiz') > limits.maxQuizzes) warn(`more than ${limits.maxQuizzes} quiz`);
    blocks.forEach(({ type }, i) => {
      if (INTERACTIVE.includes(type) && blocks[i + 1]?.type === type) warn(`two ${type} blocks in a row`);
    });
  }
  const hardest = blocks.filter(({ type }) => type === 'text')
    .map(({ body }) => ({ body, grade: measure([body], glossary).grade }))
    .sort((a, b) => b.grade - a.grade)[0];
  return { id, words, grade, hardest };
}
