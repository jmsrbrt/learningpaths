import { el } from '../dom.js';

function barChart({ title, unit, items }, ctx) {
  const largest = Math.max(...items.map(({ value }) => value));
  return [
    el('h3', {}, ctx.inline(title)), '\n',
    ...items.flatMap(({ label, value }) => [
      el('p', { class: 'bar-label' }, ctx.inline(`${label}: ${value.toLocaleString('en-US')} ${unit}`)), '\n',
      el('div', { class: 'bar', style: `--size: ${(value / largest) * 100}%`, 'aria-hidden': 'true' }),
    ]),
  ];
}

// Big numbers, with an optional bar chart to compare sizes.
export function stats(block, ctx) {
  // The spaces and line breaks make the numbers read aloud as separate sentences.
  const words = el('div', {},
    el('h2', {}, ctx.inline(block.title)), '\n',
    el('div', { class: 'stat-list' }, ...block.items.flatMap(({ value, label, note }) => [
      el('p', { class: 'stat' },
        note && el('span', { class: 'stat-note' }, ctx.inline(note)), ' ',
        el('strong', { class: 'stat-value' }, ctx.inline(value)), ' ',
        el('span', {}, ctx.inline(label))), '\n',
    ])),
    ...(block.bars ? barChart(block.bars, ctx) : []));
  return el('div', { class: 'stats' }, ctx.listenButton(words), words);
}
