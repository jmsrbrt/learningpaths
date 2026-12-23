import { el } from '../dom.js';

const KINDS = {
  didYouKnow: { icon: '💡', title: 'Did you know?' },
  think: { icon: '🤔', title: 'Think about it' },
  careful: { icon: '👀', title: 'Look closer' },
};

export function callout(block, ctx) {
  const { icon, title } = KINDS[block.kind] ?? KINDS.didYouKnow;
  const body = el('p', {}, ctx.inline(block.body));
  return el('div', { class: 'callout' },
    ctx.listenButton(body),
    el('p', { class: 'callout-title' },
      el('span', { 'aria-hidden': 'true', text: `${icon} ` }), ctx.inline(title)),
    body);
}
