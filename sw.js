// Офлайн-кэш. При любом изменении файлов подними номер версии, иначе телефоны не увидят обновление.
const VERSION = 'forma-v3.0.0';
const FILES = [
  './', 'index.html', 'manifest.json', 'css/app.css',
  ...['app', 'store', 'exercises', 'engine', 'foods', 'figure', 'ui', 'charts', 'today', 'plan', 'food', 'progress', 'settings', 'onboarding', 'workout'].map(f => `js/${f}.js`),
  ...['onest-cyrillic', 'onest-latin', 'sofia-xc-cyrillic', 'sofia-xc-latin'].map(f => `fonts/${f}.woff2`),
  'icons/icon-192.png', 'icons/icon-512.png',
];
const isOld = k => k.startsWith('forma-cache-'); // кэш первой версии приложения

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  // Первая версия не умеет спрашивать об обновлении, поэтому её заменяем сразу
  if ((await caches.keys()).some(isOld)) await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = await caches.keys(), fromOld = keys.some(isOld);
  await Promise.all(keys.filter(k => k !== VERSION && k.startsWith('forma-')).map(k => caches.delete(k)));
  await self.clients.claim();
  if (fromOld) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));

self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION), hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(e.request); } catch (err) {
      if (e.request.mode === 'navigate') return c.match('index.html');
      throw err;
    }
  })());
});
