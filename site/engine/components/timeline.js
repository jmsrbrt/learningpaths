import { el } from '../dom.js';
import { createNote, scrollBehavior } from './note.js';

// Years between two events. There is no year 0: 1 BCE is followed by 1 CE.
function yearsBetween(from, to) {
  return to - from - (from < 0 && to > 0 ? 1 : 0);
}

function gapText(years) {
  if (years < 1) return 'the same year';
  if (years === 1) return '1 year later';
  // Long gaps often sit between rough dates, so do not sound too exact.
  const rounded = years >= 100 ? Math.round(years / 10) * 10 : years;
  return `${rounded === years ? '' : 'about '}${rounded.toLocaleString('en-US')} years later`;
}

// A sideways-scrolling row of events. Tapping one opens its note under the row.
export function timeline(block, ctx) {
  const { events } = block;
  const note = createNote(ctx);
  const twoEras = events.some(({ year }) => year < 0) && events.some(({ year }) => year > 0);

  const row = el('ol', { class: 'timeline-row', role: 'list' }, ...events.map((event, i) => {
    const previous = events[i - 1];
    const isBce = event.year < 0;
    const startsEra = twoEras && (!previous || (previous.year < 0) !== isBce);
    const years = previous && yearsBetween(previous.year, event.year);

    const button = el('button', { class: 'event', type: 'button', 'aria-expanded': 'false' },
      el('span', { class: 'event-date', text: event.date }), ' ',
      el('span', { text: event.label }));
    button.addEventListener('click', () => {
      note.toggle(button, `${event.date}: ${event.label}`, event);
      const [outer, inner] = [row.getBoundingClientRect(), button.getBoundingClientRect()];
      row.scrollBy({
        left: inner.left + inner.width / 2 - outer.left - outer.width / 2,
        behavior: scrollBehavior(),
      });
    });

    return el('li', {},
      startsEra && el('p', { class: 'era' },
        ctx.inline(isBce ? 'BCE years count down' : 'CE years count up')),
      previous && el('p', {
        class: 'event-gap',
        // Longer waits get a longer line, on a log scale so the row stays short.
        style: `--gap: ${(4 + Math.log10(Math.max(1, years))).toFixed(2)}rem`,
      }, ctx.inline(gapText(years))),
      button);
  }));

  return el('div', { class: 'timeline' },
    el('h2', {}, ctx.inline(block.title)), row, note.node);
}
