const V = '__V__';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open('shell-' + V).then(c => c.addAll(['./', './mp.html', './manifest.webmanifest']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== 'shell-' + V && n !== 'art-' + V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.cache === 'no-store') return;
  if (e.request.mode === 'navigate') { /* two pages: the story and the multiplayer */ const page = u.pathname.endsWith('/mp.html') ? './mp.html' : './'; e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open('shell-' + V).then(k => k.put(page, c)); return r; }).catch(() => caches.match(page))); return; }
  e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(r => { if (r.status === 200) { const c = r.clone(); caches.open('art-' + V).then(k => k.put(e.request, c)); } return r; })));
});
// The first visit loads before this worker is in charge, so the page sends the list of what it fetched. Copies come from the browser cache.
self.addEventListener('message', e => { const L = (e.data?.keep || []).filter(u => u.startsWith(self.registration.scope) && !u.endsWith('/sw.js')); e.waitUntil(caches.open('art-' + V).then(async c => { for (const u of new Set(L)) if (!await caches.match(u)) await c.add(u).catch(() => { }); })); });
