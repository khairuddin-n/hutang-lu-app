// ---------- Beranda ----------
function renderInfo(info){
  lastInfo = info;
  setMembers(info.members);
  if (info !== CACHED_INFO){      // data segar dari server: simpan untuk dibuka offline
    INFO_AT = 0; paintStale();
    try { const c = Object.assign({}, info); delete c.photos; store.set('hl_info', JSON.stringify({ t: Date.now(), info: c })); } catch (e) {}
  }
  statsStale = true;
  const s = info.summary;
  const nD = digits(s.netA), nP = digits(s.netB);
  let from = '', to = '', amt = 0;
  if (nD > 0){ from='A'; to='B'; amt=nD; } else if (nP > 0){ from='B'; to='A'; amt=nP; }
  // satu jawaban saja: siapa → siapa, berapa. Rincian kotor ada di halaman Bayar.
  const wasZero = $('bigAmt').dataset.zero === '1';
  $('who').innerHTML = from ? `${av(from, 56)}<span class="lane" aria-hidden="true"></span>${av(to, 56)}`
    : `<span class="pair">${av(ME === 'B' ? 'B' : 'A', 56)}${av(ME === 'B' ? 'A' : 'B', 56)}</span>`;
  $('who').setAttribute('aria-label', from ? `${NAME(from)} utang ke ${NAME(to)}` : 'Semua lunas');
  $('who').setAttribute('role', 'img');
  $('eyeBtn').classList.toggle('hide', !from);      // lunas: tidak ada nominal yang perlu disembunyikan
  if (from) { const a = $('bigAmt'), t = fmt(amt), was = a.dataset.t; if (t !== was || !a.textContent) roll(a, t, was); a.dataset.t = t; }
  else if (info.recent && !info.recent.length) $('bigAmt').textContent = fmt(0);
  else $('bigAmt').innerHTML = `<span class="stamp${wasZero ? '' : ' fresh'}" style="${wasZero ? 'animation:none' : ''}">LUNAS</span>`, $('bigAmt').dataset.t = '', $('bigAmt').removeAttribute('aria-label'), clearTimeout($('bigAmt')._rl);
  $('bigAmt').dataset.zero = from ? '0' : '1'; fitBig();
  $('payBtn').classList.toggle('hide', !from);
  // yang berutang: Bayar · yang ditalangin: Tagih
  const iOwe = from === ME;
  $('payBtn').innerHTML = `<span class="ms" aria-hidden="true" style="font-size:20px">${iOwe || !from ? 'payments' : 'request_quote'}</span>${iOwe || !from ? 'Bayar' : 'Tagih'}`;

  state.suggest = info.suggest || [];
  if (info.photos) setPhotos(info.photos);   // server lama
  syncPhotos(info.photoVer);

  setCatMap(info.catMap);
  if (info.sheetUrl) store.set('hl_sheet', info.sheetUrl);
  renderBad(info.bad || []);
  state.recent = info.open && info.open.n ? info.open.rows : info.recent || [];
  renderRecent();

  renderCal();
  histStale = true; payStale = true;
  if (view === 'hist') loadHist(true);          // misalnya habis hapus dari tab Riwayat
  if (view === 'stats' && S) loadStats(S.ym, true);
  if (view === 'pay') loadPay(true);
  renderSuggest();
}

// Baris sheet yang tidak (benar) terbaca: tampil supaya angka app dan sheet tidak beda diam-diam
function renderBad(bad){
  const box = $('badRows');
  box.classList.toggle('hide', !bad.length);
  if (!bad.length) { box.innerHTML = ''; return; }
  const url = store.get('hl_sheet') || '';
  box.innerHTML = `<details><summary><span class="ms" aria-hidden="true">warning</span><b>${bad.length} baris di sheet perlu dicek</b><span class="ms chev" aria-hidden="true">expand_more</span></summary>
    <div class="bl">${bad.map(b => `<div><b class="n">Baris ${b.row}</b><span>${esc(b.why)}</span></div>`).join('')}</div>
    ${url ? `<a class="chip" href="${esc(url)}" target="_blank" rel="noopener"><span class="ms" aria-hidden="true" style="font-size:18px">open_in_new</span>Buka sheet</a>` : ''}</details>`;
}

// Terakhir: catatan offline yang belum terkirim tampil paling atas
function renderRecent(){
  const I = lastInfo || {}, O = I.open, more = O && O.n > 5, rec = state.recent.slice(0, more ? 4 : 5);
  const net = I.summary ? digits(I.summary.netB) - digits(I.summary.netA) : 0, cr = net < 0 ? 'B' : 'A';   // cr = yang ditalangin; transaksi yang dibayar lawannya mengurangi
  const sgn = r => (r.by === cr ? 1 : -1), rest = more ? Math.abs(net) - Math.round(rec.reduce((a, r) => a + sgn(r) * (r.by === 'B' ? r.raw.H : r.raw.I), 0)) : 0;
  const pend = Q.map((x, qi) => { const p = x.payload, d = p.date.split('-').map(Number);
    return `<button class="tx pend ${x.err ? 'qerr' : ''}" data-q="${qi}" aria-label="${esc(p.desc)}, ${x.err ? 'gagal terkirim' : 'belum terkirim'}">${cicBy(p.desc, p.by)}
      <div class="m"><div class="t1">${esc(p.desc)}</div><div class="t2 n">${d[2]} ${MON[d[1]-1]}</div></div>
      <div class="e n"><b class="c-${p.by}">${fmt(p.mode==='split' ? p.total : p.amount)}</b><small><span class="ms" aria-hidden="true" style="font-size:16px">${x.err ? 'error' : 'cloud_off'}</span></small></div></button>`; }).join('');
  const done = O && !O.n && !Q.length && I.lastPay;      // semua lunas: struk pelunasan terakhir
  $('recH').textContent = done ? 'Pelunasan terakhir' : O && (O.n || Q.length) ? 'Belum lunas' : 'Terakhir';
  $('seeAll').textContent = done ? 'Riwayat bayar' : 'Lihat semua';
  $('seeAll').onclick = () => { if (done) return setView('pay'); if (O && O.n) { HS.st = 'open'; histStale = true; } setView('hist'); };
  if (done) {
    const l = I.lastPay;
    $('recentList').innerHTML = `<div class="lastpay"><div class="fl">${av(l.payer, 40)}<span class="lane2" aria-hidden="true"></span>${av(other(l.payer), 40)}</div>
      <div class="v n">${fmt(l.paid)}</div><div class="t2 n">${esc(l.when)}${l.n != null ? ` · ${l.n} transaksi` : ''}</div></div>`;
    return;
  }
  $('recentList').innerHTML = pend + (rec.length ? rec.map((r,i) => txHtml(r, i, 'recent', true, O && O.n && sgn(r) < 0)).join('') : (pend ? '' : none('receipt_long', 'Belum ada transaksi')))
    + (more ? `<button class="tx moretx" id="moreTx"><span class="m">${O.n - 4} lainnya</span><b class="n">${rest < 0 ? '−' : ''}${fmt(Math.abs(rest))}</b></button>` : '')
    + (O && O.n ? `<div class="rtot"><span>Total</span><span class="n">${fmt(Math.abs(net))}</span></div>` : '');
  if (more) $('moreTx').onclick = $('seeAll').onclick;
  bindTx($('recentList'), state.recent);
  if (state.newRow) { const i = rec.findIndex(r => r.row === state.newRow); state.newRow = 0; const e = i >= 0 && $('recentList').querySelector(`.tx[data-i="${i}"]`); if (e && !CALM.matches) { e.classList.add('fresh'); setTimeout(() => e.classList.remove('fresh'), 4000); } }
  $('recentList').querySelectorAll('.tx[data-q]').forEach(el => el.onclick = () => {
    const item = Q[+el.dataset.q]; if (!item) return;
    snack(item.err ? `Ditolak: ${item.err}` : 'Belum terkirim. Dikirim otomatis saat online.', 'Hapus', () => dropQ(item));
  });
}

const ago = d => d == null ? '' : d < 1 ? 'hari ini' : d < 45 ? `${d} hari lalu` : `${Math.floor(d / 30.4)} bulan lalu`;

// Satu baris transaksi (dipakai beranda & riwayat)
function txHtml(r, i, src, showDate, minus){
  // warna nominal = warna orang yang bayar (sama dengan avatar kecil di ikon)
  const w = r.raw, owed = r.by==='B' ? w.H : w.I;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(w.date) ? w.date.split('-').map(Number) : null;
  const dt = d ? d[2]+' '+MON[d[1]-1]+(showDate && d[0]!==new Date().getFullYear() ? ' '+d[0] : '') : '';
  return `<button class="tx ${r.paid?'paid':''}" data-i="${i}" aria-label="${esc(r.desc)}, ${dt}, dibayar ${esc(NAME(r.by))}, bagian ${esc(NAME(other(r.by)))} ${fmt(owed)}${r.paid ? ', lunas' : ''}">
    ${cicBy(r.desc, r.by)}
    <div class="m"><div class="t1">${esc(r.desc)}</div><div class="t2 n">${dt}</div></div>
    <div class="e n"><b class="${r.paid?'':'c-'+r.by}">${minus ? '−' : ''}${fmt(owed)}</b>${r.paid ? '<small style="color:var(--pri);display:flex;justify-content:flex-end"><span class="ms" aria-label="Lunas" style="font-size:16px">check_circle</span></small>' : ''}</div>
  </button>`;
}
function bindTx(box, list){ box.querySelectorAll('.tx[data-i]').forEach(el => el.onclick = () => openSheet(list[+el.dataset.i])); }

// Kalender bulan ini: warna = siapa yang bayar, ketuk tanggal → isinya
function renderCal(){
  const C = lastInfo && lastInfo.cal, box = $('calCard'); box.classList.toggle('hide', !C); if (!C) return;
  paintCal(box, C, (name, total) => `<button class="ch calh"><h2>${name}</h2><span class="n">${total}<span class="ms" aria-hidden="true">chevron_right</span></span></button>`);
  box.querySelector('.calh').onclick = () => setView('stats');
}
// dipakai Beranda dan Statistik; tanggal yang sedang dibuka diingat per kartu
const CALSEL = {};
function paintCal(box, C, head){
  const [y, m] = C.ym.split('-').map(Number), last = new Date(y, m, 0).getDate(), pad = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const now = new Date(), today = now.getFullYear() === y && now.getMonth() + 1 === m ? now.getDate() : 99, D = {};
  C.rows.forEach(r => { const d = +r.raw.date.slice(8); (D[d] = D[d] || []).push(r); });
  const val = r => r.by === 'B' ? r.raw.H : r.raw.I, sum = L => Math.round(L.reduce((a, r) => a + val(r), 0));
  const sel = CALSEL[box.id] = CALSEL[box.id] || {}; if (sel.ym !== C.ym || !D[sel.d]) sel.d = 0; sel.ym = C.ym;
  let h = ['S','S','R','K','J','S','M'].map(x => `<span class="wd" aria-hidden="true">${x}</span>`).join('');
  for (let d = 1; d <= last; d++) {
    const L = D[d], st = d === 1 && pad ? ` style="grid-column-start:${pad + 1}"` : '';
    if (!L) { h += `<span class="d ${d > today ? 'fut' : d === today ? 'now' : ''}"${st}>${d}</span>`; continue; }
    const a = L.some(r => r.by === 'A'), b = L.some(r => r.by === 'B');
    h += `<button class="d ${a && b ? 'both' : a ? 'bg-A' : 'bg-B'}" data-d="${d}"${st} aria-pressed="${sel.d === d}" aria-label="${d} ${MONF[m - 1]}, ${L.length} transaksi, ${fmt(sum(L))}">${d}</button>`;
  }
  box.innerHTML = `${head(MONF[m - 1], fmt(sum(C.rows)))}<div class="cal n">${h}</div><div class="calday"></div>`;
  const list = box.querySelector('.calday');
  const day = () => {
    const L = D[sel.d] || [];
    box.querySelectorAll('.d[data-d]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === sel.d));
    list.innerHTML = L.map((r, i) => txHtml(r, i, 'cal', true)).join(''); list.classList.toggle('on', !!L.length); bindTx(list, L);
  };
  box.querySelectorAll('.d[data-d]').forEach(b => b.onclick = () => { const d = +b.dataset.d; sel.d = sel.d === d ? 0 : d; day(); });
  day();
}
