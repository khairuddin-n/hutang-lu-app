// Kunci publik Google Cloud project "Hutang Lu". Aman untuk publik:
// Client ID memang publik, API key dibatasi ke domain ini dan hanya untuk Google Picker.
// Jangan pernah menaruh client secret di sini.
window.HL_CONFIG = {
  clientId: '1071117815376-mccs6fmahh0jefov74i90bcuv80u40a6.apps.googleusercontent.com',
  apiKey: 'AIzaSyAeEhlKWeA0Jv1rmOLmbvBzaLOO3j2ejg0',
  appId: '1071117815376',
  // Apps Script lama (deployment "API PWA"), hanya untuk HP yang masih memakai link pribadi #k=… (lihat hutang-lu/Relay.js)
  relayUrl: 'https://script.google.com/macros/s/AKfycbwl4NwoO1TL92RBnMmYRqB0StzXuofTRwdoBeWm20p0-rVCG3jlpoDUh3Ru_dF1se0T/exec',
  // app pindah alamat: pemakai alamat ini diajak pindah (kosongkan untuk mematikan)
  movedTo: 'https://hutanglu.pages.dev/',
  closeAt: '2027-01-02T00:00:00+07:00',      // sejak saat ini alamat lama hanya menampilkan halaman pindah
  version: '3.9.11'
};
