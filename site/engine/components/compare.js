import { el } from '../dom.js';

// Two pictures of the same view with a line to slide between them.
// The range input serves keyboards and screen readers; pointer events make the whole picture draggable.
export function compare(block, ctx) {
  const { before, after } = block;
  const input = el('input', {
    class: 'compare-input', type: 'range', min: 0, max: 100, value: 50,
    'aria-label': `Slide between ${before.label} and ${after.label}`,
  });
  const frame = el('div', { class: 'compare' },
    el('img', { src: ctx.asset(before.src), alt: block.alt ?? '', draggable: 'false' }),
    el('img', { class: 'compare-after', src: ctx.asset(after.src), alt: '', draggable: 'false' }),
    input,
    el('span', { class: 'compare-line', 'aria-hidden': 'true' }));

  const update = () => {
    frame.style.setProperty('--at', `${input.value}%`);
    input.setAttribute('aria-valuetext', `${input.value}% ${before.label}, ${100 - input.value}% ${after.label}`);
  };
  const moveTo = ({ clientX }) => {
    const { left, width } = frame.getBoundingClientRect();
    input.value = Math.round(((clientX - left) / width) * 100);
    update();
  };

  let dragging = false;
  frame.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragging = true;
    frame.setPointerCapture(event.pointerId);
  });
  frame.addEventListener('pointermove', (event) => {
    if (dragging && event.isPrimary) moveTo(event);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    frame.addEventListener(type, () => { dragging = false; });
  }
  // A tap moves the line too. Waiting for the click keeps page scrolling from moving it.
  frame.addEventListener('click', moveTo);
  input.addEventListener('input', update);
  update();

  return el('figure', { class: 'image' },
    el('div', { class: 'compare-labels' },
      el('span', {}, ctx.inline(before.label)), el('span', {}, ctx.inline(after.label))),
    frame,
    block.caption && el('figcaption', {}, ctx.inline(block.caption)));
}
