import { el } from '../dom.js';

// Cards that turn over when tapped and read the new side aloud.
export function flipcards(block, ctx) {
  const cards = block.cards.map((card) => {
    const front = el('span', { class: 'flip-side' }, ctx.label(card.front));
    const back = el('span', { class: 'flip-side flip-back', 'aria-hidden': 'true' }, ctx.label(card.back));
    const button = el('button', { class: 'flip', type: 'button' }, el('span', { class: 'flip-inner' }, front, back));
    button.addEventListener('click', () => {
      const flipped = button.classList.toggle('is-flipped');
      front.setAttribute('aria-hidden', flipped);
      back.setAttribute('aria-hidden', !flipped);
      ctx.readAloud(flipped ? back : front);
    });
    return el('li', {}, button);
  });
  return el('div', { class: 'flipcards' },
    el('h2', {}, ctx.inline(block.title)),
    el('ul', { class: 'flip-list', role: 'list' }, ...cards));
}
