// Text-to-speech wrapper around speechSynthesis.
// iOS only allows speech that starts in a tap handler, so call speak() directly from one.
const synth = globalThis.speechSynthesis;
export const canSpeak = Boolean(synth && globalThis.SpeechSynthesisUtterance);

const RATES = { slow: 0.85, normal: 1 };
// Joke and robot voices that Apple devices list next to the real ones.
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;

let rate = RATES.slow;
let voiceId = '';
let current = null; // the run being spoken; holding its utterances keeps their events firing

export function setSpeech({ speed, voice }) {
  rate = RATES[speed] ?? RATES.slow;
  voiceId = voice;
}

function score({ name, lang }) {
  return (/^en[-_]US/i.test(lang) ? 4 : 0)
    + (/enhanced|premium|natural/i.test(name) ? 2 : 0)
    + (/^samantha/i.test(name) ? 1 : 0);
}

// English voices that work offline, best first.
export function listVoices() {
  if (!canSpeak) return [];
  return synth.getVoices()
    .filter(({ name, lang, localService }) => localService && /^en\b|^en_/i.test(lang) && !NOVELTY.test(name))
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

// The list loads late on most browsers.
export function onVoicesChanged(listener) {
  if (canSpeak) synth.addEventListener?.('voiceschanged', listener);
}

export function stop() {
  const stopped = current;
  current = null;
  if (canSpeak && (synth.speaking || synth.pending)) synth.cancel();
  stopped?.onEnd?.();
}

// Speak short parts (words or sentences) in order. Long utterances can stall, so never join them.
// onPart(index) and onBoundary(index, charIndex) follow along; onEnd() runs once, also when stopped.
export function speak(parts, { onPart, onBoundary, onEnd } = {}) {
  stop();
  const run = { onEnd };
  current = run;
  const finish = () => {
    if (current === run) stop();
  };
  if (!canSpeak) {
    setTimeout(finish, 800); // still show the highlight for a moment
    return;
  }
  const voices = listVoices();
  const voice = voices.find(({ voiceURI }) => voiceURI === voiceId) ?? voices[0];
  run.utterances = parts.map((part, i) => {
    const utterance = new SpeechSynthesisUtterance(part);
    utterance.lang = voice?.lang ?? 'en-US';
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    utterance.onstart = () => {
      if (current === run) onPart?.(i);
    };
    utterance.onboundary = ({ name, charIndex }) => {
      if (current === run && name !== 'sentence') onBoundary?.(i, charIndex);
    };
    if (i === parts.length - 1) utterance.onend = finish;
    utterance.onerror = finish;
    return utterance;
  });
  for (const utterance of run.utterances) synth.speak(utterance);
}

addEventListener('pagehide', stop);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
