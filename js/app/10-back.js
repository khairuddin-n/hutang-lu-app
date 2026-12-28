// ---------- Tombol back HP ----------
// Setiap lapisan (form, lembar, Wrapped, keypad) punya satu entri riwayat sendiri, dibuat saat pengguna membukanya.
// Back menutup lapisan paling atas TANPA menambah entri baru: Chrome menandai entri yang dibuat tanpa ketukan pengguna
// (mis. pushState di dalam popstate) sebagai boleh dilewati, sehingga back berikutnya bisa langsung menutup app.
let depth = 0, skipPop = 0, syncT = 0;
const anyOverlay = () => view === 'form' || !!document.querySelector('.sheet.show') || !$('wr').classList.contains('hide');
// tab selain Beranda juga satu lapisan: back dari Riwayat/Statistik/Lunasi kembali ke Beranda dulu
// halaman kedua di dalam lembar (opsi sheet, scan struk): back kembali ke halaman pertamanya
const subOpen = () => document.querySelector('.sheet.show .sht2:not(.hide)');
const layerCount = () => (lastTab !== 'home' ? 1 : 0) + (view === 'form' ? 1 : 0) + (document.querySelector('.sheet.show') ? 1 : 0) + (subOpen() ? /stCrop|stNick/.test(subOpen().id) ? 2 : 1 : 0) + (!$('wr').classList.contains('hide') ? 1 : 0) + (kpEl ? 1 : 0);
function ovlSync(){
  clearTimeout(syncT); if (store.off) return;
  const n = layerCount();
  while (depth < n) { depth++; try { history.pushState({ hl: depth }, ''); } catch (e) {} }
  if (depth > n) { const k = depth - n; depth = n; skipPop++; history.go(-k); }
}
function ovlOpen(){ ovlSync(); }                                              // buka: langsung, masih dalam ketukan pengguna
function ovlCheck(){ clearTimeout(syncT); syncT = setTimeout(ovlSync, 80); }   // tutup: tunggu sebentar, mungkin langsung dibuka lapisan lain
window.addEventListener('popstate', () => {
  if (camPop()) return;   // back milik kamera scan, bukan lapisan form
  if (skipPop) { skipPop--; return; }
  if (!depth) return;
  depth--;
  if (kpEl) { const el = kpEl; evalField(el); el.blur(); kpHide(); return; }   // back pertama: turunkan keypad saja
  const sub = subOpen(); if (sub) return sub.id === 'bkDet' ? bkView(false) : stBack();
  if (document.querySelector('.sheet.show')) closeSheet();
  else if (!$('wr').classList.contains('hide')) closeWrapped();
  else if (view === 'form') closeFormKeep();
  else if (view !== 'home') setView('home');
});

function startEdit(r){
  closeSheet();
  const w = r.raw;
  resetForm();
  state.edit = { row: r.row, key: r.key, prev: rawPayload(w) };
  $('formTitle').textContent = 'Edit transaksi';
  $('editText').textContent = `${r.desc} · ${r.date}`;
  $('editinfo').classList.remove('hide');
  $('date').value = w.date || todayIso();
  $('desc').value = w.desc;
  setSeg('by','by', w.by==='A' ? 'A' : 'B');
  if (w.G > 0){
    state.items = [];
    if (w.D>0) state.items.push({ owner:'A', price:fmtN(w.D), name:'' });
    if (w.E>0) state.items.push({ owner:'B', price:fmtN(w.E), name:'' });
    if (!state.items.length) state.items.push({ owner:'Berdua', price:fmtN(w.G), name:'' });
    $('fee').value = w.F ? fmtN(w.F) : '';
    $('amount').value = fmtN(w.G);
    setSeg('mode','mode','split');
    renderMode(); renderItems();
  } else {
    $('amount').value = fmtN(w.by==='B' ? w.H : w.I);
    setSeg('mode','mode','direct');
    renderMode();
  }
  setView('form');
  state.editSrc = r; state.editInit = JSON.stringify(formVals());
}
// isian form saat ini (untuk mengembalikan edit yang tertutup lewat back)
const formVals = () => ({ mode: state.mode, by: state.by, cat: state.cat || null, desc: $('desc').value, amount: $('amount').value,
  fee: $('fee').value, date: $('date').value, items: JSON.parse(JSON.stringify(state.items || [])) });
function applyVals(v){
  $('desc').value = v.desc; $('amount').value = v.amount; $('fee').value = v.fee; $('date').value = v.date;
  setSeg('by', 'by', v.by); state.cat = v.cat; setSeg('mode', 'mode', v.mode); state.items = v.items;
  renderMode(); if (v.mode === 'split') renderItems(); renderCatPick();
}

// isi baris sheet → data untuk addEntry (dipakai untuk membatalkan edit/hapus)
function rawPayload(w){
  const p = { date: w.date, desc: w.desc, by: w.by, mode: w.G > 0 ? 'split' : 'direct' };
  if (w.G > 0) Object.assign(p, { dimbo: w.D, delpus: w.E, fee: w.F, total: w.G });
  else p.amount = w.by === 'B' ? w.H : w.I;
  return p;
}
const failSnack = e => snack(errMsg(e));

function doDelete(){
  const del = $('shDel'), r = sheetRow;
  del.disabled = true; del.innerHTML = '<span class="spin"></span>';
  API.run
    .withSuccessHandler(res=>{
      closeSheet();
      if (state.edit && state.edit.row > r.row) state.edit.row -= 1;
      const list = view === 'hist' ? HS.list : state.recent, el = document.querySelector(`#${view === 'hist' ? 'histList' : 'recentList'} .tx[data-i="${list.indexOf(r)}"]`);
      if (el && el.offsetParent && !CALM.matches) { el.classList.add('torn'); setTimeout(() => renderInfo(res.info), 430); } else renderInfo(res.info);
      snack(`Dihapus: ${r.desc}`, 'Batalkan', () => API.run
        .withSuccessHandler(x => { renderInfo(x.info); snack(`Dikembalikan: ${r.desc}`); }).withFailureHandler(failSnack)
        .restoreEntry(Object.assign(rawPayload(r.raw), { row: r.row })));
    })
    .withFailureHandler(err=>{ del.disabled=false; del.innerHTML='<span class="ms" aria-hidden="true" style="font-size:20px">delete</span>Hapus'; snack(errMsg(err)); })
    .deleteEntry(r.row, r.key);
}

// Lunasi satu transaksi ini saja (tanpa urutan terlama dulu)
function settleOne(){
  const r = sheetRow, w = r.raw, owed = r.by === 'B' ? w.H : w.I, payer = other(r.by), btn = $('shPay');
  if (!btn.classList.contains('arm')){ btn.classList.add('arm'); btn.innerHTML = `Yakin? ${av(payer, 22)}<span class="ms" aria-hidden="true" style="font-size:18px">arrow_forward</span>${av(r.by, 22)} ${fmt(owed)}`; return; }
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  API.run
    .withSuccessHandler(res => {
      closeSheet(); renderInfo(res.info); setPay(res.settle, true);
      const id = res.settle.log[0] && res.settle.log[0].row;
      snack(`Lunas: ${r.desc}`, 'Batalkan', () => API.run
        .withSuccessHandler(x => { renderInfo(x.info); setPay(x.settle, true); snack('Pelunasan dibatalkan'); }).withFailureHandler(failSnack)
        .undoSettle(id));
    })
    .withFailureHandler(e => { openSheet(r); snack(errMsg(e)); })
    .settle({ payer, amount: owed, rows: [{ row: r.row, key: r.key }], cover: owed });
}
