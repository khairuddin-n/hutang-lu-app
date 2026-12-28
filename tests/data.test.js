// Jalankan: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const { makeSheet, loadApp, row, A, B } = require('./fixture');

const iso = d => d.toISOString().slice(0, 10);
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10); };

test('saldo: B bayar → A utang bagian A; A bayar → B utang', async () => {
  const { HLG } = makeSheet({ rows: [row(daysAgo(5), 'Bakmi', B, 30000), row(daysAgo(4), 'Kopi', A, 10000)] });
  const HL = loadApp(HLG);
  const info = await HL.call('getInfo', []);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(info.summary)), { netA: 20000, netB: 0 });
});

test('tanggal kosong ikut baris di atasnya dan tetap terhitung', async () => {
  const { HLG } = makeSheet({ rows: [row(daysAgo(3), 'Bubur', B, 10000), row(null, 'Teh', B, 5000)] });
  const HL = loadApp(HLG);
  const h = await HL.call('getHistory', []);
  assert.strictEqual(h.length, 2);
  assert.strictEqual(h[0].raw.date, daysAgo(3));
});

test('baris dengan nama pembayar tidak dikenal dilaporkan, tidak dilewati diam-diam', async () => {
  const { HLG } = makeSheet({ rows: [row(daysAgo(3), 'Bubur', B, 10000), row(daysAgo(2), 'Typo', 'Delpuss', 5000), row(daysAgo(2), 'Lain', A, 1000)] });
  const HL = loadApp(HLG);
  const info = await HL.call('getInfo', []);
  assert.strictEqual(info.bad.length, 1);
  assert.strictEqual(info.bad[0].row, 3);
});

test('transaksi bertanggal lama disisipkan sesuai urutan tanggal', async () => {
  const { HLG, sheet } = makeSheet({ rows: [row(daysAgo(10), 'Satu', A, 1000), row(daysAgo(2), 'Tiga', A, 1000)] });
  const HL = loadApp(HLG);
  await HL.call('getInfo', []);
  await HL.call('addEntry', [{ mode: 'direct', date: daysAgo(5), desc: 'Dua', by: 'B', amount: 2000 }]);
  assert.deepStrictEqual(sheet.rows.map(r => r[1]), ['Satu', 'Dua', 'Tiga']);
});

test('perjalanan saldo: mulai dari nol, berakhir di saldo hari ini, kembali nol saat pelunasan', async () => {
  const rows = [row(daysAgo(20), 'a', B, 40000, true), row(daysAgo(18), 'b', B, 20000, true), row(daysAgo(6), 'c', A, 15000), row(daysAgo(3), 'd', B, 5000)];
  const t = Date.parse(daysAgo(10) + 'T12:00:00');
  const { HLG } = makeSheet({ rows, md: { hl_pays: { since: null, list: [['p1', t, 'A', 60000, 9, 2]] } } });
  const HL = loadApp(HLG);
  const s = await HL.call('getStats', ['all']);
  const P = s.path;
  assert.strictEqual(P[0].v, 0);
  assert.strictEqual(P[P.length - 1].v, -10000);         // B utang 15.000 − A utang 5.000
  assert.strictEqual(P.find(p => p.d === daysAgo(11)).v, 60000);
  assert.strictEqual(P.find(p => p.d === daysAgo(9)).v, 0);
});

test('pelunasan mencatat hl_pays dengan jumlah transaksi', async () => {
  const { HLG, sheet } = makeSheet({ rows: [row(daysAgo(4), 'a', B, 30000), row(daysAgo(3), 'b', B, 20000)] });
  const HL = loadApp(HLG);
  const st = await HL.call('getSettle', []);
  await HL.call('settle', [{ payer: 'A', amount: 50000, cover: 50000, rows: st.rows.map(r => ({ row: r.row, key: r.key })) }]);
  const last = sheet.md.hl_pays.list.slice(-1)[0];
  assert.strictEqual(last[2], 'A'); assert.strictEqual(last[3], 50000); assert.strictEqual(last[5], 2);
  const info = await HL.call('getInfo', []);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(info.summary)), { netA: 0, netB: 0 });
});

test('peek: riwayat, statistik, dan pelunasan dihitung dari salinan tanpa memuat ulang', async () => {
  const { HLG } = makeSheet({ rows: [row(daysAgo(2), 'Kopi', B, 1000)] });
  const HL = loadApp(HLG);
  assert.strictEqual(HL.peek('getHistory', []), null);
  await HL.call('getInfo', []);
  assert.strictEqual(HL.peek('getHistory', []).data.length, 1);
  assert.strictEqual(HL.peek('getSettle', []).data.rows.length, 1);
  assert.strictEqual(HL.peek('addEntry', [{}]), null);
});

test('tulisan berbeda dengan maksud sama dihitung satu kelompok', async () => {
  const d = ['Gocar', 'Gocar pulang', 'Go car dari kantor', 'gocar malam', 'Naspad', 'Nasi Padang Sederhana', 'Sate', 'Sate Padang', 'Ayam', 'Ayam', 'Ayam Hainan', 'Toko Maju', 'Toko Maju', 'Toko Maju - Blok A', 'Martabakku', 'Pizza Napoli', 'Pizza Napolli', 'ALFAMIDI', 'Alfamidi'];
  const { HLG } = makeSheet({ rows: d.map((x, i) => row(daysAgo(0), x, B, 1000 + i)) });
  const HL = loadApp(HLG); await HL.call('getInfo', []);
  assert.deepStrictEqual(d.map(HL.group), ['Gocar', 'Gocar', 'Gocar', 'Gocar', 'Nasi padang', 'Nasi padang', 'Sate', 'Sate', 'Ayam', 'Ayam', 'Ayam Hainan', 'Toko Maju', 'Toko Maju', 'Toko Maju', 'Martabakku', 'Pizza Napoli', 'Pizza Napoli', 'Alfamidi', 'Alfamidi']);
  const s = await HL.call('getStats', ['all']);
  assert.strictEqual(s.places[0].name, 'Gocar'); assert.strictEqual(s.places[0].n, 4);
});

test('nasi ayam penyet = ayam penyet, terpisah dari ayam goreng', () => {
  const HL = loadApp(makeSheet({ rows: [] }).HLG);
  assert.deepStrictEqual(['Nasi Ayam Penyet', 'Ayam Goreng', 'Ayam Penyet', 'Ayam Penyet Cabe Ijo'].map(HL.group), ['Ayam penyet', 'Ayam goreng', 'Ayam penyet', 'Ayam penyet']);
});

test('beranda: struk belum lunas dan kalender bulan ini', async () => {
  const { HLG } = makeSheet({ rows: [row(daysAgo(0), 'Bubur', B, 10000), row(daysAgo(0), 'Parkir', A, 4000)] });
  const HL = loadApp(HLG), i = await HL.call('getInfo', []);
  const st = await HL.call('getStats', [i.cal.ym]); assert.strictEqual(st.cal.rows.length, 2); assert.strictEqual((await HL.call('getStats', ['all'])).cal, null);
  assert.strictEqual(i.open.n, 2); assert.strictEqual(i.open.rows[0].desc, 'Parkir');
  assert.strictEqual(i.cal.rows.length, 2); assert.strictEqual(i.summary.netA, 6000); assert.strictEqual(i.lastPay, null);
});

test('nama panggilan hanya mengubah tampilan, bukan isi sheet', async () => {
  const { HLG } = makeSheet({ rows: [row(daysAgo(0), 'Bubur', B, 10000)] });
  const HL = loadApp(HLG); await HL.call('getInfo', []); HL.setMe('A');
  const i = await HL.call('setNick', ['  Kakak ']);
  assert.strictEqual(i.members[0].name, 'Kakak'); assert.strictEqual(i.members[1].name, B);
  assert.strictEqual(i.recent[0].by, 'B'); assert.strictEqual(i.summary.netA, 10000);
  await assert.rejects(HL.call('setNick', [B.toUpperCase()])); await assert.rejects(HL.call('setNick', [' ']));
  assert.strictEqual((await HL.call('setNick', [A])).members[0].name, A);
});
