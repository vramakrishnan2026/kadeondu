// Offline helper: always tries the network first (so updates show up straight away)
// and falls back to the last copy only when there's no connection.
const CACHE = 'kade-ondu-v39';
const SHELL = ['/', '/index.html', '/style.css', '/app.js', '/config.js', '/shared/game.js', '/shared/ludo.js', '/shared/poker.js', '/shared/carrom.js', '/shared/ruthless.js', '/carrom.js', '/poker.js', '/poker-learn.js', '/shared/vyanjan.js', '/vyanjan.js', '/vyanjan.webmanifest', '/shared/geechu.js', '/geechu.js', '/shared/cricket.js', '/cricket.js',
  '/fonts/inter-black-italic.woff', '/icons/icon-192.png', '/fx/rangoli.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname === '/ws' || url.pathname === '/lobby' || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('/')))
  );
});
