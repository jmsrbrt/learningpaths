import { el } from '../dom.js';

export function heading(block, ctx) {
  return el('h2', {}, ctx.inline(block.text));
}
