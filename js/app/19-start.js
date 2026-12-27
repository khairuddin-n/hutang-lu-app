// ---------- Mulai ----------
$('date').value = todayIso();
$('scrim').onclick = closeSheet;
$('shEdit').onclick = () => startEdit(sheetRow);
$('shDel').onclick = doDelete;
$('shPay').onclick = settleOne;
$('desc').addEventListener('input', () => { if (!state.cat) renderCatPick(); });
segInit('mode','mode', renderMode);
segInit('by','by', () => { renderDirect(); calc(); });
$('amount').oninput = () => { if (state.mode === 'split') calc(); else renderDirect(); };
$('fee').oninput = calc;
$('addItem').onclick = () => addItem();
$('save').addEventListener('pointerdown', e => { if (kpEl) e.preventDefault(); });
$('save').onclick = () => { if (kpEl) { evalField(kpEl); kpEl.blur(); } save(); };
renderMode();
renderCatPick();
if (Q.length) renderRecent();
// balik ke app: muat ulang kalau tampilan dari salinan, atau data terakhir dimuat > 30 dtk lalu (pasangan mungkin sudah mencatat)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ME && HLG.token() && (INFO_AT || Date.now() - LOADED_AT > 30000)) loadInfo(); });
// Petunjuk kecil (ikon !): tap untuk lihat, tap di mana saja untuk tutup
const tipBox = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tipBox', role: 'tooltip' }));
let tipOn = null;
const hideTip = () => { tipBox.classList.remove('show'); if (tipOn) tipOn.classList.remove('on'); tipOn = null; };
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('.tip');
  if (!t || t === tipOn) return hideTip();
  e.preventDefault(); e.stopPropagation(); hideTip();
  tipOn = t; t.classList.add('on'); tipBox.textContent = t.dataset.tip;
  const r = t.getBoundingClientRect(), w = Math.min(260, innerWidth - 32);
  tipBox.style.maxWidth = w + 'px';
  tipBox.style.left = Math.max(16, Math.min(r.left + r.width / 2 - w / 2, innerWidth - 16 - w)) + 'px';
  tipBox.style.top = (r.bottom + 6) + 'px';
  requestAnimationFrame(() => tipBox.classList.add('show'));
}, true);
addEventListener('scroll', hideTip, { passive: true });

// Shortcut ikon app (tekan lama ikon): ?a=direct (Catat) | scan | pay; ?a=split tetap diterima untuk ikon lama
const SC = new URLSearchParams(location.search).get('a');
if (SC) history.replaceState(null, '', location.pathname + location.hash);
// Dibagikan dari app lain (menu Share Android → Hutang Lu): service worker menyimpan isinya di cache 'hl-share'
async function runShare(){
  let file = null, meta = {};
  try {
    const c = await caches.open('hl-share');
    const m = await c.match('./shared-meta'); if (m) meta = await m.json();
    const r = await c.match('./shared-file'); if (r) file = await r.blob();
    await c.delete('./shared-meta'); await c.delete('./shared-file');
  } catch (e) {}
  resetForm(); setSeg('mode','mode','direct'); renderMode(); setView('form');
  if (!HL.canScan()) return snack('Isi kunci Gemini di Pengaturan untuk scan struk');
  const text = String(meta.text || '').trim();
  if (file && file.size) return scanFrom(file);
  if (!text) return snack('Tidak ada gambar atau teks yang diterima');
  // teks tanpa angka harga (biasanya cuma link "lihat pesananmu di …") tidak bisa dibaca
  const words = text.split(/\s+/), plain = words.filter(w => !/^https?:\/\//i.test(w)).join(' ');
  if (!/\d[\d.,]{2,}/.test(plain))
    return scanState('err', words.some(w => /^https?:\/\//i.test(w)) ? 'Yang dibagikan cuma link' : 'Tidak ada rincian harga', 'screenshot rincian pesanannya, lalu bagikan gambarnya');
  scanFrom({ text });
}
function runShortcut(k){
  if (k === 'share') return runShare();
  if (k === 'pay') return setView('pay');
  if (!/^(direct|split|scan)$/.test(k)) return;
  resetForm(); setSeg('mode','mode', k === 'split' ? 'split' : 'direct'); renderMode(); setView('form');
  if (k === 'scan' && !HL.canScan()) return snack('Isi kunci Gemini di Pengaturan untuk scan struk');
  if (k === 'scan') camOpen();   // kamera di dalam app; kalau izin kamera belum ada, Android menanyakannya dulu
}
