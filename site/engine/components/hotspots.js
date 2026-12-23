import { el } from '../dom.js';

// A picture with numbered dots. Tapping a dot opens its note under the picture.
export function hotspots(block, ctx) {
  const note = el('div', { class: 'spot-note', 'aria-live': 'polite' });
  let open = null;

  const show = (dot, spot) => {
    ctx.stopSpeech(); // the note being read is about to go away
    open?.setAttribute('aria-expanded', 'false');
    open = open === dot ? null : dot;
    if (!open) {
      note.replaceChildren();
      return;
    }
    dot.setAttribute('aria-expanded', 'true');
    const words = el('div', {},
      el('p', { class: 'spot-label' }, ctx.inline(spot.label)),
      el('p', {}, ctx.inline(spot.body)));
    const image = spot.image && el('img', { src: ctx.asset(spot.image), alt: spot.imageAlt ?? '' });
    note.replaceChildren(el('div', { class: 'spot-card' }, ctx.listenButton(words), words, image));
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    note.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
  };

  const dots = block.spots.map((spot, i) => {
    const dot = el('button', {
      class: 'spot',
      type: 'button',
      style: `--x: ${Number(spot.x)}%; --y: ${Number(spot.y)}%`,
      'aria-label': spot.label,
      'aria-expanded': 'false',
    }, el('span', { 'aria-hidden': 'true', text: i + 1 }));
    dot.addEventListener('click', () => show(dot, spot));
    return dot;
  });

  return el('figure', { class: 'image' },
    el('div', { class: 'spots' }, el('img', { src: ctx.asset(block.src), alt: block.alt ?? '' }), ...dots),
    block.caption && el('figcaption', {}, ctx.inline(block.caption)),
    note);
}
