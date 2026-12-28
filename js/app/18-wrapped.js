// ---------- Wrapped: rekap setahun bergaya story ----------
const wrYear = () => { const d = new Date(); return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); };
const WR = { i: 0, slides: [], D: null, faces: {} };
const DAYS = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
(function(){   // banner di beranda: mulai Wrapped 2027, Desember – Januari, sampai pernah dibuka. Selebihnya lewat Statistik.
  const m = new Date().getMonth();
  if ((m !== 11 && m !== 0) || wrYear() < 2027 || Number(store.get('hl_wrseen')) >= wrYear()) return;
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
  $('wr').classList.remove('hide'); $('wr').style.background = accentLight(); ovlOpen(); WR.i = 0; WR.slides = [];
  const g = $('wrCv').getContext('2d');
  wrSize(); g.setTransform($('wrCv').width / 360, 0, 0, $('wrCv').width / 360, 0, 0); wrGround(g, 360 * $('wrCv').height / $('wrCv').width, 0); $('wrBars').innerHTML = '';
  API.run.withSuccessHandler(async D => {
    if (!D || !D.n) { closeWrapped(); return snack(`Belum ada transaksi di ${y}`); }
    WR.D = D;
    const [a, b] = await Promise.all([faceImg('A'), faceImg('B')]); WR.faces = { A: a, B: b };
    try { await Promise.all([document.fonts.load("40px 'Material Symbols Outlined'", 'handshake'), document.fonts.load('700 20px "Plus Jakarta Sans"'), document.fonts.load('400 20px "Plus Jakarta Sans"'), document.fonts.load('800 60px "Bricolage Grotesque"')]); } catch (e) {}
    WR.slides = wrSlides(D);
    $('wrBars').innerHTML = WR.slides.map(() => '<i></i>').join('');
    wrShow(0);
    store.set('hl_wrseen', String(y)); $('wrBanner').classList.add('hide');
  }).withFailureHandler(e => { closeWrapped(); failSnack(e); }).getWrapped(y);
}
 function closeWrapped(){ $('wr').classList.add('hide'); ovlCheck(); }
function wrShow(i){
  WR.i = Math.max(0, Math.min(WR.slides.length - 1, i));
  wrPlay();
  $('wrBars').querySelectorAll('i').forEach((b, k) => b.classList.toggle('on', k <= WR.i));
}
function wrRender(cv, i, t){
  const g = cv.getContext('2d'), k = cv.width / 360, H = cv.height / k, bar = cv.isConnected ? (document.querySelector('.wrtop').getBoundingClientRect().bottom + 12) * 360 / cv.getBoundingClientRect().width : 26;
  // isi menempati y 40–600 di bawah celah printer; di layar pendek dikecilkan supaya tetap utuh
  let z = 1, oy = Math.max(bar - 40, (H - 640) * .6); if (oy + 600 > H - 10) { z = Math.min(1, (H - 10 - bar) / 560); oy = bar - 40 * z; }
  WR.sl = Math.max((bar - oy) / z, 10 - oy * .2); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  g.drawImage(wrLayer(`g${i}`, cv.width, cv.height, c => { c.scale(k, k); wrGround(c, H, i); }), 0, 0);
  g.setTransform(k * z, 0, 0, k * z, 180 * k * (1 - z), oy * k); WR.k = k; g.save(); WR.slides[i](g, t == null ? 99 : t); g.restore();
}
// bagian yang tidak bergerak digambar sekali lalu dipakai ulang tiap bingkai
const WRL = new Map();
function wrLayer(key, w, h, draw){
  key += `|${w}|${h}|${accentLight()}`; let c = WRL.get(key); if (c) return c;
  if (WRL.size > 5) WRL.delete(WRL.keys().next().value); c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); WRL.set(key, c); return c;
}
// kanvas mengisi layar penuh (tanpa bilah hitam); di layar lebar tetap selebar 9:16
function wrSize(){ const c = $('wrCv'), r = c.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k); if (w && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; } }
function wrPlay(){
  cancelAnimationFrame(WR.raf); wrSize(); const i = WR.i, t0 = performance.now(); if (CALM.matches) return wrRender($('wrCv'), i);
  const f = now => { if ($('wr').classList.contains('hide') || WR.i !== i) return; const t = (now - t0) / 1000; wrRender($('wrCv'), i, t); if (t < 3) WR.raf = requestAnimationFrame(f); }; f(t0);
}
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

// ---------- gambar: satu struk setahun di atas uang kertas; koin, cap, dan tumpukan koin. g selebar 360, setinggi H; isi dirancang untuk 640 dan digeser ke tengah ----------
const wrD = sz => `800 ${sz}px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`, wrF = (sz, w) => `${w || 400} ${sz}px "Plus Jakarta Sans", system-ui, sans-serif`;
const INK = '#1E1B17', DIM = '#655E54';
const ez = (t, a, d) => { const x = Math.max(0, Math.min(1, (t - a) / d)); return 1 - Math.pow(1 - x, 3); };
function wrRR(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wrT(g, t, x, y, f, col, al, max){      // max: kecilkan huruf dulu, baru potong
  g.font = f; g.fillStyle = col; g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; t = String(t);
  if (max) { let m = /(\d+)px/.exec(f), sz = +m[1]; while (sz > 15 && g.measureText(t).width > max) g.font = f.replace(/\d+px/, --sz + 'px'); while (t.length > 2 && g.measureText(t).width > max) t = t.replace(/…$/, '').slice(0, -1) + '…'; }
  g.fillText(t, x, y);
}
const wrIc = (g, n, x, y, sz, col) => { g.font = `${sz}px 'Material Symbols Outlined'`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, y); };
function wrGround(g, H, i){
  g.fillStyle = accentLight(); g.fillRect(0, 0, 360, H); g.save(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = .7;
  for (let y = -(i * 90 % 320); y < H; y += 320) { g.save(); g.translate(0, y); g.beginPath(); g.rect(0, 0, 360, 320); g.clip(); g.stroke(new Path2D(GUIL.w)); g.restore(); }
  g.restore();
}
const wrRose = (g, cx, cy, d, col, a) => { const px = Math.round(d * WR.k); g.save(); g.globalAlpha = a; g.drawImage(wrLayer('r' + col, px, px, c => { c.scale(px / 290, px / 290); c.strokeStyle = col; c.lineWidth = .8; c.stroke(new Path2D(GUIL.r)); }), cx - d / 2, cy - d / 2, d, d); g.restore(); };
// kertas keluar dari atas layar sampai y = bot, ujungnya bergerigi
function wrPaper(g, bot, t, x){
  x = x || 26; const w = 360 - 2 * x, n = Math.round(w / 14), tw = w / n, top = WR.sl, sl = WR.sl;
  g.fillStyle = 'rgba(0,0,0,.42)'; wrRR(g, x - 12, sl - 6, w + 24, 12, 6); g.fill(); g.beginPath(); g.rect(0, sl, 360, 2000); g.clip(); g.translate(0, -(bot - sl + 20) * (1 - ez(t, 0, .9)));
  g.save(); g.shadowColor = 'rgba(0,0,0,.24)'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.beginPath(); g.moveTo(x, top); g.lineTo(x + w, top); g.lineTo(x + w, bot);
  for (let i = 0; i < n; i++) { g.lineTo(x + w - (i + .5) * tw, bot + 7); g.lineTo(x + w - (i + 1) * tw, bot); }
  g.closePath(); g.fillStyle = '#fff'; g.fill(); g.restore();
}
const wrTear = (g, y, x) => { x = x || 40; g.save(); g.strokeStyle = '#CFC6B8'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(x, y); g.lineTo(360 - x, y); g.stroke(); g.restore(); };
const wrRow = (g, y, l, r) => { wrT(g, l, 46, y, wrF(15), DIM); const lw = g.measureText(l).width; wrT(g, r, 314, y, wrF(15, 600), INK, 'right', 256 - lw); };
const wrN = n => Math.round(n).toLocaleString('id-ID');
// koin yang sama dengan tombol +; isinya wajah, ikon, atau teks
function wrCoin(g, cx, cy, r, o, t, at){
  const k = ez(t, at || 0, .7), fl = Math.cos((1 - k) * Math.PI * 2), c = accentLight(); g.save(); g.translate(cx, cy + (1 - k) * -60); g.globalAlpha = Math.min(1, k * 3);
  g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = r * .5; g.shadowOffsetY = r * .22; g.scale(Math.max(.06, Math.abs(fl)), 1); g.fillStyle = '#C9CFCC'; g.beginPath(); g.arc(0, r * .11, r, 0, 7); g.fill(); g.restore(); g.scale(Math.max(.06, Math.abs(fl)), 1);
  g.save(); g.beginPath(); g.arc(0, r * .11, r, 0, 7); g.clip(); for (let x = -r; x < r; x += r * .055) { g.fillStyle = 'rgba(90,100,96,.32)'; g.fillRect(x, 0, r * .02, r * 1.2); } g.restore();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(60,70,66,.22)'; g.stroke();
  g.save(); g.beginPath(); g.arc(0, 0, r * .89, 0, 7); g.fillStyle = o.p ? PCOL[o.p] : c; g.fill(); g.clip();
  if (o.p && WR.faces[o.p]) g.drawImage(WR.faces[o.p], -r * .89, -r * .89, r * 1.78, r * 1.78); g.restore();
  if (!(o.p && WR.faces[o.p])) { g.save(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = r * .035; g.lineCap = 'round'; g.setLineDash([0, 2 * Math.PI * r * .79 / 44]); g.beginPath(); g.arc(0, 0, r * .79, 0, 7); g.stroke(); g.restore();
    if (o.ic) wrIc(g, o.ic, 0, r * .02, r * .84, '#fff'); else { g.textBaseline = 'middle'; g.font = wrD(Math.round(r * (o.p ? .8 : .52))); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(o.p ? ini(o.p) : o.tx, 0, r * .04); } }
  g.restore();
}
function wrStamp(g, tx, cx, cy, sz, t, at, col){
  const k = Math.max(0, Math.min(1, (t - at) / .22)); if (!k) return; g.save(); g.translate(cx, cy); g.rotate((-7 - (1 - k) * 10) * Math.PI / 180); const s = 1 + (1 - k) * 1.6; g.scale(s, s); g.globalAlpha = k;
  g.font = wrD(sz); try { g.letterSpacing = sz * .11 + 'px'; } catch (e) {} const w = g.measureText(tx).width; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = col || accentLight(); g.fillText(tx, -w / 2 + sz * .05, sz * .05); try { g.letterSpacing = '0px'; } catch (e) {}
  g.lineWidth = sz * .075; wrRR(g, -w / 2 - sz * .34, -sz * .68, w + sz * .68, sz * 1.36, sz * .26); g.stroke(); g.restore();
}
const rpJt = n => n >= 1e6 ? 'Rp' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : fmtR(n);
const wrAv = (g, p, cx, cy, d) => { g.save(); g.beginPath(); g.arc(cx, cy, d / 2, 0, 7); g.fillStyle = PCOL[p]; g.fill(); g.clip(); if (WR.faces[p]) g.drawImage(WR.faces[p], cx - d / 2, cy - d / 2, d, d); else { g.textBaseline = 'middle'; g.font = wrD(Math.round(d * .46)); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(ini(p), cx, cy + 1); } g.restore(); };

// tiap halaman: (g, t = detik sejak dibuka)
function wrSlides(D){
  const S = [], Y = D.year, A = D.by.A, B = D.by.B, C = 180, up = (t, a, d, v) => v * ez(t, a, d || 1);
  const im = D.months.indexOf(Math.max(...D.months)), id = D.dow.indexOf(Math.max(...D.dow)), tot = (A.t + B.t) || 1, win = A.t >= B.t ? 'A' : 'B', W = '#fff';
  const head = (g, s, y) => wrT(g, s, C, y, wrF(16, 600), DIM, 'center');
  S.push((g, t) => {                                              // pembuka
    wrRose(g, C, 236, 430, '#fff', .26); wrCoin(g, C - 52, 236, 66, { p: 'A' }, t, .1); wrCoin(g, C + 52, 236, 66, { p: 'B' }, t, .28);
    g.save(); g.globalAlpha = ez(t, .5, .5); wrT(g, 'Wrapped', C, 392, wrD(46), W, 'center'); wrT(g, String(Y), C, 500, wrD(124), W, 'center'); g.restore();
  });
  S.push((g, t) => {                                          // total setahun
    wrPaper(g, 500, t); wrRose(g, C, 230, 330, accentLight(), .13); head(g, 'Setahun saling nalangin', 150);
    wrT(g, rpJt(Math.round(up(t, .7, 1.1, D.total))), C, 256, wrD(68), INK, 'center', 280); wrTear(g, 330);
    wrRow(g, 372, 'Transaksi', wrN(up(t, .9, 1, D.n))); wrRow(g, 410, 'Hari', String(D.days)); wrRow(g, 448, 'Rata-rata per bulan', rpJt(Math.round(D.total / Math.max(1, D.months.filter(x => x > 0).length))));
  });
  S.push((g, t) => {                                          // paling sering nalangin
    g.save(); wrPaper(g, 556, t); head(g, 'Paling banyak nalangin', 120); wrT(g, NAME(win), C, 390, wrD(50), INK, 'center', 270); wrT(g, `${D.by[win].n} kali`, C, 420, wrF(16), DIM, 'center'); wrTear(g, 452);
    const k = up(t, .9, .8, 1), pa = A.t / tot * 268; g.save(); wrRR(g, 46, 474, 268 * k + .1, 12, 6); g.clip(); g.fillStyle = PCOL.A; g.fillRect(46, 474, pa, 12); g.fillStyle = PCOL.B; g.fillRect(46 + pa, 474, 268 - pa, 12); g.restore();
    wrAv(g, 'A', 57, 512, 22); wrT(g, rpJt(A.t), 76, 517, wrF(14, 600), INK); wrAv(g, 'B', 303, 512, 22); wrT(g, rpJt(B.t), 284, 517, wrF(14, 600), INK, 'right'); g.restore();
    wrCoin(g, C, 238, 88, { p: win }, t, .8);
  });
  if (D.places.length) S.push((g, t) => {                     // langganan
    const p = D.places[0]; wrPaper(g, 520, t); head(g, 'Tempat langganan', 140); wrT(g, p.name, C, 218, wrD(56), INK, 'center', 276); wrT(g, `${Math.round(up(t, .8, 1, p.n))} kali`, C, 296, wrD(40), accentLight(), 'center'); wrT(g, rpJt(p.t), C, 326, wrF(16), DIM, 'center'); wrTear(g, 366);
    D.places.slice(1, 4).forEach((q, k) => wrRow(g, 408 + k * 40, q.name, `${q.n} kali`));
  });
  if (D.cats.length) S.push((g, t) => {                       // kategori juara
    const c = D.cats[0], ci = CAT_ICON[c.name] || ['category']; g.save(); wrPaper(g, 576, t); head(g, 'Kategori juara', 116); wrT(g, c.name, C, 370, wrD(40), INK, 'center', 276); wrT(g, `${Math.round(c.t / (D.total || 1) * 100)}% · ${rpJt(c.t)}`, C, 400, wrF(16), DIM, 'center'); wrTear(g, 432);
    D.cats.slice(1, 4).forEach((x, k) => { const y = 468 + k * 34; wrT(g, x.name, 46, y, wrF(14), DIM, 'left', 100); g.fillStyle = accentLight(); g.globalAlpha = .28; wrRR(g, 156, y - 10, Math.max(8, x.t / c.t * 158 * ez(t, .9 + k * .12, .6)), 11, 5.5); g.fill(); g.globalAlpha = 1; }); g.restore();
    wrCoin(g, C, 228, 84, { ic: ci[0] }, t, .8);
  });
  S.push((g, t) => {                                          // bulan paling boros
    wrPaper(g, 560, t); head(g, 'Bulan paling boros', 128); wrT(g, MONF[im], C, 200, wrD(54), INK, 'center', 280); wrT(g, `${rpJt(D.months[im])} · ${D.mN[im]} transaksi`, C, 232, wrF(16), DIM, 'center'); wrTear(g, 266);
    const mx = Math.max(...D.months, 1); D.months.forEach((v, k) => { const x = 46 + k * 22.5, h = v / mx * 190 * ez(t, .8 + k * .04, .7), on = k === im; g.fillStyle = accentLight(); if (v > 0) { g.globalAlpha = on ? 1 : .26; const hh = Math.max(6, h); wrRR(g, x, 494 - hh, 16, hh, 5); g.fill(); g.globalAlpha = 1; } else { g.fillStyle = '#CFC6B8'; g.beginPath(); g.arc(x + 8, 491, 2, 0, 7); g.fill(); }
      wrT(g, MON[k][0], x + 8, 520, wrF(12, on ? 700 : 400), on ? INK : DIM, 'center'); });
  });
  S.push((g, t) => {                                              // hari favorit: tumpukan koin
    wrT(g, 'Hari favorit jajan', C, 128, wrF(16, 600), 'rgba(255,255,255,.88)', 'center'); wrT(g, DAYS[id], C, 208, wrD(66), W, 'center', 310); wrT(g, `${D.dow[id]} transaksi`, C, 242, wrF(16), 'rgba(255,255,255,.88)', 'center');
    const mx = Math.max(...D.dow, 1), ord = [1, 2, 3, 4, 5, 6, 0]; ord.forEach((d, k) => { const n = D.dow[d] ? Math.max(1, Math.round(D.dow[d] / mx * 22)) : 0, x = 28 + k * 44.4, on = d === id;
      for (let j = 0; j < n; j++) { const q = ez(t, .25 + k * .05 + j * .035, .3); if (!q) break; const y = 520 - j * 11 - (1 - q) * 80; g.globalAlpha = q * (on ? 1 : .5); g.fillStyle = '#fff'; wrRR(g, x + (j * 7 % 3 - 1) * .9, y, 37, 9.4, 3.4); g.fill(); g.fillStyle = accentLight(); g.globalAlpha = q * .5; for (let s = 4; s < 35; s += 4) g.fillRect(x + s, y + 2.4, 1.1, 4.8); } g.globalAlpha = 1;
      wrT(g, DAYS[d].slice(0, 3), x + 18.5, 552, wrF(13, on ? 700 : 400), on ? W : 'rgba(255,255,255,.75)', 'center'); });
  });
  if (D.big) S.push((g, t) => {                               // talangan terbesar
    const b = D.big, [yy, mm, dd] = b.date.split('-').map(Number); wrPaper(g, 470, t); wrRose(g, C, 250, 320, accentLight(), .13); head(g, 'Talangan terbesar', 146);
    wrT(g, fmtR(Math.round(up(t, .7, 1.1, b.amt))), C, 252, wrD(62), INK, 'center', 284); wrT(g, b.desc, C, 292, wrF(20, 600), INK, 'center', 270); wrT(g, `${dd} ${MONF[mm - 1]} ${yy}`, C, 318, wrF(15), DIM, 'center'); wrTear(g, 356);
    g.font = wrF(16, 600); const w = g.measureText('Dibayar ' + NAME(b.by)).width; wrAv(g, b.by, C - w / 2 - 6, 406, 36); wrT(g, 'Dibayar ' + NAME(b.by), C - w / 2 + 22, 412, wrF(16, 600), INK);
  });
  S.push((g, t) => {                                          // sudah lunas
    const pc = Math.round(D.paid.n / D.n * 100); wrPaper(g, 500, t); head(g, 'Sudah beres', 146); wrT(g, Math.round(up(t, .7, 1, pc)) + '%', C, 268, wrD(108), INK, 'center', 272); wrT(g, `${wrN(D.paid.n)} dari ${wrN(D.n)} transaksi · ${rpJt(D.paid.t)}`, C, 304, wrF(16), DIM, 'center'); wrStamp(g, 'LUNAS', C, 410, 54, t, 1.6);
  });
  S.push((g, t) => {                                          // struk penutup, untuk dibagikan
    wrPaper(g, 590, t); wrRose(g, C, 150, 300, accentLight(), .13); wrAv(g, 'A', C - 24, 108, 62); g.save(); g.beginPath(); g.arc(C + 24, 108, 34, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore(); wrAv(g, 'B', C + 24, 108, 62);
    wrT(g, `${NAME('A')} & ${NAME('B')}`, C, 172, wrD(26), INK, 'center', 270); wrT(g, `Setahun di ${Y}`, C, 196, wrF(14), DIM, 'center'); wrTear(g, 222);
    const L = [['Total', rpJt(D.total)], ['Transaksi', wrN(D.n)], ['Paling banyak nalangin', NAME(win)], D.places[0] && ['Langganan', D.places[0].name], D.cats[0] && ['Kategori', D.cats[0].name], ['Bulan boros', MONF[im]], ['Hari favorit', DAYS[id]]].filter(Boolean);
    L.forEach((r, k) => wrRow(g, 256 + k * 32, r[0], r[1])); wrTear(g, 256 + L.length * 32 - 6); wrStamp(g, String(Y), C, 530, 48, t, 1.1);
  });
  return S;
}
