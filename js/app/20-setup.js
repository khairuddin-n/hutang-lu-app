// ---------- Masuk: Google → cari sheet → (buat / pilih / impor) → kamu yang mana → undang ----------
const SU = $('setup');
const back = fn => `<button class="ib back" id="suBack" aria-label="Kembali"><span class="ms" aria-hidden="true">arrow_back</span></button>`;
function su(html, onBack){
  SU.innerHTML = `<div class="si">${onBack ? back() : ''}${html}</div>`;
  SU.classList.remove('hide'); document.body.classList.add('setupon');
  if (onBack) $('suBack').onclick = onBack;
  const f = SU.querySelector('input'); if (f) setTimeout(() => f.focus(), 60);
}
function suDone(){ SU.classList.add('hide'); SU.innerHTML = ''; document.body.classList.remove('setupon'); }
const suBusy = msg => su(`<div class="busy"><span class="spin"></span>${esc(msg)}</div>`);
const suLink = () => location.origin + location.pathname + '#join=' + HL.sheetId();
// ID undangan dari link #join=…, disimpan sampai berhasil tersambung
function pendingJoin(){
  const m = location.hash.match(/join=([A-Za-z0-9_-]{20,})/);
  if (m) { store.set('hl_join', m[1]); history.replaceState(null, '', location.pathname + location.search); }
  return store.get('hl_join');
}
function suWelcome(msg){
  const inv = !!store.get('hl_join');
  su(`<div class="slip wel gh bleed edge"><div class="wmb">${ROSE}</div><div class="bigcoin" aria-hidden="true">${coinSvg('handshake')}</div><h1>Hutang Lu</h1>
      <p>${inv ? 'Kamu diundang ke catatan utang bersama.' : 'Catat siapa nalangin siapa. Satu angka, berdua, tanpa debat.'}</p></div>
    <p>Datanya tersimpan di <b>Google Drive kamu sendiri</b>. Hanya kamu dan orang yang kamu undang yang bisa membukanya.</p>
    ${msg ? `<div class="err">${esc(msg)}</div>` : ''}
    <div class="grow"></div>
    <button class="btn fill" id="suLogin"><span class="ms" aria-hidden="true" style="font-size:20px">login</span>Masuk dengan Google</button>
    <div class="fine"><a href="privacy.html">Privasi</a></div>`, bkAdding() ? bkCancel : null);
  $('suLogin').onclick = async () => {
    const b = $('suLogin'); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    try { await HLG.signIn({ prompt: store.get('hl_email') ? '' : 'select_account' }); afterLogin(); }
    catch (e) { suWelcome(e.message); }
  };
}
const suSwitch = () => { if (bkAdding()) return bkCancel(); HLG.signOut(); bkForgetAll(); store.del('hl_sid', 'hl_email', 'hl_gname'); HL.forget(); suWelcome(); };
function suFail(e){
  if (isAuth(e)) return suWelcome('Sesi Google habis. Masuk lagi.');
  su(`<h2>Ada masalah</h2><div class="err">${esc(e && e.message || e)}</div><div class="grow"></div>
    <button class="btn fill" id="suRetry">Coba lagi</button><button class="btn line" id="suOut">Ganti akun</button>`);
  $('suRetry').onclick = afterLogin;
  $('suOut').onclick = suSwitch;
}
let U = null;            // akun Google yang sedang masuk { email, name }
async function afterLogin(){
  suBusy('Mencari data Hutang Lu…');
  try {
    U = await HLG.me(); store.set('hl_email', U.email); store.set('hl_gname', U.name);
    const join = pendingJoin();
    if (join) return suJoin(join);
    const sid = HL.sheetId();
    if (sid) { try { await HL.connect(sid); return pickMe(); } catch (e) { if (isAuth(e)) throw e; HL.forget(); store.del('hl_sid'); } }
    if (bkNoPick()) return suNone();
    const files = await HLG.findSheets();
    for (const f of files) {
      try { await HL.connect(f.id); return pickMe(); } catch (e) { if (isAuth(e)) throw e; HL.forget(); store.del('hl_sid'); }
    }
    suNone();
  } catch (e) { suFail(e); }
}
function suChoose(files){
  su(`<h2>Pilih catatan</h2><p>Akun ini punya lebih dari satu sheet Hutang Lu.</p>
    ${files.map((f, i) => `<button class="pick" data-i="${i}"><span class="ms" aria-hidden="true">table_view</span><div class="m"><b>${esc(f.name)}</b>
      <small>${f.ownedByMe ? 'Milikmu' : 'Dari ' + esc((f.owners && f.owners[0] && f.owners[0].displayName) || 'orang lain')} · diubah ${esc(new Date(f.modifiedTime).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }))}</small></div></button>`).join('')}`);
  SU.querySelectorAll('.pick').forEach(b => b.onclick = async () => {
    suBusy('Membuka…');
    try { await HL.connect(files[+b.dataset.i].id); pickMe(); } catch (e) { suFail(e); }
  });
}
function suNone(msg){
  const add = bkNoPick();
  su(`${add ? '<h2>Sheet baru</h2><p>Satu sheet untuk kamu dan satu orang lain.</p>' : `<h2>Mulai catatan</h2><p>Belum ada sheet Hutang Lu di akun <b>${esc(U.email)}</b>.</p>`}
    ${msg ? `<div class="err">${esc(msg)}</div>` : ''}
    <button class="pick" id="suNew"><span class="ms" aria-hidden="true">add_circle</span><div class="m"><b>Buat baru</b><small>Sheet baru di Google Drive kamu</small></div></button>
    <button class="pick" id="suOld"><span class="ms" aria-hidden="true">folder_open</span><div class="m"><b>Pakai sheet yang sudah ada</b><small>Sheet dengan tab "Debt Tracker", milikmu atau yang dibagikan ke akun ini</small></div></button>
    <div class="grow"></div><div class="fine">Diundang${add ? '' : ' pasangan'}? Buka link undangan darinya.</div>${bkAdding() ? '' : '<button class="btn line" id="suOut">Ganti akun</button>'}`, bkAdding() ? bkCancel : null);
  if (!bkAdding()) $('suOut').onclick = suSwitch;
  $('suNew').onclick = () => suCreate();
  $('suOld').onclick = pickExisting;
}
function suCreate(){
  const first = String(U.name || '').split(' ')[0];
  su(`<h2>Siapa saja?</h2><p>Nama yang tampil di app. Bisa diganti nanti di sheet.</p>
    <div class="fld"><div class="lbl"><label for="suMe">Nama kamu</label><span class="need" id="suMeE" role="alert"></span></div><div class="inp"><input id="suMe" maxlength="24" autocomplete="given-name" value="${esc(first)}"></div></div>
    <div class="fld"><div class="lbl"><label for="suPa">Nama pasangan</label><span class="need" id="suPaE" role="alert"></span></div><div class="inp"><input id="suPa" maxlength="24" autocomplete="off" enterkeyhint="done"></div></div>
    <div class="grow"></div><button class="btn fill" id="suMake">Buat</button>`, () => suNone());
  const need = (id, msg) => { $(id + 'E').textContent = msg; $(id).setAttribute('aria-invalid', String(!!msg)); if (msg) $(id).focus(); };
  ['suMe', 'suPa'].forEach(id => $(id).oninput = () => need(id, ''));
  $('suPa').onkeydown = e => { if (e.key === 'Enter') $('suMake').click(); };
  $('suMake').onclick = async () => {
    const a = $('suMe').value.trim(), b = $('suPa').value.trim();
    if (!b) need('suPa', 'Harus diisi'); if (!a) need('suMe', 'Harus diisi');
    if (!a || !b) return;
    if (a.toLowerCase() === b.toLowerCase()) return need('suPa', 'Harus beda');
    suBusy('Membuat sheet di Drive kamu…');
    try { await HL.create([a, b], U.email); finish('A', true); } catch (e) { suFail(e); }
  };
}
async function pickExisting(){
  let doc;
  try { doc = await HLG.pick({ title: 'Pilih sheet Hutang Lu' }); } catch (e) { return suNone(e.message); }
  if (!doc) return suNone();
  if (bkList().includes(doc.id)) return bkOpen(doc.id);      // sudah ada di app: langsung buka
  suBusy('Memeriksa sheet…');
  try {
    const x = await HL.inspect(doc.id);
    if (x.kind !== 'hutanglu') return suNone(`"${x.title}" bukan sheet Hutang Lu (tidak ada tab "Debt Tracker"). Pilih sheet lain, atau buat baru.`);
    const f = await HLG.fileInfo(doc.id).catch(() => null);
    if (f && f.capabilities && f.capabilities.canEdit === false)
      return suNone(`Akun ${U.email} hanya bisa melihat "${x.title}". Minta pemiliknya memberi akses Editor, lalu pilih lagi.`);
    await HL.connect(doc.id); HLG.tagSheet(doc.id).catch(() => {}); pickMe();
  } catch (e) { suFail(e); }
}
function suJoin(id){
  su(`<div class="slip wel gh bleed edge"><div class="wmb">${ROSE}</div><div class="bigcoin" aria-hidden="true">${coinSvg('mail')}</div><h1>Undangan</h1><p>Satu langkah lagi: buka sheet yang dibagikan ke kamu.</p></div>
    <p>Google akan menampilkan sheet yang dibagikan ke <b>${esc(U.email)}</b>. Pilih sheet itu supaya Hutang Lu boleh membukanya.</p>
    <div class="grow"></div><button class="btn fill" id="suOpen">Buka undangan</button><button class="btn line" id="suSkip">Bukan untuk saya</button>`);
  $('suSkip').onclick = () => { if (bkAdding()) return bkCancel(); store.del('hl_join'); afterLogin(); };
  $('suOpen').onclick = async () => {
    let doc;
    try { doc = await HLG.pick({ fileId: id, title: 'Buka undangan Hutang Lu' }); } catch (e) { return snack(e.message); }
    if (!doc) return;
    suBusy('Membuka…');
    try { await HL.connect(doc.id); store.del('hl_join'); pickMe(true); }
    catch (e) {
      if (e.status === 404 || e.status === 403) {
        su(`<h2>Undangan belum sampai</h2><p>Sheet ini belum dibagikan ke <b>${esc(U.email)}</b>. Minta pasanganmu mengundang email ini dari Pengaturan, lalu buka link undangannya lagi.</p>
          <div class="grow"></div><button class="btn fill" id="suAgain">Coba lagi</button><button class="btn line" id="suSkip2">Batal</button>`);
        $('suAgain').onclick = () => suJoin(id); $('suSkip2').onclick = () => { store.del('hl_join'); afterLogin(); };
      } else suFail(e);
    }
  };
}
// cocokkan akun Google dengan anggota; kalau belum, tanya sekali
function pickMe(invited){
  const s = HL.whoByEmail(U.email);
  if (s) return finish(s);
  const list = HL.members();
  if (list.length < 2) return suFail(new Error('Tab Anggota di sheet ini belum berisi dua nama'));
  const free = list.filter(m => !m.email);
  if (invited && free.length === 1) {          // pasangan membuka link undangan → otomatis jadi anggota yang belum punya akun. Tanpa undangan selalu ditanya
    suBusy('Menyimpan…');
    return HL.claim(free[0].key, U.email).then(() => finish(free[0].key), suFail);
  }
  su(`<h2>Kamu yang mana?</h2><p>Sekali saja. Akun <b>${esc(U.email)}</b> akan diingat sebagai orang ini.</p>
    ${list.map(m => `<button class="pick" data-k="${m.key}" ${m.email ? 'disabled' : ''}><span class="av ${m.key}" style="width:40px;height:40px;font-size:17px"><b class="ini">${esc((m.name[0] || '?').toUpperCase())}</b></span>
      <div class="m"><b>${esc(m.name)}</b>${m.email ? `<small>Sudah dipakai ${esc(m.email)}</small>` : ''}</div></button>`).join('')}<div class="grow"></div><button class="btn line" id="suOut">Ganti akun</button>`);
  $('suOut').onclick = suSwitch;
  SU.querySelectorAll('.pick:not([disabled])').forEach(b => b.onclick = async () => {
    suBusy('Menyimpan…');
    try { await HL.claim(b.dataset.k, U.email); finish(b.dataset.k); } catch (e) { suFail(e); }
  });
}
function finish(slot, invite){
  ME = slot; store.set('me', slot);
  const lost = store.get('hl_lost_' + HL.sheetId()); if (lost) { Q = bkParse(lost); saveQ(); store.del('hl_lost_' + HL.sheetId()); }
  bkListed(HL.sheetId()); store.del('hl_addbook', 'hl_prevbook', 'hl_nopick');
  HL.setMe(HL.meId(slot));
  setMembers(HL.members());
  lastInfo = null; CACHED_INFO = null; INFO_AT = 0; NEED_AUTH = false; paintStale();
  $('who').innerHTML = '<div class="sk"></div><div class="sk"></div>';
  $('bigAmt').innerHTML = '<div class="sk" style="width:200px;height:44px"></div>';
  $('recentList').innerHTML = '<div class="skr" role="status" aria-label="Memuat"><i></i><i></i><i></i><i></i></div>';
  applyMe(); setSeg('by', 'by', defBy());
  suDone(); setView('home'); loadInfo();
  const o = MEMS[other(slot)];
  if (invite && !(o && o.email)) showInvite();
}
// pilih email dari kontak HP (Chrome Android; iPhone belum mendukung)
const PICK_OK = !!(navigator.contacts && navigator.contacts.select);
// undang pasangan: sheet dibagikan ke email Google-nya (Drive mengirim email berisi link undangan)
function showInvite(){
  const o = other(ME), n = NAME(o);
  su(`<h2>Ajak ${esc(n)}</h2><p>Masukkan email Google ${esc(n)}. Sheet ini dibagikan hanya ke email itu, lalu ${esc(n)} tinggal membuka link undangan.</p>
    <div class="fld"><div class="inp"><span class="ms" aria-hidden="true" style="color:var(--on2);font-size:20px">mail</span><input id="suMail" type="email" inputmode="email" autocomplete="off" enterkeyhint="send" placeholder="nama@gmail.com" aria-label="Email ${esc(n)}">${PICK_OK ? `<button type="button" id="suPick" aria-label="Pilih dari kontak" style="background:none;border:0;padding:6px;margin-right:-6px;color:var(--on2);display:flex"><span class="ms" aria-hidden="true" style="font-size:22px">contacts</span></button>` : ''}</div></div>
    <div class="grow"></div>
    <button class="btn fill" id="suSend"><span class="ms" aria-hidden="true" style="font-size:20px">send</span>Kirim undangan</button>
    <button class="btn line" id="suLater">Nanti saja</button>`, suDone);
  $('suLater').onclick = suDone;
  // isi otomatis: email yang terakhir diketik untuk sheet ini, lalu akun yang sudah diberi akses ke sheet
  const mine = store.get('hl_email'), sid = HL.sheetId(), memo = 'hl_inv_' + sid;
  const fill = em => { const f = $('suMail'); if (f && !f.value && em && em !== mine) f.value = em; };
  fill(store.get(memo));
  HLG.sharedWith(sid).then(l => { const x = l.filter(e => e !== mine); if (x.length === 1) fill(x[0]); }).catch(() => {});
  if (PICK_OK) $('suPick').onclick = async () => {
    try {
      const [c] = await navigator.contacts.select(['email'], { multiple: false });
      const em = c && (c.email || []).find(e => /gmail\.com$/i.test(e)) || (c && c.email && c.email[0]);
      if (em) $('suMail').value = em.trim().toLowerCase(); else if (c) snack('Kontak ini belum punya email');
    } catch (e) {}
  };
  $('suMail').onkeydown = e => { if (e.key === 'Enter') $('suSend').click(); };
  $('suSend').onclick = async () => {
    const em = $('suMail').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { $('suMail').focus(); return snack('Email belum benar'); }
    if (em === store.get('hl_email')) return snack('Itu email kamu sendiri');
    const b = $('suSend'); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    try {
      await HLG.share(HL.sheetId(), em, `${NAME(ME)} mengajakmu mencatat utang berdua di aplikasi Hutang Lu.\n\nMulai dari link ini, bukan dari tombol Open:\n${suLink()}`);
      store.set(memo, em);      // baru dicatat setelah benar-benar terkirim
      const msg = `${NAME(ME)} mengajakmu mencatat utang berdua di aplikasi Hutang Lu:`, can = !!navigator.share;
      su(`<h2>Undangan terkirim</h2><p>Sekarang kirim link ini ke ${esc(n)}. Hanya <b>${esc(em)}</b> yang bisa membukanya.</p>
        <div class="grow"></div>${can ? '<button class="btn fill" id="suShare"><span class="ms" aria-hidden="true" style="font-size:20px">share</span>Kirim link</button>' : ''}
        <button class="btn ${can ? 'line' : 'fill'}" id="suCopy">Salin link</button>
        <button class="btn line" id="suOk">Selesai</button>`);
      if (can) $('suShare').onclick = () => navigator.share({ text: msg, url: suLink() }).catch(e => { if (e.name !== 'AbortError') snack('Gagal membuka menu bagikan. Salin link saja.'); });
      $('suCopy').onclick = async () => snack(await copyText(suLink()) ? 'Link disalin' : 'Gagal menyalin');
      $('suOk').onclick = suDone;
    } catch (e) { b.disabled = false; b.innerHTML = 'Kirim undangan'; snack(errMsg(e)); }
  };
}

// HP jembatan: siapa aku dari kunci link lama, sheet = sheet tempat Apps Script terpasang
async function bootRelay(){
  try {
    const w = await HLG.whoami();
    await HL.connect(w.sid);
    const m = HL.members().find(x => x.name.toLowerCase() === String(w.me || '').toLowerCase());
    if (!m) throw new Error('Nama ' + w.me + ' tidak ada di tab Anggota');
    ME = m.key; store.set('me', ME);
    HL.setMe(HL.meId(ME)); setMembers(HL.members());
    applyMe(); setSeg('by', 'by', defBy());
    loadInfo();
    oldPhotos();
    if (SC) runShortcut(SC); else restoreDraft();
  } catch (e) { if (lastInfo) { INFO_AT = INFO_AT || Date.now(); paintStale(); snack(errMsg(e)); } else heroError(e); }
}
// kategori & foto lama (Script Properties) → metadata sheet, sekali saja
async function oldPhotos(){
  if (store.get('hl_oldstate') === '1') return;
  try {
    const st = await HLG.relayCall('legacyState', []);
    await HL.importOldState(st, shrinkPhoto);
    store.set('hl_oldstate', '1');
    API.run.withSuccessHandler(x => { setPhotos(x.photos); store.set('hl_photover', JSON.stringify(x.ver)); }).getPhotos();
    if (st && st.catMap) setCatMap(Object.assign({}, st.catMap, CATMAP));
  } catch (e) {}
}
function shrinkPhoto(url){
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const S = 144, c = document.createElement('canvas'); c.width = c.height = S;
      const k = Math.min(img.width, img.height), g = c.getContext('2d');
      g.drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, S, S);
      let q = .85, u; do { u = c.toDataURL('image/jpeg', q); q -= .08; } while (u.length > 11500 && q > .2);
      res(u.length <= 12000 ? u : null);
    };
    img.onerror = () => res(null);
    img.src = url;
  });
}

// link di tagihan (…/#bayar): langsung ke halaman Bayar
const goPay = () => { if (!/^#bayar\b/.test(location.hash)) return false; history.replaceState(history.state, '', location.pathname + location.search); return true; };
window.addEventListener('hashchange', () => { if (ME && goPay()) { closeSheet(); setView('pay'); } });
function boot(){
  const toPay = goPay();
  if (RELAY) {
    if (HL.sheetId() && ME) {            // buka cepat dari cache, lalu segarkan
      HL.setMe(HL.meId(ME)); applyMe(); setSeg('by', 'by', defBy());
      if (lastInfo) renderInfo(lastInfo);
      paintStale(); if (toPay) setView('pay');
    }
    bootRelay();
    return;
  }
  HLG.init().catch(() => {});        // muat login Google lebih awal supaya ketukan "Masuk" langsung membuka jendela
  pendingJoin();
  const join = store.get('hl_join');
  if (HL.sheetId()) bkListed(HL.sheetId());
  if (join && HL.sheetId() && ME) {                 // undangan masuk saat sudah punya sheet → jadi sheet baru
    if (join === HL.sheetId()) store.del('hl_join');
    else if (bkList().includes(join)) { store.del('hl_join'); return bkOpen(join); }
    else return bkStartAdd();
  }
  if (store.get('hl_join') || !HL.sheetId() || !ME) { HLG.token() ? afterLogin() : suWelcome(); return; }
  HL.setMe(HL.meId(ME));
  applyMe(); setSeg('by', 'by', defBy());
  if (lastInfo) renderInfo(lastInfo);
  if (HLG.token()) loadInfo(); else needAuth();
  paintStale();
  if (SC) runShortcut(SC); else if (toPay) setView('pay'); else restoreDraft();
}
boot();
if (store.get('hl_note')) { snack(store.get('hl_note')); store.del('hl_note'); }
