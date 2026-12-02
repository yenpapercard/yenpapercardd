const CACHE_NAME = 'yen-card-v1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './yen-logo.jpg',
  './react.production.min.js',
  './react-dom.production.min.js',
  './htm.umd.js',
  './core.js',
  './pages-public.js',
  './page-invite.js',
  './page-ecosystem.js',
  './page-admin.js',
  './app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
