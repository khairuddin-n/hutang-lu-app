// ---------- Riwayat ----------
const HS = { all: [], q: '', st: '', by: '', cat: '', shown: 0, list: [] };
// Filter: satu chip per jenis (Status · Dibayar · Kategori). Ketuk → pilihan dari bawah; aktif → chip berisi nilainya + ×.
// Ada filter aktif → tombol × "hapus semua" di awal baris.
const HG = {
  st: { title: 'Status', all: 'Semua status', opts: () => [['open', 'Belum lunas', 'schedule', 'k-other'], ['paid', 'Lunas', 'check_circle', 'k-pay']] },
  by: { title: 'Dibayar', all: 'Semua', opts: () => (ME === 'B' ? ['B', 'A'] : ['A', 'B']).map(k => [k, NAME(k), null, null]) },
  cat: { title: 'Kategori', all: 'Semua kategori', opts: () => CATS.map(c => [c[0], c[0], c[1], c[2]]).concat([['Pelunasan', 'Pelunasan', 'handshake', 'k-other']]) }
};
function initHF(){
  const any = HS.st || HS.by || HS.cat;
  const val = g => { const o = HG[g].opts().find(x => x[0] === HS[g]); return o ? o[1] : ''; };
  $('hf').innerHTML = (any ? `<button class="fclr" id="hfClr" aria-label="Hapus semua filter"><span class="ms" aria-hidden="true">close</span></button>` : '') +
    ['st', 'by', 'cat'].map(g => HS[g]
      ? `<button class="fchip on" data-g="${g}" aria-label="${HG[g].title}: ${esc(val(g))}">${g === 'by' ? av(HS.by, 24) : `<span class="fv">${esc(val(g))}</span>`}<span class="ms fx" data-x="${g}" aria-label="Hapus filter ${HG[g].title}">close</span></button>`
      : `<button class="fchip" data-g="${g}">${HG[g].title}<span class="ms" aria-hidden="true">expand_more</span></button>`).join('');
  $('hf').querySelectorAll('.fchip').forEach(b => b.onclick = e => {
    const x = e.target.closest('[data-x]');
    if (x) { HS[x.dataset.x] = ''; filterHist(); return; }
    openHF(b.dataset.g);
  });
  const c = $('hfClr'); if (c) c.onclick = () => { HS.st = HS.by = HS.cat = ''; filterHist(); };
}
function openHF(g){
  const G = HG[g], cur = HS[g];
  $('fsT').textContent = G.title;
  $('fsList').innerHTML = [['', G.all, g === 'cat' ? 'apps' : null, 'k-other']].concat(G.opts()).map(([v, l, ic, k]) =>
    `<button class="fopt" data-v="${esc(v)}" aria-pressed="${cur === v}">${g === 'by' && v ? av(v, 36) : ic ? `<span class="cic ${k}"><span class="ms" aria-hidden="true">${ic}</span></span>` : '<span class="fsp"></span>'}<span>${esc(l)}</span>${cur === v ? '<span class="ms ck" aria-hidden="true">check</span>' : ''}</button>`).join('');
  $('fsList').querySelectorAll('.fopt').forEach(b => b.onclick = () => { HS[g] = b.dataset.v; closeSheet(); filterHist(); });
  showSheet('fSheet');
}
initHF();
$('hq').oninput = () => { clearTimeout(HS.t); HS.t = setTimeout(() => { HS.q = $('hq').value.trim().toLowerCase(); filterHist(); }, 200); };

function loadHist(bg){
  swr('getHistory', [], (rows, bg) => { const n = bg ? HS.shown : 0, y = window.scrollY; HS.all = rows || []; histStale = false; filterHist(); if (!bg) enter($('histList'));
      if (n > HS.shown) { while (HS.shown < Math.min(n, HS.list.length)) moreHist(); } if (bg) window.scrollTo(0, y); },
    () => { $('histList').innerHTML = '<section class="card"><div class="skr" role="status" aria-label="Memuat"><i></i><i></i><i></i><i></i></div></section>'; },
    e => errCard($('histList'), e, () => loadHist()), bg);
}
function filterHist(){
  initHF();
  HS.list = HS.all.filter(r => (!HS.q || r.desc.toLowerCase().includes(HS.q) || HL.group(r.desc).toLowerCase().includes(HS.q))
    && (!HS.st || (HS.st === 'paid') === r.paid)
    && (!HS.by || r.by === HS.by)
    && (!HS.cat || catOf(r.desc)[0] === HS.cat));
  const filtered = HS.q || HS.st || HS.by || HS.cat;
  $('histCount').textContent = filtered ? `${HS.list.length} dari ${HS.all.length}` : `${HS.all.length} transaksi`;
  HS.shown = 0; $('histList').innerHTML = '';
  if (!HS.list.length){ $('histList').innerHTML = '<section class="card">' + none('search', 'Tidak ada yang cocok') + '</section>'; return; }
  moreHist();
}
// tampilkan bertahap (60 baris per tahap) supaya ringan
function moreHist(){
  if (HS.shown >= HS.list.length) return;
  const end = Math.min(HS.list.length, HS.shown + 60), box = $('histList');
  for (let i = HS.shown; i < end; i++){
    const r = HS.list[i], key = r.ym || r.raw.date.slice(0,7);
    let sec = box.lastElementChild;
    if (!sec || sec.dataset.k !== key){
      const [y, mm] = key.split('-').map(Number);
      const rowsM = HS.list.filter(x => (x.ym || x.raw.date.slice(0,7)) === key);
      const tot = rowsM.reduce((a, x) => a + (isNaN(+x.raw.H) ? 0 : (x.by==='B' ? x.raw.H : x.raw.I)), 0);
      sec = document.createElement('section'); sec.className = 'card paper'; sec.dataset.k = key;
      sec.innerHTML = `<div class="mhead"><h2>${MONF[mm-1]} ${y}</h2><span class="n">${rowsM.length} transaksi · ${fmt(tot)}</span></div>`;
      box.appendChild(sec);
    }
    sec.insertAdjacentHTML('beforeend', txHtml(r, i, 'hist', true));
  }
  HS.shown = end;
  bindTx(box, HS.list);
}
if ('IntersectionObserver' in window)
  new IntersectionObserver(es => { if (es[0].isIntersecting && view === 'hist') moreHist(); }, { rootMargin: '600px' }).observe($('histMore'));
