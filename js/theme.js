// ---------- Tema: auto (ikut sistem) / light / dark ----------
(function () {
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  window.applyTheme = function () {
    var t = 'auto'; try { t = localStorage.getItem('hl_theme') || 'auto'; } catch (e) {}
    var dark = t === 'dark' || (t === 'auto' && mq && mq.matches);
    document.documentElement.classList.toggle('dk', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    var pal = accent(dark), st = document.documentElement.style;
    ACC_VARS.forEach(function (k) { if (pal) st.setProperty('--' + k, pal[k]); else st.removeProperty('--' + k); });
    st.setProperty('--wr2', hsl2hex((hex2hsl(accentLight())[0] + 60) % 360, 60, 30)); st.setProperty('--wr1', accentLight());      // gradasi banner Wrapped
    var m = document.getElementById('themeColor'); if (m) m.content = pal ? pal.brand : (dark ? '#0B3D37' : '#00695C');
    return t;
  };
  // Ganti tema/warna tanpa tersendat: semua warna berubah sekaligus (crossfade bila didukung), transisi per elemen dimatikan
  // sesaat, dan posisi gulir halaman & lembar dikembalikan seperti semula.
  window.smoothTheme = function (fn) {
    var inn = document.querySelector('.sheet.show .in'), st = inn ? inn.scrollTop : 0, y = window.scrollY, de = document.documentElement;
    var run = function () {
      de.classList.add('notrans'); fn();
      if (inn) inn.scrollTop = st; window.scrollTo(0, y);
      requestAnimationFrame(function () { requestAnimationFrame(function () { de.classList.remove('notrans'); }); });
    };
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !calm) { try { document.startViewTransition(run); return; } catch (e) {} }
    run();
  };
  // ---------- Warna aplikasi: satu warna pilihan → palet lengkap terang/gelap ----------
  var ACC_VARS = ['brand','acc','accl','pri','onpri','onbrand','brandsoft','onbrandsoft'];
  function hex2hsl(hex) {
    var r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) {
      s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }
  function hsl2hex(h, s, l) {
    s /= 100; l /= 100;
    var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l);
    var f = function (n) { return Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0'); };
    return '#' + f(0) + f(8) + f(4);
  }
  function lum(hex) {
    var c = [1, 3, 5].map(function (i) { var v = parseInt(hex.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  }
  window.accentHex = function () { var a = ''; try { a = localStorage.getItem('hl_accent') || ''; } catch (e) {} return /^#[0-9a-f]{6}$/i.test(a) ? a.toLowerCase() : ''; };
  window.hex2hsl = hex2hsl; window.hsl2hex = hsl2hex;
  window.accentLight = function () {      // warna utama versi terang (dipakai juga untuk ikon tab)
    var a = accentHex(); if (!a) return '#00695C';
    var x = hex2hsl(a), h = x[0], s = x[1], l = Math.min(x[2], 45);
    while (l > 8 && 1.05 / (lum(hsl2hex(h, s, l)) + .05) < 4.8) l -= 2;   // teks putih tetap terbaca
    return hsl2hex(h, s, l);
  };
  function accent(dark) {
    var a = accentHex(); if (!a) return null;
    var x = hex2hsl(a), h = x[0], s = x[1], sm = function (v) { return Math.min(s, v); };
    if (!dark) {
      var b = accentLight();
      return { brand: b, acc: b, pri: b, onpri: '#FFFFFF', onbrand: '#FFFFFF', accl: hsl2hex(h, sm(60), 75),
               brandsoft: hsl2hex(h, sm(55), 92), onbrandsoft: hsl2hex(h, sm(90), 16) };
    }
    var ac = hsl2hex(h, sm(60), 62);
    return { brand: hsl2hex(h, Math.round(sm(70) * .75), 15), acc: ac, pri: ac, onpri: hsl2hex(h, sm(80), 10), onbrand: hsl2hex(h, sm(40), 93),
             accl: ac, brandsoft: hsl2hex(h, sm(40), 17), onbrandsoft: hsl2hex(h, sm(60), 80) };
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { smoothTheme(applyTheme); });
  applyTheme();
})();
