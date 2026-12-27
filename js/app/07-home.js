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
  state.recent = info.recent || [];
  renderRecent();

  const m = info.month;
  $('monthCard').classList.toggle('hide', !m);
  if (m){
    const chg = m.prev ? m.total / m.prev - 1 : 0;
    $('monthCard').innerHTML = `${ROSE}<button class="mcard">
      <div class="m"><div style="font-size:13px;color:var(--on2)">Talangan bulan ini</div>
        <div class="v n">${fmt(m.total)}</div>
        <div class="t2 n">${m.n} transaksi${m.prev ? ` · <span class="${chg>0?'up':'down'}">${chg>0?'▲':'▼'} ${Math.abs(Math.round(chg*100))}%</span>` : ''}</div></div>
      <span class="ms" aria-hidden="true" style="color:var(--on2)">chevron_right</span></button>
      ${m.total > 0 ? (() => {
        const a = ME === 'B' ? ['B', m.del] : ['A', m.dim], b = ME === 'B' ? ['A', m.dim] : ['B', m.del];
        const pa = a[1] / (m.total || 1) * 100;
        return `<div class="split2"><i class="bg-${a[0]}" style="width:${pa}%"></i><i class="bg-${b[0]}" style="width:${100-pa}%"></i></div>
          <div class="split2l n"><span style="display:flex;align-items:center;gap:6px">${av(a[0], 20)}<b>${fmt(a[1])}</b></span><span style="display:flex;align-items:center;gap:6px"><b>${fmt(b[1])}</b>${av(b[0], 20)}</span></div>`; })() : ''}`;
    $('monthCard').querySelector('button').onclick = () => setView('stats');
  }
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
  const rec = state.recent.slice(0, 5);
  const pend = Q.map((x, qi) => { const p = x.payload, d = p.date.split('-').map(Number);
    return `<button class="tx pend ${x.err ? 'qerr' : ''}" data-q="${qi}" aria-label="${esc(p.desc)}, ${x.err ? 'gagal terkirim' : 'belum terkirim'}">${cicBy(p.desc, p.by)}
      <div class="m"><div class="t1">${esc(p.desc)}</div><div class="t2 n">${d[2]} ${MON[d[1]-1]}</div></div>
      <div class="e n"><b class="c-${p.by}">${fmt(p.mode==='split' ? p.total : p.amount)}</b><small><span class="ms" aria-hidden="true" style="font-size:16px">${x.err ? 'error' : 'cloud_off'}</span></small></div></button>`; }).join('');
  $('recentList').innerHTML = pend + (rec.length ? rec.map((r,i) => txHtml(r, i, 'recent', true)).join('') : (pend ? '' : '<div class="empty">Belum ada transaksi</div>'));
  bindTx($('recentList'), state.recent);
  if (state.newRow) { const i = rec.findIndex(r => r.row === state.newRow); state.newRow = 0; const e = i >= 0 && $('recentList').querySelector(`.tx[data-i="${i}"]`); if (e && !CALM.matches) { e.classList.add('fresh'); setTimeout(() => e.classList.remove('fresh'), 4000); } }
  $('recentList').querySelectorAll('.tx[data-q]').forEach(el => el.onclick = () => {
    const item = Q[+el.dataset.q]; if (!item) return;
    snack(item.err ? `Ditolak: ${item.err}` : 'Belum terkirim. Dikirim otomatis saat online.', 'Hapus', () => dropQ(item));
  });
}

const ago = d => d == null ? '' : d < 1 ? 'hari ini' : d < 45 ? `${d} hari lalu` : `${Math.floor(d / 30.4)} bulan lalu`;

// Satu baris transaksi (dipakai beranda & riwayat)
function txHtml(r, i, src, showDate){
  // warna nominal = warna orang yang bayar (sama dengan avatar kecil di ikon)
  const w = r.raw, owed = r.by==='B' ? w.H : w.I;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(w.date) ? w.date.split('-').map(Number) : null;
  const dt = d ? d[2]+' '+MON[d[1]-1]+(showDate && d[0]!==new Date().getFullYear() ? ' '+d[0] : '') : '';
  return `<button class="tx ${r.paid?'paid':''}" data-i="${i}" aria-label="${esc(r.desc)}, ${dt}, dibayar ${esc(NAME(r.by))}, bagian ${esc(NAME(other(r.by)))} ${fmt(owed)}${r.paid ? ', lunas' : ''}">
    ${cicBy(r.desc, r.by)}
    <div class="m"><div class="t1">${esc(r.desc)}</div><div class="t2 n">${dt}</div></div>
    <div class="e n"><b class="${r.paid?'':'c-'+r.by}">${fmt(owed)}</b>${r.paid ? '<small style="color:var(--pri);display:flex;justify-content:flex-end"><span class="ms" aria-label="Lunas" style="font-size:16px">check_circle</span></small>' : ''}</div>
  </button>`;
}
function bindTx(box, list){ box.querySelectorAll('.tx[data-i]').forEach(el => el.onclick = () => openSheet(list[+el.dataset.i])); }
$('seeAll').onclick = () => setView('hist');
