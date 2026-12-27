// ---------- Wrapped: rekap setahun bergaya story ----------
const wrYear = () => { const d = new Date(); return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); };
const WR = { i: 0, slides: [], D: null, faces: {} };
const DAYS = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
(function(){   // banner di beranda: Desember – Januari
  const m = new Date().getMonth();
  if (m !== 11 && m !== 0) return;
  $('wrBanner').classList.remove('hide'); $('wrBanTxt').textContent = 'Wrapped ' + wrYear();
})();
$('wrBtn').onclick = () => openWrapped(wrYear());
let tearing = false;
$('wrBanner').onclick = () => {      // tiketnya disobek dulu
  const b = $('wrBanner'); if (tearing) return; if (CALM.matches) return openWrapped(wrYear());
  tearing = true;
  const parts = ['l', 'r'].map(k => { const c = b.cloneNode(true); c.removeAttribute('id'); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
    c.classList.add('wrtear', k); c.style.cssText = `left:${b.offsetLeft}px;top:${b.offsetTop}px;width:${b.offsetWidth}px;height:${b.offsetHeight}px`; b.parentElement.append(c); return c; });
  b.style.visibility = 'hidden';
  setTimeout(() => { openWrapped(wrYear()); parts.forEach(x => x.remove()); b.style.visibility = ''; tearing = false; }, 440);
};

async function openWrapped(y){
  $('wr').classList.remove('hide'); ovlOpen(); WR.i = 0; WR.slides = [];
  const g = $('wrCv').getContext('2d'); g.setTransform(3, 0, 0, 3, 0, 0);
  wrBg(g, 0); wrText(g, 'Menyiapkan…', 180, 330, 16, 400, 'rgba(255,255,255,.8)', 'center'); $('wrBars').innerHTML = '';
  API.run.withSuccessHandler(async D => {
    if (!D || !D.n) { closeWrapped(); return snack(`Belum ada transaksi di ${y}`); }
    WR.D = D;
    const [a, b] = await Promise.all([faceImg('A'), faceImg('B')]); WR.faces = { A: a, B: b };
    try { await Promise.all([document.fonts.load("40px 'Material Symbols Outlined'", 'handshake'), document.fonts.load('700 20px "Plus Jakarta Sans"'), document.fonts.load('400 20px "Plus Jakarta Sans"')]); } catch (e) {}
    WR.slides = wrSlides(D);
    $('wrBars').innerHTML = WR.slides.map(() => '<i></i>').join('');
    wrShow(0);
  }).withFailureHandler(e => { closeWrapped(); failSnack(e); }).getWrapped(y);
}
function closeWrapped(){ $('wr').classList.add('hide'); ovlCheck(); }
function wrShow(i){
  WR.i = Math.max(0, Math.min(WR.slides.length - 1, i));
  wrRender($('wrCv'), WR.i);
  $('wrBars').querySelectorAll('i').forEach((b, k) => b.classList.toggle('on', k <= WR.i));
}
function wrRender(cv, i){ const g = cv.getContext('2d'); g.setTransform(cv.width / 360, 0, 0, cv.width / 360, 0, 0); wrBg(g, i); WR.slides[i](g); }
$('wrCv').onclick = e => {
  if (!WR.slides.length) return;
  const r = e.currentTarget.getBoundingClientRect();
  if (e.clientX - r.left < r.width * .3) wrShow(WR.i - 1);
  else if (WR.i === WR.slides.length - 1) closeWrapped();
  else wrShow(WR.i + 1);
};
$('wrClose').onclick = closeWrapped;
document.addEventListener('keydown', e => {
  if ($('wr').classList.contains('hide')) return;
  if (e.key === 'Escape') closeWrapped(); else if (e.key === 'ArrowRight') wrShow(WR.i + 1); else if (e.key === 'ArrowLeft') wrShow(WR.i - 1);
});
$('wrShare').onclick = () => {
  if (!WR.slides.length) return;
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; wrRender(cv, WR.i);
  cv.toBlob(async bl => {
    const file = new File([bl], `hutang-lu-wrapped-${WR.D.year}-${WR.i + 1}.png`, { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file] }); }
    catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = file.name; a.click();
  }, 'image/png');
};

// gambar dasar: gradasi dari warna aplikasi, bergeser tiap slide
function wrBg(g, i){
  const h = (hex2hsl(accentLight())[0] + i * 26) % 360;
  const gr = g.createLinearGradient(0, 0, 360, 640);
  gr.addColorStop(0, hsl2hex(h, 55, 34)); gr.addColorStop(1, hsl2hex((h + 40) % 360, 60, 13));
  g.fillStyle = gr; g.fillRect(0, 0, 360, 640);
  g.fillStyle = 'rgba(255,255,255,.06)';
  g.beginPath(); g.arc(320, 70, 130, 0, 7); g.fill(); g.beginPath(); g.arc(20, 620, 170, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)'; wrRR(g, 20, 34, 24, 24, 7); g.fill();
  wrText(g, 'handshake', 32, 46, 15, 400, '#fff', 'center', true);
  wrText(g, 'Hutang Lu Wrapped', 52, 46, 13, 500, 'rgba(255,255,255,.9)');
}
function wrRR(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wrText(g, t, x, y, sz, w, col, align, icon){
  g.font = icon ? `${sz}px 'Material Symbols Outlined'` : `${w || 500} ${sz}px Plus Jakarta Sans, system-ui, -apple-system, "Segoe UI", sans-serif`;
  g.fillStyle = col || '#fff'; g.textAlign = align || 'left'; g.textBaseline = icon ? 'middle' : 'alphabetic';
  g.fillText(t, x, y);
}
// teks panjang dipecah per baris; kembalikan y baris terakhir
function wrWrap(g, t, x, y, sz, w, maxW, lh, align, col){
  g.font = `${w || 500} ${sz}px Plus Jakarta Sans, system-ui, sans-serif`;
  const words = String(t).split(' '), lines = [];
  let cur = '';
  words.forEach(wd => { const tt = cur ? cur + ' ' + wd : wd; if (g.measureText(tt).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = tt; });
  if (cur) lines.push(cur);
  lines.slice(0, 3).forEach((l, k) => wrText(g, l, x, y + k * lh, sz, w, col, align));
  return y + (Math.min(lines.length, 3) - 1) * lh;
}
function wrAv(g, p, cx, cy, d){
  g.save(); g.beginPath(); g.arc(cx, cy, d / 2, 0, 7); g.closePath(); g.fillStyle = PCOL[p]; g.fill(); g.clip();
  if (WR.faces[p]) g.drawImage(WR.faces[p], cx - d / 2, cy - d / 2, d, d);
  else { g.fillStyle = '#fff'; g.font = `700 ${Math.round(d * .44)}px Plus Jakarta Sans, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ini(p), cx, cy + 1); }
  g.restore();
  g.beginPath(); g.arc(cx, cy, d / 2, 0, 7); g.lineWidth = Math.max(3, d / 22); g.strokeStyle = PCOL[p]; g.stroke();
  g.beginPath(); g.arc(cx, cy, d / 2 + g.lineWidth / 2 + 1.5, 0, 7); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke();
}
const rpJt = n => n >= 1e6 ? 'Rp' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : fmtR(n);
function wrBars(g, vals, hi, x, y, w, h, labels){
  const mx = Math.max(...vals, 1), bw = w / vals.length;
  vals.forEach((v, k) => {
    const bh = Math.max(3, v / mx * h);
    g.fillStyle = k === hi ? '#fff' : 'rgba(255,255,255,.3)';
    wrRR(g, x + k * bw + bw * .18, y + h - bh, bw * .64, bh, Math.min(4, bw * .3)); g.fill();
    if (labels) wrText(g, labels[k], x + k * bw + bw / 2, y + h + 16, 10.5, k === hi ? 600 : 400, k === hi ? '#fff' : 'rgba(255,255,255,.6)', 'center');
  });
}

function wrSlides(D){
  const S = [], Y = D.year, A = D.by.A, B = D.by.B, W = 360, C = W / 2;
  // 1. pembuka
  S.push(g => {
    wrAv(g, 'A', C - 34, 220, 92); wrAv(g, 'B', C + 34, 220, 92);
    wrText(g, 'Wrapped', C, 340, 46, 700, '#fff', 'center');
    wrText(g, String(Y), C, 436, 96, 800, '#fff', 'center');
    wrText(g, 'Tap untuk mulai', C, 590, 13, 400, 'rgba(255,255,255,.7)', 'center');
  });
  // 2. total
  S.push(g => {
    wrWrap(g, 'Tahun ini kalian saling nalangin', 28, 190, 26, 600, 300, 34);
    wrText(g, rpJt(D.total), 28, 330, 50, 700);
    wrText(g, `${D.n} transaksi`, 28, 380, 20, 500, 'rgba(255,255,255,.9)');
    wrText(g, `di ${D.days} hari berbeda`, 28, 410, 20, 400, 'rgba(255,255,255,.75)');
  });
  // 3. siapa paling sering nalangin
  S.push(g => {
    const win = A.t >= B.t ? 'A' : 'B', w = D.by[win];
    wrText(g, 'Paling sering nalangin', C, 150, 22, 600, '#fff', 'center');
    wrText(g, 'workspace_premium', C, 205, 40, 400, '#FFD54F', 'center', true);
    wrAv(g, win, C, 300, 130);
    wrText(g, NAME(win), C, 410, 32, 700, '#fff', 'center');
    wrText(g, `${w.n} kali · ${rpJt(w.t)}`, C, 442, 17, 400, 'rgba(255,255,255,.85)', 'center');
    const tot = (A.t + B.t) || 1, bx = 40, bw = 280, pa = A.t / tot * bw;
    g.fillStyle = PCOL.A; wrRR(g, bx, 510, Math.max(6, pa), 14, 7); g.fill();
    g.fillStyle = PCOL.B; wrRR(g, bx + pa, 510, Math.max(6, bw - pa), 14, 7); g.fill();
    wrAv(g, 'A', bx + 12, 560, 26); wrText(g, rpJt(A.t), bx + 32, 566, 13, 500);
    wrAv(g, 'B', bx + bw - 12, 560, 26); wrText(g, rpJt(B.t), bx + bw - 32, 566, 13, 500, '#fff', 'right');
  });
  // 4. langganan
  if (D.places.length) S.push(g => {
    const p = D.places[0];
    wrText(g, 'Langganan kalian', 28, 150, 22, 600);
    const yy = wrWrap(g, p.name, 28, 240, 40, 700, 304, 46);
    wrText(g, `${p.n} kali`, 28, yy + 50, 26, 600, '#FFD54F');
    wrText(g, rpJt(p.t), 28, yy + 80, 17, 400, 'rgba(255,255,255,.8)');
    D.places.slice(1).forEach((q, k) => {
      const y = 470 + k * 52;
      g.fillStyle = 'rgba(255,255,255,.12)'; wrRR(g, 28, y - 28, 304, 42, 12); g.fill();
      wrText(g, String(k + 2), 46, y - 1, 16, 700, 'rgba(255,255,255,.8)', 'center');
      g.font = '500 15px Plus Jakarta Sans, system-ui, sans-serif'; let nmx = q.name; while (g.measureText(nmx).width > 190 && nmx.length > 2) nmx = nmx.slice(0, -1);
      wrText(g, nmx === q.name ? nmx : nmx + '…', 64, y - 1, 15, 500);
      wrText(g, `${q.n} kali`, 318, y - 1, 14, 400, 'rgba(255,255,255,.8)', 'right');
    });
  });
  // 5. kategori juara
  if (D.cats.length) S.push(g => {
    const c = D.cats[0], ci = CAT_ICON[c.name] || ['category'], pct = Math.round(c.t / (D.total || 1) * 100);
    wrText(g, 'Kategori juara', C, 150, 22, 600, '#fff', 'center');
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(C, 250, 62, 0, 7); g.fill();
    wrText(g, ci[0], C, 252, 64, 400, '#fff', 'center', true);
    wrText(g, c.name, C, 370, 32, 700, '#fff', 'center');
    wrText(g, rpJt(c.t), C, 404, 18, 500, 'rgba(255,255,255,.9)', 'center');
    wrText(g, `${pct}% dari semua talangan`, C, 430, 14, 400, 'rgba(255,255,255,.7)', 'center');
    D.cats.slice(1, 4).forEach((x, k) => {
      const y = 500 + k * 34, w = Math.max(6, x.t / c.t * 200);
      wrText(g, x.name, 40, y, 13, 500, 'rgba(255,255,255,.85)');
      g.fillStyle = 'rgba(255,255,255,.35)'; wrRR(g, 140, y - 10, w, 10, 5); g.fill();
    });
  });
  // 6. bulan paling boros
  S.push(g => {
    const i = D.months.indexOf(Math.max(...D.months));
    wrText(g, 'Bulan paling boros', 28, 150, 22, 600);
    wrText(g, MONF[i], 28, 230, 48, 700);
    wrText(g, rpJt(D.months[i]), 28, 270, 20, 500, 'rgba(255,255,255,.9)');
    wrText(g, `${D.mN[i]} transaksi`, 28, 298, 15, 400, 'rgba(255,255,255,.7)');
    wrBars(g, D.months, i, 24, 380, 312, 160, MON.map(m => m[0]));
  });
  // 7. hari favorit
  S.push(g => {
    const i = D.dow.indexOf(Math.max(...D.dow));
    wrText(g, 'Hari favorit jajan', 28, 150, 22, 600);
    wrText(g, DAYS[i], 28, 236, 56, 700);
    wrText(g, `${D.dow[i]} transaksi`, 28, 276, 18, 400, 'rgba(255,255,255,.85)');
    wrBars(g, D.dow, i, 24, 380, 312, 160, DAYS.map(d => d.slice(0, 3)));
  });
  // 8. talangan terbesar
  if (D.big) S.push(g => {
    const b = D.big, [yy, mm, dd] = b.date.split('-').map(Number);
    wrText(g, 'Talangan terbesar', 28, 150, 22, 600);
    const y2 = wrWrap(g, b.desc, 28, 240, 34, 700, 304, 40);
    wrText(g, fmtR(b.amt), 28, y2 + 64, 44, 700, '#FFD54F');
    wrText(g, `${dd} ${MONF[mm - 1]} ${yy}`, 28, y2 + 96, 16, 400, 'rgba(255,255,255,.8)');
    wrAv(g, b.by, 52, y2 + 160, 48); wrText(g, `${NAME(b.by)} yang bayar`, 86, y2 + 166, 16, 500);
  });
  // 9. yang sudah lunas (dari status di sheet)
  if (D.paid && D.paid.n) S.push(g => {
    const pct = Math.round(D.paid.t / (D.total || 1) * 100);
    wrText(g, 'Sudah lunas', C, 190, 22, 600, '#fff', 'center');
    wrText(g, 'handshake', C, 280, 72, 400, '#fff', 'center', true);
    wrText(g, `${pct}%`, C, 400, 64, 700, '#fff', 'center');
    wrText(g, `${D.paid.n} dari ${D.n} transaksi`, C, 440, 18, 500, 'rgba(255,255,255,.9)', 'center');
    wrText(g, rpJt(D.paid.t), C, 468, 16, 400, 'rgba(255,255,255,.75)', 'center');
  });
  // 10. penutup: ringkasan
  S.push(g => {
    wrAv(g, 'A', C - 26, 150, 64); wrAv(g, 'B', C + 26, 150, 64);
    wrText(g, `${Y} kalian`, C, 236, 30, 700, '#fff', 'center');
    const box = (x, y, k, v) => {
      g.fillStyle = 'rgba(255,255,255,.12)'; wrRR(g, x, y, 146, 92, 16); g.fill();
      wrText(g, k, x + 14, y + 28, 12.5, 400, 'rgba(255,255,255,.75)');
      g.font = '700 19px Plus Jakarta Sans, system-ui, sans-serif'; let t = String(v); while (g.measureText(t).width > 120 && t.length > 2) t = t.slice(0, -1);
      wrText(g, t === String(v) ? t : t + '…', x + 14, y + 64, 19, 700);
    };
    box(28, 280, 'Talangan', rpJt(D.total)); box(186, 280, 'Transaksi', D.n);
    box(28, 386, 'Langganan', D.places[0] ? D.places[0].name : '–'); box(186, 386, 'Kategori', D.cats[0] ? D.cats[0].name : '–');
    wrText(g, `Sampai jumpa di ${Y + 1}`, C, 560, 17, 500, 'rgba(255,255,255,.9)', 'center');
  });
  return S;
}
