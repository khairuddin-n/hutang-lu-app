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
window.addEventListener('online', () => flushQueue());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flushQueue(); });
