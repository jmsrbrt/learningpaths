// Reading-level estimates (Flesch-Kincaid grade). Syllables are counted by rule, so
// treat a grade as a guide, not a measurement.
const WORD = /[\p{L}\p{N}\p{M}]+(?:['’-][\p{L}\p{N}\p{M}]+|[.,]\p{N}+)*/gu;
const MARKUP = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });

export const wordsIn = (text) => text.match(WORD) ?? [];

function syllables(word) {
  return word.toLowerCase().split('-').reduce((total, part) => {
    const letters = part.replace(/[^a-z]/g, '')
      .replace(/(?:[^laeiouy]es|[^aeioudt]ed|[^laeiouy]e)$/, (end) => end[0]); // silent endings
    return total + Math.max(1, (letters.match(/[aeiouy]+/g) ?? []).length);
  }, 0);
}

// Text as the reader sees it. `terms` collects the glossary words that were marked.
function plain(text, glossary, terms) {
  return text.replace(MARKUP, (_, key, display) => {
    const shown = display ?? glossary[key]?.term ?? key;
    for (const word of wordsIn(shown)) terms.add(word.toLowerCase());
    return shown;
  }).replaceAll('*', '');
}

// Returns { words, sentences: [{ text, words }], grade }. Glossary terms and names count
// as two syllables at most: the app helps with those, and rewording cannot avoid them.
export function measure(texts, glossary = {}) {
  const terms = new Set();
  const sentences = texts.flatMap((text) => (
    [...segmenter.segment(plain(text, glossary, terms))].map(({ segment }) => segment.trim())))
    .map((text) => ({ text, words: wordsIn(text) }))
    .filter(({ words }) => words.length);
  let total = 0;
  let beats = 0;
  for (const { words } of sentences) {
    words.forEach((word, i) => {
      const helped = terms.has(word.toLowerCase()) || (i > 0 && /^\p{Lu}/u.test(word));
      beats += helped ? Math.min(2, syllables(word)) : syllables(word);
    });
    total += words.length;
  }
  const grade = total ? 0.39 * (total / sentences.length) + 11.8 * (beats / total) - 15.59 : 0;
  return { words: total, sentences, grade: Math.max(0, grade) };
}
