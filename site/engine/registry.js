import { heading } from './components/heading.js';
import { image } from './components/image.js';
import { text } from './components/text.js';

// block.type -> (block, ctx) => HTMLElement
const renderers = new Map(Object.entries({ heading, image, text }));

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
