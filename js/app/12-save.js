// ---------- Simpan ----------
let saving = false;
function save(){
  if (saving) return;
  const desc = $('desc').value.trim();
  if (!desc) { $('desc').focus(); return snack('Keterangan belum diisi'); }
  const payload = { date: $('date').value, desc, by: state.by, mode: state.mode };
  if (state.edit) { payload.editRow = state.edit.row; payload.editKey = state.edit.key; }
  else payload.cid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  if (state.cat) payload.cat = state.cat;
  if (state.mode==='direct'){
    const a = num($('amount').value);
    if (!(a>0)) { $('amount').focus(); return snack('Jumlah belum diisi'); }
    payload.amount = a;
  } else {
    const c = calc();
    if (!c || !c.ok) return snack('Lengkapi item dan total bayar');
    Object.assign(payload, { dimbo:c.D, delpus:c.E, fee:c.F, total:c.G });
  }
  const prev = state.edit && state.edit.prev;
  const offline = () => { store.set('by', state.by); resetForm(); setView(lastTab); queueEntry(payload); toss(); };
  if (!payload.editRow && (!navigator.onLine || !HLG.token())) return offline();
  const btn=$('save'); saving=true; btn.disabled=true; btn.innerHTML='<span class="spin"></span>';
  const done = ()=>{ saving=false; btn.disabled=false; btn.textContent='Simpan'; };
  API.run
    .withSuccessHandler(res=>{
      done();
      if (!res.edited) store.set('by', state.by);
      resetForm();
      const isNew = !res.edited && !res.dup; if (isNew) state.newRow = res.row;
      renderInfo(res.info);
      setView(lastTab); if (isNew) toss();
      if (res.edited) snack(`Diperbarui: ${desc}`, 'Batalkan', () => API.run
        .withSuccessHandler(x => { renderInfo(x.info); snack('Perubahan dibatalkan'); }).withFailureHandler(failSnack)
        .addEntry(Object.assign({}, prev, { editRow: res.row, editKey: res.key })));
      else if (res.dup) snack(`Sudah tercatat: ${desc}`);
      else setTimeout(snack, CALM.matches ? 0 : 500, `Tersimpan: ${desc}`, 'Batalkan', () => API.run
        .withSuccessHandler(x => { renderInfo(x.info); snack(`Dibatalkan: ${desc}`); }).withFailureHandler(failSnack)
        .deleteEntry(res.row, res.key));
    })
    .withFailureHandler(err=>{ done(); if (!payload.editRow && isOffline(err)) return offline(); snack(errMsg(err)); })
    .addEntry(payload);
}
