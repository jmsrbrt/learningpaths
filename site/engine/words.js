import { openCard } from './card.js';
import { el } from './dom.js';
import { canSpeak, speak, stop } from './speech.js';

const MARKUP = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\*\*(.+?)\*\*|\*(.+?)\*/g;
// Letters and digits, joined by apostrophes, hyphens, or number separators (don't, 50,000).
const WORD = /[\p{L}\p{N}\p{M}]+(?:['’-][\p{L}\p{N}\p{M}]+|[.,]\p{N}+)*/gu;

const normalize = (word) => word.toLowerCase().replaceAll('’', "'");

function appendWords(parent, text) {
  let end = 0;
  for (const match of text.matchAll(WORD)) {
    parent.append(text.slice(end, match.index), el('span', { class: 'word', text: match[0] }));
    end = match.index + match[0].length;
  }
  parent.append(text.slice(end));
}

let marked = [];
function highlight(words) {
  for (const word of marked) word.classList.remove('is-spoken');
  marked = words;
  for (const word of marked) word.classList.add('is-spoken');
}

function splitSentences(text) {
  if (!Intl.Segmenter) return [{ segment: text, index: 0 }];
  return [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)];
}

// Reading whole sections is a setting. Single words and glossary cards always speak.
const sectionsOn = () => document.documentElement.dataset.readAloud === 'on';

// Read an element aloud, marking the current word. Voices that do not report
// word positions get the whole sentence marked instead.
export function readAloud(node, onEnd) {
  if (!sectionsOn()) {
    stop();
    onEnd?.();
    return;
  }
  const range = document.createRange();
  range.setStart(node, 0);
  const words = [...node.querySelectorAll('.word')].map((word) => {
    range.setEndBefore(word);
    const start = range.toString().length;
    return { word, start, end: start + word.textContent.length };
  });
  const sentences = splitSentences(node.textContent);
  speak(sentences.map(({ segment }) => segment), {
    onPart(i) {
      const { index, segment } = sentences[i];
      highlight(words.filter(({ start }) => start >= index && start < index + segment.length)
        .map(({ word }) => word));
    },
    onBoundary(i, charIndex) {
      const at = sentences[i].index + charIndex;
      const found = words.find(({ end }) => end > at);
      if (found) highlight([found.word]);
    },
    onEnd() {
      highlight([]);
      onEnd?.();
    },
  });
}

// A play/stop button that reads `node` aloud. Returns null when the device cannot speak.
// CSS hides it while the "read whole sections" setting is off.
export function listenButton(node) {
  if (!canSpeak) return null;
  const button = el('button', { class: 'listen', type: 'button', 'aria-label': 'Listen' });
  const setPlaying = (playing) => {
    button.classList.toggle('is-playing', playing);
    button.setAttribute('aria-label', playing ? 'Stop' : 'Listen');
  };
  button.addEventListener('click', () => {
    if (button.classList.contains('is-playing')) {
      stop();
      return;
    }
    readAloud(node, () => setPlaying(false));
    setPlaying(true);
  });
  return button;
}

// Word support for one topic: { inline, label, enableWords }.
export function createWords(glossary = {}, asset) {
  const lookup = new Map();
  for (const entry of Object.values(glossary)) {
    for (const name of [entry.term, ...(entry.aliases ?? [])]) lookup.set(normalize(name), entry);
  }
  const terms = new WeakMap(); // marked term element -> glossary entry

  // Turn topic text into DOM nodes with tappable words.
  // Supports [[key]], [[key|display]], **bold**, *italic*.
  function inline(source, { cards = true } = {}) {
    const out = document.createDocumentFragment();
    let end = 0;
    for (const match of source.matchAll(MARKUP)) {
      const [whole, key, display, bold, italic] = match;
      appendWords(out, source.slice(end, match.index));
      if (key) {
        const entry = Object.hasOwn(glossary, key) ? glossary[key] : null;
        const label = display ?? entry?.term ?? key;
        if (entry && cards) {
          const term = el('span', { class: 'word term', role: 'button', tabindex: 0, text: label });
          terms.set(term, entry);
          out.append(term);
        } else appendWords(out, label);
      } else out.append(el(bold ? 'strong' : 'em', {}, inline(bold ?? italic, { cards })));
      end = match.index + whole.length;
    }
    appendWords(out, source.slice(end));
    return out;
  }

  // Text for inside a button: read aloud like any other, but a tap goes to the button.
  const label = (source) => inline(source, { cards: false });

  // Make the words inside `node` respond to taps. Plain words are not tab stops, since
  // that would bury keyboard users; the listen button covers them.
  function enableWords(node, { cards = true } = {}) {
    const activate = (word) => {
      const entry = terms.get(word) ?? lookup.get(normalize(word.textContent));
      const onEnd = () => highlight([]);
      if (entry && cards) openCard(entry, { inline, enableWords, asset }, onEnd);
      else speak([word.textContent], { onEnd });
      highlight([word]);
    };
    node.addEventListener('click', ({ target }) => {
      const word = target.closest('.word');
      if (word && !word.closest('button')) activate(word);
    });
    node.addEventListener('keydown', (event) => {
      if ((event.key !== 'Enter' && event.key !== ' ') || !event.target.matches('.term')) return;
      event.preventDefault();
      activate(event.target);
    });
  }

  return { inline, label, enableWords };
}
