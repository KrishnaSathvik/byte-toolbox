/*
 * The old site registered a service worker here that never let go of its saved copy.
 * Browsers check this file for updates, so this version clears the saved copy, removes
 * itself and reloads any open page. Keep it at this address: returning visitors need it.
 */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
      await self.registration.unregister();
      const pages = await self.clients.matchAll({ type: 'window' });
      await Promise.all(pages.map((page) => page.navigate(page.url).catch(() => undefined)));
    })()
  );
});
