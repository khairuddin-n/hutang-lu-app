// Service worker Hutang Lu: app tetap bisa dibuka tanpa sinyal.
// File app (halaman & script) diambil dari internet dulu supaya selalu versi terbaru; cache hanya cadangan saat offline.
// Font dari cache dulu. Panggilan Google API (Sheets, Drive, login, Gemini) tidak pernah di-cache.
// Naikkan VERSION setiap rilis.
const VERSION = '2.5.20';
const CACHE = 'hutang-lu-' + VERSION;
const SHARE = 'hl-share';   // isi yang dibagikan dari app lain, diambil index.html lalu dihapus
const SHELL = ['./', './index.html', './config.js', './google.js', './data.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== SHARE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  // Share target: Android mengirim POST ke ./share (gambar dan/atau teks). Simpan, lalu buka app dengan ?a=share.
  if (req.method === 'POST' && url.origin === location.origin && /\/share$/.test(url.pathname)) {
    e.respondWith((async () => {
      try {
        const fd = await req.formData(), c = await caches.open(SHARE);
        const file = fd.getAll('image').find(f => f && f.size);
        const text = ['title', 'text', 'url'].map(k => fd.get(k)).filter(Boolean).join('\n');
        await c.put('./shared-meta', new Response(JSON.stringify({ text, t: Date.now() }), { headers: { 'Content-Type': 'application/json' } }));
        if (file) await c.put('./shared-file', new Response(file, { headers: { 'Content-Type': file.type || 'image/jpeg' } }));
        else await c.delete('./shared-file');
      } catch (err) {}
      return Response.redirect(new URL('./?a=share', self.registration.scope).href, 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;
  const sameApp = url.origin === location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameApp && !isFont) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    if (sameApp) {
      const key = req.mode === 'navigate' ? './index.html' : req;
      try {
        const r = await fetch(req.url, { cache: 'no-cache' });
        if (r.ok) { c.put(key, r.clone()); return r; }
      } catch (err) {}
      return (await c.match(key, { ignoreSearch: true })) || Response.error();
    }
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
