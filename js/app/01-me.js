// ---------- Siapa yang membuka ----------
// Dari link (?u=dimbo / ?u=delpus), disimpan di HP. Kalau tidak ada, tanya sekali.
let ME = null, lastInfo = null;
if (store.get('hl_sid') && /^[AB]$/.test(store.get('me') || '')) ME = store.get('me');
// Beranda dari cache HP dulu (langsung tampil walau sinyal jelek), lalu diganti data server
let INFO_AT = 0, CACHED_INFO = null;
try { const c = JSON.parse(localStorage.getItem('hl_info') || 'null'); if (c && c.info) { lastInfo = CACHED_INFO = c.info; INFO_AT = c.t || 1; } } catch (e) {}
let NEED_AUTH = false;
function needAuth(){ NEED_AUTH = true; paintStale(); armAutoConnect(); }
// Izin Google habis tiap ±1 jam. Jendela login hanya boleh dibuka dari ketukan pengguna,
// jadi ketukan pertama di mana pun (termasuk tombol Simpan) dipakai untuk menyambung ulang otomatis.
let autoArmed = false;
function armAutoConnect(){ if (autoArmed) return; autoArmed = true; document.addEventListener('click', autoConnectTap, true); }
function autoConnectTap(e){
  document.removeEventListener('click', autoConnectTap, true); autoArmed = false;
  if (HLG.token() || !ME || (e.target.closest && e.target.closest('#stale, #setup'))) return;
  connectGoogle();
}
// balik ke app setelah lama ditinggal: izin mungkin sudah habis
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ME && !HLG.token() && !HLG.relay) needAuth(); });
function paintStale(){
  const el = document.getElementById('stale'); if (!el) return;
  el.classList.toggle('auth', NEED_AUTH);
  el.disabled = !NEED_AUTH;
  if (NEED_AUTH){ el.classList.remove('hide'); $('staleI').textContent = 'sync'; $('staleT').textContent = 'Sambungkan'; el.setAttribute('aria-label', 'Sambungkan ke Google'); return; }
  $('staleI').textContent = 'cloud_off';
  el.classList.toggle('hide', !INFO_AT);
  if (!INFO_AT) return;
  const m = Math.max(1, Math.round((Date.now() - INFO_AT) / 60000));
  $('staleT').textContent = m < 60 ? m + ' mnt' : m < 1440 ? Math.round(m / 60) + ' jam' : Math.round(m / 1440) + ' hr';
  el.setAttribute('aria-label', 'Data belum diperbarui');
}
let infoLoading = false;
let LOADED_AT = 0;
// status scan struk ikut kunci Gemini yang baru terbaca dari sheet
function gemUI(){
  $('scanBtn').classList.toggle('hide', !!state.edit || !HL.canScan());
  $('stGemS').textContent = HL.geminiKey() ? 'Aktif' : 'Mati';
}
function loadInfo(){
  if (infoLoading) return; infoLoading = true;
  API.run.withSuccessHandler(info => { infoLoading = false; INFO_AT = 0; LOADED_AT = Date.now(); NEED_AUTH = false; paintStale(); lastInfo = info; HL.setMe(HL.meId(ME)); if (ME) renderInfo(info); flushQueue(); gemUI(); setTimeout(flushOthers, 1500); })
    .withFailureHandler(e => { infoLoading = false; if (isAuth(e)) { needAuth(); if (!lastInfo) heroError(e); return; } if (lastInfo) { paintStale(); snack(errMsg(e)); } else heroError(e); }).getInfo();
}
// token Google habis (±1 jam): satu ketukan untuk sambung lagi, lalu muat ulang & kirim antrean
let connecting = false;
async function connectGoogle(after){
  if (connecting) return; connecting = true;
  try { await HLG.signIn({ prompt: '' }); NEED_AUTH = false; paintStale(); loadInfo(); flushQueue(); after && after(); }
  catch (e) { snack(e.message || 'Login gagal'); if (e && e.type === 'popup_failed_to_open') armAutoConnect(); }
  finally { connecting = false; }
}
document.getElementById('stale').onclick = () => { if (NEED_AUTH) connectGoogle(); };
// gagal muat & belum ada cache: jangan skeleton selamanya
function heroError(e){
  const off = isOffline(e), au = isAuth(e);
  $('who').innerHTML = `<div class="herr"><span class="ms" aria-hidden="true">${au ? 'sync' : off ? 'cloud_off' : 'error'}</span>${au ? 'Belum tersambung' : off ? 'Offline' : 'Gagal memuat'}<button id="heroRetry">${au ? 'Sambungkan' : 'Coba lagi'}</button></div>`;
  $('bigAmt').innerHTML = ''; $('eyeBtn').classList.add('hide');
  errCard($('recentList'), e, () => $('heroRetry').click());
  $('recentList').firstChild.classList.remove('card');
  $('heroRetry').onclick = () => {
    $('who').innerHTML = '<div class="sk" style="width:150px;height:44px;border-radius:22px"></div>';
    $('bigAmt').innerHTML = '<div class="sk" style="width:200px;height:44px"></div>'; $('eyeBtn').classList.remove('hide');
    $('recentList').innerHTML = '<div class="empty">Memuat…</div>';
    if (au) connectGoogle(); else if (RELAY && !HL.sheetId()) bootRelay(); else loadInfo();
  };
}
const nm = p => p === ME ? 'Kamu' : NAME(p);       // awal kalimat
const nml = p => p === ME ? 'kamu' : NAME(p);      // tengah kalimat
// nama & email anggota dari data terbaru
function setMembers(list){
  if (!list || !list.length) return;
  const m = {}; list.forEach(x => { m[x.key] = { name: x.name, email: x.email }; });
  if (JSON.stringify(m) === JSON.stringify(MEMS)) return;
  MEMS = m; store.set('hl_mems', JSON.stringify(m));
  paintAvs(); applyMe(); paintBook();
}
$('meBtn').onclick = () => openSettings();
// tap avatar di beranda, halaman Bayar, statistik → lihat foto (avatar di dalam baris transaksi tidak ikut)
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('.who .av, .split2l .av, .flow .av, .lg2 .av');
  if (!a) return;
  e.stopPropagation();
  openPhoto(a.classList.contains('A') ? 'A' : 'B');
}, true);
