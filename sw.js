// God of Knowledge — Offline PWA Service Worker (v6.0)
const CACHE = 'gok-cache-v6';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=6.0',
  './manifest.json',
  './data/m4.js?v=6.0',
  './data/m5.js?v=6.0',
  './data/m6.js?v=6.0',
  './data/knowledge.js?v=6.0',
  './data/textbook.js?v=6.0',
  './data/textbook_ext.js?v=6.0',
  './data/textbook_m56.js?v=6.0',
  './sims/engine.js?v=6.0',
  './sims/mechanics.js?v=6.0',
  './sims/waves.js?v=6.0',
  './sims/electricity.js?v=6.0',
  './sims/modern.js?v=6.0',
  './games.js?v=6.0',
  './games_extra.js?v=6.0',
  './app.js?v=6.0'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).catch(() => caches.match('./index.html')))
  );
});
