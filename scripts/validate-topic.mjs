// Checks one topic folder against the content schema. Returns a list of error strings.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const BACKGROUNDS = ['#fff8ec', '#ffffff']; // --color-bg of each theme

// Required string fields of each block type. Add an entry with each new component.
const BLOCKS = {
  text: { strings: ['body'] },
  heading: { strings: ['text'] },
  image: { strings: ['src', 'alt'], images: ['src'] },
  callout: { strings: ['body'], oneOf: { kind: ['didYouKnow', 'think', 'careful'] } },
  hotspots: {
    strings: ['src', 'alt'],
    images: ['src'],
    // Lists of objects inside the block. Every `percents` field is a number from 0 to 100.
    lists: { spots: { min: 3, max: 7, strings: ['label', 'body'], percents: ['x', 'y'] } },
  },
  timeline: {
    strings: ['title'],
    lists: { events: { min: 4, max: 9, strings: ['date', 'label', 'body'], check: checkEvent } },
  },
};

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
  let topic;
  try {
    topic = JSON.parse(readFileSync(join(folder, 'topic.json'), 'utf8'));
  } catch (err) {
    return [`cannot read topic.json (${err.message})`];
  }
  if (topic === null || typeof topic !== 'object') return ['topic.json must be an object'];

  const isText = (value) => typeof value === 'string' && value.trim() !== '';
  const needText = (object, field, where) => {
    if (!isText(object?.[field])) errors.push(`${where}: missing "${field}"`);
  };
  const credited = new Set((Array.isArray(topic.credits) ? topic.credits : []).map((c) => c?.file));
  const checkImage = (path, where) => {
    if (!isText(path)) return; // reported as a missing field
    const file = resolve(folder, path);
    if (path.startsWith('/') || path.includes(':') || !file.startsWith(resolve(folder) + sep)) {
      errors.push(`${where}: image path must be inside the topic folder: "${path}"`);
    } else if (!existsSync(file) || !statSync(file).isFile()) {
      errors.push(`${where}: missing image "${path}"`);
    } else if (!credited.has(path)) {
      errors.push(`${where}: no credits entry for "${path}"`);
    }
  };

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

  (Array.isArray(topic.credits) ? topic.credits : []).forEach((credit, i) => {
    for (const field of ['file', 'author', 'license', 'source']) needText(credit, field, `credits[${i}]`);
  });

  for (const [key, entry] of Object.entries(topic.glossary ?? {})) {
    const where = `glossary "${key}"`;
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
    return errors;
  }
  const ids = new Set();
  topic.chapters.forEach((chapter, i) => {
    const where = `chapter ${chapter?.id ?? i + 1}`;
    if (!ID.test(chapter?.id ?? '')) errors.push(`${where}: id must be lowercase-hyphenated`);
    if (ids.has(chapter?.id)) errors.push(`${where}: duplicate id`);
    ids.add(chapter?.id);
    needText(chapter, 'title', where);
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
      for (const field of rules.strings) needText(block, field, at);
      for (const field of rules.images ?? []) checkImage(block[field], at);
      for (const [field, values] of Object.entries(rules.oneOf ?? {})) {
        if (!values.includes(block[field])) errors.push(`${at}: "${field}" must be one of ${values.join(', ')}`);
      }
      for (const [field, list] of Object.entries(rules.lists ?? {})) {
        const items = Array.isArray(block[field]) ? block[field] : [];
        if (items.length < list.min || items.length > list.max) {
          errors.push(`${at}: "${field}" needs ${list.min}-${list.max} items`);
        }
        items.forEach((item, k) => {
          const itemAt = `${at}, ${field}[${k}]`;
          for (const name of list.strings) needText(item, name, itemAt);
          for (const name of list.percents ?? []) {
            const value = item?.[name];
            if (!(typeof value === 'number' && value >= 0 && value <= 100)) {
              errors.push(`${itemAt}: "${name}" must be a number from 0 to 100`);
            }
          }
          const problem = list.check?.(item, items[k - 1]);
          if (problem) errors.push(`${itemAt}: ${problem}`);
          if (item?.image !== undefined) {
            needText(item, 'image', itemAt);
            needText(item, 'imageAlt', itemAt);
            checkImage(item.image, itemAt);
          }
        });
      }
    });
  });

  const defined = Object.keys(topic.glossary ?? {});
  for (const [, key] of JSON.stringify(topic.chapters).matchAll(/\[\[([^\]|]+)/g)) {
    if (!defined.includes(key)) errors.push(`glossary term "${key}" is used but not defined`);
  }
  return errors;
}
