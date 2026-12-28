const $ = id => document.getElementById(id);
const fmtN = n => Math.round(n).toLocaleString('id-ID');
const normAmt = v => { if (v == null || v === '') return ''; const n = num(String(v)); return n > 0 ? fmtN(n) : ''; };
const fmtR = n => 'Rp' + fmtN(n);
const jtR = n => n >= 1e6 ? 'Rp' + (n/1e6).toLocaleString('id-ID',{maximumFractionDigits:1}) + ' jt' : 'Rp' + Math.round(n/1e3) + ' rb';
// Mode sembunyi nominal (ikon mata): semua angka tampil "Rp•••••", kecuali di form isian (pakai fmtR) & teks yang dibagikan
let HIDE = false; try { HIDE = localStorage.getItem('hl_hide') === '1'; } catch (e) {}
const MASK = 'Rp•••••';
const fmt = n => HIDE ? MASK : fmtR(n);
const jt = n => HIDE ? MASK : jtR(n);
const store = {
  get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
  set(k,v){ if (store.off) return; try { localStorage.setItem(k,v); } catch(e){} },      // off: sedang pindah sheet, data sheet lama jangan menimpa
  del(...ks){ ks.forEach(k => { try { localStorage.removeItem(k); } catch(e){} }); }
};
// Link pribadi lama (#k=…) → mode jembatan lewat Apps Script, tanpa login Google (HP Delpus)
(() => { const m = location.hash.match(/k=([A-Za-z0-9]{20,})/); if (m) { store.set('hl_key', m[1]); store.del('hl_join'); history.replaceState(null, '', location.pathname + location.search); } })();
const OLDLINK = !!store.get('hl_key') && !store.get('hl_email');
// HP link lama membuka undangan → pindah ke login Google. Kuncinya disimpan sampai login berhasil; catatan yang belum terkirim ikut pindah.
const MOVING = OLDLINK && (/join=[A-Za-z0-9_-]{20,}/.test(location.hash) || !!store.get('hl_join'));
const RELAY = OLDLINK && !MOVING;
if (RELAY) {
  HLG.useRelay(HL_CONFIG.relayUrl, store.get('hl_key'));
  if (store.get('hl_relay') !== '3') { store.del('hl_me', 'me', 'hl_info', 'hl_photos', 'hl_photover', 'hl_cats', 'hl_queue', 'hl_sheet', 'hl_sav', 'hl_mems', 'hl_sid'); store.set('hl_relay', '3'); }
} else if (MOVING) {
  const q = store.get('hl_queue'), sid = store.get('hl_sid'); if (sid && q && q !== '[]') store.set('hl_lost_' + sid, q);
  store.del('hl_me', 'me', 'hl_info', 'hl_queue', 'hl_mems', 'hl_sid', 'hl_db', 'hl_relay', 'hl_draft');
} else if (!store.get('hl_sid')) store.del('hl_key', 'hl_me', 'me', 'hl_info', 'hl_photos', 'hl_photover', 'hl_cats', 'hl_queue', 'hl_sheet', 'hl_sav', 'hl_mems');
const esc = s => String(s==null?'':s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Dua anggota pertama di sheet = slot 'A' dan 'B'. Nama tampil dari tab Anggota (disimpan juga di HP).
let MEMS = {}; try { MEMS = JSON.parse(localStorage.getItem('hl_mems') || '{}') || {}; } catch (e) {}
const NAME = p => (MEMS[p] && MEMS[p].name) || (p === 'A' ? 'Kamu' : 'Pasangan');
const ini = p => (NAME(p).trim()[0] || '?').toUpperCase();
const other = p => p==='A' ? 'B' : 'A';
const MON = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const MONF = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const digits = s => { const m = String(s||'').replace(/[^\d]/g,''); return m ? parseInt(m,10) : 0; };
// Foto profil (dari server, disimpan juga di HP supaya langsung tampil)
let PHOTOS = {}; try { PHOTOS = JSON.parse(store.get('hl_photos') || '{}') || {}; } catch (e) {}
// foto profil ikut ke semua sheet: diingat per email { email: { u, v } }, v = waktu foto diganti
let FACES = {}; try { FACES = JSON.parse(store.get('hl_faces') || '{}') || {}; } catch (e) {}
const faceKey = p => String((MEMS[p] && MEMS[p].email) || '').toLowerCase();
const faceOf = p => PHOTOS[p] || ((FACES[faceKey(p)] || {}).u) || '';
function rememberFaces(ph, ver){
  let ch = false;
  ['A', 'B'].forEach(s => { const e = faceKey(s), v = Number((ver || {})[s] || 0);
    if (e && v && (!FACES[e] || v > FACES[e].v)) { FACES[e] = { u: (ph || {})[s] || '', v }; ch = true; } });
  if (ch) { store.set('hl_faces', JSON.stringify(FACES)); paintAvs(); }
}
// foto saya di sheet ini lebih lama dari yang terakhir saya pasang di sheet lain → kirim ke sheet ini
let facePushing = false;
function pushMyFace(ver){
  const f = FACES[faceKey(ME)];
  if (RELAY || !ME || !f || facePushing || Number((ver || {})[ME] || 0) >= f.v) return;
  facePushing = true;
  API.run.withSuccessHandler(r => { facePushing = false; setPhotos(r.photos); store.set('hl_photover', JSON.stringify(r.ver)); rememberFaces(r.photos, r.ver); })
    .withFailureHandler(() => { facePushing = false; }).setPhoto(f.u);
}
const face = p => faceOf(p) ? `<img src="${faceOf(p)}" alt="">` : `<b class="ini">${esc(ini(p))}</b>`;
const av = (p, s=32) => `<span class="av ${p}" role="img" aria-label="${esc(NAME(p))}" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.42)}px;border-width:${s >= 64 ? 4 : s <= 24 ? 2 : 2.5}px" title="${esc(NAME(p))}">${face(p)}</span>`;
// gambar ulang semua avatar yang sudah ada di halaman
const paintAvs = () => document.querySelectorAll('span.av.A, span.av.B').forEach(e => {
  const p = e.classList.contains('A') ? 'A' : 'B';
  e.innerHTML = face(p); e.setAttribute('aria-label', NAME(p)); e.title = NAME(p);
  if (!e.style.fontSize) e.style.fontSize = Math.round(e.offsetWidth * .42 || 16) + 'px';
});
paintAvs();   // avatar yang ditulis langsung di HTML (pilihan pembayar, pilih pengguna)
function setPhotos(ph){
  if (!ph) return;
  const j = JSON.stringify(ph);
  if (j === JSON.stringify(PHOTOS)) return;
  PHOTOS = ph; store.set('hl_photos', j); paintAvs();
}

// ---------- Banyak sheet: data sheet yang tidak aktif disimpan utuh di hl_bk_<sid>. ----------
// muat ulang app untuk sheet lain. Entri riwayat milik lapisan yang terbuka dirapikan DULU: history.go yang jalan
// saat halaman sedang dimuat ulang akan membatalkan pemuatan itu, dan layar tertinggal di sheet lama.
function restart(){
  store.off = true; clearTimeout(syncT); document.documentElement.style.pointerEvents = 'none';
  const k = depth, go = () => location.replace(location.pathname); depth = 0;
  if (!k) return go();
  let t = 0; const done = () => { clearTimeout(t); window.removeEventListener('popstate', done); go(); };
  window.addEventListener('popstate', done); t = setTimeout(done, 600);
  skipPop++; history.go(-k);
}
const BK_KEYS = ['hl_sid', 'me', 'hl_mems', 'hl_info', 'hl_photos', 'hl_photover', 'hl_cats', 'hl_queue', 'hl_sheet', 'hl_draft', 'by', 'hl_oldstate'];
const bkJSON = (k, d) => { try { return JSON.parse(store.get(k) || '') || d; } catch (e) { return d; } };
const bkList = () => bkJSON('hl_books', []).filter(x => typeof x === 'string');
function bkListed(sid){ if (!sid) return; const l = bkList(); if (!l.includes(sid)) { l.push(sid); store.set('hl_books', JSON.stringify(l)); } }
function bkSnap(){ const o = {}; BK_KEYS.forEach(k => { const v = store.get(k); if (v != null) o[k] = v; }); return o; }
function bkStash(){ const sid = store.get('hl_sid'); if (!sid) return null; bkListed(sid); store.set('hl_bk_' + sid, JSON.stringify(bkSnap())); return sid; }
function bkClear(){ store.del(...BK_KEYS); }
function bkOpen(sid){                       // pindah sheet: simpan yang aktif, pasang yang dituju, muat ulang
  bkStash(); bkClear();
  const o = bkJSON('hl_bk_' + sid, {}); Object.keys(o).forEach(k => store.set(k, o[k]));
  store.set('hl_sid', sid); store.del('hl_addbook', 'hl_prevbook');
  restart();
}
function bkStartAdd(){                       // tambah sheet: sheet aktif disimpan, layar masuk dibuka tanpa memilih sheet otomatis
  const prev = bkStash(); bkClear();
  store.set('hl_addbook', '1'); if (prev) store.set('hl_prevbook', prev);
  restart();
}
function bkCancel(){ const p = store.get('hl_prevbook'); store.del('hl_addbook', 'hl_join'); if (p) bkOpen(p); else restart(); }
const bkAdding = () => store.get('hl_addbook') === '1' && !!store.get('hl_prevbook');
const bkNoPick = () => bkAdding() || store.get('hl_nopick') === '1';
function bkForgetAll(){ Object.keys(localStorage).forEach(k => { if (/^hl_(bk|lost)_/.test(k)) store.del(k); }); store.del('hl_books', 'hl_addbook', 'hl_prevbook', 'hl_nopick'); }
// nama sheet di app = kamu & pasangan
function bkName(mems, me){ const m = mems || {}, a = me || 'A', b = a === 'A' ? 'B' : 'A';
  const n = p => (m[p] && m[p].name) || ''; return n(a) && n(b) ? `${n(a)} & ${n(b)}` : (n(a) || n(b) || 'Hutang Lu'); }
function paintBook(){
  $('bkT').textContent = bkName(MEMS, ME);
  $('bkBtn').disabled = RELAY;
}
function bkStatus(mems, info){
  const s = info && info.summary; if (!s) return '';
  const a = digits(s.netA), b = digits(s.netB), nm = p => (mems && mems[p] && mems[p].name) || p;
  return a > 0 ? `${nm('A')} utang ${fmt(a)}` : b > 0 ? `${nm('B')} utang ${fmt(b)}` : 'Lunas';
}
function bkAv(p, mems, photos){
  const n = (mems && mems[p] && mems[p].name) || '?', e = String((mems && mems[p] && mems[p].email) || '').toLowerCase();
  const u = (photos && photos[p]) || ((FACES[e] || {}).u) || '';
  return `<span class="av b${p}" style="width:36px;height:36px;font-size:15px;border-width:2px" aria-hidden="true">${u ? `<img src="${esc(u)}" alt="">` : `<b class="ini">${esc(n[0].toUpperCase())}</b>`}</span>`;
}
function openBooks(){
  const cur = bkStash();
  const rows = bkList().map(sid => {
    const o = sid === cur ? bkSnap() : bkJSON('hl_bk_' + sid, {});
    let mems = {}; try { mems = JSON.parse(o.hl_mems || '{}') || {}; } catch (e) {}
    let info = null; try { info = (JSON.parse(o.hl_info || 'null') || {}).info; } catch (e) {}
    let ph = {}; try { ph = JSON.parse(o.hl_photos || '{}') || {}; } catch (e) {}
    const me = /^[AB]$/.test(o.me || '') ? o.me : 'A', ot = me === 'A' ? 'B' : 'A';
    const st = sid === cur && lastInfo ? bkStatus(mems, lastInfo) : bkStatus(mems, info);
    const name = bkName(mems, me), q = (() => { try { return (JSON.parse(o.hl_queue || '[]') || []).length; } catch (e) { return 0; } })();
    return `<div class="bkrow"><button class="bkgo" data-sid="${esc(sid)}" ${sid === cur ? 'aria-current="true"' : ''}>
      <span class="pair">${bkAv(me, mems, ph)}${bkAv(ot, mems, ph)}</span>
      <span class="m"><b>${esc(name)}</b>${st ? `<small>${esc(st)}</small>` : ''}</span>
      ${sid === cur ? '<span class="ms ck" aria-hidden="true">check</span>' : ''}</button>
      <button class="ib" data-more="${esc(sid)}" data-name="${esc(name)}" data-q="${q}" aria-label="Opsi ${esc(name)}"><span class="ms" aria-hidden="true">more_vert</span></button></div>`;
  }).join('');
  $('bkList').innerHTML = rows;
  $('bkList').querySelectorAll('.bkgo').forEach(b => b.onclick = () => { closeSheet(); if (b.dataset.sid !== cur) bkOpen(b.dataset.sid); });
  $('bkList').querySelectorAll('[data-more]').forEach(b => b.onclick = () => bkDetail(b.dataset.more, b.dataset.name, +b.dataset.q));
  bkView(false);
  showSheet('bkSheet');
}
function bkView(det){ $('bkMain').classList.toggle('hide', det); $('bkDet').classList.toggle('hide', !det); if (det) ovlOpen(); else ovlCheck(); }
$('bkDetBack').onclick = () => bkView(false);
// opsi satu sheet: hapus dari app saja, atau sekalian buang sheetnya ke sampah Drive. Keduanya ketuk dua kali.
function bkDetail(sid, name, q){
  $('bkDetT').textContent = name;
  const arm = (id, label, yes, run) => {
    const b = $(id), t = b.querySelector('.m > span');
    b.classList.remove('arm'); t.textContent = label; b.disabled = false;
    b.onclick = async () => {
      if (!b.classList.contains('arm')) { b.classList.add('arm'); t.textContent = yes; return; }
      b.disabled = true; t.textContent = 'Menghapus…';
      try { await run(); } catch (e) { b.disabled = false; b.classList.remove('arm'); t.textContent = label; snack(errMsg(e)); }
    };
  };
  const lost = q ? ` ${q} catatan offline ikut hilang` : '';
  arm('bkRm', 'Hapus dari app', `Yakin hapus dari app?${lost}`, () => bkRemove(sid));
  arm('bkTrash', 'Hapus sheet', `Yakin hapus sheet ini?${lost}`, async () => { try { await HLG.trashSheet(sid); } catch (e) { if (e.status !== 404) throw e; } bkRemove(sid); });
  bkView(true);
}
// sheet yang dihapus dari luar app (sampah Drive masih bisa dibaca lewat API, jadi statusnya ditanyakan ke Drive)
let bkChecking = false;
async function bkCheck(){
  if (bkChecking || RELAY || !HLG.token()) return; bkChecking = true;
  try {
    const gone = []; let mine = null;
    await Promise.all(bkList().map(async sid => {
      try { if ((await HLG.fileInfo(sid)).trashed) gone.push([sid, 'sudah dihapus']); }
      catch (e) {
        if (e.status !== 404) return;
        if (!mine) mine = HLG.me().then(u => u.email === store.get('hl_email'), () => false);
        if (await mine) gone.push([sid, 'sudah tidak bisa dibuka']);      // akun Google lain: jangan disimpulkan terhapus
      }
    }));
    if (!gone.length) return;
    while (anyOverlay()) await new Promise(r => setTimeout(r, 500));      // jangan memotong yang sedang dikerjakan
    const cur = store.get('hl_sid'), left = gone.filter(([sid]) => bkList().includes(sid));
    if (!left.length) return;
    left.sort((a, b) => (a[0] === cur) - (b[0] === cur));
    const names = left.map(([sid]) => { const o = sid === cur ? bkSnap() : bkJSON('hl_bk_' + sid, {}); return bkName(bkParse(o.hl_mems), o.me); });
    const note = left.length > 1 ? `${left.length} sheet sudah dihapus` : `Sheet ${names[0]} ${left[0][1]}`;
    left.forEach(([sid]) => {      // catatan yang belum terkirim disimpan, dipasang lagi kalau sheetnya dipulihkan
      const q = (sid === cur ? bkSnap() : bkJSON('hl_bk_' + sid, {})).hl_queue;
      if (q && q !== '[]') store.set('hl_lost_' + sid, q);
    });
    if (left.some(([sid]) => sid === cur)) store.set('hl_note', note); else snack(note);
    const ids = left.map(x => x[0]);
    ids.forEach(sid => store.del('hl_bk_' + sid, 'hl_inv_' + sid));
    store.set('hl_books', JSON.stringify(bkList().filter(x => !ids.includes(x) || x === cur)));
    if (ids.includes(cur)) bkRemove(cur);
  } finally { bkChecking = false; }
}
const bkParse = v => { try { return JSON.parse(v || '{}') || {}; } catch (e) { return {}; } };
function bkRemove(sid){
  const cur = store.get('hl_sid');
  store.set('hl_books', JSON.stringify(bkList().filter(x => x !== sid))); store.del('hl_bk_' + sid, 'hl_inv_' + sid, 'hl_db');
  if (sid !== cur) { snack('Sheet dihapus dari app'); return openBooks(); }
  bkClear(); closeSheet();
  const next = bkList()[0];
  if (next) return bkOpen(next);
  store.set('hl_nopick', '1');          // tidak ada sheet lagi: jangan pilih sheet otomatis, tampilkan pilihan
  restart();
}
$('bkBtn').onclick = () => { if (!RELAY) openBooks(); };
$('bkAdd').onclick = () => { closeSheet(); bkStartAdd(); };

// Kategori dari keterangan (sama dengan Stats.js)
// Urutan = urutan pilihan di layar. Kolom ke-4 = kata kunci tebakan otomatis (urutan cek: AUTO_ORDER).
const CATS = [
  ['Makan & minum','restaurant','k-food', null],
  ['Transport','directions_car','k-car', /go ?car|gojek|go ?ride|grab|krl|mrt|lrt|taxi|taksi|bluebird|bensin|parkir|ojek|maxim|tol\b/i],
  ['Belanja','shopping_bag','k-shop', /alfa|indomaret|astro|superindo|hypermart|natureline|avoskin|masker|galon|formula|shopee|tokopedia|lazada|guardian|watson|speedo|baju|kaos|jaket|nitori|ikea|miniso|celana|sepatu|sandal|uniqlo|h&m|zara|decathlon|sport|tas\b/i],
  ['Hiburan','movie','k-fun', /cinepolis|xxi|cgv|bioskop|goldie|fun world|aquarium|popcorn|timezone|karaoke|netflix|spotify|disney/i],
  ['Olahraga','pool','k-sport', /renang|kolam|gym|fitness|futsal|badminton|bulu ?tangkis|yoga|pilates|padel|tenis|basket|lari\b/i],
  ['Kesehatan','medical_services','k-health', /apotek|apotik|kimia farma|k24|century|dokter|klinik|rumah sakit|\brs\b|obat|vitamin|halodoc|lab\b/i],
  ['Lainnya','category','k-other', /listrik|\bpln\b|pdam|pulsa|paket data|internet|wifi|indihome|laundry|\bkos(t|an)?\b/i]
];
const AUTO_ORDER = ['Transport','Olahraga','Kesehatan','Belanja','Hiburan','Lainnya'];   // sama dengan Stats.js
const ADJ = /^(Kelebihan bayar|Sisa pelunasan)\b/i;
const catKey = d => String(d || '').trim().toLowerCase().replace(/\s+/g, ' ');
const catByName = n => CATS.find(c => c[0] === n);
// kategori pilihan manual per keterangan (dari server, disimpan juga di HP)
let CATMAP = {}; try { CATMAP = JSON.parse(store.get('hl_cats') || '{}') || {}; } catch (e) {}
const setCatMap = m => { if (!m) return; CATMAP = m; store.set('hl_cats', JSON.stringify(m)); };
const autoCat = desc => { for (const n of AUTO_ORDER){ const c = catByName(n); if (c[3].test(desc)) return c; } return CATS[0]; };
const catOf = desc => ADJ.test(desc) ? ['Pelunasan','payments','k-pay'] : (catByName(CATMAP[catKey(desc)]) || autoCat(desc));
function catChips(box, cur, onPick){
  box.innerHTML = CATS.map(c => `<button class="chip ${c[0]===cur?'on':''}" data-c="${c[0]}"><span class="ms" aria-hidden="true" style="font-size:18px">${c[1]}</span>${c[0]}</button>`).join('');
  box.querySelectorAll('.chip').forEach(b => b.onclick = () => onPick(b.dataset.c));
}
const cic = (desc, s=40) => { const c = catOf(desc); return `<span class="cic ${c[2]}" style="width:${s}px;height:${s}px"><span class="ms" aria-hidden="true">${c[1]}</span></span>`; };
// ikon kategori + avatar kecil yang bayar
const cicBy = (desc, by, s=40) => `<span class="cicw">${cic(desc, s)}${av(by, Math.round(s*.42))}</span>`;

// "25k" "25.000" "25000x2" "5000+2000-500" "(12000+3000)/2" → angka
function num(s){
  s = String(s||'').toLowerCase().replace(/\s/g,'').replace(/rp/g,'');
  if (!s) return 0;
  s = s.replace(/(\d)[.,](?=\d{3}(\D|$))/g,'$1').replace(/,/g,'.');
  s = s.replace(/(\d+(?:\.\d+)?)jt/g,(m,a)=>String(parseFloat(a)*1e6));
  s = s.replace(/(\d+(?:\.\d+)?)(rb|k)/g,(m,a)=>String(parseFloat(a)*1000));
  s = s.replace(/[x×]/g,'*').replace(/[:÷]/g,'/').replace(/[−–]/g,'-').replace(/[+\-*/]+$/,'');   // operator di akhir = masih ngetik
  if (!s) return 0;
  if (!/^[\d.+\-*/()]+$/.test(s)) return NaN;
  let i = 0;
  const expr = () => { let v = term(); while (s[i]==='+' || s[i]==='-'){ const o = s[i++], t = term(); v = o==='+' ? v+t : v-t; } return v; };
  const term = () => { let v = fac(); while (s[i]==='*' || s[i]==='/'){ const o = s[i++], f = fac(); v = o==='*' ? v*f : v/f; } return v; };
  const fac = () => {
    if (s[i]==='-'){ i++; return -fac(); }
    if (s[i]==='('){ i++; const v = expr(); if (s[i] === ')') i++; return v; }
    const m = /^(\d+(\.\d*)?|\.\d+)/.exec(s.slice(i)); if (!m) throw 0;
    i += m[0].length; return parseFloat(m[0]);
  };
  try { const v = expr(); return i === s.length && isFinite(v) ? v : NaN; } catch (e) { return NaN; }
}
// Kalkulator di kolom nominal: "5000+2000+1000" jadi "8.000" saat Enter atau pindah kolom
function evalField(el){
  if (!el.isConnected) return;
  const raw = el.value.trim();
  if (!/[+\-*/x×:÷()]|\d\s*(k|rb|jt)\b/i.test(raw.replace(/^rp/i,''))) return;
  const v = num(raw);
  if (isNaN(v) || v < 0) return snack('Hitungan tidak terbaca');
  const out = fmtN(v);
  if (out !== el.value){ el.value = out; el.dispatchEvent(new Event('input', { bubbles:true })); }
}
// Tanggal: chip Hari ini / Kemarin / Tanggal lain (input date asli tersembunyi di chip ketiga)
(() => {
  const inp = $('date'), proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function isoLocal(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
  const sync = () => {
    const v = proto.get.call(inp), t = isoLocal(new Date()), y = (() => { const d = new Date(); d.setDate(d.getDate()-1); return isoLocal(d); })();
    const k = v === t ? '0' : v === y ? '1' : 'x';
    $('dchips').querySelectorAll('.chip').forEach(c => c.classList.toggle('on', (c.dataset.d || 'x') === k));
    const [yy, mm, dd] = (v || '').split('-').map(Number);
    $('dpickT').textContent = k === 'x' && yy ? `${dd} ${MON[mm-1]} ${yy}` : 'Tanggal lain';
  };
  Object.defineProperty(inp, 'value', { get(){ return proto.get.call(this); }, set(v){ proto.set.call(this, v); sync(); } });
  inp.addEventListener('change', sync); inp.addEventListener('input', sync);
  $('dchips').querySelectorAll('button[data-d]').forEach(b => b.onclick = () => {
    const d = new Date(); d.setDate(d.getDate() - Number(b.dataset.d)); inp.value = isoLocal(d);
  });
  $('dpick').addEventListener('click', e => { if (e.target === inp && inp.showPicker) { try { inp.showPicker(); e.preventDefault(); } catch (err) {} } });
  sync();
})();
// Kolom nominal: keypad bawaan aplikasi (lihat KP di bawah); huruf dibuang; titik ribuan otomatis ("15000" → "15.000").
// Kalkulator: "5.000+2.000" → "7.000" saat OK/pindah kolom; hasil sementara tampil kecil di bawah kolom.
const groupDigits = v => { const d = String(v).replace(/\D/g, '').replace(/^0+(?=\d)/, ''); return d ? d.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; };
const tidyCalc = v => String(v).replace(/[*xX]/g, '×').replace(/[\/:]/g, '÷').replace(/[−–]/g, '-')
  .replace(/[^\d+\-×÷()]/g, '')                     // titik lama ikut dibuang, nanti dipasang ulang
  .replace(/^[+\-×÷)]+/, '')                        // tidak boleh diawali operator
  .replace(/[+\-×÷]+(?=[+\-×÷])/g, '')              // dua operator berurutan → pakai yang terakhir
  .replace(/\d+/g, groupDigits);
const sig = t => t.replace(/\./g, '').length;      // posisi kursor dihitung tanpa titik ribuan
const calcBar = document.createElement('div');
calcBar.className = 'calcbar'; calcBar.setAttribute('role', 'toolbar'); calcBar.setAttribute('aria-label', 'Kalkulator');
calcBar.innerHTML = '<span class="cres n" aria-live="polite"></span>';
calcBar.classList.add('mini');
let calcEl = null;
const calcShow = () => {
  const r = calcBar.querySelector('.cres'), v = calcEl ? calcEl.value : '';
  const n = /\d\)*[+\-×÷]\(*\d/.test(v) ? num(v.replace(/[+\-×÷(]+$/, '')) : NaN;   // kurung yang belum ditutup dianggap tertutup
  r.textContent = isFinite(n) && n >= 0 ? '= ' + fmtN(n) : '';
  calcBar.classList.toggle('empty', !r.textContent);
};
calcBar.addEventListener('pointerdown', e => e.preventDefault());   // kolom tetap fokus, keyboard tidak tertutup
calcBar.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !calcEl) return;
  const op = b.dataset.op;
  if (op === '=') { evalField(calcEl); calcShow(); return; }
  const st = calcEl.selectionStart == null ? calcEl.value.length : calcEl.selectionStart, en = calcEl.selectionEnd == null ? st : calcEl.selectionEnd;
  calcEl.setRangeText(op, st, en, 'end');
  calcEl.dispatchEvent(new Event('input', { bubbles: true }));
});
document.addEventListener('focusin', e => {
  const el = e.target; if (!el.matches || !el.matches('input[data-calc]')) return;
  calcEl = el; const box = el.closest('.item .r1') || el.closest('.inp') || el; box.after(calcBar); calcShow();
});
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.matches || !el.matches('input[data-calc]')) return;
  const pos = el.selectionStart == null ? el.value.length : el.selectionStart;
  const before = sig(tidyCalc(el.value.slice(0, pos)));
  const out = tidyCalc(el.value);
  if (out !== el.value) {
    el.value = out;
    let i = 0; while (i < out.length && sig(out.slice(0, i)) < before) i++;
    try { el.setSelectionRange(i, i); } catch (err) {}
  }
  if (el === calcEl) calcShow();
}, true);   // capture: rapikan dulu sebelum handler kolom itu sendiri membaca nilainya
document.addEventListener('focusout', e => {
  if (!e.target.matches || !e.target.matches('input[data-calc]')) return;
  evalField(e.target);
  if (e.target === calcEl) { calcEl = null; calcBar.remove(); }
});
// Keypad bawaan untuk semua kolom nominal (seperti aplikasi bank). Kolomnya inputmode="none", jadi keyboard HP tidak muncul;
// keyboard fisik tetap bisa dipakai. Tombol: angka, 000, hapus, + − × ÷ ( ), dan OK (di Nominal form: Simpan).
const KP = document.createElement('div');
KP.className = 'kpad'; KP.setAttribute('role', 'group'); KP.setAttribute('aria-label', 'Keypad nominal');
KP.innerHTML = [['1'], ['2'], ['3'], ['÷', 'op', 'Bagi'], ['4'], ['5'], ['6'], ['×', 'op', 'Kali'], ['7'], ['8'], ['9'], ['-', 'op', 'Kurang'],
  ['000'], ['0'], ['del', 'fn', 'Hapus'], ['+', 'op', 'Tambah'], ['(', 'op', 'Kurung buka'], [')', 'op', 'Kurung tutup'], ['ok', 'ok hidekp', 'Tutup keypad']]
  .map(([k, c, l]) => `<button type="button" data-k="${k}" class="${c || ''}"${l ? ` aria-label="${l}"` : ''}>${k === 'del' ? '<span class="ms" aria-hidden="true">backspace</span>' : k === 'ok' ? '<span class="ms" aria-hidden="true">keyboard_hide</span>' : k === '-' ? '−' : k}</button>`).join('');
document.body.appendChild(KP);
let kpEl = null;
const kpShow = el => {
  kpEl = el;
  KP.classList.add('show'); document.body.classList.add('kpon');
  document.documentElement.style.setProperty('--kph', KP.offsetHeight + 'px');
  ovlOpen();                                       // keypad punya entri riwayat sendiri: back pertama menurunkannya
  setTimeout(() => { if (kpEl === el) kpReveal(el); }, 60);
};
// Saat keypad muncul, gulir secukupnya supaya kolom yang diisi DAN tombol aksinya terlihat di atas keypad.
// Di form Catat tombolnya ada di bar Simpan (menempel di atas keypad); di layar lain = tombol utama pertama di bawah kolom.
function kpReveal(el){
  const bar = view === 'form' ? (document.querySelector('#vForm .savebar') || {}).offsetHeight || 0 : 0;
  const bottom = innerHeight - KP.offsetHeight - bar - 12, top = 72;
  let act = null;
  if (view !== 'form') {
    const box = el.closest('.sheet') || $(VIEWS[view]) || document.body;
    act = [...box.querySelectorAll('button.btn.fill, button.btn.raised, button.paybtn')]
      .find(b => b.offsetParent && (el.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)) || null;
  }
  const f = el.getBoundingClientRect(), want = act ? act.getBoundingClientRect().bottom : f.bottom;
  let dy = want > bottom ? want - bottom : 0;
  if (f.top - dy < top) dy = f.top - top;            // kolomnya sendiri tidak boleh ikut tertutup
  if (Math.abs(dy) > 2) window.scrollBy({ top: dy, behavior: 'smooth' });
}
const kpHide = () => { const was = !!kpEl; kpEl = null; KP.classList.remove('show'); document.body.classList.remove('kpon'); if (was) ovlCheck(); };
document.addEventListener('focusin', e => { const el = e.target; if (el.matches && el.matches('input[data-calc]')) kpShow(el); });
document.addEventListener('focusout', e => {
  if (!e.target.matches || !e.target.matches('input[data-calc]')) return;
  setTimeout(() => { const a = document.activeElement; if (!(a && a.matches && a.matches('input[data-calc]'))) kpHide(); }, 0);
});
KP.addEventListener('pointerdown', e => e.preventDefault());   // kolom tetap fokus saat tombol ditekan
KP.addEventListener('click', e => {
  const b = e.target.closest('button'), el = kpEl; if (!b || !el) return;
  try { navigator.vibrate && navigator.vibrate(8); } catch (x) {}
  const k = b.dataset.k, v = el.value;
  let st = el.selectionStart == null ? v.length : el.selectionStart, en = el.selectionEnd == null ? st : el.selectionEnd;
  if (k === 'ok') { evalField(el); el.blur(); return; }
  if (k === 'del') {
    if (st === en) { if (!st) return; st -= (v[st - 1] === '.' && st > 1) ? 2 : 1; }   // titik ribuan ikut angka di depannya
    el.setRangeText('', st, en, 'end');
  } else el.setRangeText(k, st, en, 'end');
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.matches) return;
  const calcF = e.target.matches('input[data-calc]');
  if (!calcF && e.target.id !== 'desc') return;
  e.preventDefault();
  if (calcF) evalField(e.target);
  if (view === 'form' && /^(amount|desc)$/.test(e.target.id)) enterSave(e.target);
});
// Enter di form: lanjut ke kolom yang masih kosong, atau langsung simpan kalau sudah lengkap
function enterSave(t){
  const desc = $('desc').value.trim();
  if (state.mode === 'direct'){
    if (!desc) return $('desc').focus();
    if (!(num($('amount').value) > 0)) return $('amount').focus();
    return save();
  }
  if (!desc) return $('desc').focus();
  const c = calc();
  if (t.id === 'desc') { const n = $('items').querySelector('input[data-k="name"]'); if (n && !n.value) return n.focus(); }
  if (c && c.ok) save();
}

// pesan error yang bisa dibaca orang: offline beda dengan error server
const errMsg = e => { if (e && e.code === 'auth') { needAuth(); return 'Sambungkan ke Google dulu'; }
  return isOffline(e) ? 'Tidak ada koneksi. Coba lagi nanti.' : 'Gagal: ' + String(e && e.message || e || 'tidak diketahui'); };
// kartu "gagal memuat" dengan tombol coba lagi
function errCard(box, e, retry){
  const off = isOffline(e), au = e && e.code === 'auth';
  if (au) needAuth();
  box.innerHTML = `<section class="card"><div class="errc"><span class="ms" aria-hidden="true">${au ? 'sync' : off ? 'cloud_off' : 'error'}</span>
    <div class="m"><b>${au ? 'Belum tersambung ke Google' : off ? 'Tidak ada koneksi' : 'Gagal memuat'}</b>${off ? '' : `<small>${esc(e && e.message || e)}</small>`}</div>
    <button class="chip">${au ? 'Sambungkan' : 'Coba lagi'}</button></div></section>`;
  box.querySelector('.errc button').onclick = au ? () => connectGoogle(retry) : retry;
}

// snack(pesan) atau snack(pesan, 'Batalkan', fungsi)
// ikon koin mengikuti jenis pesannya
const SN = [[/gagal|ditolak|tidak bisa|tidak terbaca|belum benar|error|salah|harus beda/i, 'priority_high'], [/offline|koneksi|sinyal|belum terkirim/i, 'cloud_off'], [/^(dihapus|sheet dihapus|foto dihapus|perubahan dibuang)/i, 'delete'],
  [/draf|dipulihkan/i, 'edit_note'], [/^(dibatalkan|dikembalikan|perubahan dibatalkan|pelunasan dibatalkan)/i, 'undo'], [/disalin/i, 'content_copy'], [/disembunyikan/i, 'visibility_off'], [/ditampilkan/i, 'visibility'], [/diekspor/i, 'download'],
  [/^(lunas|tercatat)/i, 'handshake'], [/belum|lengkapi|isi |tidak ada|email kamu|pilih|sudah tercatat/i, 'info']];
const snIcon = m => (SN.find(x => x[0].test(m)) || [0, 'check'])[1];
function snack(msg, act, fn){
  const t = $('snack'), hide = () => { t.classList.remove('show'); t.style.pointerEvents = 'none'; };
  const w = (t._torn || 0) - Date.now(); clearTimeout(t._q);
  if (w > 0) { t._q = setTimeout(snack, w, msg, act, fn); return; }      // tunggu sobekan yang lama selesai
  msg = String(msg == null ? '' : msg);
  t.innerHTML = `<div class="sn-l"><span class="sn-c" aria-hidden="true"><span class="ms">${snIcon(msg)}</span></span><span>${esc(msg)}</span></div>` + (act ? `<button class="snackbtn">${esc(act)}</button>` : '');
  t.classList.toggle('act', !!act); t.classList.add('show'); play(t, 'in', 700); t.style.pointerEvents = act ? 'auto' : 'none';
  if (act) t.querySelector('.snackbtn').onclick = e => {      // aksinya disobek, karcisnya menyusul hilang
    clearTimeout(t._h); t.style.pointerEvents = 'none'; const b = e.currentTarget;
    if (CALM.matches) hide(); else { b.classList.add('off'); t._torn = Date.now() + 300; t._h = setTimeout(hide, 280); }
    fn();
  };
  clearTimeout(t._h); t._h = setTimeout(hide, act ? 6000 : 3000);
}
