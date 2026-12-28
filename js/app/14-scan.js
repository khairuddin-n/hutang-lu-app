// ---------- Scan struk ----------
function shrink(file){
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 1000 / img.width, 3200 / img.height);   // cukup tajam untuk teks struk, upload lebih ringan
      const c = document.createElement('canvas');
      c.width = Math.round(img.width*s); c.height = Math.round(img.height*s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src); res({ mime:'image/jpeg', data: c.toDataURL('image/jpeg', 0.8).split(',')[1] });
    };
    img.onerror = () => rej(new Error('Gambar tidak bisa dibuka'));
    img.src = URL.createObjectURL(file);
  });
}
// status scan: selama dibaca = foto struknya dengan garis pemindai; sesudahnya satu baris (ikon, judul tebal, keterangan)
let scanThumb = '';
function scanState(kind, title, sub){
  const el = $('scanStat');
  if (!kind) { el.classList.add('hide'); el.innerHTML = ''; return; }
  el.className = 'scanst ' + kind;
  if (kind === 'wait') { el.innerHTML = `<div class="rcb">${scanThumb ? `<img src="${scanThumb}" alt="">` : RCD}<i class="scanln"></i></div><b>${esc(title)}</b><span id="scS">${sub}</span>`; return; }
  const ic = `<span class="ms" aria-hidden="true">${kind === 'ok' ? 'check_circle' : 'error'}</span>`;
  el.innerHTML = `${ic}<div><b>${esc(title)}</b>${sub ? ' · <span id="scS">' + sub + '</span>' : '<span id="scS"></span>'}</div>`;
}
const scanReset = () => { scanThumb = ''; scanState('', '', ''); };
function flashFields(ids){
  ids.forEach(id => { const el = $(id) && ($(id).closest('.inp') || $(id)); if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); });
}
function scanInfo(icon, html){
  $('scanInfo').innerHTML = `<span class="ms" aria-hidden="true">${icon}</span><div>${html}</div>`;
  $('scanInfo').classList.remove('hide');
}
// Kamera di dalam app: jepret langsung, atau ketuk ikon galeri.
// Izin belum diberikan → layar kita dulu (kotak izin dari browser baru muncul setelah "Izinkan"); diblokir → cara membukanya.
// Browser tidak mendukung / tidak ada kamera → kamera bawaan HP (input capture).
let camStream = null, camOn = false, camSkipPop = false;
const camPerm = async () => { try { return (await navigator.permissions.query({ name: 'camera' })).state; } catch (e) { return store.get('hl_cam') === '1' ? 'granted' : 'prompt'; } };
function camAsk(blocked){
  const app = matchMedia('(display-mode: standalone)').matches, ios = /iPhone|iPad/.test(navigator.userAgent);
  $('camArt').innerHTML = `${ROSE}<div class="rcb">${RCD}<i class="scanln"></i></div>`;
  $('camAskT').textContent = blocked ? 'Kamera diblokir' : 'Scan struk';
  $('camAskP').textContent = !blocked ? 'Kamera hanya dipakai saat kamu memotret struk.' : ios ? 'Buka Pengaturan iPhone, cari Kamera di bagian browser, lalu izinkan.'
    : app ? 'Buka Chrome → Setelan → Setelan situs → Kamera, lalu izinkan situs ini.' : 'Ketuk ikon di sebelah alamat situs, lalu izinkan Kamera.';
  const gal = '<span class="ms" aria-hidden="true">photo_library</span>Pilih dari galeri';
  $('camYes').innerHTML = blocked ? gal : '<span class="ms" aria-hidden="true">photo_camera</span>Izinkan kamera';
  $('camNo').innerHTML = blocked ? '<span class="ms" aria-hidden="true">refresh</span>Coba lagi' : gal;
  $('camYes').onclick = blocked ? camGallery : camStart; $('camNo').onclick = blocked ? camStart : camGallery;
  $('camAsk').classList.remove('hide'); $('camYes').focus({ preventScroll: true });
}
async function camOpen(){
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return $('scanCam').click();
  const st = await camPerm(); if (camOn) return;
  if (!$('camShot').firstChild) $('camShot').innerHTML = coinSvg('photo_camera');
  $('cam').classList.remove('hide'); $('camAsk').classList.add('hide'); camOn = true;
  try { history.pushState({ cam: 1 }, ''); } catch (e) {}
  if (st === 'granted') camStart(); else camAsk(st === 'denied');
}
async function camStart(){
  let s = null;
  try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); }
  catch (e) {
    if (!camOn) return;
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) return camAsk(await camPerm() !== 'prompt');      // kotak izinnya cuma ditutup: boleh dicoba lagi
    camClose(); return $('scanCam').click();
  }
  if (!camOn) return s.getTracks().forEach(t => t.stop());      // layarnya keburu ditutup
  store.set('hl_cam', '1'); camStream = s; $('camV').srcObject = s;
  $('camAsk').classList.add('hide'); play($('camFr'), 'in', 600); $('camShot').focus({ preventScroll: true });
}
// layar scan tetap terbuka di belakang galeri: batal memilih = kembali ke sini
function camGallery(){ $('scanFile').click(); }
// sistem bisa mematikan atau menjeda kamera selama galeri / aplikasi lain terbuka
function camWake(){
  if (!camOn || !camStream || document.hidden) return;
  if (camStream.getTracks().some(t => t.readyState === 'ended')) { camStream = null; camStart(); } else $('camV').play().catch(() => {});
}
document.addEventListener('visibilitychange', camWake); $('scanFile').addEventListener('cancel', camWake);
function camClose(fromBack){
  if (!camOn) return;
  camOn = false; $('cam').classList.add('hide');
  if (camStream) camStream.getTracks().forEach(t => t.stop());
  camStream = null; $('camV').srcObject = null;
  if (!fromBack) { camSkipPop = true; history.back(); }
}
// dipanggil dari penangan back utama (harus lebih dulu, supaya form tidak ikut tertutup)
function camPop(){
  if (camSkipPop) { camSkipPop = false; return true; }
  if (camOn) { camClose(true); return true; }
  return false;
}
$('camX').onclick = () => camClose();
$('camGal').onclick = camGallery;
$('camShot').onclick = () => {
  const v = $('camV'); if (!v.videoWidth) return; play($('camFl'), 'in', 320);
  const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  c.toBlob(b => { camClose(); if (b) scanFrom(b); }, 'image/jpeg', 0.92);
};
$('cam').addEventListener('keydown', e => { if (e.key === 'Escape') camClose(); });
$('scanBtn').onclick = camOpen;
$('scanCam').onchange = $('scanFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) { camClose(); scanFrom(f); } };
// f = gambar (Blob/File), atau { text } dari teks yang dibagikan aplikasi lain
async function scanFrom(f){
  if (view !== 'form') openNew('direct', true);
  scanThumb = f instanceof Blob ? URL.createObjectURL(f) : '';
  scanState('wait', 'Membaca struk…', 'biasanya 5 detik');
  $('vForm').classList.add('reading'); window.scrollTo(0, 0);
  $('scanBtn').disabled = true;
  const token = (window._scanTok = (window._scanTok || 0) + 1), t0 = Date.now();
  const timer = setInterval(() => {
    const sec = Math.round((Date.now() - t0) / 1000);
    if (sec < 30 && $('scS')) $('scS').textContent = `${sec} dtk`;
    if (sec === 30) { scanState('wait', 'Masih membaca…', 'Gemini lambat. <button class="linkbtn" id="scanCancel">Batalkan</button>');
      $('scanCancel').onclick = () => { window._scanTok++; done(); scanState('err', 'Scan dibatalkan', 'isi manual saja'); }; }
  }, 1000);
  const done = () => { clearInterval(timer); $('vForm').classList.remove('reading'); $('scanBtn').disabled = false; };
  let img;
  if (f instanceof Blob) { try { img = await shrink(f); } catch (err) { done(); return snack(err.message); } }
  else img = { text: String(f.text || '').slice(0, 6000) };
  API.run
    .withSuccessHandler(r => {
      if (token !== window._scanTok) return;   // sudah dibatalkan
      done();
      if (!r || !r.ok){ scanState('err', 'Scan gagal', esc((r && r.error) || 'struk tidak terbaca, coba foto lebih dekat & terang')); return; }
      state.items = r.items.map(x => ({ name: x.name, price: fmtN(x.price), owner: 'Berdua' }));
      $('fee').value = r.fee ? fmtN(r.fee) : '';
      $('amount').value = fmtN(r.total);
      const filled = ['fee', 'amount'];
      if (!$('desc').value.trim() && r.merchant){ $('desc').value = r.merchant; filled.push('desc'); }
      if (r.date && !state.edit){ $('date').value = r.date; filled.push('date'); }
      setSeg('mode','mode','split'); renderMode(); renderItems();
      play(document.querySelector('#vForm .slip'), 'feedin', 1500); window.scrollTo(0, 0);
      flashFields(filled.concat(['items']));
      scanState('ok', 'Terisi dari struk', `${esc(r.merchant || 'struk')} · ${r.items.length} item · ${Math.round((Date.now() - t0) / 1000)} dtk`);
      const sum = r.items.reduce((a,b)=>a+b.price,0);
      // hanya tampilkan catatan kalau ada yang perlu dicek
      const notes = (r.via==='ocr' ? ['Dibaca lewat OCR cadangan, <b>cek lagi angkanya</b>.'] : [])
        .concat(Math.abs(sum + r.fee - r.total) > r.total*0.25 ? ['Total jauh beda dari jumlah item, cek diskon/ongkir.'] : []);
      if (notes.length) scanInfo('warning', notes.join('<br>')); else $('scanInfo').classList.add('hide');
    })
    .withFailureHandler(err => { if (token !== window._scanTok) return; done(); scanState('err', 'Scan gagal', esc(err.message)); })
    .scanReceipt(img);
}
