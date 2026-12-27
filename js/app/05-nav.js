// ---------- Navigasi ----------
// Tab: home / hist / stats / pay. Form tampil penuh tanpa nav.
let view = 'home', lastTab = 'home';
let S = null, statsStale = true, histStale = true, payStale = true;
const VIEWS = { home:'vHome', hist:'vHist', stats:'vStats', pay:'vPay', form:'vForm' };
function setView(v){
  view = v;
  if (v !== 'form') lastTab = v;
  Object.keys(VIEWS).forEach(k => $(VIEWS[k]).classList.toggle('hide', k !== v));
  const el = $(VIEWS[v]), cls = v === 'form' ? 'form-in' : 'view-in';
  el.classList.remove('view-in', 'form-in'); void el.offsetWidth; el.classList.add(cls);
  $('nav').classList.toggle('hide', v === 'form');
  document.querySelectorAll('#nav button[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  window.scrollTo(0,0);
  if (v === 'form') ovlOpen(); else ovlCheck();
  if (v === 'stats' && (statsStale || !S)) loadStats(S ? S.ym : '');
  if (v === 'hist' && histStale) loadHist();
  if (v === 'pay') payStale ? loadPay() : renderPay();
}
document.querySelectorAll('#nav button[data-v]').forEach(b => b.onclick = () => setView(b.dataset.v));
function closeForm(){ resetForm(); setView(lastTab); }
// ditutup lewat back: isian tidak dibuang, disimpan sebagai draf dan bisa dilanjutkan
function closeFormKeep(){
  if (state.edit) {                      // edit tertutup lewat back: perubahan bisa dikembalikan
    const cur = formVals(), src = state.editSrc, changed = JSON.stringify(cur) !== state.editInit;
    closeForm();
    if (changed && src) snack('Perubahan dibuang', 'Kembalikan', () => { startEdit(src); applyVals(cur); });
    return;
  }
  saveDraft(); let d = null; try { d = localStorage.getItem('hl_draft'); } catch (e) {}
  closeForm();
  if (!d) return;
  try { localStorage.setItem('hl_draft', d); } catch (e) {}
  snack('Draf disimpan', 'Lanjutkan', () => restoreDraft());
}
// rincian per item: kolom besar jadi "Total di struk"; tutup = kembali ke nominal saja
$('itemsOpen').onclick = () => {
  setSeg('mode', 'mode', 'split'); renderMode();
};
$('itemsClose').onclick = () => {
  state.items = []; $('fee').value = ''; $('scanInfo').classList.add('hide');
  setSeg('mode', 'mode', 'direct'); renderMode();
};
$('closeForm').onclick = closeForm;
// buka form baru; keyboard baru muncul saat pengguna mengetuk kolom (tidak ada fokus otomatis)
function openNew(k, quiet){
  resetForm(); setSeg('mode','mode', k); renderMode(); setView('form');
}

// Tombol tengah: tap = Catat · tahan = pilih Catat / Rincian per item / Scan struk
let fabLP = null, fabHeld = false;
$('addBtn').onclick = () => { if (!restoreDraft()) openNew('direct'); };
document.querySelectorAll('#addSheet [data-add]').forEach(b => b.onclick = () => {
  const k = b.dataset.add;
  closeSheet();
  if (k === 'scan'){ openNew('direct', true); camOpen(); return; }
  openNew(k);
});

let scanFromAdd = false;
