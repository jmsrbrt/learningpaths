import { el } from '../dom.js';

export function text(block, ctx) {
  const body = el('p', {}, ctx.inline(block.body));
  return el('div', { class: 'text' }, ctx.listenButton(body), body);
}
