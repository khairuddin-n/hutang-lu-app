// Service worker Hutang Lu: app tetap bisa dibuka tanpa sinyal.
// File app diambil dari internet dulu supaya selalu versi terbaru, tapi maksimal 2,5 dtk; lebih lama dari itu pakai salinan di HP.
// Font dari cache dulu. Panggilan Google API (Sheets, Drive, login, Gemini) tidak pernah di-cache.
// Naikkan VERSION setiap rilis.
const VERSION = '3.9.0';
const CACHE = 'hutang-lu-' + VERSION;
let slowAt = 0;            // kapan halaman terakhir dibuka dari salinan karena internet lambat
const SHARE = 'hl-share';   // isi yang dibagikan dari app lain, diambil index.html lalu dihapus
const SHELL = [
  './',
  './index.html',
  './css/base.css',
  './css/shell.css',
  './css/screens.css',
  './css/overlays.css',
  './css/paper.css',
  './css/motion.css',
  './css/scan.css',
  './css/home.css',
  './css/settings.css',
  './css/panels.css',
  './js/theme.js',
  './js/config.js',
  './js/google.js',
  './js/data.js',
  './js/api.js',
  './js/app/00-core.js',
  './js/app/01-me.js',
  './js/app/02-photo.js',
  './js/app/03-settings.js',
  './js/app/04-crop.js',
  './js/app/05-nav.js',
  './js/app/06-form.js',
  './js/app/07-home.js',
  './js/app/08-history.js',
  './js/app/09-edit.js',
  './js/app/10-back.js',
  './js/app/11-queue.js',
  './js/app/12-save.js',
  './js/app/13-stats.js',
  './js/app/14-scan.js',
  './js/app/15-settle.js',
  './js/app/16-share.js',
  './js/app/17-canvas.js',
  './js/app/18-wrapped.js',
  './js/app/19-start.js',
  './js/app/20-setup.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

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
      // Internet dulu supaya selalu versi terbaru, tapi paling lama 2,5 dtk kalau sudah ada salinan di HP:
      // sinyal lemah (restoran, basement, KRL) tidak bikin layar kosong. Unduhan tetap jalan di belakang
      // dan disimpan untuk dipakai saat app dibuka berikutnya.
      const key = req.mode === 'navigate' ? './index.html' : req;
      const hit0 = Date.now() - slowAt < 15000 && await c.match(key, { ignoreSearch: true });
      if (hit0) { e.waitUntil(fetch(req.url, { cache: 'no-cache' }).then(r => r.ok && c.put(key, r)).catch(() => {})); return hit0; }   // halaman ini sudah dari salinan: file lain ikut, supaya versinya sama
      const net = fetch(req.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const cp = r.clone(); e.waitUntil(c.put(key, cp)); } return r; });
      const hit = await c.match(key, { ignoreSearch: true });
      if (!hit) return net.catch(() => Response.error());
      const late = new Promise(res => setTimeout(() => res(null), 2500));
      const r = await Promise.race([net.catch(() => null), late]);
      if (r && r.ok) return r;
      e.waitUntil(net.catch(() => {}));
      if (req.mode === 'navigate') slowAt = Date.now();
      return hit;
    }
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
