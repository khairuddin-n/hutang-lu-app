// ---------- Foto profil ----------
// Avatar sendiri = profil & pengaturan (PWA); avatar orang lain = lihat fotonya
function openPhoto(p){
  if (p === ME) return openSettings();
  $('phAv').innerHTML = `<div class="phbig">${ROSE}${av(p, 200)}<b>${esc(NAME(p))}</b></div>`;
  showSheet('photoSheet');
}
