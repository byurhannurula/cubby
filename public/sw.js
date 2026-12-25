// Pages come from the network first, so the counts are always current; the
// cache only answers when the server cannot be reached.
const PAGES = 'cubby-pages-v2';
const CODE = 'cubby-code-v2';
const PHOTOS = 'cubby-photos-v2';
// Old builds and deleted photos would stay on the phone for ever.
const LIMIT = { [PAGES]: 10, [CODE]: 200, [PHOTOS]: 800 };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => !(k in LIMIT)).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);

const keep = async (name, key, response) => {
  // A browser refuses a redirected answer for a page.
  if (!response.ok || response.redirected) return;
  const cache = await caches.open(name);
  await cache.put(key, response);
  const keys = await cache.keys();
  const extra = keys.slice(0, Math.max(0, keys.length - LIMIT[name]));
  await Promise.all(extra.map((k) => cache.delete(k)));
};

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  const load = async (name, key) => {
    const response = await fetch(request);
    e.waitUntil(keep(name, key, response.clone()).catch(() => {}));
    return response;
  };

  // These files never change under the same name.
  const name = url.pathname.startsWith('/_next/static/')
    ? CODE
    : url.pathname.startsWith('/images/')
      ? PHOTOS
      : null;
  if (name) {
    e.respondWith(
      caches.match(request).then((hit) => hit ?? load(name, request)),
    );
  } else if (request.mode === 'navigate' && !url.pathname.startsWith('/api/')) {
    // Without the filter: every filter shows the same page.
    e.respondWith(
      load(PAGES, url.pathname).catch(
        async () =>
          (await caches.match(url.pathname)) ??
          (await caches.match('/')) ??
          Response.error(),
      ),
    );
  }
});
