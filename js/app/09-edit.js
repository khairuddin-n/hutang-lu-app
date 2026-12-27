// ---------- Edit / hapus ----------
let sheetRow = null;
function openSheet(r){
  sheetRow = r;
  const w = r.raw, deb = other(r.by), owed = r.by==='B' ? w.H : w.I;
  $('shHd').innerHTML = `${cic(r.desc, 48)}<div style="min-width:0"><b>${esc(r.desc)}</b><span>${esc(r.date)}</span></div>`;
  $('shFacts').innerHTML = `<div><span>Dibayar</span>${av(r.by, 22)}</div>` +
    (w.G>0 ? `<div><span>Total</span><span>${fmt(w.G)}</span></div>` : '') +
    `<div><span>Utang</span><span style="display:flex;align-items:center;gap:8px">${av(deb, 22)}<b class="c-${r.by}" style="font-weight:600">${fmt(owed)}</b></span></div>` +
    (r.paid ? `<div><span>Status</span><span style="color:var(--pri);font-weight:600">Lunas</span></div>` : '');
  $('shCatBox').classList.toggle('hide', ADJ.test(r.desc));
  catChips($('shCats'), catOf(r.desc)[0], pickCatSheet);
  $('shAct').classList.toggle('hide', !!r.paid);
  const del = $('shDel'); del.innerHTML='<span class="ms" aria-hidden="true" style="font-size:20px">delete</span>Hapus'; del.disabled=false;
  const pay = $('shPay'); pay.classList.toggle('hide', !!r.paid); pay.disabled = false; pay.classList.remove('arm');
  pay.innerHTML = `<span class="ms" aria-hidden="true" style="font-size:20px">task_alt</span>${deb === ME ? 'Lunasi' : 'Tandai lunas'} ${fmt(owed)}`;
  $('shNote').textContent = '';
  showSheet('sheet');
}
// ganti kategori dari detail: berlaku untuk semua transaksi dengan keterangan yang sama
// ganti kategori satu keterangan (name kosong = kembali otomatis); after() dipanggil untuk menggambar ulang
function setCatFor(desc, name, after){
  const k = catKey(desc), old = Object.assign({}, CATMAP), m = Object.assign({}, CATMAP);
  if (!name || name === autoCat(desc)[0]) delete m[k]; else m[k] = name;
  setCatMap(m); refreshCats(); after && after();
  API.run
    .withSuccessHandler(x => { setCatMap(x.catMap); refreshCats(); after && after(); })
    .withFailureHandler(e => { setCatMap(old); refreshCats(); after && after(); snack(errMsg(e)); })
    .setCategory(desc, name || '');
}
function pickCatSheet(name){
  const r = sheetRow;
  if (catOf(r.desc)[0] === name) return;
  setCatFor(r.desc, name, () => { if (sheetRow === r && $('sheet').classList.contains('show')) openSheet(r); });
}
// gambar ulang semua tempat yang menampilkan kategori
function refreshCats(){
  if (lastInfo) renderRecent();
  if (HS.all.length) filterHist();
  if (P.rows.length) renderPay();
  statsStale = true; if (view === 'stats') loadStats(S ? S.ym : '');
}
function closeSheet(){
  const was = !!document.querySelector('.sheet.show');
  $('scrim').classList.remove('show'); ['sheet','shareSheet','addSheet','photoSheet','setSheet','cropSheet','periodSheet','fSheet','bkSheet'].forEach(id => $(id).classList.remove('show'));
  document.body.classList.remove('sheeton');
  if (was && sheetFocus && sheetFocus.isConnected) sheetFocus.focus({ preventScroll: true });
  if (was) sheetFocus = null;
  ovlCheck();
}
// buka bottom sheet: fokus pindah ke dalam, tombol back / Esc menutup
let sheetFocus = null;
function showSheet(id){
  const el = $(id);
  if (!document.querySelector('.sheet.show')) sheetFocus = document.activeElement;
  $('scrim').classList.add('show'); el.classList.add('show');
  document.body.classList.add('sheeton');
  ovlOpen();
  setTimeout(() => { if (el.classList.contains('show')) el.querySelector('.in').focus({ preventScroll: true }); }, 60);
}
document.addEventListener('keydown', e => {
  const sh = document.querySelector('.sheet.show');
  if (e.key === 'Escape'){
    if (sh) { e.preventDefault(); closeSheet(); }
    else if (view === 'form' && $('wr').classList.contains('hide')) closeForm();
    return;
  }
  if (e.key !== 'Tab' || !sh) return;          // Tab berputar di dalam sheet
  const f = [...sh.querySelectorAll('button, input, a[href], textarea')].filter(x => x.offsetParent && !x.disabled);
  if (!f.length) return;
  const a = f[0], z = f[f.length - 1], cur = document.activeElement;
  if (e.shiftKey && (cur === a || !sh.contains(cur) || cur === sh.querySelector('.in'))) { z.focus(); e.preventDefault(); }
  else if (!e.shiftKey && (cur === z || !sh.contains(cur))) { a.focus(); e.preventDefault(); }
});
