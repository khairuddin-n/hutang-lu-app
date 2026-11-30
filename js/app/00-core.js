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
  set(k,v){ try { localStorage.setItem(k,v); } catch(e){} },
  del(...ks){ ks.forEach(k => { try { localStorage.removeItem(k); } catch(e){} }); }
};
// Link pribadi lama (#k=…) → mode jembatan lewat Apps Script, tanpa login Google (HP Delpus)
(() => { const m = location.hash.match(/k=([A-Za-z0-9]{20,})/); if (m) { store.set('hl_key', m[1]); history.replaceState(null, '', location.pathname + location.search); } })();
const RELAY = !!store.get('hl_key') && !store.get('hl_email');
if (RELAY) {
  HLG.useRelay(HL_CONFIG.relayUrl, store.get('hl_key'));
  if (store.get('hl_relay') !== '3') { store.del('hl_me', 'me', 'hl_info', 'hl_photos', 'hl_photover', 'hl_cats', 'hl_queue', 'hl_sheet', 'hl_sav', 'hl_mems', 'hl_sid'); store.set('hl_relay', '3'); }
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
const face = p => PHOTOS[p] ? `<img src="${PHOTOS[p]}" alt="">` : `<b class="ini">${esc(ini(p))}</b>`;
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

// Kategori dari keterangan (sama dengan Stats.js)
// Urutan = urutan pilihan di layar. Kolom ke-4 = kata kunci tebakan otomatis (urutan cek: AUTO_ORDER).
const CATS = [
  ['Makan & minum','restaurant','k-food', null],
  ['Transport','directions_car','k-car', /go ?car|gojek|go ?ride|grab|krl|mrt|lrt|taxi|taksi|bluebird|bensin|parkir|ojek|maxim|tol\b/i],
  ['Belanja','shopping_bag','k-shop', /alfa|indomaret|astro|superindo|hypermart|natureline|avoskin|masker|galon|formula|shopee|tokopedia|lazada|guardian|watson|speedo|baju|kaos|celana|sepatu|sandal|uniqlo|h&m|zara|decathlon|sport|tas\b/i],
  ['Hiburan','movie','k-fun', /cinepolis|xxi|cgv|bioskop|goldie|fun world|aquarium|popcorn|timezone|karaoke/i],
  ['Olahraga','pool','k-sport', /renang|kolam|gym|fitness|futsal|badminton|bulu ?tangkis|yoga|pilates|padel|tenis|basket|lari\b/i],
  ['Kesehatan','medical_services','k-health', /apotek|apotik|kimia farma|k24|century|dokter|klinik|rumah sakit|\brs\b|obat|vitamin|halodoc|lab\b/i],
  ['Lainnya','category','k-other', null]
];
const AUTO_ORDER = ['Transport','Olahraga','Kesehatan','Belanja','Hiburan'];   // sama dengan Stats.js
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
// Kolom nominal: keypad telepon (angka + − * / ( ) di Android); huruf dibuang; titik ribuan otomatis ("15000" → "15.000").
// Kalkulator: "5.000+2.000" → "7.000" saat Enter/pindah kolom; hasil sementara tampil kecil di bawah kolom.
// iPhone: keypad teleponnya tidak punya − / ( ), jadi di sana saja muncul baris tombol operator.
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const groupDigits = v => { const d = String(v).replace(/\D/g, '').replace(/^0+(?=\d)/, ''); return d ? d.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; };
const tidyCalc = v => String(v).replace(/[*xX]/g, '×').replace(/[\/:]/g, '÷').replace(/[−–]/g, '-')
  .replace(/[^\d+\-×÷()]/g, '')                     // titik lama ikut dibuang, nanti dipasang ulang
  .replace(/^[+\-×÷)]+/, '')                        // tidak boleh diawali operator
  .replace(/[+\-×÷]+(?=[+\-×÷])/g, '')              // dua operator berurutan → pakai yang terakhir
  .replace(/\d+/g, groupDigits);
const sig = t => t.replace(/\./g, '').length;      // posisi kursor dihitung tanpa titik ribuan
const calcBar = document.createElement('div');
calcBar.className = 'calcbar'; calcBar.setAttribute('role', 'toolbar'); calcBar.setAttribute('aria-label', 'Kalkulator');
calcBar.innerHTML = IOS
  ? [['+','Tambah'],['-','Kurang'],['×','Kali'],['÷','Bagi'],['(','Kurung buka'],[')','Kurung tutup']].map(([o, l]) => `<button type="button" data-op="${o}" aria-label="${l}">${o === '-' ? '−' : o}</button>`).join('')
    + '<span class="cres n" aria-live="polite"></span><button type="button" data-op="=" aria-label="Hitung">=</button>'
  : '<span class="cres n" aria-live="polite"></span>';
if (!IOS) calcBar.classList.add('mini');
let calcEl = null;
const calcShow = () => {
  const r = calcBar.querySelector('.cres'), v = calcEl ? calcEl.value : '';
  const n = /\d\)*[+\-×÷]\(*\d/.test(v) ? num(v.replace(/[+\-×÷(]+$/, '')) : NaN;   // kurung yang belum ditutup dianggap tertutup
  r.textContent = isFinite(n) && n >= 0 ? '= ' + fmtN(n) : '';
  calcBar.classList.toggle('empty', !IOS && !r.textContent);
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
function snack(msg, act, fn){
  const t = $('snack'), hide = () => { t.classList.remove('show'); t.style.pointerEvents = 'none'; };
  t.innerHTML = `<span>${esc(msg)}</span>` + (act ? `<button class="snackbtn">${esc(act)}</button>` : '');
  t.classList.add('show'); t.style.pointerEvents = act ? 'auto' : 'none';
  if (act) t.querySelector('.snackbtn').onclick = () => { hide(); clearTimeout(t._h); fn(); };
  clearTimeout(t._h); t._h = setTimeout(hide, act ? 6000 : 3000);
}
