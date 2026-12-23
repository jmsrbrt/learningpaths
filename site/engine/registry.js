import { callout } from './components/callout.js';
import { compare } from './components/compare.js';
import { flipcards } from './components/flipcards.js';
import { heading } from './components/heading.js';
import { hotspots } from './components/hotspots.js';
import { image } from './components/image.js';
import { quiz } from './components/quiz.js';
import { stats } from './components/stats.js';
import { text } from './components/text.js';
import { timeline } from './components/timeline.js';

// block.type -> (block, ctx) => HTMLElement
const renderers = new Map(Object.entries({
  callout, compare, flipcards, heading, hotspots, image, quiz, stats, text, timeline,
}));

// One bad block must not break the page: warn and render nothing.
export function renderBlock(block, ctx) {
  const renderer = renderers.get(block?.type);
  if (!renderer) {
    console.warn('Unknown block type:', block?.type);
    return null;
  }
  try {
    return renderer(block, ctx);
  } catch (err) {
    console.warn(`Could not render ${block.type} block:`, err);
    return null;
  }
}
