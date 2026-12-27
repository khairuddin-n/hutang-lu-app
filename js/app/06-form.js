// ---------- State form ----------
const state = { mode:'direct', by: 'B', items: [], edit: null, recent: [], suggest: [] };

function segInit(id, key, cb){
  $(id).querySelectorAll('button[data-v]').forEach(b => b.onclick = () => { setSeg(id, key, b.dataset.v); cb && cb(); });
  setSeg(id, key, state[key]);
}
function setSeg(id, key, v){
  state[key] = v;
  $(id).querySelectorAll('button[data-v]').forEach(x => { const on = x.dataset.v === v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
}

// Satu form: nominal saja (langsung) atau dengan rincian per item (patungan). Kolom besar = nominal / total di struk.
function renderMode(){
  if (!state.edit) $('formTitle').textContent = 'Catat';
  const sp = state.mode === 'split';
  $('scanBtn').classList.toggle('hide', !!state.edit || !HL.canScan());
  $('amtLabel').textContent = sp ? 'Total di struk' : 'Nominal';
  if (!sp) $('amount').placeholder = '0';
  $('itemsOpen').classList.toggle('hide', sp);
  $('split').classList.toggle('hide', !sp); $('splitPv').classList.toggle('hide', !sp);
  if (state.mode==='split' && state.items.length===0){ addItem('A', true); addItem('B', true); renderItems(); }
  renderSuggest();
  if (state.mode==='direct') renderDirect(); else calc();
}

function renderDirect(){
  const deb = other(state.by);
  if (state.mode === 'direct') showOwe(num($('amount').value));
}

function showOwe(v){
  const deb = other(state.by);
  const ok = v > 0 && !isNaN(v);
  $('owe').classList.toggle('hide', !ok);
  if (ok) $('owe').innerHTML = `${av(deb, 30)}<span class="ms" aria-hidden="true" style="font-size:18px">arrow_forward</span>${av(state.by, 30)}<b class="n" aria-label="${esc(NAME(deb))} utang ke ${esc(NAME(state.by))}">${fmtR(v)}</b>`;
}

// kategori di form: null = ikut tebakan/ingatan dari keterangan
function renderCatPick(){
  const d = $('desc').value.trim();
  $('catPick').classList.toggle('hide', ADJ.test(d));
  catChips($('catPick'), state.cat || catOf(d)[0], n => { state.cat = n; renderCatPick(); });
}
function fillQuick(x){
  state.cat = null;
  $('desc').value = x.desc;
  setSeg('mode','mode','direct');
  setSeg('by','by', x.by);
  $('amount').value = fmtN(x.amount);
  renderMode();
}

function renderSuggest(){
  const list = [];   // rekomendasi isi cepat dimatikan: jajanan yang sama sering beda nominal
  $('suggest').classList.toggle('hide', !list.length);
  $('suggest').innerHTML = list.map((x,i) => `<button class="chip" data-i="${i}"><i class="bg-${x.by}"></i>${esc(x.desc)}</button>`).join('');
  $('suggest').querySelectorAll('.chip').forEach(b => b.onclick = () => fillQuick(list[+b.dataset.i]));
}

function addItem(owner, silent){
  state.items.push({ name:'', price:'', owner: owner || 'Berdua' });
  if (silent) return;
  renderItems();
}

function renderItems(){
  const box = $('items'); box.innerHTML='';
  state.items.forEach((it,i)=>{
    const d = document.createElement('div'); d.className='item';
    d.innerHTML = `
      <div class="r1">
        <div class="inp"><input placeholder="Item (opsional)" value="${esc(it.name)}" data-k="name" aria-label="Item ${i+1}, opsional"></div>
        <div class="inp"><span class="pre">Rp</span><input class="n" inputmode="none" enterkeyhint="done" autocomplete="off" data-calc placeholder="0" value="${esc(normAmt(it.price))}" data-k="price" aria-label="Harga item ${i+1}"></div>
      </div>
      <div class="r2">
        <div class="seg sm" role="group" aria-label="Pemilik item ${i+1}">
          ${['A','B','Berdua'].map(o=>`<button data-v="${o}" class="${it.owner===o?'on':''}" aria-label="${o === 'Berdua' ? 'Berdua' : esc(NAME(o))}" aria-pressed="${it.owner===o}">${o === 'Berdua' ? `<span class="pair">${av('A', 22)}${av('B', 22)}</span>` : av(o, 22)}</button>`).join('')}
        </div>
        <button class="ib" data-x aria-label="Hapus item ${i+1}" style="color:var(--on2);width:40px;height:40px"><span class="ms" aria-hidden="true" style="font-size:20px">delete</span></button>
      </div>`;
    d.querySelectorAll('input').forEach(inp => inp.oninput = () => { it[inp.dataset.k] = inp.value; calc(); });
    d.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
      it.owner = b.dataset.v;
      d.querySelectorAll('.seg button').forEach(x => { x.classList.toggle('on', x===b); x.setAttribute('aria-pressed', x===b); });
      calc();
    });
    d.querySelector('[data-x]').onclick = () => { state.items.splice(i,1); renderItems(); };
    box.appendChild(d);
  });
  calc();
}

// Rumus sama dengan sheet: H = F/2 + D/(D+E)*(G-F); I = G-H
function calc(){
  if (state.mode!=='split') return null;
  const fmt = fmtR;                       // form selalu tampilkan angka asli
  let D=0, E=0, bad=false;
  state.items.forEach(it=>{
    const p = num(it.price); if (isNaN(p)) { bad=true; return; }
    if (it.owner==='A') D+=p; else if (it.owner==='B') E+=p; else { D+=p/2; E+=p/2; }
  });
  const F = num($('fee').value) || 0, typed = num($('amount').value) || 0;
  // total kosong → pakai jumlah item + ongkir (tampil sebagai saran di kolom); isi sendiri kalau ada diskon/pajak
  const sum = !bad ? Math.round(D + E + F) : 0;
  $('amount').placeholder = sum > 0 ? fmtN(sum) : '0';
  const G = typed || sum;
  let H=0, I=0, warn='';
  if (bad) warn = 'Ada harga yang formatnya tidak terbaca';
  else if (D+E>0 && G>0){ H = F/2 + D/(D+E)*(G-F); I = G-H; }
  if (!warn && G>0 && F>G) warn = 'Ongkir lebih besar dari total bayar';
  if (!warn && G>0 && D+E>0 && G > (D+E+F)*1.25) warn = 'Total bayar jauh di atas harga item';
  const ready = G>0 && D+E>0 && !bad;
  const pd = ready ? H/G*100 : (D+E>0 ? D/(D+E)*100 : 50);
  const adj = G>0 ? G-F-(D+E) : 0;
  $('preview').innerHTML = `
    <div class="ch"><h2>Pembagian</h2><span class="n">${G>0?'total '+fmt(G):''}</span></div>
    <div class="bar2"><i class="d" style="width:${pd}%"></i><i class="p" style="width:${100-pd}%"></i></div>
    <div class="tw n">
      <div class="d">${nm('A')}<b>${ready?fmt(H):'–'}</b>item ${fmt(D)}</div>
      <div class="p">${nm('B')}<b>${ready?fmt(I):'–'}</b>item ${fmt(E)}</div>
    </div>
    <div class="rows n">
      <div><span>Ongkir + layanan</span><span>${fmt(F)}</span></div>
      <div><span>${adj<0?'Diskon':'Pajak / lainnya'}</span><span>${G>0 ? (adj<0?'−':'')+fmt(Math.abs(adj)) : '–'}</span></div>
    </div>
    ${warn?`<div class="warn"><span class="ms" aria-hidden="true" style="font-size:18px">warning</span>${warn}</div>`:''}`;
  showOwe(ready ? (state.by==='B' ? H : I) : 0);
  return { D:Math.round(D*100)/100, E:Math.round(E*100)/100, F, G, ok: ready };
}

function todayIso(){ const t = new Date(); t.setMinutes(t.getMinutes()-t.getTimezoneOffset()); return t.toISOString().slice(0,10); }

function resetForm(){
  state.edit = null; state.cat = null; state.editSrc = null; state.editInit = null;
  $('formTitle').textContent = 'Catat';
  try { localStorage.removeItem('hl_draft'); } catch (e) {}
  $('editinfo').classList.add('hide');
  $('desc').value=''; $('amount').value=''; $('fee').value='';
  $('date').value = todayIso();
  state.items = [];
  $('scanInfo').classList.add('hide');
  scanReset();
  setSeg('mode','mode','direct');
  setSeg('by','by', ME ? defBy() : (store.get('by') || 'B'));
  renderMode();
  renderCatPick();
}

// Draf form disimpan di HP: kalau app ketutup (HP kehabisan memori, telepon masuk), isian tidak hilang
function saveDraft(){
  if (view !== 'form' || state.edit) return;
  const d = { t: Date.now(), mode: state.mode, by: state.by, cat: state.cat || null, desc: $('desc').value, amount: $('amount').value,
              fee: $('fee').value, total: '', date: $('date').value, items: state.items };
  const empty = !d.desc.trim() && !d.amount && !d.total && !state.items.some(x => x.name || x.price);
  try { empty ? localStorage.removeItem('hl_draft') : localStorage.setItem('hl_draft', JSON.stringify(d)); } catch (e) {}
}
['input', 'click'].forEach(ev => $('vForm').addEventListener(ev, () => setTimeout(saveDraft, 0)));
function restoreDraft(){
  let d = null; try { d = JSON.parse(localStorage.getItem('hl_draft') || 'null'); } catch (e) {}
  if (!d || Date.now() - d.t > 6 * 3600e3) return false;
  openNew(d.mode === 'split' ? 'split' : 'direct', true);
  $('desc').value = d.desc || ''; $('amount').value = normAmt(d.amount || d.total); $('fee').value = normAmt(d.fee);
  if (d.date) $('date').value = d.date;
  if (d.by) setSeg('by', 'by', d.by);
  state.cat = d.cat || null;
  if (d.mode === 'split' && d.items && d.items.length) state.items = d.items;
  renderMode(); if (state.mode === 'split') renderItems(); renderCatPick(); saveDraft();
  snack('Isian terakhir dipulihkan', 'Buang', closeForm);
  return true;
}
