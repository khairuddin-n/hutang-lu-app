// ---------- Antrean offline ----------
// Transaksi baru yang gagal terkirim karena tidak ada sinyal disimpan di HP, lalu dikirim otomatis.
// Setiap transaksi punya cid supaya server tidak mencatat dobel kalau terkirim dua kali.
let Q = []; try { Q = JSON.parse(store.get('hl_queue') || '[]') || []; } catch (e) {}
const saveQ = () => { store.set('hl_queue', JSON.stringify(Q)); paintQueue(); };
const isAuth = e => !!(e && e.code === 'auth');
const isOffline = e => isAuth(e) || !navigator.onLine || /koneksi internet|failed to fetch|networkerror|load failed/i.test(String(e && e.message || e));
function queueEntry(payload){
  Q.push({ payload, t: Date.now() }); saveQ(); renderRecent();
  snack(HLG.token() ? 'Tidak ada sinyal. Tersimpan di HP, dikirim otomatis saat online.' : connecting ? 'Tersimpan. Menyambungkan ke Google, lalu langsung dikirim.' : 'Tersimpan di HP. Dikirim setelah tersambung ke Google.');
}
let flushing = false;
function flushQueue(manual){
  if (flushing || !Q.length) return;
  if (!HLG.token()){ if (manual) connectGoogle(() => flushQueue(true)); return; }
  if (!navigator.onLine){ if (manual) snack('Masih offline'); return; }
  const item = manual ? Q[0] : Q.find(x => !x.err);
  if (!item) return;
  if (manual) Q.forEach(x => delete x.err);
  flushing = true;
  API.run
    .withSuccessHandler(res => {
      flushing = false; Q.splice(Q.indexOf(item), 1); saveQ(); renderInfo(res.info);
      if (Q.some(x => !x.err)) flushQueue(); else if (!Q.length) snack('Catatan offline sudah terkirim');
    })
    .withFailureHandler(e => {
      flushing = false;
      if (isOffline(e)) { if (manual) snack('Masih offline'); return; }
      // ditolak server: jangan dibuang diam-diam. Tandai, lanjut ke yang lain; bisa dihapus atau dikirim ulang.
      item.err = String(e && e.message || e); saveQ(); renderRecent();
      snack(`Gagal kirim: ${item.payload.desc}`, 'Hapus', () => dropQ(item));
      if (Q.some(x => !x.err)) flushQueue();
    })
    .addEntry(item.payload);
}
function dropQ(item){ const i = Q.indexOf(item); if (i >= 0) { Q.splice(i, 1); saveQ(); renderRecent(); } }
// catatan offline milik sheet lain (tersimpan di hl_bk_<sid>) ikut dikirim tanpa harus pindah sheet
let othersFlushing = false;
async function flushOthers(){
  if (othersFlushing || RELAY || !HLG.token() || !navigator.onLine) return;
  const cur = store.get('hl_sid'), list = bkList().filter(x => x !== cur);
  othersFlushing = true; let sent = 0;
  try {
    for (const sid of list) {
      let o = bkJSON('hl_bk_' + sid, null); if (!o) continue;
      let q = []; try { q = JSON.parse(o.hl_queue || '[]') || []; } catch (e) {}
      for (const item of q.filter(x => !x.err)) {
        let res = null, err = null;
        try { res = await HL.callOn(sid, o.me || '', 'addEntry', [item.payload]); } catch (e) { err = e; }
        if (err && isOffline(err)) return;
        o = bkJSON('hl_bk_' + sid, null); if (!o) break;          // baca ulang: bisa berubah selama menunggu
        let q2 = []; try { q2 = JSON.parse(o.hl_queue || '[]') || []; } catch (e) {}
        const i = q2.findIndex(x => x.payload && item.payload && x.payload.cid === item.payload.cid);
        if (err) { if (i >= 0) q2[i].err = String(err && err.message || err); }
        else { if (i >= 0) q2.splice(i, 1); sent++; if (res && res.info) o.hl_info = JSON.stringify({ t: Date.now(), info: res.info }); }
        o.hl_queue = JSON.stringify(q2); store.set('hl_bk_' + sid, JSON.stringify(o));
      }
    }
  } finally { othersFlushing = false; if (sent) snack(`${sent} catatan offline di sheet lain terkirim`); }
}
window.addEventListener('online', () => flushOthers());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flushOthers(); });
window.addEventListener('online', () => flushQueue());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flushQueue(); });
