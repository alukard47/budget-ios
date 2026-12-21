/* Нативний шар для iPhone (Capacitor).
   Замінює можливості Claude (хмара, пошук цін, збереження файлів) на:
   прямі API цін і курсів, monobank Personal API, Face ID, локальні нагадування,
   збереження копії у файл, віджет через App Group. */
(function () {
  'use strict';
  var C = window.Capacitor;
  var isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
  function plug(name) { return C && C.registerPlugin ? C.registerPlugin(name) : null; }
  var BN = isNative ? plug('BudgetNative') : null;
  var FS = isNative ? plug('Filesystem') : null;
  var SH = isNative ? plug('Share') : null;
  var LN = isNative ? plug('LocalNotifications') : null;
  var APP = isNative ? plug('App') : null;
  var KEY = 'budget-v2', FILE = 'budget-data.json';

  /* ---------- мережа ---------- */
  function getJson(url, headers) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    return fetch(url, { headers: headers || {}, signal: ctl ? ctl.signal : undefined }).then(function (r) {
      clearTimeout(tm);
      if (r.status === 429) throw { code: 'rate_limited' };
      if (r.status === 401 || r.status === 403) throw { code: 'auth', status: r.status };
      if (!r.ok) throw { code: 'http', status: r.status };
      return r.json();
    }, function (e) { clearTimeout(tm); throw { code: 'net', e: e }; });
  }

  /* ---------- ціни і курси ---------- */
  // Тикер у каталозі → символ на Yahoo Finance
  var YH = { SAP: 'SAP.DE', SIE: 'SIE.DE', ALV: 'ALV.DE', DTE: 'DTE.DE', VOW3: 'VOW3.DE', BMW: 'BMW.DE', MBG: 'MBG.DE', ADS: 'ADS.DE', PUM: 'PUM.DE',
    DBK: 'DBK.DE', CBK: 'CBK.DE', MC: 'MC.PA', VWCE: 'VWCE.DE', EUNL: 'EUNL.DE', CSPX: 'CSPX.L', XAU: 'GC=F', XAG: 'SI=F', 'BRK.B': 'BRK-B' };
  function yahooSym(s) { return YH[s] || s.replace(/\./g, '-'); }

  function fx() {
    return getJson('https://open.er-api.com/v6/latest/EUR').then(function (j) {
      if (!j || j.result !== 'success' || !j.rates) throw { code: 'http' };
      return j.rates;
    });
  }
  function conv(v, from, to, rates) {
    if (from === to) return v;
    var rf = from === 'EUR' ? 1 : rates[from], rt = to === 'EUR' ? 1 : rates[to];
    return rf && rt ? v / rf * rt : null;
  }
  function crypto(items, rates) {
    if (!items.length) return Promise.resolve({});
    var syms = items.map(function (x) { return x.sym.toLowerCase(); });
    var url = 'https://api.coingecko.com/api/v3/simple/price?symbols=' + encodeURIComponent(syms.join(',')) +
      '&vs_currencies=usd,eur,uah&include_24hr_change=true&include_tokens=top';
    return getJson(url).then(function (j) {
      var out = {};
      items.forEach(function (x) {
        var e = j[x.sym.toLowerCase()]; if (!e) return;
        var q = x.currency.toLowerCase(), v = e[q];
        if (!(v > 0) && e.usd > 0) v = conv(e.usd, 'USD', x.currency, rates);
        if (v > 0) out[x.sym] = { v: v, ch: e[q + '_24h_change'] != null ? e[q + '_24h_change'] : e.usd_24h_change };
      });
      return out;
    });
  }
  function stock(x, rates) {
    var url = 'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(yahooSym(x.sym)) + '?range=5d&interval=1d';
    return getJson(url).then(function (j) {
      var m = j && j.chart && j.chart.result && j.chart.result[0] && j.chart.result[0].meta;
      if (!m || !(m.regularMarketPrice > 0)) return null;
      var cur = m.currency || 'USD', v = m.regularMarketPrice, pc = m.chartPreviousClose || m.previousClose;
      if (cur === 'GBp' || cur === 'GBX') { v /= 100; pc = pc ? pc / 100 : pc; cur = 'GBP'; }
      var cv = conv(v, cur, x.currency, rates);
      if (!(cv > 0)) return null;
      return { v: cv, ch: pc > 0 ? (v / pc - 1) * 100 : null };
    }).catch(function () { return null; });
  }
  // Той самий формат відповіді, що й у версії для Claude: {p:{SYM:{v,ch}}, fx:{...}, src:[...]}
  function prices(arr) {
    return fx().catch(function () { return null; }).then(function (rates) {
      var R = rates || (window.NAT_RATES ? window.NAT_RATES() : {});
      var cr = arr.filter(function (x) { return /crypto/.test(x.type); });
      var st = arr.filter(function (x) { return !/crypto/.test(x.type); });
      return Promise.all([
        crypto(cr, R).catch(function (e) { if (e && e.code === 'rate_limited') throw e; return {}; }),
        Promise.all(st.map(function (x) { return stock(x, R); }))
      ]).then(function (res) {
        var p = res[0] || {};
        st.forEach(function (x, i) { if (res[1][i]) p[x.sym] = res[1][i]; });
        if (!rates && !Object.keys(p).length) throw { code: 'net' };
        var src = [];
        if (rates) src.push('https://open.er-api.com');
        if (cr.length) src.push('https://www.coingecko.com');
        if (st.length) src.push('https://finance.yahoo.com');
        return { p: p, fx: rates || {}, src: src };
      });
    });
  }

  /* ---------- monobank ---------- */
  var MONO = 'https://api.monobank.ua';
  function monoGet(token, path) { return getJson(MONO + path, { 'X-Token': token }); }

  /* ---------- сховище: файл у Documents (потрапляє в резервну копію iCloud) ---------- */
  var ST = null;
  function persist(json) {
    if (!FS) return;
    clearTimeout(ST);
    ST = setTimeout(function () {
      FS.writeFile({ path: FILE, data: json, directory: 'DOCUMENTS', encoding: 'utf8' }).catch(function () {});
    }, 800);
  }
  var EMPTY = false;
  try { EMPTY = !localStorage.getItem(KEY); } catch (e) {}
  function restoreIfEmpty() {
    if (!FS || !EMPTY) return Promise.resolve(false);
    EMPTY = false;
    return FS.readFile({ path: FILE, directory: 'DOCUMENTS', encoding: 'utf8' }).then(function (r) {
      if (r && r.data && r.data.charAt(0) === '{') { localStorage.setItem(KEY, r.data); location.reload(); return true; }
      return false;
    }).catch(function () { return false; });
  }

  /* ---------- віджет ---------- */
  var WT = null, WL = '';
  function widget(sum) {
    if (!BN || !sum) return;
    var j = JSON.stringify(sum);
    if (j === WL) return;
    clearTimeout(WT);
    WT = setTimeout(function () { WL = j; BN.setWidget({ json: j }).catch(function () {}); }, 400);
  }

  /* ---------- нагадування ---------- */
  function notifications(cfg) {
    if (!LN) return Promise.resolve('off');
    return LN.cancel({ notifications: [{ id: 101 }, { id: 102 }] }).catch(function () {}).then(function () {
      if (!cfg.review && !cfg.daily) return 'ok';
      return LN.requestPermissions().then(function (p) {
        if (p.display !== 'granted') return 'denied';
        var L = [];
        if (cfg.review) L.push({ id: 101, title: 'Огляд тижня', body: 'Хвилина, щоб перевірити категорії нових операцій.',
          schedule: { on: { weekday: 2, hour: 19, minute: 0 }, allowWhileIdle: true }, extra: { go: 'review' } });
        if (cfg.daily) L.push({ id: 102, title: 'Бюджет', body: 'Записати витрати за сьогодні?',
          schedule: { on: { hour: 21, minute: 0 }, allowWhileIdle: true }, extra: { go: 'add' } });
        return LN.schedule({ notifications: L }).then(function () { return 'ok'; });
      });
    });
  }

  /* ---------- копія файлом: зберегти і поділитися ---------- */
  function saveFile(o) {
    if (!FS || !SH) {
      var type = /\.csv$/.test(o.filename) ? 'text/csv' : 'application/json';
      var file = typeof File !== 'undefined' ? new File([o.data], o.filename, { type: type }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: o.filename });
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([o.data], { type: type })); a.download = o.filename;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      return Promise.resolve();
    }
    return FS.writeFile({ path: o.filename, data: o.data, directory: 'CACHE', encoding: 'utf8' }).then(function (w) {
      return SH.share({ title: o.filename, url: w.uri, dialogTitle: 'Зберегти копію' });
    });
  }

  var listeners = [];
  window.NAT = {
    native: isNative,
    prices: prices,
    limits: function () { return Promise.resolve({ webSearch: true }); },
    save: saveFile,
    saved: function (json, sum) { persist(json); widget(sum); },
    mono: {
      info: function (t) { return monoGet(t, '/personal/client-info'); },
      statement: function (t, acc, from, to) { return monoGet(t, '/personal/statement/' + acc + '/' + from + '/' + to); }
    },
    secret: {
      get: function (k) { if (BN) return BN.secretGet({ key: k }).then(function (r) { return r.value || ''; }); try { return Promise.resolve(localStorage.getItem('budget-secret-' + k) || ''); } catch (e) { return Promise.resolve(''); } },
      set: function (k, v) { if (BN) return BN.secretSet({ key: k, value: v }); try { localStorage.setItem('budget-secret-' + k, v); return Promise.resolve(); } catch (e) { return Promise.reject(e); } },
      del: function (k) { if (BN) return BN.secretDelete({ key: k }); try { localStorage.removeItem('budget-secret-' + k); } catch (e) {} return Promise.resolve(); }
    },
    bio: {
      available: function () { return BN ? BN.biometryType().then(function (r) { return r.type; }) : Promise.resolve('none'); },
      auth: function (reason) { return BN ? BN.authenticate({ reason: reason }) : Promise.reject(); }
    },
    notifications: notifications,
    haptic: function () { if (BN) BN.haptic().catch(function () {}); },
    on: function (ev, fn) { listeners.push([ev, fn]); },
    restoreIfEmpty: restoreIfEmpty
  };
  function emit(ev, d) { listeners.forEach(function (l) { if (l[0] === ev) try { l[1](d); } catch (e) {} }); }

  if (!isNative) document.addEventListener('visibilitychange', function () { emit(document.hidden ? 'pause' : 'resume'); });
  if (APP) {
    APP.addListener('appStateChange', function (s) { emit(s.isActive ? 'resume' : 'pause'); });
    APP.addListener('appUrlOpen', function (e) {
      var m = /^budget:\/\/([a-z]+)/.exec(e.url || '');
      if (m) emit('link', m[1]);
    });
  }
  if (LN) LN.addListener('localNotificationActionPerformed', function (a) {
    var g = a && a.notification && a.notification.extra && a.notification.extra.go;
    if (g) emit('link', g);
  });
})();
