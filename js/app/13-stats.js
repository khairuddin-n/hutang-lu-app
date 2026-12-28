// ---------- Tampilkan dulu dari data di HP, perbarui di belakang ----------
// Riwayat, Statistik, dan Lunasi dihitung dari salinan sheet terakhir (HL.peek), jadi langsung tampil tanpa menunggu internet.
// Salinan > 1 menit: ambil yang baru di belakang, gambar ulang hanya kalau isinya berubah. bg = penyegaran, bukan dibuka pengguna.
const SEEN = {}, SEQ = {};
function swr(fn, args, draw, wait, fail, bg){
  const id = SEQ[fn] = (SEQ[fn] || 0) + 1, key = d => JSON.stringify([args, d]), p = HL.peek && HL.peek(fn, args);
  if (p) {
    const k = key(p.data);
    if (!bg || SEEN[fn] !== k) { SEEN[fn] = k; draw(p.data, bg); }
    if (Date.now() - p.at < 60000 || infoLoading) return;      // sedang memuat info: renderInfo() yang menyegarkan
  } else if (!bg) wait();
  API.run.withSuccessHandler(d => { if (id !== SEQ[fn]) return; const k = key(d); if ((p || bg) && SEEN[fn] === k) return; SEEN[fn] = k; draw(d, !!p || bg); })
    .withFailureHandler(e => { if (id !== SEQ[fn]) return; if (isAuth(e)) needAuth(); if (!p && !bg) fail(e); })[fn](...args);
}

// ---------- Statistik ----------
const CAT_ICON = Object.fromEntries(CATS.map(c => [c[0], [c[1], c[2]]]));
let statsMonth = '';     // bulan terakhir yang dilihat, untuk kembali dari "Semua"
function loadStats(ym, bg){
  swr('getStats', [ym || ''], (s, bg) => { const was = S && !bg ? '' : null; statsStale = false; S = s; if (!s.all && s.ym) statsMonth = s.ym; renderStats(s);
      if (bg || s.empty) return;
      const box = $('statsBody'), t = $('stTot'); order(box, '.sch:not(.psvg) .bg', 40); order(box, '.wdg i', 7); enter(box); play(box, 'grow', 1700); if (t) roll(t, t.textContent, was); },
    () => {      // belum ada salinan di HP: kerangka dengan bentuk yang sama, supaya kepala halaman tidak melompat
      const d = new Date(); if (!S) $('mTitle').textContent = MONF[d.getMonth()] + ' ' + d.getFullYear();
      $('statsBody').innerHTML = '<section class="sth gh bleed edge"><div class="ch"><h2>Total talangan</h2></div><div class="sk" style="width:190px;height:35px;margin:2px 0 14px"></div><div class="sk" style="height:12px"></div><div class="sk" style="width:120px;height:20px;margin-top:8px"></div></section><section class="card"><div class="skr" role="status" aria-label="Memuat"><i></i><i></i><i></i><i></i></div></section>';
    }, e => errCard($('statsBody'), e, () => loadStats(ym)), bg);
}
// Pilih periode: lembar bawah berisi tahun (‹ 2026 ›), 12 bulan (bulan tanpa data redup), dan Semua waktu
const PER = { months: [], y: 0 };
function paintPeriod(){
  const has = new Set(PER.months), years = PER.months.map(k => +k.slice(0, 4));
  const yMin = Math.min(...years), yMax = Math.max(...years), sel = S ? S.ym : '', now = S_NOW();
  $('pyT').textContent = PER.y;
  $('pyPrev').disabled = PER.y <= yMin; $('pyNext').disabled = PER.y >= yMax;
  $('pGrid').innerHTML = MON.map((m, i) => { const k = PER.y + '-' + String(i + 1).padStart(2, '0');
    return `<button data-ym="${k}" class="${k === sel ? 'on' : ''} ${k === now ? 'now' : ''}" ${has.has(k) ? '' : 'disabled'} aria-pressed="${k === sel}" aria-label="${MONF[i]} ${PER.y}">${m}</button>`; }).join('');
  $('pGrid').querySelectorAll('button').forEach(b => b.onclick = () => { closeSheet(); loadStats(b.dataset.ym); });
  $('pAll').classList.toggle('on', sel === 'all');
}
$('mOpen').onclick = () => { if (!PER.months.length) return; PER.y = S && !S.all ? +S.ym.slice(0, 4) : +PER.months[0].slice(0, 4); paintPeriod(); showSheet('periodSheet'); };
$('pyPrev').onclick = () => { PER.y--; paintPeriod(); };
$('pyNext').onclick = () => { PER.y++; paintPeriod(); };
$('pAll').onclick = () => { closeSheet(); loadStats('all'); };
$('mPrev').onclick = () => S && !S.all && loadStats(S.prevYm);
$('mNext').onclick = () => S && !S.all && loadStats(S.nextYm);

// geser kiri/kanan di isi statistik = bulan sebelum/sesudah
(() => { let x0 = null, y0 = 0;
  $('statsBody').addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
  $('statsBody').addEventListener('touchend', e => {
    if (x0 == null || !S || S.all) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6 || e.target.closest('.sch')) return;
    if (dx < 0 && S.nextYm <= S.maxYm) loadStats(S.nextYm); else if (dx > 0 && S.prevYm >= S.minYm) loadStats(S.prevYm);
  }, { passive: true });
})();

const PP = () => ME === 'B' ? ['B', 'A'] : ['A', 'B'];   // yang membuka app duluan

// grafik batang bertumpuk per orang (harian untuk bulan, bulanan untuk Semua):
// garis bantu dengan skala, garis rata-rata, hari kosong bertitik, ketuk batang untuk rinciannya
const ticks = (v, span = v) => { let p = Math.pow(10, Math.floor(Math.log10(v || 1)) - 1), st = p; for (const m of [1, 2, 5, 10, 20, 50]) { st = m * p; if (span / st <= 4) break; } const o = []; for (let k = 1; k * st <= v; k++) o.push(k * st); return o; };   // angka bulat, tidak pernah melebihi data
const shortRp = n => n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : n >= 1e3 ? Math.round(n / 1e3) + ' rb' : '0';
function barChart(s){
  const W = 326, L = 0, R = 34, H = 150, n = s.bars.length, cw = (W - L - R) / n;
  const max = Math.max(...s.bars.map(b => b.del + b.dim), 1), top = max * 1.02, pp = PP(), val = (b, p) => p === 'A' ? b.dim : b.del;
  const y = v => H - v / top * H, bw = Math.min(cw * .72, 22);
  const today = new Date(), tKey = s.all ? S_NOW() : (s.ym === S_NOW() ? String(today.getDate()).padStart(2, '0') : '');
  const tick = s.all ? (n > 18 ? 3 : n > 9 ? 2 : 1) : 7;
  const yrAt = i => s.all && / \d\d$/.test(s.bars[i] ? s.bars[i].label : '');
  const lab = (b, i) => s.all ? (yrAt(i) || ((i % tick === 0 || i === n - 1) && !yrAt(i - 1) && !yrAt(i + 1)))
                              : (i === 0 || (i + 1) % tick === 1 && i > 0 || i === n - 1) && !(i === n - 2);
  const grid = [0, ...ticks(max)].map(v => `<line x1="0" x2="${W - R + 4}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" style="stroke:var(--line)" stroke-width="${v ? .6 : 1}" ${v ? 'stroke-dasharray="1 4" opacity=".8"' : ''}/>
    <text x="${W}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v ? shortRp(v) : '0'}</text>`).join('');
  const avgY = y(s.avg);
  return `<svg class="sch" viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="Grafik ${s.all ? 'per bulan' : 'harian'}">
    ${grid}
    ${s.avg > 0 ? `<line x1="0" x2="${W - R + 4}" y1="${avgY.toFixed(1)}" y2="${avgY.toFixed(1)}" style="stroke:var(--pri)" stroke-width="1" stroke-dasharray="4 4" opacity=".8"/>` : ''}
    ${s.bars.map((b, i) => { const cx = L + (i + .5) * cw, x = cx - bw / 2, tot = b.del + b.dim; let yy = H;
      const segs = tot ? pp.map((p, j) => { const h = val(b, p) / top * H; if (h <= 0) return ''; yy -= h;
        const isTop = pp.slice(j + 1).every(q => !val(b, q));
        return `<path d="${isTop ? `M${x.toFixed(1)},${(yy + h).toFixed(1)} V${(yy + Math.min(3, h)).toFixed(1)} q0,-3 3,-3 H${(x + bw - 3).toFixed(1)} q3,0 3,3 V${(yy + h).toFixed(1)} Z` : `M${x.toFixed(1)},${(yy + h).toFixed(1)} V${yy.toFixed(1)} H${(x + bw).toFixed(1)} V${(yy + h).toFixed(1)} Z`}" style="fill:var(--${p === 'A' ? 'dim' : 'del'})"/>`; }).join('')
        : `<circle cx="${cx.toFixed(1)}" cy="${H - 2}" r="1.5" style="fill:var(--outline)"/>`;
      return `<g class="bg" data-i="${i}">${segs}<rect x="${(cx - cw / 2).toFixed(1)}" y="0" width="${cw.toFixed(1)}" height="${H + 20}" fill="transparent"/></g>`; }).join('')}
    ${s.bars.map((b, i) => lab(b, i) ? `<text x="${(L + (i + .5) * cw).toFixed(1)}" y="${H + 15}" text-anchor="middle" ${b.k === tKey ? 'style="fill:var(--on);font-weight:700"' : ''}>${esc(b.label)}</text>` : '').join('')}
  </svg>`;
}
// ketuk batang → rincian hari/bulan itu di bawah grafik; ketuk lagi untuk menutup
function bindBars(s){
  const svg = document.querySelector('#statsBody .sch'), det = $('bDet'); if (!svg || !det) return;
  const idle = () => { det.innerHTML = `<span class="avgk"><i></i>rata-rata ${jt(s.avg)}/${s.avgLabel}</span>`; };
  let cur = -1; idle();
  svg.querySelectorAll('.bg').forEach(g => g.onclick = () => {
    const i = +g.dataset.i; cur = cur === i ? -1 : i;
    svg.querySelectorAll('.bg').forEach(x => x.style.opacity = cur < 0 || +x.dataset.i === cur ? 1 : .3);
    if (cur < 0) return idle();
    const b = s.bars[i], when = s.all ? MONF[Number(b.k.slice(5)) - 1] + ' ' + b.k.slice(0, 4) : `${Number(b.k)} ${s.short}`;
    det.innerHTML = `<b>${esc(when)}</b>` + (b.del + b.dim ? PP().map(p => `<span class="pp">${av(p, 18)}${fmt(p === 'A' ? b.dim : b.del)}</span>`).join('') : '<span class="t2">tidak ada transaksi</span>');
  });
}
// Perjalanan saldo: tinggi tiap sisi garis "lunas" ikut datanya. Di atas = A berutang ke B, di bawah = B berutang ke A,
// masing-masing ditulis dengan nama orangnya. Garis & area berwarna orang yang sedang berutang. Geser jari untuk membaca tanggal.
const PW = 326, PR = 34, PH = 140;
function pathGeo(s){
  const P = s.path, n = P.length, w = PW - PR, up = Math.max(...P.map(p => p.v), 0), dn = Math.max(...P.map(p => -p.v), 0),
      pad = 20, min = 10, room = PH - pad * 2, k0 = room / (up + dn || 1), hi = Math.min(room - min, Math.max(min, up * k0)), k = Math.min(up ? hi / up : 1e9, dn ? (room - hi) / dn : 1e9), mid = pad + hi;   // tinggi tiap sisi ikut datanya; pad = tempat nama
  return { P, n, w, up, dn, mid, x: i => n > 1 ? i / (n - 1) * w : w / 2, y: v => mid - v * k };
}
function pathChart(s){
  const { P, n, w, up, dn, mid, x, y } = pathGeo(s);
    const grid = ticks(Math.max(up, dn, 1), up + dn).flatMap(v => [v <= up ? v : 0, v <= dn ? -v : 0]).filter(v => v && Math.abs(y(v) - mid) > 13)
      .map(v => `<line x1="0" x2="${w + 4}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" style="stroke:var(--line)" stroke-width=".6" stroke-dasharray="1 4"/><text x="${PW}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${shortRp(Math.abs(v))}</text>`).join('');
  // potong garis di titik lunas supaya tiap potongan punya satu warna (orang yang berutang)
  const pts = [];
  P.forEach((p, i) => {
    if (i && P[i - 1].v * p.v < 0) { const t = P[i - 1].v / (P[i - 1].v - p.v); pts.push({ X: x(i - 1) + t * (x(i) - x(i - 1)), v: 0 }); }
    pts.push({ X: x(i), v: p.v });
  });
  const segs = []; let cur = null, last = 'Z';
  for (let i = 1; i < pts.length; i++) {
    const m = pts[i - 1].v + pts[i].v, who = m > 0 ? 'A' : m < 0 ? 'B' : last; last = who;
    if (!cur || cur.who !== who) { cur = { who, pts: [[pts[i - 1].X, y(pts[i - 1].v)]] }; segs.push(cur); }
    cur.pts.push([pts[i].X, y(pts[i].v)]);
  }
  if (!segs.length) segs.push({ who: P[0].v > 0 ? 'A' : P[0].v < 0 ? 'B' : 'Z', pts: [[x(0), y(P[0].v)], [x(0), y(P[0].v)]] });
  const col = k => k === 'A' ? 'dim' : k === 'B' ? 'del' : 'on2';
  const d = q => q.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  return `<svg class="sch psvg" viewBox="0 0 ${PW} ${PH + 8}" role="img" aria-label="Perjalanan saldo">
      ${grid}
    <text x="4" y="11" class="plab" style="fill:var(--dim)">${esc(NAME('A'))} utang ↑</text>
    <text x="4" y="${PH - 3}" class="plab" style="fill:var(--del)">${esc(NAME('B'))} utang ↓</text>
    ${segs.map(g => `<path d="${d(g.pts)} L${g.pts[g.pts.length - 1][0].toFixed(1)},${mid} L${g.pts[0][0].toFixed(1)},${mid} Z" style="fill:var(--${col(g.who)})" opacity=".12"/>`).join('')}
    <line x1="0" x2="${w + 4}" y1="${mid}" y2="${mid}" style="stroke:var(--on2)" stroke-width="1"/><text x="${PW}" y="${mid + 4}" text-anchor="end" style="fill:var(--on);font-weight:600">lunas</text>
    ${segs.map(g => `<path d="${d(g.pts)}" fill="none" style="stroke:var(--${col(g.who)})" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
    <line class="pcur" x1="0" x2="0" y1="0" y2="${PH}" style="stroke:var(--on2)" stroke-width=".75" opacity="0"/>
    <circle class="pdot" cx="${x(n - 1).toFixed(1)}" cy="${y(P[n - 1].v).toFixed(1)}" r="4" style="fill:var(--${col(P[n - 1].v > 0 ? 'A' : P[n - 1].v < 0 ? 'B' : 'Z')})"/>
    <rect class="phit" x="0" y="0" width="${w}" height="${PH}" fill="transparent"/>
  </svg>`;
}
const dLabel = iso => { const [yy, mm, dd] = iso.split('-').map(Number); return `${dd} ${MON[mm - 1]}${yy !== new Date().getFullYear() ? ' ' + String(yy).slice(2) : ''}`; };
const balTxt = (v, d) => `<b>${esc(d)}</b>` + (Math.round(v) ? `<span class="pp">${av(v > 0 ? 'A' : 'B', 18)}<span>${esc(NAME(v > 0 ? 'A' : 'B'))} utang <b>${fmt(Math.abs(v))}</b></span></span>` : '<span class="pp">lunas</span>');
function bindPath(s){
  const svg = document.querySelector('#statsBody .psvg'), det = $('pDet'); if (!svg || !det) return;
  const { P, n, w, x, y } = pathGeo(s);
  const show = i => { det.innerHTML = balTxt(P[i].v, i === n - 1 && P[i].d === todayIso() ? 'Hari ini' : dLabel(P[i].d)); };
  show(n - 1);
  const pick = ev => {
    const r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) / r.width * PW;
    const i = Math.max(0, Math.min(n - 1, Math.round(sx / w * (n - 1))));
    const c = svg.querySelector('.pcur'); c.setAttribute('x1', x(i)); c.setAttribute('x2', x(i)); c.setAttribute('opacity', 1);
    const d = svg.querySelector('.pdot'); d.setAttribute('cx', x(i)); d.setAttribute('cy', y(P[i].v));
    d.style.fill = `var(--${P[i].v > 0 ? 'dim' : P[i].v < 0 ? 'del' : 'on2'})`;
    show(i);
  };
  const hit = svg.querySelector('.phit');
  hit.addEventListener('pointerdown', e => { pick(e); hit.setPointerCapture(e.pointerId); });
  hit.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') pick(e); });
}

const S_NOW = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };

function renderStats(s){
  // periode di bar judul
  if (s.months) PER.months = s.months.map(m => m.ym);
  $('mTitle').textContent = s.all ? 'Semua waktu' : s.title;
  $('mPrev').disabled = s.all || s.prevYm < s.minYm;
  $('mNext').disabled = s.all || s.nextYm > s.maxYm;
  if (s.empty){ $('statsBody').innerHTML = '<section class="card">' + none('bar_chart', 'Belum ada data') + '</section>'; return; }
  const c = s.cur, p = s.prev, tot = x => x.del + x.dim;
  const ct = tot(c), pt = tot(p), chg = pt ? ct/pt - 1 : 0;
  const maxC = Math.max(...s.cats.map(x => x.total), 1);
  const pp = PP(), share = k => k === 'A' ? c.dim : c.del;
  const WD = ['Sen','Sel','Rab','Kam','Jum','Sab','Min'], wmax = Math.max(...s.wd), wtop = wmax > 0 ? s.wd.indexOf(wmax) : -1;
  const P = s.path, h = s.habit;
  $('statsBody').innerHTML = `
    <section class="sth gh bleed edge"><div class="wmb">${ROSE}</div>
      <div class="ch"><h2>Total talangan</h2>${!s.all && pt ? `<span class="n">${chg>0?'▲':'▼'} ${Math.abs(Math.round(chg*100))}% vs ${esc(p.label)}</span>` : ''}</div>
      <div class="n" id="stTot" style="font:800 32px/1.1 var(--display);letter-spacing:-.02em;margin:2px 0 14px">${fmt(ct)}</div>
      ${ct > 0 ? `<div class="split2">${pp.map(k => `<i class="bg-${k}" style="width:${share(k)/ct*100}%"></i>`).join('')}</div>
      <div class="split2l n">${pp.map((k, i) => `<span style="display:flex;align-items:center;gap:6px">${i ? '' : av(k, 20)}<b>${fmt(share(k))}</b>${i ? av(k, 20) : ''}</span>`).join('')}</div>` : '<div class="t2">Tidak ada transaksi</div>'}
    </section>

    ${ct > 0 ? `<section class="card">
      <div class="ch"><h2>${s.all ? 'Per bulan' : 'Harian'}</h2></div>
      ${barChart(s)}
      <div class="bdet n" id="bDet"></div>
    </section>` : ''}

    ${ct > 0 && s.cal ? '<section class="card" id="statCal"></section>' : ''}

    ${P.length > 1 ? `<section class="card">
      <div class="ch"><h2>Perjalanan saldo</h2></div>
      ${pathChart(s)}
      <div class="bdet n" id="pDet"></div>
    </section>` : s.since ? `<section class="card">
      <div class="ch"><h2>Perjalanan saldo</h2></div>
      <div class="t2">Tercatat mulai ${esc(dLabel(s.since))}</div>
    </section>` : ''}


    ${wtop >= 0 ? `<section class="card">
      <div class="ch"><h2>Hari jajan</h2></div>
      <div class="wdg">${s.wd.map((v, i) => `<div class="${i === wtop ? 'top' : ''}"><i style="height:${Math.max(4, v / wmax * 62).toFixed(0)}px"></i>${WD[i]}</div>`).join('')}</div>
    </section>` : ''}

    ${s.cats.length ? `<section class="card">
      <div class="ch"><h2>Kategori</h2></div>
      <div id="catList">${s.cats.map((x,i) => { const ic = CAT_ICON[x.name] || ['category','k-food']; return `
        <button class="catrow" data-c="${i}" aria-expanded="false">
          <span class="cic ${ic[1]}"><span class="ms" aria-hidden="true">${ic[0]}</span></span>
          <div class="m"><div class="t1"><span>${esc(x.name)}</span><span class="n">${fmt(x.total)}</span></div>
            <div class="pb"><i style="width:${(x.total/maxC*100).toFixed(1)}%"></i></div>
            <div class="t2">${x.n} transaksi</div></div>
          <span class="ms chev" aria-hidden="true">chevron_right</span>
        </button><div class="sub hide" data-sub="${i}"></div>`; }).join('')}</div>
    </section>

    <section class="card">
      <div class="ch"><h2>Paling sering</h2></div>
      ${s.places.map((x,i) => `<div class="rank">
        <span class="no n">${i+1}</span>${cic(x.name, 36)}
        <div class="m"><div style="font-size:15px">${esc(x.name)}</div><div class="t2">${x.n} kali</div></div>
        <span class="n" style="font-size:15px">${fmt(x.total)}</span></div>`).join('')}
    </section>` : ''}
    <div style="font-size:12px;color:var(--on2);padding:0 4px 80px">Angka = bagian yang ditalangin.</div>`;

  bindBars(s); bindPath(s);
  if ($('statCal')) paintCal($('statCal'), s.cal, () => '<div class="ch"><h2>Kalender</h2></div>');
  const cl = $('catList');
  if (cl) cl.querySelectorAll('button.catrow').forEach(b => b.onclick = () => {
    const i = +b.dataset.c, box = cl.querySelector(`[data-sub="${i}"]`), x = s.cats[i];
    const open = b.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
    box.classList.toggle('hide', !open);
    if (open) showItems(box, x, 20);
  });
}
function showItems(box, x, n){
  box.innerHTML = x.items.slice(0, n).map(t => `<div class="si n">
      ${av(t[2], 24)}
      <div class="m"><div>${esc(t[1])}</div><div class="t2">${esc(t[0])}</div></div>
      <span class="c-${t[2]}">${fmt(t[3])}</span></div>`).join('') +
    (n < x.items.length ? `<button class="more">Tampilkan ${Math.min(20, x.items.length-n)} lagi</button>` : '');
  const more = box.querySelector('.more'); if (more) more.onclick = () => showItems(box, x, n + 20);
}
