import { el } from './dom.js';
import { canSpeak, listVoices, onVoicesChanged, setSpeech, speak, stop } from './speech.js';
import { load, save } from './storage.js';

const OPTIONS = {
  textSize: { values: ['small', 'medium', 'large', 'huge'], fallback: 'medium' },
  theme: { values: ['warm', 'light'], fallback: 'warm' },
  readAloud: { values: ['off', 'on'], fallback: 'off' }, // off, so children read for themselves
  speed: { values: ['slow', 'normal'], fallback: 'slow' },
};

function read() {
  const saved = load('settings', {});
  const settings = Object.fromEntries(Object.entries(OPTIONS).map(([name, { values, fallback }]) =>
    [name, values.includes(saved[name]) ? saved[name] : fallback]));
  // A voice id from this device, or '' to pick the best one.
  return { ...settings, voice: typeof saved.voice === 'string' ? saved.voice : '' };
}

function apply({ textSize, theme, readAloud, speed, voice }) {
  Object.assign(document.documentElement.dataset, { textSize, theme, readAloud });
  if (readAloud === 'off') stop();
  setSpeech({ speed, voice });
  const background = getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim();
  document.querySelector('meta[name="theme-color"]').content = background;
}

export function initSettings(dialog, openButton) {
  let settings = read();
  apply(settings);
  for (const name of Object.keys(OPTIONS)) {
    dialog.querySelector(`input[name="${name}"][value="${settings[name]}"]`).checked = true;
  }

  const voicePicker = dialog.querySelector('select[name="voice"]');
  const fillVoices = () => {
    const voices = listVoices();
    voicePicker.replaceChildren(el('option', { value: '', text: 'Best voice' }),
      ...voices.map(({ name, voiceURI }) => el('option', { value: voiceURI, text: name })));
    voicePicker.value = voices.some(({ voiceURI }) => voiceURI === settings.voice) ? settings.voice : '';
  };
  fillVoices();
  onVoicesChanged(fillVoices);
  dialog.querySelector('#speech-settings').hidden = !canSpeak;

  dialog.addEventListener('change', ({ target }) => {
    settings = { ...settings, [target.name]: target.value };
    apply(settings);
    save('settings', settings);
    if (target.name === 'speed' || target.name === 'voice') speak(['This is how I read.']);
  });
  openButton.addEventListener('click', () => dialog.showModal());
  // The dialog has no padding of its own, so a click on it is a click on the backdrop.
  dialog.addEventListener('click', ({ target }) => {
    if (target === dialog) dialog.close();
  });
}
