import { load, save } from './storage.js';
import { stop } from './speech.js';
import { createWords, listenButton, readAloud } from './words.js';

const cache = new Map();

async function fetchTopic(slug) {
  const url = new URL(`./topics/${slug}/topic.json`, document.baseURI);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  const topic = await response.json();
  // Everything a block renderer may use.
  const asset = (path) => new URL(path, url).href;
  const ctx = {
    topic, asset, listenButton, readAloud, stopSpeech: stop, ...createWords(topic.glossary, asset),
  };
  return { topic, ctx };
}

export function loadTopic(slug) {
  if (!cache.has(slug)) {
    const pending = fetchTopic(slug);
    pending.catch(() => cache.delete(slug));
    cache.set(slug, pending);
  }
  return cache.get(slug);
}

// Progress: { done: [chapterId], last: chapterId | null, block: index within last }
export function loadProgress(topic) {
  const saved = load(`progress:${topic.id}`, {});
  const ids = topic.chapters.map((chapter) => chapter.id);
  return {
    done: Array.isArray(saved.done) ? ids.filter((id) => saved.done.includes(id)) : [],
    last: ids.includes(saved.last) ? saved.last : null,
    block: Number.isInteger(saved.block) ? saved.block : 0,
  };
}

// Where to start or carry on: the open chapter, else the first unfinished one, else the first.
export function nextChapter(topic) {
  const { done, last } = loadProgress(topic);
  return topic.chapters.find(({ id }) => id === last && !done.includes(id))
    ?? topic.chapters.find(({ id }) => !done.includes(id))
    ?? topic.chapters[0];
}

export function saveProgress(topic, changes) {
  save(`progress:${topic.id}`, { ...loadProgress(topic), ...changes });
}
