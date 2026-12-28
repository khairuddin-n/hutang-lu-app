// ---------- Siapa yang membuka ----------
// Dari link (?u=dimbo / ?u=delpus), disimpan di HP. Kalau tidak ada, tanya sekali.
let ME = null, lastInfo = null;
if (store.get('hl_sid') && /^[AB]$/.test(store.get('me') || '')) ME = store.get('me');
// Beranda dari cache HP dulu (langsung tampil walau sinyal jelek), lalu diganti data server
let INFO_AT = 0, CACHED_INFO = null, infoLoading = false, loadOff = false;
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
  if (NEED_AUTH){ el.classList.remove('hide'); $('staleI').textContent = 'sync'; $('staleT').textContent = 'Sambungkan'; el.setAttribute('aria-label', 'Sambungkan ke Google'); return; }
  // hanya muncul kalau benar-benar offline, atau data di layar sudah > 10 menit dan tidak sedang dimuat; ketuk = muat ulang
  const off = !navigator.onLine || loadOff, m = INFO_AT ? Math.round((Date.now() - INFO_AT) / 60000) : 0;
  el.classList.toggle('hide', !off && (infoLoading || m < 10));
  $('staleI').textContent = off ? 'cloud_off' : 'refresh';
  $('staleT').textContent = off ? 'Offline' : m < 60 ? m + ' mnt' : m < 1440 ? Math.round(m / 60) + ' jam' : Math.round(m / 1440) + ' hari';
  el.setAttribute('aria-label', off ? 'Offline, ketuk untuk coba lagi' : 'Data belum diperbarui, ketuk untuk muat ulang');
}
let LOADED_AT = 0;
// status scan struk ikut kunci Gemini yang baru terbaca dari sheet
function gemUI(){
  $('scanBtn').classList.toggle('hide', !!state.edit || !HL.canScan());
  $('stGemS').textContent = HL.geminiKey() ? 'Aktif' : 'Mati';
}
function loadInfo(){
  if (infoLoading) return; infoLoading = true; paintStale(); bkCheck();
  API.run.withSuccessHandler(info => { infoLoading = false; loadOff = false; INFO_AT = 0; LOADED_AT = Date.now(); NEED_AUTH = false; paintStale(); lastInfo = info; HL.setMe(HL.meId(ME)); if (ME) renderInfo(info); flushQueue(); gemUI(); setTimeout(flushOthers, 1500); })
    .withFailureHandler(e => { infoLoading = false; loadOff = isOffline(e) && !isAuth(e); paintStale(); if (isAuth(e)) { needAuth(); if (!lastInfo) heroError(e); return; } if (lastInfo) { paintStale(); snack(errMsg(e)); } else heroError(e); }).getInfo();
}
// token Google habis (±1 jam): satu ketukan untuk sambung lagi, lalu muat ulang & kirim antrean
let connecting = false;
async function connectGoogle(after){
  if (connecting) return; connecting = true;
  try { await HLG.signIn({ prompt: '' }); NEED_AUTH = false; paintStale(); loadInfo(); flushQueue(); after && after(); }
  catch (e) { snack(e.message || 'Login gagal'); if (e && e.type === 'popup_failed_to_open') armAutoConnect(); }
  finally { connecting = false; }
}
document.getElementById('stale').onclick = () => { if (NEED_AUTH) return connectGoogle(); if (!navigator.onLine) return snack('Masih offline'); loadInfo(); };
['online', 'offline'].forEach(ev => window.addEventListener(ev, () => { loadOff = false; paintStale(); }));
// gagal muat & belum ada cache: jangan skeleton selamanya
// ---------- Hiasan hero & nav ----------
const GUIL = {};      // jalur ukiran, dipakai lagi untuk menggambar kartu bagikan
const ROSE = '<svg class="wm" aria-hidden="true"><use href="#roseS"/></svg>';
// garis ukir (guilloche) seperti di uang kertas; dihitung sekali saat app dibuka
(() => {
  const T = Math.PI * 2, f = n => n.toFixed(1), svg = (cls, inner, box) => { const d = document.createElement('div');
    d.innerHTML = `<svg class="guil ${cls}" aria-hidden="true"${box ? ` viewBox="${box}"` : ''}>${inner}</svg>`; return d.firstChild; };
  let r = '', w = '';
  [[112, 20, 9, 12], [66, 14, 12, 9], [38, 7, 8, 6]].forEach(([R, a, n, k]) => {      // jari-jari, ayunan, kelopak, jumlah garis
    for (let j = 0; j < k; j++) for (let i = 0; i <= 360; i++) {
      const t = T * i / 360, q = R + a * Math.sin(n * t + T * j / k);
      r += (i ? 'L' : 'M') + f(145 + q * Math.cos(t)) + ' ' + f(145 + q * Math.sin(t));
    }
  });
  for (let j = -1; j < 22; j++) for (let x = 0; x <= 390; x += 5)      // berulang mulus tiap 390 × 320
    w += (x ? 'L' : 'M') + x + ' ' + f(8 + j * 16 + 16 * Math.sin(T * x / 195 + j * T / 10) * Math.cos(T * x / 390));
  GUIL.w = w; GUIL.r = r;
  // dipakai ulang: --wave (mask, warnanya ikut tema) dan simbol roset (ROSE)
  document.documentElement.style.setProperty('--wave', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="390" height="320"><path d="${w}" fill="none" stroke="#000" stroke-width=".7"/></svg>`)}")`);
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="roseS" viewBox="0 0 290 290" overflow="visible"><path d="${r}" vector-effect="non-scaling-stroke"/></symbol></svg>`);
  const hero = document.querySelector('.hero');
  hero.prepend(svg('wave', `<defs><pattern id="gw" width="390" height="320" patternUnits="userSpaceOnUse"><path d="${w}"/></pattern></defs><rect width="100%" height="100%" fill="url(#gw)"/>`));
  hero.querySelector('.hrow .r').prepend(svg('rose', `<path d="${r}"/>`, '0 0 290 290'));
  let e = ''; for (let i = 1; i < 44; i++) e += `M${f(32 + 29 * Math.cos(T * i / 88))} ${f(31 + 29 * Math.sin(T * i / 88))}v3.5`;
  $('coReed').setAttribute('d', e);
})();
// ---------- Gerak ----------
const CALM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
// pasang kelas animasi sekali, lalu lepas: gambar ulang sesudahnya tidak ikut bergerak
function play(el, cls, ms){
  if (!el || CALM.matches) return;
  const T = el._pl = el._pl || {}; clearTimeout(T[cls]); el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  T[cls] = setTimeout(() => el.classList.remove(cls), ms);
}
// urutan --i untuk elemen yang masuk bergantian (yang di luar layar tidak perlu menunggu lama)
const order = (box, sel, max) => box.querySelectorAll(sel).forEach((e, i) => e.style.setProperty('--i', Math.min(i, max || 8)));
// nominal berputar seperti angka di mesin kasir; sesudahnya kembali jadi teks biasa
function roll(el, txt, prev){
  clearTimeout(el._rl); 
  if (CALM.matches || !/\d/.test(txt) || txt === prev) { el.textContent = txt; return; }
  const old = String(prev || '').replace(/\D/g, ''), n = txt.replace(/\D/g, '').length; let k = 0;
  el.setAttribute('aria-label', txt);
  el.innerHTML = [...txt].map(ch => {
    if (!/\d/.test(ch)) return esc(ch);
    const from = +(old[old.length - n + k] || 0), to = +ch, turns = 1 + Math.floor(k / 3), seq = []; k++;
    for (let d = from; seq.length < turns * 10 + ((to - from + 10) % 10) + 1; d = (d + 1) % 10) seq.push(d);
    return `<span class="rd" aria-hidden="true"><i>${ch}</i><span style="--y:${(-100 * (seq.length - 1) / seq.length).toFixed(3)}%;--t:${(.55 + k * .07).toFixed(2)}s">${seq.map(d => `<b>${d}</b>`).join('')}</span></span>`;
  }).join('');
  // dihitung sejak benar-benar terlihat (Beranda bisa sedang tersembunyi di balik form)
  const done = () => { if (!el.offsetParent) return el._rl = setTimeout(done, 300); el._rl = setTimeout(() => { el.textContent = txt; el.removeAttribute('aria-label'); if (el.id === 'bigAmt') fitBig(); }, 700 + n * 70); };
  done();
}
// koin yang sama dengan tombol +, dengan ikon lain di tengahnya (id gradasi dibuat unik: yang di nav bisa sedang tersembunyi)
let coinN = 0;
function coinSvg(icon){
  const c = document.querySelector('.nav .coin').cloneNode(true), k = 'c' + (++coinN); c.removeAttribute('class');
  c.querySelectorAll('.face path').forEach(p => p.remove());
  c.querySelector('.face').insertAdjacentHTML('beforeend', `<text x="32" y="32" text-anchor="middle" dominant-baseline="central" style="font:22px 'Material Symbols Outlined';fill:var(--onpri)">${icon}</text>`);
  return c.outerHTML.replace(/\b(coR|coI|coReed)\b/g, '$1' + k);
}
const RCD = `<div class="rcd"><i class="h"></i>${[46, 58, 38, 52, 44].map(w => `<div><i style="width:${w}%"></i><i style="width:20%"></i></div>`).join('')}<div class="t"><i style="width:26%"></i><i style="width:34%"></i></div></div>`;
const none = (ic, t) => `<div class="none">${coinSvg(ic)}<div>${t}</div></div>`;      // daftar kosong
// koin di nav dilempar: tanda catatan masuk
function toss(){ const n = $('nav'); play(n, 'up', 1000); play(n.querySelector('.coin'), 'toss', 1000); }

// nominal panjang mengecil secukupnya supaya tidak menabrak foto
function fitBig(){
  const a = $('bigAmt'), box = a.parentElement; box.style.fontSize = '';
  if (a.querySelector('.stamp') || !box.clientWidth) return;
  const room = box.clientWidth - 20 - 46, w = a.offsetWidth;
  if (w > room) box.style.fontSize = Math.max(24, Math.floor(48 * room / w)) + 'px';
}
// badan nav dengan lekukan untuk koin, mengikuti lebar layar
function navShape(){
  const w = document.querySelector('.nav .in').clientWidth; if (!w) return; const c = w / 2;
  $('navP').setAttribute('d', `M26 14H${c - 55}C${c - 41} 14 ${c - 36} 19 ${c - 32} 29A34 34 0 0 0 ${c + 32} 29C${c + 36} 19 ${c + 41} 14 ${c + 55} 14H${w - 26}A26 26 0 0 1 ${w} 40V56A26 26 0 0 1 ${w - 26} 82H26A26 26 0 0 1 0 56V40A26 26 0 0 1 26 14Z`);
}
navShape(); new ResizeObserver(() => { navShape(); fitBig(); }).observe(document.querySelector('.nav .in'));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitBig());

function heroError(e){
  const off = isOffline(e), au = isAuth(e);
  $('who').innerHTML = `<div class="herr"><span class="ms" aria-hidden="true">${au ? 'sync' : off ? 'cloud_off' : 'error'}</span>${au ? 'Belum tersambung' : off ? 'Offline' : 'Gagal memuat'}<button id="heroRetry">${au ? 'Sambungkan' : 'Coba lagi'}</button></div>`;
  $('bigAmt').innerHTML = ''; $('eyeBtn').classList.add('hide');
  errCard($('recentList'), e, () => $('heroRetry').click());
  $('recentList').firstChild.classList.remove('card');
  $('heroRetry').onclick = () => {
    $('who').innerHTML = '<div class="sk"></div><div class="sk"></div>';
    $('bigAmt').innerHTML = '<div class="sk" style="width:200px;height:44px"></div>'; $('eyeBtn').classList.remove('hide');
    $('recentList').innerHTML = '<div class="skr" role="status" aria-label="Memuat"><i></i><i></i><i></i><i></i></div>';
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
  const a = e.target.closest && e.target.closest('.who .av, .split2l .av, .pap .fl .av, .lg2 .av');
  if (!a) return;
  e.stopPropagation();
  openPhoto(a.classList.contains('A') ? 'A' : 'B');
}, true);
