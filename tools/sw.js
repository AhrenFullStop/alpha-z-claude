/* The game and its preview (/next/) share one address, and with it one cupboard: each keeps to its own shelves. */
const V = '__V__', HOME = new URL(self.registration.scope).pathname, NEXT = HOME.endsWith('/next/'), SHELL = (NEXT ? 'next-' : '') + 'shell-' + V, ART = (NEXT ? 'next-' : '') + 'art-' + V;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => c.addAll(['./', './mp.html', './manifest.webmanifest']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('next-') === NEXT && n !== SHELL && n !== ART).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.cache === 'no-store' || !NEXT && u.pathname.startsWith(HOME + 'next/')) return;
  if (e.request.mode === 'navigate') { /* two pages: the story and the multiplayer */ const page = u.pathname.endsWith('/mp.html') ? './mp.html' : './'; e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(SHELL).then(k => k.put(page, c)); return r; }).catch(() => caches.open(SHELL).then(k => k.match(page)))); return; }
  e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(r => { if (r.status === 200) { const c = r.clone(); caches.open(ART).then(k => k.put(e.request, c)); } return r; })));
});
// The first visit loads before this worker is in charge, so the page sends the list of what it fetched. Copies come from the browser cache.
self.addEventListener('message', e => { const L = (e.data?.keep || []).filter(u => u.startsWith(self.registration.scope) && !u.endsWith('/sw.js') && (NEXT || !u.startsWith(self.registration.scope + 'next/'))); e.waitUntil(caches.open(ART).then(async c => { for (const u of new Set(L)) if (!await caches.match(u)) await c.add(u).catch(() => { }); })); });
