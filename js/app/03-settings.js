// ---------- Profil & pengaturan ----------
function openSettings(){
  $('stAv').innerHTML = av(ME, 96); $('stName').textContent = NAME(ME);
  $('phDel').classList.toggle('hide', !PHOTOS[ME]);
  $('setSheet').querySelector('.in').scrollTop = 0;
  setSeg('themeSeg', 'theme', applyTheme());
  paintAcc();
  const url = store.get('hl_sheet');
  $('stSheet').classList.toggle('hide', !url); if (url) $('stSheet').href = url;
  paintQueue();
  const o = other(ME), oe = MEMS[o] && MEMS[o].email;
  $('stInvite').classList.toggle('hide', !!oe || RELAY);
  ['stGem', 'stOut'].forEach(id => $(id).classList.toggle('hide', RELAY));
  $('stInviteT').textContent = 'Undang ' + NAME(o);
  $('stGemS').textContent = HL.geminiKey() ? 'Aktif' : 'Mati';
  $('stGemBox').classList.add('hide'); $('stGem').setAttribute('aria-expanded', 'false');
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
$('stGem').onclick = () => {
  const open = $('stGemBox').classList.toggle('hide') === false;
  $('stGem').setAttribute('aria-expanded', open);
  if (open) { $('stGemIn').value = HL.geminiKey(); $('stGemIn').focus(); }
};
// kunci disimpan di sheet bersama: pasangan otomatis bisa scan tanpa mengisi lagi
$('stGemOk').onclick = async () => {
  const k = $('stGemIn').value.trim(), b = $('stGemOk');
  b.disabled = true; b.innerHTML = '<span class="spin"></span>';
  try {
    await HL.setGeminiKey(k);
    $('stGemS').textContent = k ? 'Aktif' : 'Mati'; $('stGemBox').classList.add('hide');
    renderMode(); snack(k ? `Scan struk aktif untuk kamu & ${NAME(other(ME))}` : 'Scan struk dimatikan');
  } catch (e) { snack(errMsg(e)); }
  finally { b.disabled = false; b.textContent = 'Simpan'; }
};
// keluar: hapus semua data akun ini dari HP (sheet di Drive tetap ada)
$('stOut').onclick = () => {
  const so = $('stOut'), t = so.querySelector('.m').firstChild;
  if (!so.classList.contains('arm')) { so.classList.add('arm'); t.textContent = Q.length ? `Yakin? ${Q.length} catatan offline ikut hilang` : 'Yakin keluar?'; return; }
  HLG.signOut(); bkForgetAll();
  store.del('hl_faces', 'hl_sid', 'me', 'hl_mems', 'hl_info', 'hl_photos', 'hl_photover', 'hl_cats', 'hl_queue', 'hl_sheet', 'hl_draft', 'hl_email', 'hl_gname', 'hl_join', 'hl_gemini', 'hl_gem_model', 'hl_gem_models', 'hl_gem_model2', 'hl_gem_models2');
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
    .withSuccessHandler(r => { btn.disabled = false; btn.innerHTML = h; setPhotos(r.photos); store.set('hl_photover', JSON.stringify(r.ver)); rememberFaces(r.photos, r.ver); closeSheet(); openSettings(); snack(url ? 'Foto disimpan' : 'Foto dihapus'); })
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
