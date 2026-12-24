import { el } from './dom.js';
import { load } from './storage.js';
import { loadProgress, nextChapter } from './topic.js';
import { createWords, listenButton } from './words.js';

const { label } = createWords();
let pending = null;

async function fetchTopics() {
  const url = new URL('./topics/index.json', document.baseURI);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return (await response.json()).topics;
}

function progressText(topic) {
  const { done } = loadProgress(topic);
  if (!done.length) return null;
  if (done.length === topic.chapters.length) return '✓ Finished';
  return `${done.length} of ${topic.chapters.length} chapters done`;
}

function topicCard(topic) {
  const words = el('div', { class: 'story-words' },
    el('h3', {}, label(topic.title)), '\n',
    topic.subtitle && el('p', {}, label(topic.subtitle)));
  const progress = progressText(topic);
  return el('li', { class: 'story', style: topic.accent && `--color-accent: ${topic.accent}` },
    el('a', { href: `#/t/${topic.id}` },
      el('img', { src: new URL(topic.cover, document.baseURI).href, alt: '' }),
      words,
      progress && el('p', { class: 'story-progress', text: progress })),
    listenButton(words));
}

// Stories grouped by collection. Those without one come last.
function shelves(topics) {
  const names = [...new Set(topics.map(({ collection }) => collection).filter(Boolean))].sort();
  const groups = names.map((name) => [name, topics.filter(({ collection }) => collection === name)]);
  const others = topics.filter(({ collection }) => !collection);
  if (others.length) groups.push([names.length ? 'More stories' : 'Stories', others]);
  return groups.map(([name, items]) => el('section', {},
    el('h2', { text: name }),
    el('ul', { class: 'story-list', role: 'list' }, ...items.map(topicCard))));
}

function tagFilter(topics, onPick) {
  const tags = [...new Set(topics.flatMap((topic) => topic.tags))].sort();
  if (topics.length < 2 || tags.length < 2) return null;
  const buttons = ['', ...tags].map((tag) => {
    const button = el('button', {
      class: 'tag', type: 'button', 'aria-pressed': String(!tag), text: tag || 'All',
    });
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      onPick(tag);
    });
    return button;
  });
  return el('div', { class: 'tags', role: 'group', 'aria-label': 'Pick a kind of story' }, ...buttons);
}

// A shortcut back into the story that was open last.
function keepReading(topics) {
  const topic = topics.find(({ id }) => id === load('recent', null));
  if (!topic) return null;
  const { done, last } = loadProgress(topic);
  if (!last || done.length === topic.chapters.length) return null;
  const chapter = nextChapter(topic);
  return el('a', { class: 'button', href: `#/t/${topic.id}/${chapter.id}` },
    'Keep reading', el('span', { class: 'keep-reading-title', text: `${topic.title}: ${chapter.title}` }));
}

export async function libraryPage(title) {
  pending ??= fetchTopics();
  let topics;
  try {
    topics = await pending;
  } catch (err) {
    pending = null; // let "Try again" fetch again
    throw err;
  }
  const list = el('div', {}, ...shelves(topics));
  const filter = tagFilter(topics, (tag) => {
    list.replaceChildren(...shelves(tag ? topics.filter(({ tags }) => tags.includes(tag)) : topics));
  });
  return {
    node: el('div', {},
      el('h1', { text: title }),
      keepReading(topics),
      filter,
      topics.length ? list : el('p', { text: 'Stories are coming soon.' })),
  };
}
