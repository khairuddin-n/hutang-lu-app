// ---------- Bagikan ke WhatsApp ----------
const MON_EN = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 };
// label sheet "1 Jul 2026" → { d, m, y }
const parseLbl = l => { const p = String(l).trim().split(/\s+/); const m = MON_EN[p[1]] ?? MON.indexOf(p[1]); return { d: +p[0], m, y: +p[2] }; };
const shortLbl = l => { const x = parseLbl(l); return x.m >= 0 ? `${x.d} ${MON[x.m]}` : l; };
const longLbl = l => { const x = parseLbl(l); return x.m >= 0 ? `${x.d} ${MON[x.m]} ${x.y}` : l; };
const todayLbl = () => { const t = new Date(); return `${t.getDate()} ${MON[t.getMonth()]} ${t.getFullYear()}`; };
const rp = n => (n < 0 ? '−' : '') + fmt(Math.abs(n));

// Sheet bagikan: pratinjau gambar → menu share HP (gambar + teks), atau salin teks
let shareBuild = null, shareCard = null, shareDetail = false, shareBlob = null, shareMore = false, shareNew = false;
function openShare(title, build, card, canDetail){
  shareBuild = build; shareCard = card; shareMore = !!canDetail; shareDetail = shareMore && store.get('hl_shdet') === '1';
  $('shTitle').textContent = title;
  $('shDetail').classList.toggle('hide', !canDetail);
  $('shDetail').classList.toggle('on', shareDetail);
  shareNew = true; renderShare();
  showSheet('shareSheet');
}
async function renderShare(){
  const tok = (renderShare.t = (renderShare.t || 0) + 1);
  shareBlob = null; $('shGo').disabled = true; $('shImg').removeAttribute('src');
  const cv = await drawCard(shareCard(shareDetail));
  if (tok !== renderShare.t) return;
  $('shImg').src = cv.toDataURL('image/png'); if (shareNew) { shareNew = false; play($('shImg'), 'out', 900); }
  cv.toBlob(bl => { if (tok === renderShare.t) { shareBlob = bl; $('shGo').disabled = false; } }, 'image/png');
}
$('shDetail').onclick = () => { shareDetail = !shareDetail; store.set('hl_shdet', shareDetail ? '1' : '0'); $('shDetail').classList.toggle('on', shareDetail); renderShare(); };
async function copyText(t){
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok;
}
$('shCopy').onclick = async () => snack(await copyText(shareBuild(shareDetail)) ? 'Teks disalin' : 'Gagal menyalin');
$('shGo').onclick = async () => {
  if (!shareBlob) return;
  const file = new File([shareBlob], `hutang-lu-${todayIso()}.png`, { type: 'image/png' });
  try {
    // teks ikut sebagai keterangan gambar (rincian sudah ada di gambarnya); aplikasi yang tidak menerima keduanya dapat gambarnya saja
    const both = { files: [file], text: shareBuild(false) };
    if (navigator.canShare && navigator.canShare(both)) return await navigator.share(both);
    if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file] });
    if (navigator.share) return await navigator.share({ text: shareBuild(shareDetail) });
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(shareBlob); a.download = file.name; a.click();   // cadangan: unduh gambar
};
$('shareBtn').onclick = () => openShare('Tagihan', billText, billCard, true);
