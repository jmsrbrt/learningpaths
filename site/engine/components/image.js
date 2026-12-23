import { el } from '../dom.js';

export function image(block, ctx) {
  const img = el('img', { src: ctx.asset(block.src), alt: block.alt ?? '' });
  return el('figure', { class: 'image' }, img,
    block.caption && el('figcaption', {}, ctx.inline(block.caption)));
}
