// ---------- Pelunasan ----------
// Yang ditandai lunas selalu transaksi TERLAMA dulu (dua arah saling mengurangi).
// P.k = berapa transaksi pertama yang ditutup; P.amount = nominal transfer.
const P = { rows: [], log: [], payer: null, to: null, total: 0, cum: [0], k: 0, amount: 0, typed: '' };
$('payBtn').onclick = () => setView('pay');

function loadPay(bg){
  swr('getSettle', [], (d, bg) => {
      if (bg && (P.partial || P.assist || kpEl || document.querySelector('#payGo.arm, #payGo:disabled'))) { payStale = true; return; }      // sedang diisi: jangan diganti di tengah jalan
      setPay(d, true, bg); },
    () => { $('payBody').innerHTML = '<section class="card"><div class="empty">Memuat…</div></section>'; },
    e => errCard($('payBody'), e, () => loadPay()), bg);
}

// ketuk layar = struk langsung keluar semua, tidak perlu menunggu
$('vPay').addEventListener('pointerdown', () => { const x = document.querySelector('.pap.print'); if (x) x.classList.remove('print'); });

$('assistBtn').onclick = () => {
  P.assist = !P.assist;
  if (P.assist){ P.k = P.rows.length; P.amount = P.total; P.typed = fmtN(P.total); }
  renderPay(); window.scrollTo(0, 0);
};
function setPay(d, fresh, bg){
  payStale = false;
  if (fresh) P.assist = false;
  P.rows = d.rows || []; P.log = d.log || [];
  const T = P.rows.reduce((a, r) => a + (r.by==='B' ? r.amt : -r.amt), 0);   // + = Dimbo utang
  P.payer = T > 0.5 ? 'A' : T < -0.5 ? 'B' : null;
  P.to = P.payer ? other(P.payer) : null;
  P.total = Math.round(Math.abs(T));
  let c = 0;
  P.cum = [0].concat(P.rows.map(r => Math.round(c += (r.by !== P.payer ? r.amt : -r.amt))));
  if (fresh){ P.print = view === 'pay' && !bg; P.all = false; P.partial = false; P.k = P.rows.length; P.amount = P.total; P.typed = P.total ? fmtN(P.total) : ''; }
  renderPay();
}

// pilihan terdekat untuk nominal t: yang tertutup ≤ t dan ≥ t (kalau seri, ambil yang menutup lebih banyak transaksi)
function payOptions(t){
  let lo = null, hi = null;
  P.cum.forEach((c, k) => {
    if (c < 0 || c > P.total) return;
    if (c <= t && (!lo || c > lo.c || (c === lo.c && k > lo.k))) lo = { k, c };
    if (c >= t && (!hi || c < hi.c || (c === hi.c && k > hi.k))) hi = { k, c };
  });
  if (lo && Math.abs(lo.c - t) < 1) return [Object.assign(lo, { tag:'pas' })];
  if (hi && Math.abs(hi.c - t) < 1) return [Object.assign(hi, { tag:'pas' })];
  return [lo && Object.assign(lo, { tag:'di bawah' }), hi && Object.assign(hi, { tag:'di atas' })].filter(Boolean);
}
const untilLabel = k => k ? P.rows[k-1].label : '';
// batas yang tidak masuk akal: justru pihak lain yang utang, atau lebih mahal dari lunasi semua
const offMsg = k => P.cum[k] < 0 ? 'Tidak bisa berhenti di sini' : 'Lebih dari total, pilih Semua';

function setAmount(v){
  P.amount = Math.max(0, Math.round(v || 0));
  const o = payOptions(P.amount); P.k = o.length ? o[0].k : 0;
  paintPay();
}
const payFull = () => Math.abs(P.amount - P.total) < 1 && P.k === P.rows.length;
const setTyped = v => { P.typed = v ? fmtN(v) : ''; const x = $('payAmt'); if (x) x.value = P.typed; };

// Kerangka halaman Bayar. Bagian yang berubah saat mengetik digambar di paintPay(), jadi kolom nominal tidak ikut dibuat ulang.
function renderPay(){
  const body = $('payBody'), pr = !P.print ? '' : P.printed ? ' print prq' : ' print';      // struk tercetak saat halaman dibuka: pelan sekali per buka app, sesudahnya cepat
  if (P.print) P.printed = true; P.print = false;
  $('shareBtn').classList.toggle('hide', !P.payer);
  if (!P.payer){
    $('assistBtn').classList.add('hide');
    $('payTitle').textContent = 'Lunasi';
    const a = ME === 'B' ? 'B' : 'A';
    body.innerHTML = `<div class="slot"></div><div class="paper pap z${pr}"><div class="wmb">${ROSE}</div><div class="fl">${av(a, 60)}${av(other(a), 60)}</div><span class="stamp">LUNAS</span></div>` + logCard();
    bindLog(); return;
  }
  const mine = P.payer === ME;      // aku yang bayar, atau aku yang menerima (tagih)
  const ro = !mine && !P.assist;     // penerima: hanya lihat & tagih, kecuali buka mode bantu catat
  $('payTitle').textContent = mine ? 'Bayar' : P.assist ? 'Bantu catat' : 'Tagih';
  $('assistBtn').classList.toggle('hide', mine);
  $('assistBtn').innerHTML = P.assist ? `<span class="ms" aria-hidden="true" style="font-size:18px">close</span>Batal` : `<span class="ms" aria-hidden="true" style="font-size:18px">edit</span>Catat bayaran`;
  $('shareBtn').classList.toggle('hide', ro);
  body.innerHTML = `
    <div class="slot"></div>
    <div class="paper pap${pr}"><div class="wmb">${ROSE}</div>
    <div class="fl" role="img" aria-label="${esc(NAME(P.payer))} bayar ke ${esc(NAME(P.to))}, ${fmt(P.total)}">${av(P.payer, 60)}<span class="lane" aria-hidden="true"></span>${av(P.to, 60)}</div>
    <div class="amt n" style="font-size:min(46px, calc((100vw - 90px) / ${(fmt(P.total).length * .58).toFixed(2)}))">${fmt(P.total)}</div>
    <div class="cnt">${P.rows.length} transaksi</div>
    ${mine && bankOf(P.to) ? `<button class="bank" id="payBank" aria-label="Salin nomor rekening ${esc(NAME(P.to))}"><span class="m"><small>${esc([bankOf(P.to).b, NAME(P.to)].filter(Boolean).join(' · '))}</small><b class="n">${esc(bankOf(P.to).n)}</b></span><span class="ms" aria-hidden="true">content_copy</span></button>` : ''}
    ${ro ? `<button class="btn fill" id="billWa" style="width:100%"><span class="ms" aria-hidden="true" style="font-size:20px">send</span>Kirim tagihan</button>` : `
    <div class="tear"></div>
    <section class="card">
      <div class="inp big"><span class="pre">Rp</span><input id="payAmt" class="n" inputmode="none" enterkeyhint="done" autocomplete="off" data-calc placeholder="0" aria-label="Nominal transfer"></div>
      <div id="payPart"></div>
    </section>
    <div id="paySum"></div>
    <button class="btn fill" id="payGo" style="width:100%"></button>`}
    <div class="tear"></div>
    <section class="card">
      <div class="ch"><h2>Transaksi</h2></div>
      <div id="payList"></div>
    </section>
    </div>
    ${logCard()}`;

  const inp = $('payAmt');
  if (inp){
    inp.value = P.typed;
    inp.oninput = () => {
      P.typed = inp.value;
      clearTimeout(P._t);
      P._t = setTimeout(() => { const v = num(P.typed); P.partial = true; setAmount(isNaN(v) ? 0 : v); }, 350);
    };
    $('payGo').onclick = payGo;
  }
  const pb0 = $('payBank'); if (pb0) pb0.onclick = async () => { const ok = await copyText(bankOf(P.to).n.replace(/[ -]/g, '')); snack(ok ? 'Nomor disalin' : 'Gagal menyalin'); };
  const bw = $('billWa'); if (bw) bw.onclick = () => openShare('Tagihan', billText, billCard, true);
  bindLog();
  paintPay();
}

function paintPay(){
  if (!P.payer || !$('payList')) return;
  const ro = P.payer !== ME && !P.assist, k = P.k, cover = P.cum[k], diff = P.amount - cover;
  const kk = ro ? 0 : k, full = payFull();
  // alat bayar sebagian: muncul kalau diminta, atau kalau nominal bukan "semua"
  const part = $('payPart');
  if (part){
    if (!P.partial && full) part.innerHTML = `<button class="linkbtn" id="payPartBtn" style="margin-top:12px">Bayar sebagian</button>`;
    else {
      const ends = [];
      P.rows.forEach((r, i) => {
        const x = parseLbl(r.label), name = x.m >= 0 ? MON[x.m] + (x.y !== new Date().getFullYear() ? ' ' + String(x.y).slice(2) : '') : '?';
        const last = ends[ends.length-1];
        if (last && last.name === name) { last.k = i + 1; last.c = P.cum[i+1]; } else ends.push({ name, k: i + 1, c: P.cum[i+1] });
      });
      const opts = P.amount > 0 ? payOptions(P.amount) : [];
      part.innerHTML = `
        <div class="amts">
          <button class="chip ${full ? 'on' : ''}" data-a="${P.total}">Semua</button>
          ${ends.length > 1 ? ends.map(e => `<button class="chip ${e.k===k && Math.abs(P.amount-e.c)<1 && !full ? 'on' : ''}" data-mk="${e.k}" ${e.c<0 || e.c>P.total ? 'data-off="1" style="opacity:.45"' : ''}>s.d. ${e.name}</button>`).join('') : ''}
        </div>
        ${opts.length && opts[0].tag !== 'pas' ? `<div style="margin-top:6px">${opts.map(o => `
          <button class="opt ${o.k===k?'on':''}" data-k="${o.k}">
            <span class="rd"></span>
            <div class="m"><div class="t1 n">${fmt(o.c)}</div><div class="t2">${o.k} transaksi lunas</div></div>
            <span class="tag">${o.tag}</span>
          </button>`).join('')}</div>` : ''}`;
    }
  }
  const sum = $('paySum');
  if (sum) sum.innerHTML = P.amount > 0 && !full ? `<section class="card">
      <div class="sum n">
        <div><span>Lunas</span><span>${k} transaksi</span></div>
        ${Math.abs(diff) >= 1 ? `<div><span>${diff>0?'Lebih':'Kurang'}</span><span>${fmt(Math.abs(diff))}</span></div>` : ''}
        <div><span>Sisa</span><span style="font-weight:600">${fmt(Math.max(0, P.total - P.amount))}</span></div>
      </div>
    </section>` : '';
  // awalnya cukup 5 baris (kalau bayar sebagian: sampai batas centang + 2), sisanya lewat "Lihat semua"
  const lim = P.all ? P.rows.length : P.partial || !full ? Math.max(kk + 2, 5) : 5;
  $('payList').innerHTML = P.rows.slice(0, lim).map((r, i) => {
      const inn = i < kk, sign = r.by !== P.payer ? 1 : -1;
      return (i === kk && kk > 0 ? '<div class="cut"></div>' : '') + `
      <button class="ur ${inn?'in':''} ${ro?'ro':''}" data-i="${i}" ${ro?'tabindex="-1"':''} aria-pressed="${inn}">
        <span class="ck">${inn ? '<span class="ms" aria-hidden="true">check</span>' : ''}</span>
        ${cicBy(r.desc, r.by, 32)}
        <div class="m"><div class="t1">${esc(r.desc)}</div><div class="t2">${esc(r.label)}</div></div>
        <div class="e n"><span class="c-${r.by}">${sign>0?'':'−'}${fmt(r.amt)}</span><small>${P.cum[i+1]<0?'−':''}${fmt(Math.abs(P.cum[i+1]))}</small></div>
      </button>`; }).join('') +
    (!P.all && P.rows.length > lim ? `<button class="more" id="payAll">Lihat semua (${P.rows.length})</button>` : '');

  const body = $('payBody');
  const pb = $('payPartBtn'); if (pb) pb.onclick = () => { P.partial = true; paintPay(); const x = $('payAmt'); x.focus(); x.select(); };
  body.querySelectorAll('.chip[data-mk]').forEach(b => b.onclick = () => {
    const nk = +b.dataset.mk;
    if (b.dataset.off) return snack(offMsg(nk));
    P.k = nk; P.amount = P.cum[nk]; setTyped(P.amount); paintPay();
  });
  body.querySelectorAll('.chip[data-a]').forEach(b => b.onclick = () => { P.partial = false; setTyped(P.total); P.k = P.rows.length; P.amount = P.total; paintPay(); });
  // pilih salah satu = transfer pas sebesar itu
  body.querySelectorAll('.opt').forEach(b => b.onclick = () => { P.k = +b.dataset.k; P.amount = P.cum[P.k]; setTyped(P.amount); paintPay(); });
  body.querySelectorAll('.ur:not(.ro)').forEach(b => b.onclick = () => {
    const i = +b.dataset.i, nk = (i + 1 === P.k) ? i : i + 1;   // tap baris terakhir yang tercentang = mundur satu
    if (P.cum[nk] < 0 || P.cum[nk] > P.total) return snack(offMsg(nk));
    P.partial = true; P.k = nk; P.amount = P.cum[nk]; setTyped(P.amount);   // nominal ikut batas yang dipilih
    paintPay();
  });
  const all = $('payAll'); if (all) all.onclick = () => { P.all = true; paintPay(); };

  const go = $('payGo');
  if (go){
    go.classList.remove('arm'); go.disabled = !(P.amount > 0);
    go.innerHTML = P.amount > 0 ? `<span class="ms" aria-hidden="true" style="font-size:20px">task_alt</span>Catat ${fmt(P.amount)}` : 'Isi nominal dulu';
  }
}

function logCard(){
  if (!P.log.length) return '';
  const show = P.logAll ? P.log : P.log.slice(0, 3);   // 3 terakhir dulu, sisanya lewat "Lihat semua"
  return `<section class="card"><div class="ch"><h2>Riwayat bayar</h2></div>
    ${show.map((l, i) => `<div class="lg">
      ${av(l.payer, 32)}
      <div class="m"><div class="n">${fmt(l.paid)}</div>
        <div class="t2 n">${esc(l.when)}${l.n != null ? ` · ${l.n} transaksi` : ''}</div></div>
      ${i===0 && l.undo !== false ? `<button class="undo" data-row="${l.row}">Batalkan</button>` : ''}
    </div>`).join('')}${!P.logAll && P.log.length > 3 ? `<button class="more" id="logAll">Lihat semua (${P.log.length})</button>` : ''}</section>`;
}
function bindLog(){
  const la = $('logAll'); if (la) la.onclick = () => { P.logAll = true; const c = la.closest('section'); c.outerHTML = logCard(); bindLog(); };
  const u = document.querySelector('#payBody .undo'); if (!u) return;
  u.onclick = () => {
    if (!u.classList.contains('arm')){ u.classList.add('arm'); u.textContent = 'Yakin?'; return; }
    u.disabled = true; u.innerHTML = '<span class="spin" style="width:14px;height:14px"></span>';
    API.run
      .withSuccessHandler(res => { renderInfo(res.info); setPay(res.settle, true); snack(`Dibatalkan: ${res.restored} transaksi kembali belum lunas`); })
      .withFailureHandler(e => { u.disabled = false; u.classList.remove('arm'); u.textContent = 'Batalkan'; snack(errMsg(e)); })
      .undoSettle(u.dataset.row);
  };
}

function payGo(){
  const go = $('payGo');
  if (!(P.amount > 0) || go.disabled) return;
  if (!go.classList.contains('arm')){
    go.classList.add('arm');
    go.innerHTML = `Yakin? ${av(P.payer, 24)}<span class="ms" aria-hidden="true" style="font-size:18px">arrow_forward</span>${av(P.to, 24)} ${fmt(P.amount)}`;
    return;
  }
  go.disabled = true; go.innerHTML = '<span class="spin"></span>'; const fl = document.querySelector('.pap .fl'); if (fl) { fl.classList.add('paying'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  const payer = P.payer, amount = P.amount, nk = P.k, until = untilLabel(P.k);
  API.run
    .withSuccessHandler(res => {
      renderInfo(res.info);
      setPay(res.settle, true);
      setView('home');
      const id = res.settle.log[0] && res.settle.log[0].row;
      snack(`Tercatat ${fmt(amount)}`, 'Batalkan', () => API.run
        .withSuccessHandler(x => { closeSheet(); renderInfo(x.info); setPay(x.settle, true); snack('Pelunasan dibatalkan'); }).withFailureHandler(failSnack)
        .undoSettle(id));
      // lunas semua: biarkan cap LUNAS terlihat dulu sebelum lembar bukti menutupinya
      const all = !digits(res.info.summary.netA) && !digits(res.info.summary.netB);
      setTimeout(openShare, all && !CALM.matches ? 1100 : 0, payer === ME ? 'Bukti bayar' : 'Konfirmasi terima', () => proofText(payer, amount, nk, until, res.diff, res.info.summary),
        () => proofCard(payer, amount, nk, res.info.summary), false);
    })
    .withFailureHandler(e => { if (fl) fl.classList.remove('paying'); go.disabled = false; go.classList.remove('arm'); snack(errMsg(e)); renderPay(); })
    .settle({ payer, amount, rows: P.rows.slice(0, P.k).map(r => ({ row: r.row, key: r.key })), cover: P.cum[P.k] });
}
