// Sheet palsu di memori untuk tes: meniru window.HLG (google.js) supaya js/data.js bisa dijalankan di Node.
// Data sintetis — jangan pernah memasukkan data sheet asli ke repo publik ini.
const BASE = Date.UTC(1899, 11, 30);
const ser = iso => Math.round((Date.parse(iso + 'T00:00:00Z') - BASE) / 864e5);
const A = 'Dimbo', B = 'Delpus';
const HEAD = ['Date', 'Description', 'Paid By', A + ' Price', B + ' Price', 'Fixed Fee (Split 50/50)', 'Total Paid (Final)', A + ' Share', B + ' Share', 'Paid'];

// baris langsung: by bayar, bagian pasangan = amt
const row = (iso, desc, by, amt, paid) => [iso == null ? '' : ser(iso), desc, by, '', '', '', '', by === B ? amt : 0, by === A ? amt : 0, paid ? 'Paid' : ''];

function makeSheet({ rows = [], md = {} } = {}) {
  const sheet = { rows: rows.map(r => r.slice()), md: Object.assign({}, md), calls: [] };
  const ids = {}; let mid = 1;
  const idOf = k => ids[k] || (ids[k] = mid++);
  const metaList = () => Object.entries(sheet.md).map(([k, v]) => ({ metadataId: idOf(k), metadataKey: k, metadataValue: JSON.stringify(v) }));
  const A1 = r => Number(String(r).match(/[A-Z]+(\d+)/)[1]);
  const HLG = {
    useRelay() {}, AuthError: class extends Error {}, init: async () => {}, signIn: async () => 'tok', signOut() {}, token: () => 'tok', forget() {},
    meta: async () => ({ properties: { title: 'Hutang Lu' }, developerMetadata: metaList(),
      sheets: [{ properties: { title: 'Debt Tracker', sheetId: 1, gridProperties: { rowCount: 1000 } } }, { properties: { title: 'Summary', sheetId: 2, gridProperties: { rowCount: 50 } } }] }),
    get: async () => ({ valueRanges: [{ values: [HEAD] }, { values: sheet.rows }] }),
    // tulis nilai: rumus share dihitung sederhana (langsung: angka apa adanya)
    put: async (id, data) => {
      sheet.calls.push(['put', data.map(d => d.range)]);
      data.forEach(d => { const r = A1(d.range) - 2; const v = d.values[0].slice();
        if (/!J/.test(d.range)) { (sheet.rows[r] = sheet.rows[r] || [])[9] = v[0]; return; }
        const fx = x => (typeof x === 'string' && x[0] === '=') ? 0 : x;
        sheet.rows[r] = v.map(fx).concat([(sheet.rows[r] || [])[9] || '']).slice(0, 10); });
    },
    batch: async (id, reqs) => {
      sheet.calls.push(['batch', reqs.map(r => Object.keys(r)[0])]);
      reqs.forEach(q => {
        if (q.insertDimension) sheet.rows.splice(q.insertDimension.range.startIndex - 1, 0, []);
        if (q.deleteDimension) sheet.rows.splice(q.deleteDimension.range.startIndex - 1, 1);
        if (q.createDeveloperMetadata) { const m = q.createDeveloperMetadata.developerMetadata; sheet.md[m.metadataKey] = JSON.parse(m.metadataValue); }
        if (q.updateDeveloperMetadata) { const id = q.updateDeveloperMetadata.dataFilters[0].developerMetadataLookup.metadataId;
          const k = Object.keys(ids).find(x => ids[x] === id); if (k) sheet.md[k] = JSON.parse(q.updateDeveloperMetadata.developerMetadata.metadataValue); }
      });
    }
  };
  return { sheet, HLG };
}

// muat js/data.js ke "browser" palsu dan kembalikan window.HL
function loadApp(HLG) {
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const store = { hl_sid: 'S1' };
  const ctx = { console, Date, Math, JSON, Promise, Set, Map, Number, String, Object, Array, Error, RegExp, isNaN, parseFloat, setTimeout, clearTimeout,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
  ctx.window = ctx; ctx.HLG = HLG; ctx.window.HLG = HLG;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8'), ctx);
  return ctx.window.HL;
}

module.exports = { makeSheet, loadApp, row, ser, A, B };
