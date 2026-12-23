import { el } from '../dom.js';

export function text(block, ctx) {
  return el('p', {}, ctx.inline(block.body));
}
