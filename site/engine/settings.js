import { load, save } from './storage.js';

const OPTIONS = {
  textSize: { values: ['small', 'medium', 'large', 'huge'], fallback: 'medium' },
  theme: { values: ['warm', 'light'], fallback: 'warm' },
};

function read() {
  const saved = load('settings', {});
  return Object.fromEntries(Object.entries(OPTIONS).map(([name, { values, fallback }]) =>
    [name, values.includes(saved[name]) ? saved[name] : fallback]));
}

function apply(settings) {
  Object.assign(document.documentElement.dataset, settings);
  const background = getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim();
  document.querySelector('meta[name="theme-color"]').content = background;
}

export function initSettings(dialog, openButton) {
  let settings = read();
  apply(settings);
  for (const [name, value] of Object.entries(settings)) {
    dialog.querySelector(`input[name="${name}"][value="${value}"]`).checked = true;
  }
  dialog.addEventListener('change', ({ target }) => {
    settings = { ...settings, [target.name]: target.value };
    apply(settings);
    save('settings', settings);
  });
  openButton.addEventListener('click', () => dialog.showModal());
  // The dialog has no padding of its own, so a click on it is a click on the backdrop.
  dialog.addEventListener('click', ({ target }) => {
    if (target === dialog) dialog.close();
  });
}
