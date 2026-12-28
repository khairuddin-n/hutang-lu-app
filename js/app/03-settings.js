// ---------- Profil & pengaturan ----------
function openSettings(){
  $('stAv').innerHTML = av(ME, 96); $('stName').textContent = NAME(ME);
  $('phDel').classList.toggle('hide', !faceOf(ME));
  $('setSheet').querySelector('.in').scrollTop = 0;
  setSeg('themeSeg', 'theme', applyTheme());
  paintAcc();
  const url = store.get('hl_sheet');
  $('stSheet').classList.toggle('hide', !url); if (url) $('stSheet').href = url;
  paintQueue();
  const o = other(ME), oe = MEMS[o] && MEMS[o].email;
  $('stInvite').classList.toggle('hide', !!oe || RELAY);
  ['stGem', 'stOut'].forEach(id => $(id).classList.toggle('hide', RELAY));
  $('stInviteT').textContent = store.get('hl_inv_' + HL.sheetId()) ? 'Kirim ulang undangan' : 'Undang ' + NAME(o);
  stPage = ''; ['stScan', 'stPhoto', 'stCrop', 'stNick'].forEach(k => $(k).classList.add('hide')); $('stMain').classList.remove('hide', 'subback'); $('setSheet').querySelector('.in').style.minHeight = ''; gemPaint();
  $('stEmail').textContent = store.get('hl_email') || '';
  const so = $('stOut'); so.classList.remove('arm'); so.querySelector('.m').firstChild.textContent = 'Keluar';
  $('stVer').textContent = 'Versi ' + (window.__VER || '-');
  showSheet('setSheet');
}
// warna aplikasi: pilihan cepat + bebas (color picker). Kosong = hijau bawaan.
const ACCS = ['#00695c','#1565c0','#6a1b9a','#ad1457','#c62828','#e65100','#5d4037','#37474f'];
function paintAcc(){
  const cur = accentHex() || ACCS[0], custom = ACCS.indexOf(cur) < 0;
  $('accSw').innerHTML = ACCS.map(c => `<button data-c="${c}" style="background:${c}" class="${c===cur?'on':''}" aria-label="Warna ${c}">${c===cur?'<span class="ms" aria-hidden="true" style="font-size:20px">check</span>':''}</button>`).join('') +
    `<button class="cust ${custom?'on':''}" aria-label="Warna bebas" style="${custom?'background:'+cur:''}">${custom?'<span class="ms" aria-hidden="true" style="font-size:20px">check</span>':'<span class="ms" aria-hidden="true" style="font-size:20px">palette</span>'}<input type="color" value="${cur}"></button>`;
  $('accSw').querySelectorAll('button[data-c]').forEach(b => b.onclick = () => setAccent(b.dataset.c));
  const inp = $('accSw').querySelector('input');
  inp.oninput = () => { store.set('hl_accent', inp.value); document.documentElement.classList.add('notrans'); applyTheme(); requestAnimationFrame(() => document.documentElement.classList.remove('notrans')); };        // pratinjau langsung saat digeser
  inp.onchange = () => setAccent(inp.value);
}
function setAccent(c){
  store.set('hl_accent', c.toLowerCase() === ACCS[0] ? '' : c); smoothTheme(() => { applyTheme(); paintAcc(); }); setFavicon();
}
// ikon tab browser ikut warna aplikasi (ikon di layar utama HP tetap, ditentukan saat dipasang)
function setFavicon(){
  if (!accentHex()) { $('fav').href = 'icon-192.png'; return; }
  const draw = () => {
    const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
    g.fillStyle = accentLight(); g.beginPath(); g.roundRect ? g.roundRect(0, 0, 96, 96, 22) : g.rect(0, 0, 96, 96); g.fill();
    g.fillStyle = '#fff'; g.font = "60px 'Material Symbols Outlined'"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('handshake', 48, 50);
    $('fav').href = c.toDataURL('image/png');
  };
  (document.fonts && document.fonts.load ? document.fonts.load("60px 'Material Symbols Outlined'", 'handshake') : Promise.resolve()).then(draw, draw);
}
setFavicon();
$('themeSeg').querySelectorAll('button').forEach(b => b.onclick = () => {
  store.set('hl_theme', b.dataset.v); smoothTheme(() => { applyTheme(); setSeg('themeSeg', 'theme', b.dataset.v); });
});
['hl_start','hl_defby','hl_autohide','hl_chips'].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
const quickAmts = () => [100000, 200000, 300000, 500000, 1000000];

// ---------- Tarik ke bawah di Beranda/Riwayat/Statistik/Lunasi = muat data terbaru (bukan memuat ulang app) ----------
(() => {
  const P = document.createElement('div'); P.className = 'ptr'; P.setAttribute('aria-hidden', 'true');
  P.innerHTML = '<span class="ms">refresh</span>'; document.body.appendChild(P);
  const MAX = 130, GO = 96;
  let y0 = 0, x0 = 0, d = 0, on = false, dead = true, busy = false;
  const ok = () => view !== 'form' && !document.querySelector('.sheet.show') && $('wr').classList.contains('hide') && !kpEl && window.scrollY <= 0;
  const put = (t, o, rot) => { P.style.transform = `translateY(${t - 70}px) rotate(${rot}deg)`; P.style.opacity = o; };
  const hide = () => { P.classList.add('back'); P.classList.remove('ready', 'busy'); put(0, 0, 0); setTimeout(() => P.classList.remove('back'), 220); };
  const stop = () => { on = false; dead = true; if (!busy) hide(); };
  // pendengar gerakannya pasif: gulir halaman tidak pernah menunggu atau ditahan kode ini (overscroll browser sudah dimatikan di CSS)
  document.addEventListener('touchstart', e => {
    dead = busy || e.touches.length > 1 || !ok() || !!e.target.closest('.sheet, .kpad, #nav, input, textarea, .chips, [data-hscroll]');
    if (on) stop();
  if (dead) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; d = 0; on = false;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (dead) return;
    const t = e.touches[0], dy = t.clientY - y0, dx = Math.abs(t.clientX - x0);
    if (!on) { if (Math.abs(dy) < 8 && dx < 8) return; if (dy <= 0 || dx > dy || window.scrollY > 0) { dead = true; return; } on = true; P.classList.remove('back'); }
    if (dy <= 0 || window.scrollY > 0) return stop();      // jari berbalik naik: batal, halaman bergulir biasa
  d = Math.min(MAX, dy * 0.5); put(d, Math.min(1, d / GO), d * 4); P.classList.toggle('ready', d >= GO);
  }, { passive: true });
  document.addEventListener('touchcancel', () => { if (on && !dead) stop(); });
  document.addEventListener('touchend', () => {
    if (dead || !on) return; dead = true; on = false;
    if (d < GO) return hide();
    busy = true; P.classList.add('back', 'busy'); put(GO + 10, 1, 0);
    try { navigator.vibrate && navigator.vibrate(8); } catch (x) {}
    const t0 = Date.now(), v = view;
    loadInfo();
    const wait = () => {
      if (infoLoading && Date.now() - t0 < 15000) return setTimeout(wait, 150);
      if (v === 'stats') loadStats(S ? S.ym : ''); else if (v === 'pay') loadPay();
      setTimeout(() => { busy = false; hide(); }, Math.max(0, 500 - (Date.now() - t0)));
    };
    setTimeout(wait, 150);
  });
})();

// ambil semua transaksi (pakai yang sudah dimuat kalau ada)
function withHistory(cb){
  if (HS.all.length && !histStale) return cb(HS.all);
  API.run.withSuccessHandler(rows => { HS.all = rows || []; histStale = false; cb(HS.all); }).withFailureHandler(failSnack).getHistory();
}
$('stCsv').onclick = () => {
  const t2 = $('stCsv').querySelector('.m'), h = t2.textContent; t2.textContent = 'Menyiapkan…';
  withHistory(rows => {
    const q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const L = [['Tanggal','Keterangan','Kategori','Dibayar','Total','Bagian ' + NAME('A'),'Bagian ' + NAME('B'),'Status'].map(q).join(',')];
    rows.slice().reverse().forEach(r => { const w = r.raw;
      L.push([w.date, w.desc, catOf(w.desc)[0], NAME(w.by), w.G || '', Math.round(w.H * 100) / 100, Math.round(w.I * 100) / 100, r.paid ? 'Lunas' : 'Belum'].map(q).join(',')); });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + L.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `hutang-lu-${todayIso()}.csv`; document.body.appendChild(a); a.click(); a.remove();
    t2.textContent = h; snack(`${rows.length} transaksi diekspor`);
  });
};

function paintQueue(){
  $('stQueue').classList.toggle('hide', !Q.length);
  $('stQueueN').textContent = Q.length;
}
$('stQueue').onclick = () => flushQueue(true);
$('stInvite').onclick = () => { closeSheet(); showInvite(); };
// Scan struk = halaman sendiri di dalam lembar (tinggi lembar tetap, keyboard hanya muncul kalau kolomnya diketuk)
function gemPaint(edit){
  const k = HL.geminiKey(), form = !k || edit;
  if (!$('stGemIc').firstChild) $('stGemIc').innerHTML = coinSvg('document_scanner');
  $('stGemS').textContent = k ? 'Aktif' : 'Mati'; $('stGemT').textContent = k ? `Aktif untuk kamu & ${NAME(other(ME))}` : 'Belum aktif';
  $('gemForm').classList.toggle('hide', !form); $('gemOn').classList.toggle('hide', form); $('gemMask').textContent = '•••• ' + k.slice(-4);
  $('stGemIn').value = ''; $('stGemOk').textContent = k ? 'Simpan' : 'Aktifkan'; $('stPaste').classList.toggle('hide', !(navigator.clipboard && navigator.clipboard.readText)); gemErr('');
  const o = $('gemOff'); o.classList.remove('arm'); o.disabled = false; o.querySelector('.m').textContent = 'Matikan';
}
function gemErr(t){ $('stGemErr').textContent = t; $('stGemErr').classList.toggle('hide', !t); $('gemInp').classList.toggle('bad', !!t); $('stGemOk').disabled = !$('stGemIn').value.trim(); }
// halaman di dalam lembar pengaturan: stPhoto → stCrop / stNick, stScan. '' = halaman utama
let stPage = '';
function stSub(id){
  const inn = $('setSheet').querySelector('.in'), was = stPage; if (id === was) return;
  if (!was) inn.style.minHeight = inn.offsetHeight + 'px';
  if (inn.contains(document.activeElement)) document.activeElement.blur();
  if (id === 'stScan') gemPaint();
  if (id === 'stNick') { $('stAv3').innerHTML = av(ME, 96); $('nmIn').value = NAME(ME); nmChk(); }
  if (id === 'stPhoto') { $('nmNow').textContent = NAME(ME); $('stAv2').innerHTML = av(ME, 96); const d = $('phDel'); d.classList.remove('arm'); d.querySelector('.m').textContent = 'Hapus foto'; }
  stPage = id; $('stMain').classList.toggle('hide', !!id); ['stScan', 'stPhoto', 'stCrop', 'stNick'].forEach(k => $(k).classList.toggle('hide', k !== id)); inn.scrollTop = 0;
  const back = !id || was === 'stCrop' || was === 'stNick'; if (back) play($(id || 'stMain'), 'subback', 260); if (!id) inn.style.minHeight = '';
  if (back) ovlCheck(); else ovlOpen();
}
const stBack = () => stSub(stPage === 'stCrop' || stPage === 'stNick' ? 'stPhoto' : '');
$('stGem').onclick = () => stSub('stScan'); $('phOpen').onclick = () => stSub('stPhoto'); document.querySelectorAll('.stback').forEach(b => b.onclick = stBack);
// nama panggilan: hanya tampilan di app (berlaku untuk berdua), isi sheet tidak diubah
function nmChk(t){
  const v = $('nmIn').value.trim(), dup = v.toLowerCase() === NAME(other(ME)).trim().toLowerCase(); t = t || (v && dup ? `Sama dengan nama ${NAME(other(ME))}` : '');
  $('nmErr').textContent = t; $('nmErr').classList.toggle('hide', !t); $('nmInp').classList.toggle('bad', !!t); $('nmOk').disabled = !v || dup || v === NAME(ME);
}
$('nmRow').onclick = () => stSub('stNick');
$('nmIn').oninput = () => nmChk(); $('nmIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('nmOk').click(); } };
$('nmOk').onclick = () => {
  const b = $('nmOk'); if (b.disabled) return; $('nmIn').blur(); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
  API.run.withSuccessHandler(info => { b.textContent = 'Simpan'; renderInfo(info); $('stName').textContent = NAME(ME); $('nmNow').textContent = NAME(ME); if (stPage === 'stNick') stSub('stPhoto'); })
    .withFailureHandler(e => { b.textContent = 'Simpan'; nmChk(e.message || errMsg(e)); }).setNick($('nmIn').value.trim());
};
$('gemChange').onclick = () => gemPaint(true);
$('stGemIn').oninput = () => gemErr(''); $('stGemIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('stGemOk').click(); } };
$('stPaste').onclick = async () => {
  try { const t = (await navigator.clipboard.readText()).trim(); if (!t) throw 0; $('stGemIn').value = t; gemErr(''); } catch (e) { $('stGemIn').focus(); }      // tidak diizinkan / kosong: tempel sendiri
};
// kunci disimpan di sheet bersama: pasangan otomatis bisa scan tanpa mengisi lagi. Dicoba dulu ke Gemini sebelum disimpan.
$('stGemOk').onclick = async () => {
  const k = $('stGemIn').value.trim(), b = $('stGemOk'); if (!k || b.disabled) return;
  $('stGemIn').blur(); gemErr(''); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
  try { await HL.checkGeminiKey(k); await HL.setGeminiKey(k); renderMode(); gemPaint(); }
  catch (e) { b.textContent = HL.geminiKey() ? 'Simpan' : 'Aktifkan'; gemErr(e.message || errMsg(e)); }
};
$('gemOff').onclick = async () => {
  const o = $('gemOff'), t = o.querySelector('.m'); if (!o.classList.contains('arm')) { o.classList.add('arm'); t.textContent = 'Matikan untuk berdua?'; return; }
  o.disabled = true; t.innerHTML = '<span class="spin"></span>';
  try { await HL.setGeminiKey(''); renderMode(); } catch (e) { snack(errMsg(e)); }
  gemPaint();
};
// keluar: hapus semua data akun ini dari HP (sheet di Drive tetap ada)
$('stOut').onclick = () => {
  const so = $('stOut'), t = so.querySelector('.m').firstChild;
  if (!so.classList.contains('arm')) { so.classList.add('arm'); t.textContent = Q.length ? `Yakin? ${Q.length} catatan offline ikut hilang` : 'Yakin keluar?'; return; }
  HLG.signOut(); bkForgetAll();
  store.del('hl_db', 'hl_faces', 'hl_sid', 'me', 'hl_mems', 'hl_info', 'hl_photos', 'hl_photover', 'hl_cats', 'hl_queue', 'hl_sheet', 'hl_draft', 'hl_email', 'hl_gname', 'hl_join', 'hl_gemini', 'hl_gem_model', 'hl_gem_models', 'hl_gem_model2', 'hl_gem_models2');
  location.replace(location.pathname);
};
// buang cache tampilan app lalu muat ulang dari internet
$('stReload').onclick = async () => {
  $('stReload').querySelector('.m').textContent = 'Memuat ulang…';
  try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) {}
  try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.update())); } catch (e) {}
  location.reload();
};
function savePhoto(url, btn){
  const h = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  API.run
    .withSuccessHandler(r => { btn.disabled = false; btn.innerHTML = h; setPhotos(r.photos); store.set('hl_photover', JSON.stringify(r.ver)); rememberFaces(r.photos, r.ver); openSettings(); snack(url ? 'Foto disimpan' : 'Foto dihapus'); })
    .withFailureHandler(e => { btn.disabled = false; btn.innerHTML = h; snack(errMsg(e)); })
    .setPhoto(url);
}
// foto hanya diunduh kalau versinya berubah
function syncPhotos(ver){
  if (!ver) return;
  // foto di HP hilang (data browser dihapus sebagian / gagal disimpan) → ambil ulang walau versinya sama
  const lost = ['A', 'B'].some(s => ver[s] && ver[s] !== '0' && !PHOTOS[s]);
  if (!lost && JSON.stringify(ver) === store.get('hl_photover')) return pushMyFace(ver);
  API.run.withSuccessHandler(r => { setPhotos(r.photos); store.set('hl_photover', JSON.stringify(r.ver)); rememberFaces(r.photos, r.ver); pushMyFace(r.ver); }).withFailureHandler(() => {}).getPhotos();
}
['phCam','phPick'].forEach(id => $(id).onclick = () => $($(id).dataset.src).click());
$('phCamIn').onchange = $('phFile').onchange = e => {
  const f = e.target.files[0]; e.target.value = ''; if (f) openCrop(f);
};
