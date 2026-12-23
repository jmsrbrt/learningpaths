import { el } from './dom.js';

const MARKUP = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\*\*(.+?)\*\*|\*(.+?)\*/g;

// Turn topic text into DOM nodes. Supports [[key]], [[key|display]], **bold**, *italic*.
// Glossary terms show their display text.
export function renderInline(source) {
  const out = document.createDocumentFragment();
  let end = 0;
  for (const match of source.matchAll(MARKUP)) {
    const [whole, key, display, bold, italic] = match;
    out.append(source.slice(end, match.index));
    if (key) out.append(display ?? key);
    else out.append(el(bold ? 'strong' : 'em', {}, renderInline(bold ?? italic)));
    end = match.index + whole.length;
  }
  out.append(source.slice(end));
  return out;
}
