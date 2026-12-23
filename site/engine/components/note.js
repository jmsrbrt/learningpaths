import { el } from '../dom.js';

// A shared space where one item's details open at a time (hotspots, timeline).
// Items have { body, image?, imageAlt? }. Returns { node, toggle(button, title, item) }.
export function createNote(ctx) {
  const node = el('div', { 'aria-live': 'polite' });
  let open = null;

  function toggle(button, title, item) {
    ctx.stopSpeech(); // the note being read is about to go away
    open?.setAttribute('aria-expanded', 'false');
    open = open === button ? null : button;
    if (!open) {
      node.replaceChildren();
      return;
    }
    button.setAttribute('aria-expanded', 'true');
    // The line break keeps the title and body from being read as one sentence.
    const words = el('div', {},
      el('p', { class: 'note-title' }, ctx.inline(title)), '\n', el('p', {}, ctx.inline(item.body)));
    const image = item.image && el('img', { src: ctx.asset(item.image), alt: item.imageAlt ?? '' });
    node.replaceChildren(el('div', { class: 'note' }, ctx.listenButton(words), words, image));
    node.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
  }

  return { node, toggle };
}

export function scrollBehavior() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}
