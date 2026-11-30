// UI memanggil data dengan gaya lama: API.run.withSuccessHandler(f).withFailureHandler(g).fungsi(...)
window.API = { get run() {
  let ok = () => {}, fail = e => console.error(e), p;
  p = new Proxy({}, { get: (t, k) => k === 'withSuccessHandler' ? (f => { ok = f; return p; })
    : k === 'withFailureHandler' ? (f => { fail = f; return p; })
    : (...a) => { HL.call(k, a).then(d => ok(d), e => fail(e)); } });
  return p;
} };
window.__VER = HL_CONFIG.version;
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
