# Hutang Lu

Catat siapa nalangin siapa. PWA tanpa server dan tanpa build: dibuka langsung dari GitHub Pages, data di Google Sheet milik pengguna. Konteks produk ada di [PRODUCT.md](PRODUCT.md), aturan tampilan di [DESIGN.md](DESIGN.md).

## Struktur

```
index.html          markup semua layar + urutan memuat file
css/
  base.css          token warna/tema, tipografi, komponen dasar (kartu, chip, tombol, avatar)
  shell.css         hero, baris transaksi, nav bawah, transisi
  screens.css       beranda, riwayat, form catat, statistik
  overlays.css      bottom sheet, pelunasan, scan, layar masuk, Wrapped, crop foto
js/
  theme.js          tema terang/gelap & warna aplikasi (jalan paling awal, sebelum CSS)
  config.js         client ID Google, kunci Picker, versi
  google.js         login Google + panggilan Sheets/Drive (window.HLG)
  data.js           semua logika data & hitungan: baca/tulis sheet, saldo, statistik, pelunasan (window.HL)
  api.js            jembatan gaya lama API.run.withSuccessHandler(...)
  app/NN-*.js       UI per bagian, dimuat berurutan (00-core … 20-setup); semuanya berbagi scope global
sw.js               service worker (cache app, share target); naikkan VERSION setiap rilis
tests/              tes Node untuk js/data.js dengan sheet palsu (data sintetis)
```

File di `js/app/` adalah skrip biasa (bukan modul) yang berbagi scope global, jadi **urutan di `index.html` penting**: fungsi yang dipanggil saat file dimuat harus sudah didefinisikan di file sebelumnya.

## Tes

```
npm test
```

Tes juga jalan otomatis di GitHub Actions setiap push.
