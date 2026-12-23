import { el } from '../dom.js';
import { createNote } from './note.js';

// A picture with numbered dots. Tapping a dot opens its note under the picture.
export function hotspots(block, ctx) {
  const note = createNote(ctx);
  const dots = block.spots.map((spot, i) => {
    const dot = el('button', {
      class: 'spot',
      type: 'button',
      style: `--x: ${Number(spot.x)}%; --y: ${Number(spot.y)}%`,
      'aria-label': spot.label,
      'aria-expanded': 'false',
    }, el('span', { 'aria-hidden': 'true', text: i + 1 }));
    dot.addEventListener('click', () => note.toggle(dot, spot.label, spot));
    return dot;
  });

  return el('figure', { class: 'image' },
    el('div', { class: 'spots' }, el('img', { src: ctx.asset(block.src), alt: block.alt ?? '' }), ...dots),
    block.caption && el('figcaption', {}, ctx.inline(block.caption)),
    note.node);
}
