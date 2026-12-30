// Opens the planner offline: newest page when online, saved copy when not.
const CACHE = 'planner-v3';
const FILES = ['./', 'manifest.webmanifest', 'icons/bow-192.png', 'icons/bow-180.png',
  'cloud.js', 'vendor/firebase-13.5.1.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('planner-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font)) return;
  // The backtester is its own app. Without this, opening it would replace the planner's saved copy.
  if (u.href.startsWith(self.registration.scope + 'backtest/')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? './' : e.request;
    const saved = await c.match(key);
    if ((font || u.pathname.includes('/vendor/')) && saved) return saved;
    try {
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') e.waitUntil(c.put(key, r.clone()));
      return r;
    } catch (err) {
      if (saved) return saved;
      throw err;
    }
  })());
});
