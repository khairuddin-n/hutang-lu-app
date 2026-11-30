// ---------- Gambar (canvas) ----------
const PCOL = { A: '#3949AB', B: '#C2410C' };
function faceImg(p){
  return new Promise(res => {
    const img = new Image();
    img.onload = () => res(img); img.onerror = () => res(null);
    if (!PHOTOS[p]) return res(null);
    img.src = PHOTOS[p];
  });
}
// c = { title, date, from, to, amount, sub, sections:[{ head, rows:[{ l, r, col }] }] }
async function drawCard(c){
  const S = 3, W = 360, P = 20, RH = 30;
  const secH = sc => 44 + sc.rows.length * RH;
  let H = 192 + c.sections.reduce((a, sc) => a + secH(sc) + 12, 0) + 30;
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
  const g = cv.getContext('2d'); g.scale(S, S);
  const F = (sz, w) => `${w || 400} ${sz}px Plus Jakarta Sans, system-ui, -apple-system, "Segoe UI", sans-serif`;
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const fit = (t, w) => { t = String(t); if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; };
  try { await Promise.all([document.fonts.load("20px 'Material Symbols Outlined'", 'handshake'), document.fonts.load('400 14px "Plus Jakarta Sans"'), document.fonts.load('600 14px "Plus Jakarta Sans"')]); } catch (e) {}
  const [fa, fb] = await Promise.all([faceImg(c.from), faceImg(c.to)]);
  // latar & pita warna aplikasi
  g.fillStyle = '#F3F4F6'; g.fillRect(0, 0, W, H);
  g.fillStyle = accentLight(); g.fillRect(0, 0, W, 176);
  g.fillStyle = 'rgba(255,255,255,.18)'; rr(P, 18, 28, 28, 8); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = "18px 'Material Symbols Outlined'"; g.fillText('handshake', P + 14, 33);
  g.textAlign = 'left'; g.font = F(17, 500); g.fillText('Hutang Lu', P + 38, 33);
  g.textAlign = 'right'; g.font = F(12); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(c.date, W - P, 33);
  // avatar → avatar
  const avDraw = (img, p, x, y, d) => {
    g.save(); g.beginPath(); g.arc(x + d/2, y + d/2, d/2, 0, Math.PI * 2); g.closePath(); g.fillStyle = PCOL[p]; g.fill(); g.clip();
    if (img) g.drawImage(img, x, y, d, d);
    else { g.fillStyle = '#fff'; g.font = F(Math.round(d * .44), 700); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ini(p), x + d/2, y + d/2 + 1); }
    g.restore();
    g.beginPath(); g.arc(x + d/2, y + d/2, d/2, 0, Math.PI * 2); g.lineWidth = 2.5; g.strokeStyle = PCOL[p]; g.stroke();
  };
  avDraw(fa, c.from, P, 62, 36);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'center'; g.font = "20px 'Material Symbols Outlined'"; g.fillText('arrow_forward', P + 52, 80);
  avDraw(fb, c.to, P + 68, 62, 36);
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = F(32, 500); g.fillText(fmtR(c.amount), P, 138);
  g.font = F(13); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(c.sub, P, 160);
  // kartu-kartu
  let y = 192;
  c.sections.forEach(sc => {
    const h = secH(sc);
    g.fillStyle = '#fff'; rr(P, y, W - 2 * P, h, 16); g.fill();
    g.fillStyle = '#62666D'; g.font = F(12.5, 500); g.textAlign = 'left'; g.fillText(sc.head, P + 14, y + 26);
    sc.rows.forEach((r, i) => {
      const by = y + 50 + i * RH;
      if (i) { g.fillStyle = '#ECECEC'; g.fillRect(P + 14, by - 20, W - 2 * P - 28, 1); }
      g.font = F(14, 500); g.textAlign = 'right'; g.fillStyle = r.col || '#1B1B1B';
      const rt = r.r || '', rw = g.measureText(rt).width; g.fillText(rt, W - P - 14, by);
      g.font = F(14); g.textAlign = 'left'; g.fillStyle = r.dim ? '#62666D' : '#1B1B1B';
      g.fillText(fit(r.l, W - 2 * P - 40 - rw), P + 14, by);
    });
    y += h + 12;
  });
  g.fillStyle = '#9AA0A6'; g.font = F(11); g.textAlign = 'center'; g.fillText('Hutang Lu', W / 2, y + 10);
  return cv;
}

// gambar tagihan: total, per bulan, rencana bayar, rincian (opsional)
function billCard(detail){
  const n = P.rows.length, first = P.rows[0], last = P.rows[n-1], sections = [];
  const months = [];
  P.rows.forEach(r => {
    const x = parseLbl(r.label), key = x.y * 12 + x.m;
    let g = months[months.length-1];
    if (!g || g.key !== key){ g = { key, name: `${MONF[x.m]} ${x.y}`, v: 0 }; months.push(g); }
    g.v += r.by !== P.payer ? r.amt : -r.amt;
  });
  if (months.length > 1) sections.push({ head: 'Per bulan', rows: months.map(m => ({ l: m.name, r: (m.v < 0 ? '−' : '') + fmtR(Math.abs(m.v)), col: m.v < 0 ? accentLight() : null })) });
  const partial = P.amount > 0 && (P.k < n || Math.abs(P.amount - P.total) >= 1);
  if (partial) sections.push({ head: 'Rencana bayar', rows: [{ l: `Bayar · ${P.k} transaksi`, r: fmtR(P.amount) }, { l: 'Sisa', r: fmtR(Math.max(0, P.total - P.amount)) }] });
  if (detail){
    const rows = P.rows.slice(0, 40).map(r => ({ l: `${shortLbl(r.label)}  ${r.desc}`, r: (r.by === P.payer ? '−' : '') + fmtR(r.amt), col: PCOL[r.by] }));
    if (n > 40) rows.push({ l: `+${n - 40} transaksi lagi`, r: '', dim: true });
    sections.push({ head: 'Rincian', rows });
  }
  return { date: todayLbl(), from: P.payer, to: P.to, amount: P.total, sections,
           sub: `${n} transaksi · ${shortLbl(first.label)} – ${shortLbl(last.label)}` };
}
// gambar bukti bayar
function proofCard(payer, amount, k, sum){
  const left = payer === 'A' ? digits(sum.netA) : digits(sum.netB);
  const back = payer === 'A' ? digits(sum.netB) : digits(sum.netA);
  const row = back > 0 ? { l: `Sisa utang ${NAME(other(payer))}`, r: fmtR(back) } : left > 0 ? { l: `Sisa utang ${NAME(payer)}`, r: fmtR(left) } : { l: 'Semua lunas', r: '✓', col: accentLight() };
  return { date: todayLbl(), from: payer, to: other(payer), amount, sub: `Pembayaran · ${k} transaksi lunas`, sections: [{ head: 'Status', rows: [row] }] };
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
  return L.join('\n').trim();
}
function proofText(payer, amount, k, until, diff, sum){
  const fmt = fmtR;
  const left = payer === 'A' ? digits(sum.netA) : digits(sum.netB);
  const back = payer === 'A' ? digits(sum.netB) : digits(sum.netA);
  return [`*Hutang Lu* · ${todayLbl()}`, `${NAME(payer)} bayar *${fmt(amount)}* ke ${NAME(other(payer))} · ${k} transaksi lunas`,
    back > 0 ? `Sisa utang ${NAME(other(payer))}: ${fmt(back)}` : left > 0 ? `Sisa utang ${NAME(payer)}: ${fmt(left)}` : 'Semua lunas ✅'].join('\n');
}
