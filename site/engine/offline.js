import { el } from './dom.js';

// Shown on the home page only (see .update in base.css), so it never interrupts a story.
function showBanner(registration) {
  if (document.querySelector('.update')) return;
  const button = el('button', { class: 'button', type: 'button', text: 'Updated! Tap to reload' });
  button.addEventListener('click', () => {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    // Without a waiting worker, the update has already taken over (from another tab, say).
    if (registration.waiting) registration.waiting.postMessage('update');
    else location.reload();
  });
  document.querySelector('.top-bar').after(el('div', { class: 'update', role: 'status' }, button));
}

// Saves the app on the device and watches for new versions. An update that is
// ignored takes over by itself the next time the app is opened.
export async function initOffline() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    const check = () => {
      // With no controller this is the first install, not an update.
      if (registration.waiting && navigator.serviceWorker.controller) showBanner(registration);
    };
    const watch = (worker) => worker?.addEventListener('statechange', check);
    check();
    watch(registration.installing);
    registration.addEventListener('updatefound', () => watch(registration.installing));
    // An app on the home screen can stay open for days, so look again each time it is shown.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) registration.update().catch(() => {}); // fails when offline
    });
  } catch (err) {
    console.warn('Not available offline:', err);
  }
}
