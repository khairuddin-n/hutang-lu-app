// ---------- Edit / hapus ----------
let sheetRow = null;
function openSheet(r){
  sheetRow = r;
  const w = r.raw, deb = other(r.by), owed = r.by==='B' ? w.H : w.I;
  $('shHd').innerHTML = `${cic(r.desc, 48)}<div style="min-width:0"><b>${esc(r.desc)}</b><span>${esc(r.date)}</span></div>`;
  const am = fmt(owed); $('shAmt').textContent = am; $('shAmt').style.fontSize = `min(42px, calc((100vw - 84px) / ${(am.length * .58).toFixed(2)}))`;
  $('shFlow').innerHTML = `${av(deb, 40)}<span class="lane2" aria-hidden="true"></span>${av(r.by, 40)}`;
  $('shFlow').setAttribute('role', 'img'); $('shFlow').setAttribute('aria-label', `${NAME(deb)} ${r.paid ? 'sudah bayar' : 'utang'} ke ${NAME(r.by)}`);
  $('shTot').textContent = w.G > 0 ? `dari total ${fmt(w.G)}` : ''; $('shTot').classList.toggle('hide', !(w.G > 0));
  $('shStamp').classList.toggle('hide', !r.paid);
  $('shCatBox').classList.toggle('hide', ADJ.test(r.desc));
  catChips($('shCats'), catOf(r.desc)[0], pickCatSheet);
  $('shAct').classList.toggle('hide', !!r.paid);
  const del = $('shDel'); del.innerHTML='<span class="ms" aria-hidden="true" style="font-size:20px">delete</span>Hapus'; del.disabled=false;
  const pay = $('shPay'); pay.classList.toggle('hide', !!r.paid); pay.disabled = false; pay.classList.remove('arm');
  pay.innerHTML = `<span class="ms" aria-hidden="true" style="font-size:20px">task_alt</span>${deb === ME ? 'Lunasi' : 'Tandai lunas'}`;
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
  if (lastInfo) { renderRecent(); renderCal(); }
  if (HS.all.length) filterHist();
  if (P.rows.length) renderPay();
  statsStale = true; if (view === 'stats') loadStats(S ? S.ym : '');
}
function closeSheet(){
  const was = !!document.querySelector('.sheet.show');
  $('scrim').classList.remove('show'); ['sheet','shareSheet','addSheet','photoSheet','setSheet','cropSheet','periodSheet','fSheet','bkSheet'].forEach(id => $(id).classList.remove('show'));
  document.body.classList.remove('sheeton'); document.documentElement.classList.remove('nopull');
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
  document.body.classList.add('sheeton'); document.documentElement.classList.add('nopull');
  ovlOpen();
  setTimeout(() => { if (el.classList.contains('show')) el.querySelector('.in').focus({ preventScroll: true }); }, 60);
}
// tarik lembar ke bawah saat isinya sudah di paling atas → lembar ikut turun, lepas cukup jauh/cepat → tertutup
(() => {
  let sh = null, inn = null, y0 = 0, x0 = 0, t0 = 0, dy = 0, on = false, dead = false;
  document.addEventListener('touchstart', e => {
    const s = e.target.closest && e.target.closest('.sheet.show');
    if (!s || e.touches.length > 1 || e.target.closest('.crop, input[type=range]')) { sh = null; return; }
    sh = s; inn = s.querySelector('.in'); y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); dy = 0; on = false; dead = false;
  }, { passive: true });
  const back = () => { const s = sh; sh = null; on = false; if (s) { s.classList.remove('drag'); s.style.transform = ''; } };
  // hanya di dalam lembar: pendengar non-pasif di seluruh dokumen membuat gulir halaman utama menunggu JS
  document.querySelectorAll('.sheet').forEach(el => el.addEventListener('touchmove', e => {
    if (!sh || dead) return;
    const t = e.touches[0], d = t.clientY - y0, dx = Math.abs(t.clientX - x0);
    if (!on) {
      if (Math.abs(d) < 6 && dx < 6) return;
      // hanya tarikan ke bawah, tegak, dan saat isi lembar (atau gulungan di dalamnya) sudah di paling atas
      let sc = e.target; while (sc && sc !== sh) { if (sc.scrollTop > 0) { dead = true; return; } sc = sc.parentElement; }
      if (d <= 0 || dx > Math.abs(d) || inn.scrollTop > 0) { dead = true; return; }
      on = true; sh.classList.add('drag');
    }
    if (d <= 0) return back();      // jari berbalik naik: isi lembar bergulir biasa
    dy = d; sh.style.transform = `translateY(${dy}px)`;
    if (e.cancelable) e.preventDefault();
  }, { passive: false }));
  document.addEventListener('touchcancel', () => { if (on) back(); else sh = null; });
  document.addEventListener('touchend', () => {
    if (!sh || !on) { sh = null; return; }
    const s = sh, fast = dy / Math.max(1, Date.now() - t0) > 0.6;
    sh = null; s.classList.remove('drag');
    if (dy > Math.min(140, s.offsetHeight * 0.3) || (fast && dy > 40)) { s.style.transform = 'translateY(105%)'; closeSheet(); setTimeout(() => { s.style.transform = ''; }, 300); }
    else s.style.transform = '';
  });
})();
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
