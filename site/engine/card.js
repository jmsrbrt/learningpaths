import { el } from './dom.js';
import { canSpeak, speak, stop } from './speech.js';

let card = null;

export function closeCard() {
  card?.close();
}

// Show a glossary entry and read it aloud. `onEnd` runs when the first reading ends.
export function openCard(entry, { inline, enableWords, asset }, onEnd) {
  closeCard();
  const definition = el('p', {}, inline(entry.definition));
  // Capitals in a "say" guide mark stress; some voices would spell them out.
  const parts = [entry.say?.toLowerCase() ?? entry.term, definition.textContent];

  const again = canSpeak && el('button', { class: 'button', type: 'button', text: 'Hear it again' });
  if (again) again.addEventListener('click', () => speak(parts));
  const close = el('button', { class: 'button button-quiet', type: 'button', text: 'Close' });
  const body = el('div', { class: 'card-body' },
    el('h2', { id: 'card-title' }, inline(entry.term)),
    entry.say && el('p', { class: 'card-say', text: entry.say }),
    entry.image && el('img', { src: asset(entry.image), alt: entry.imageAlt ?? '' }),
    definition,
    again,
    close);
  enableWords(body, { cards: false });

  const dialog = el('dialog', { class: 'card', 'aria-labelledby': 'card-title' }, body);
  card = dialog;
  close.addEventListener('click', () => dialog.close());
  // The dialog has no padding of its own, so a click on it is a click on the backdrop.
  dialog.addEventListener('click', ({ target }) => {
    if (target === dialog) dialog.close();
  });
  // The close event arrives late, so leave a newer card's speech alone.
  dialog.addEventListener('close', () => {
    if (card === dialog) {
      card = null;
      stop();
    }
    dialog.remove();
  });
  document.body.append(dialog);
  dialog.showModal();
  speak(parts, { onEnd });
}
