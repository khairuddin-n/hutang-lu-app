// ---------- Gambar (canvas) ----------
const PCOL = { A: '#3949AB', B: '#C2410C' };
function faceImg(p){
  return new Promise(res => {
    const img = new Image();
    img.onload = () => res(img); img.onerror = () => res(null);
    if (!faceOf(p)) return res(null);
    img.src = faceOf(p);
  });
}
// Kartu bagikan = struk di atas latar berukir, sama dengan halaman Lunasi (selalu versi terang).
// c = { title, from, to, amount, sub, sections:[[{ l, r, d? }]], bank:{ b, n, name }?, stamp? }
async function drawCard(c){
  const S = 3, W = 360, M = 22, X = M + 20, R = W - M - 20, RH = 32, TOP = 26, ink = '#1E1B17', dim = '#655E54', brand = accentLight();
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  const F = (sz, w) => `${w || 400} ${sz}px "Plus Jakarta Sans", system-ui, sans-serif`, D = sz => `800 ${sz}px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`;
  try { await Promise.all([document.fonts.load('400 14px "Plus Jakarta Sans"'), document.fonts.load('600 14px "Plus Jakarta Sans"'), document.fonts.load('800 44px "Bricolage Grotesque"')]); } catch (e) {}
  const [fa, fb] = await Promise.all([faceImg(c.from), faceImg(c.to)]);
  const secs = c.sections.filter(x => x.length), head = 238;
  const paper = head + secs.reduce((a, r) => a + 26 + r.length * RH, 0) + (c.stamp ? 88 : 0) + (c.bank ? 96 : 0) + (c.bank || c.stamp ? 14 : 2);
  const H = TOP + paper + 38; cv.width = W * S; cv.height = H * S; g.scale(S, S);
  const text = (t, x, y, f, col, al) => { g.font = f; g.fillStyle = col; g.textAlign = al || 'left'; g.fillText(t, x, y); };
  const fit = (t, w) => { t = String(t); if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; };
  const tear = y => { g.save(); g.strokeStyle = '#CFC6B8'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X - 6, y); g.lineTo(R + 6, y); g.stroke(); g.restore(); };
  // latar berukir
  g.fillStyle = brand; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = .7;
  for (let y = 0; y < H; y += 320) { g.save(); g.translate(0, y); g.beginPath(); g.rect(0, 0, W, 320); g.clip(); g.stroke(new Path2D(GUIL.w)); g.restore(); }
  // kertas, ujung bawah bergerigi
  const pw = W - 2 * M, nT = 22, tw = pw / nT;
  g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 14 * S; g.shadowOffsetY = 5 * S;
  g.beginPath(); g.moveTo(M, TOP); g.lineTo(M + pw, TOP); g.lineTo(M + pw, TOP + paper);
  for (let i = 0; i < nT; i++) { g.lineTo(M + pw - (i + .5) * tw, TOP + paper + 7); g.lineTo(M + pw - (i + 1) * tw, TOP + paper); }
  g.closePath(); g.fillStyle = '#fff'; g.fill(); g.restore();
  g.save(); g.beginPath(); g.rect(M, TOP, pw, Math.min(head - 4, paper)); g.clip(); g.translate(W / 2 - 145, TOP - 14); g.globalAlpha = .15; g.strokeStyle = brand; g.lineWidth = .65; g.stroke(new Path2D(GUIL.r)); g.restore();
  // kepala
  g.textBaseline = 'alphabetic';
  text(c.title, X, TOP + 38, D(19), ink); text(todayLbl(), R, TOP + 37, F(12), dim, 'right');
  const face = (img, p, cx) => {
    const cy = TOP + 88, r = 30;
    g.beginPath(); g.arc(cx, cy, r + 4, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5; g.save(); g.globalAlpha = .45; g.strokeStyle = brand; g.stroke(); g.restore();
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = PCOL[p]; g.fill(); g.clip();
    if (img) g.drawImage(img, cx - r, cy - r, r * 2, r * 2);
    else { g.textBaseline = 'middle'; text(ini(p), cx, cy + 1, D(25), '#fff', 'center'); g.textBaseline = 'alphabetic'; }
    g.restore();
    g.beginPath(); g.arc(cx, cy, r - 1.25, 0, Math.PI * 2); g.lineWidth = 2.5; g.strokeStyle = PCOL[p]; g.stroke();
    g.font = F(13, 600); text(fit(NAME(p), 104), cx, cy + 50, F(13, 600), ink, 'center');
  };
  face(fa, c.from, W / 2 - 66); face(fb, c.to, W / 2 + 66);
  g.save(); g.strokeStyle = g.fillStyle = brand; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(W / 2 - 25, TOP + 88); g.lineTo(W / 2 + 18, TOP + 88); g.stroke();
  g.beginPath(); g.moveTo(W / 2 + 18, TOP + 82); g.lineTo(W / 2 + 27, TOP + 88); g.lineTo(W / 2 + 18, TOP + 94); g.fill(); g.restore();
  let sz = 44; try { g.letterSpacing = '-1.2px'; } catch (e) {} g.font = D(sz); while (sz > 22 && g.measureText(fmtR(c.amount)).width > R - X) g.font = D(--sz);
  text(fmtR(c.amount), W / 2, TOP + 192, D(sz), ink, 'center'); try { g.letterSpacing = '0px'; } catch (e) {}
  text(c.sub, W / 2, TOP + 214, F(13), dim, 'center');
  // baris
  let y = TOP + head;
  secs.forEach(rows => {
    tear(y); y += 8;
    rows.forEach(r => {
      const by = y + 22; let x = X;
      if (r.d) { text(r.d, X, by, F(14), dim); x += 58; }
      g.font = F(14, 600); const rw = g.measureText(r.r || '').width; text(r.r || '', R, by, F(14, 600), ink, 'right');
      g.font = F(14); text(fit(r.l, R - x - rw - 12), x, by, F(14), r.dim ? dim : ink); y += RH;
    });
    y += 18;
  });
  if (c.stamp) {
    g.save(); g.translate(W / 2, y + 34); g.rotate(-5 * Math.PI / 180); g.font = D(42); try { g.letterSpacing = '5px'; } catch (e) {}
    const w = g.measureText(c.stamp).width; g.textAlign = 'left'; g.fillStyle = brand; g.fillText(c.stamp, -w / 2 + 2, 15);
    g.strokeStyle = brand; g.lineWidth = 3; g.beginPath(); g.roundRect ? g.roundRect(-w / 2 - 14, -28, w + 28, 56, 11) : g.rect(-w / 2 - 14, -28, w + 28, 56); g.stroke(); g.restore(); y += 88;
  }
  if (c.bank) {
    tear(y); y += 16; g.save(); g.globalAlpha = .12; g.fillStyle = brand; g.beginPath(); g.roundRect ? g.roundRect(X, y, R - X, 66, 14) : g.rect(X, y, R - X, 66); g.fill(); g.restore();
    g.font = F(12.5); text(fit([c.bank.b, c.bank.name].filter(Boolean).join(' · '), R - X - 32), X + 16, y + 26, F(12.5), dim);
    let bs = 20; g.font = D(bs); while (bs > 12 && g.measureText(c.bank.n).width > R - X - 32) g.font = D(--bs); text(c.bank.n, X + 16, y + 50, D(bs), ink);
  }
  return cv;
}
const bankOf = p => { const b = lastInfo && lastInfo.bank && lastInfo.bank[p]; return b && b.n ? { b: b.b, n: b.n, name: NAME(p) } : null; };
const payLink = () => location.origin + location.pathname.replace(/index\.html$/, '') + '#bayar';

// gambar tagihan: total, per bulan ATAU rincian, rencana bayar, rekening tujuan
function billMonths(){
  const out = [];
  P.rows.forEach(r => {
    const x = parseLbl(r.label), key = x.y * 12 + x.m;
    let g = out[out.length - 1];
    if (!g || g.key !== key) { g = { key, name: MONF[x.m] + (x.y === new Date().getFullYear() ? '' : ' ' + x.y), v: 0 }; out.push(g); }
    g.v += r.by !== P.payer ? r.amt : -r.amt;
  });
  return out;
}
const billPart = () => P.amount > 0 && (P.k < P.rows.length || Math.abs(P.amount - P.total) >= 1);
function billCard(detail){
  const n = P.rows.length, first = P.rows[0], last = P.rows[n-1], sections = [], months = billMonths();
  if (detail){
    const rows = P.rows.slice(0, 40).map(r => ({ d: shortLbl(r.label), l: r.desc, r: (r.by === P.payer ? '−' : '') + fmtR(r.amt) }));
    if (n > 40) rows.push({ l: `+${n - 40} transaksi lagi`, r: '', dim: true });
    sections.push(rows);
  } else if (months.length > 1) sections.push(months.map(m => ({ l: m.name, r: rpR(m.v) })));
  if (billPart()) sections.push([{ l: `Bayar · ${P.k} transaksi`, r: fmtR(P.amount) }, { l: 'Sisa', r: fmtR(Math.max(0, P.total - P.amount)) }]);
  return { title: 'Tagihan', from: P.payer, to: P.to, amount: P.total, sections, bank: bankOf(P.to),
           sub: `${n} transaksi · ${shortLbl(first.label)} – ${shortLbl(last.label)}` };
}
const rpR = v => (v < 0 ? '−' : '') + fmtR(Math.abs(v));
// gambar bukti bayar: lunas = cap, selain itu sisa utangnya
function proofCard(payer, amount, k, sum){
  const left = payer === 'A' ? digits(sum.netA) : digits(sum.netB);
  const back = payer === 'A' ? digits(sum.netB) : digits(sum.netA);
  const row = back > 0 ? { l: `Sisa utang ${NAME(other(payer))}`, r: fmtR(back) } : left > 0 ? { l: `Sisa utang ${NAME(payer)}`, r: fmtR(left) } : null;
  return { title: 'Bukti bayar', from: payer, to: other(payer), amount, sub: `${k} transaksi`, sections: row ? [[row]] : [], stamp: row ? '' : 'LUNAS' };
}

// Teks (untuk Salin teks): ringkas
function billText(detail){
  const fmt = fmtR, n = P.rows.length, first = P.rows[0], last = P.rows[n-1];
  const L = [`*Hutang Lu* · ${todayLbl()}`, `${NAME(P.payer)} → ${NAME(P.to)}: *${fmt(P.total)}*`, `${n} transaksi · ${shortLbl(first.label)} – ${shortLbl(last.label)}`];
  const months = [];
  P.rows.forEach(r => {
    const x = parseLbl(r.label), key = x.y * 12 + x.m;
    let g = months[months.length-1];
    if (!g || g.key !== key){ g = { key, name: `${MON[x.m]} ${x.y}`, v: 0 }; months.push(g); }
    g.v += r.by !== P.payer ? r.amt : -r.amt;
  });
  if (months.length > 1){ L.push(''); months.forEach(g => L.push(`${g.name}: ${g.v < 0 ? '−' : ''}${fmt(Math.abs(g.v))}`)); }
  const partial = P.amount > 0 && (P.k < n || Math.abs(P.amount - P.total) >= 1);
  if (partial) L.push('', `Bayar ${fmt(P.amount)} · sisa ${fmt(Math.max(0, P.total - P.amount))}`);
  if (detail){ L.push(''); P.rows.forEach(r => L.push(`${shortLbl(r.label)} · ${r.desc} · ${r.by === P.payer ? '−' : ''}${fmtN(r.amt)}`)); }
  const b = bankOf(P.to); if (b) L.push('', `${b.b ? b.b + ' ' : ''}${b.n} · ${b.name}`);
  L.push('', payLink());
  return L.join('\n').trim();
}
function proofText(payer, amount, k, until, diff, sum){
  const fmt = fmtR;
  const left = payer === 'A' ? digits(sum.netA) : digits(sum.netB);
  const back = payer === 'A' ? digits(sum.netB) : digits(sum.netA);
  return [`*Hutang Lu* · ${todayLbl()}`, `${NAME(payer)} bayar *${fmt(amount)}* ke ${NAME(other(payer))} · ${k} transaksi lunas`,
    back > 0 ? `Sisa utang ${NAME(other(payer))}: ${fmt(back)}` : left > 0 ? `Sisa utang ${NAME(payer)}: ${fmt(left)}` : 'Semua lunas ✅'].join('\n');
}
