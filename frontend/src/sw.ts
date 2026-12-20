/// <reference lib="webworker" />

declare const STUDENT_ASSETS: string[];
declare const STUDENT_CACHE: string;
const worker = self as unknown as ServiceWorkerGlobalScope;
const shell = '/index.html';
const studentRoute = /^\/student\/[^/]+(?:\/package\/[^/]+)?\/?$/;

worker.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STUDENT_CACHE);
      await cache.addAll(
        [shell, ...STUDENT_ASSETS].map((url) => new Request(url, { cache: 'reload' })),
      );
      await worker.skipWaiting();
    })(),
  );
});

worker.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('yetis-student-shell-') && name !== STUDENT_CACHE)
          await caches.delete(name);
      }
      await worker.clients.claim();
    })(),
  );
});

worker.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== worker.location.origin) return;
  const navigation = request.mode === 'navigate' && studentRoute.test(url.pathname);
  if (!navigation && !STUDENT_ASSETS.includes(url.pathname)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(STUDENT_CACHE);
      const saved = await cache.match(navigation ? shell : url.pathname);
      return saved ?? fetch(request);
    })(),
  );
});
