import { el } from '../dom.js';

function question({ prompt, choices, answer, explanation }, ctx, onSolved) {
  const feedback = el('p', { class: 'feedback', 'aria-live': 'polite' });
  let solved = false;

  const say = (text) => {
    feedback.replaceChildren(ctx.inline(text));
    ctx.readAloud(feedback);
  };
  const buttons = choices.map((choice, i) => {
    const button = el('button', { class: 'choice', type: 'button' }, el('span', {}, ctx.label(choice)));
    button.addEventListener('click', () => {
      if (solved || button.getAttribute('aria-disabled')) return;
      if (i !== answer) {
        button.setAttribute('aria-disabled', 'true');
        say('Not quite. Try another one!');
        return;
      }
      solved = true;
      button.classList.add('is-right');
      button.append(el('span', { class: 'visually-hidden', text: ' (right answer)' }));
      for (const other of buttons) other.setAttribute('aria-disabled', 'true');
      say(`Yes! ${explanation}`);
      onSolved();
    });
    return button;
  });

  // The line breaks make each choice its own sentence when read aloud.
  const words = el('div', {},
    el('p', { class: 'prompt' }, ctx.inline(prompt)), '\n',
    el('div', { class: 'choices-list' }, ...buttons.flatMap((button) => [button, '\n'])));
  return el('div', { class: 'question' }, ctx.listenButton(words), words, feedback);
}

// Questions with friendly feedback. Wrong answers cost nothing and can be retried.
// Fires "chapterdone" once every question has been answered.
export function quiz(block, ctx) {
  let left = block.questions.length;
  const node = el('div', { class: 'quiz' },
    el('h2', {}, ctx.inline('What did you learn?')),
    ...block.questions.map((item) => question(item, ctx, () => {
      left -= 1;
      if (left === 0) node.dispatchEvent(new CustomEvent('chapterdone', { bubbles: true }));
    })));
  return node;
}
