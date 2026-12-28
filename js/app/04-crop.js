// ---------- Crop foto: geser & zoom di dalam lingkaran ----------
const CR = { V: 280 }, PT = new Map();
function openCrop(file){
  const img = $('cropImg');
  img.onload = () => {
    CR.w = img.naturalWidth; CR.h = img.naturalHeight; CR.min = CR.V / Math.min(CR.w, CR.h);
    CR.z = 1; CR.s = CR.min; CR.x = (CR.V - CR.w * CR.s) / 2; CR.y = (CR.V - CR.h * CR.s) / 2;
    $('cropZoom').value = 1; paintCrop();
  };
  img.onerror = () => snack('Gambar tidak bisa dibuka');
  img.src = URL.createObjectURL(file);
  stSub('stCrop');
}
function paintCrop(){
  CR.x = Math.min(0, Math.max(CR.V - CR.w * CR.s, CR.x));
  CR.y = Math.min(0, Math.max(CR.V - CR.h * CR.s, CR.y));
  const img = $('cropImg');
  img.style.width = CR.w * CR.s + 'px'; img.style.height = CR.h * CR.s + 'px';
  img.style.transform = `translate(${CR.x}px, ${CR.y}px)`;
}
function zoomTo(z, cx = CR.V / 2, cy = CR.V / 2){
  z = Math.max(1, Math.min(4, z));
  const ns = CR.min * z;
  CR.x = cx - (cx - CR.x) * ns / CR.s; CR.y = cy - (cy - CR.y) * ns / CR.s;
  CR.s = ns; CR.z = z; $('cropZoom').value = z; paintCrop();
}
$('cropZoom').oninput = e => zoomTo(+e.target.value);
const cb = $('cropBox');
cb.onpointerdown = e => { cb.setPointerCapture(e.pointerId); PT.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
cb.onpointermove = e => {
  if (!PT.has(e.pointerId) || !CR.w) return;
  const prev = PT.get(e.pointerId);
  if (PT.size === 1){ CR.x += e.clientX - prev.x; CR.y += e.clientY - prev.y; PT.set(e.pointerId, { x: e.clientX, y: e.clientY }); paintCrop(); return; }
  const [a, b] = [...PT.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y);
  PT.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const [c, d] = [...PT.values()], d1 = Math.hypot(c.x - d.x, c.y - d.y), r = cb.getBoundingClientRect();
  if (d0 > 0) zoomTo(CR.z * d1 / d0, (c.x + d.x) / 2 - r.left, (c.y + d.y) / 2 - r.top);
};
cb.onpointerup = cb.onpointercancel = e => PT.delete(e.pointerId);
cb.onwheel = e => { e.preventDefault(); const r = cb.getBoundingClientRect(); zoomTo(CR.z * (e.deltaY < 0 ? 1.1 : .9), e.clientX - r.left, e.clientY - r.top); };
$('cropCancel').onclick = () => stBack();
$('cropOk').onclick = () => {
  if (!CR.w) return;
  const S = 144, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage($('cropImg'), -CR.x / CR.s, -CR.y / CR.s, CR.V / CR.s, CR.V / CR.s, 0, 0, S, S);
  let q = .85, u; do { u = c.toDataURL('image/jpeg', q); q -= .08; } while (u.length > 11500 && q > .2);
  savePhoto(u, $('cropOk'));
};
$('phDel').onclick = () => {
  const d = $('phDel'), t = d.querySelector('.m'); if (!d.classList.contains('arm')) { d.classList.add('arm'); t.textContent = 'Yakin hapus?'; return; }
  d.classList.remove('arm'); t.textContent = 'Hapus foto'; savePhoto('', d);
};

function paintEye(){
  $('eyeBtn').innerHTML = `<span class="ms" aria-hidden="true">${HIDE ? 'visibility_off' : 'visibility'}</span>`;
  $('eyeBtn').setAttribute('aria-label', HIDE ? 'Tampilkan nominal' : 'Sembunyikan nominal');
}
$('eyeBtn').onclick = () => {
  HIDE = !HIDE; try { localStorage.setItem('hl_hide', HIDE ? '1' : '0'); } catch (e) {}
  paintEye();
  if (lastInfo) renderInfo(lastInfo);              // gambar ulang semua yang sudah tampil
  if (S) renderStats(S);
  if (HS.all.length) filterHist();
  if (P.rows.length || P.log.length) renderPay();
  snack(HIDE ? 'Nominal disembunyikan' : 'Nominal ditampilkan');
};
paintEye();
function applyMe(){
  paintBook();
  document.querySelectorAll('#by button').forEach(b => {
    const t = b.lastChild; t.textContent = nm(b.dataset.v) + ' bayar';
  });
  initHF();
  if (!state.edit) setSeg('by', 'by', defBy());
}
// yang bayar awal di form: me / other / last (pengaturan)
const defBy = () => ME;      // yang bayar awal di form = yang membuka app
