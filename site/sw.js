// Service worker: keeps the whole app on the device so it works offline.
// build-index.mjs writes VERSION. Browsers look for updates by comparing this
// file, so a new VERSION is what tells them that something in the app changed.
const VERSION = 'c1e336620272';

// Other sites on the same github.io address share this storage, so only touch our own caches.
const PREFIX = 'learning-app-';
const CACHE = PREFIX + VERSION;
const MANIFEST = 'precache.json';

async function readManifest(cacheName) {
  const saved = await (await caches.open(cacheName)).match(MANIFEST);
  return saved ? (await saved.json()).files : {};
}

async function install() {
  const response = await fetch(MANIFEST, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${MANIFEST} returned ${response.status}`);
  const { version, files } = await response.clone().json();
  // During a deploy the two files can be out of step. Failing here means the browser tries again later.
  if (version !== VERSION) throw new Error(`${MANIFEST} is ${version}, expected ${VERSION}`);

  const cache = await caches.open(CACHE);
  const older = [];
  for (const name of await caches.keys()) {
    if (name.startsWith(PREFIX) && name !== CACHE) {
      older.push({ cache: await caches.open(name), files: await readManifest(name) });
    }
  }

  await Promise.all(Object.entries(files).map(async ([path, integrity]) => {
    if (await cache.match(path)) return; // left by an install that was cut short
    const same = older.find((old) => old.files[path] === integrity);
    const copy = await same?.cache.match(path);
    if (copy) return cache.put(path, copy);
    // The checksum stops an out-of-date copy from being saved under the new version.
    const fresh = await fetch(path, { cache: 'no-cache', integrity });
    if (!fresh.ok) throw new Error(`${path} returned ${fresh.status}`);
    return cache.put(path, fresh);
  }));
  await cache.put(MANIFEST, response);
}

async function activate() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE)
    .map((name) => caches.delete(name)));
  await self.clients.claim(); // so the very first visit also works offline
}

async function answer(request) {
  const url = new URL(request.url);
  const key = url.pathname.endsWith('/') ? new URL('index.html', url) : url;
  const cache = await caches.open(CACHE);
  return (await cache.match(key, { ignoreSearch: true })) ?? fetch(request);
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));
self.addEventListener('message', ({ data }) => {
  if (data === 'update') self.skipWaiting();
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) {
    event.respondWith(answer(request));
  }
});
