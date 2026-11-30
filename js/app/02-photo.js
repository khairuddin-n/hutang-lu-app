// ---------- Foto profil ----------
// Avatar sendiri = profil & pengaturan (PWA); avatar orang lain = lihat fotonya
function openPhoto(p){
  if (p === ME) return openSettings();
  $('phAv').innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:10px">${av(p, 200)}<b style="font-size:17px;font-weight:600">${esc(NAME(p))}</b></div>`;
  showSheet('photoSheet');
}
