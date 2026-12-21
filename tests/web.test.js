// Перевірка веб-частини в Chromium з імітацією нативних плагінів і API.
// Запуск: node tests/web.test.js   (потрібен playwright)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), http = require('http');
const WWW = path.join(__dirname, '..', 'www');
const OUT = process.env.SHOTS || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });

const MOCK_CAP = `
window.__calls=[];window.__store={};
window.Capacitor={isNativePlatform:()=>true,registerPlugin:function(n){return new Proxy({}, {get:(t,m)=>function(a){__calls.push([n,m,a]);
 if(n==='BudgetNative'&&m==='secretGet')return Promise.resolve({value:__store[a.key]||''});
 if(n==='BudgetNative'&&m==='secretSet'){__store[a.key]=a.value;return Promise.resolve({})}
 if(n==='BudgetNative'&&m==='secretDelete'){delete __store[a.key];return Promise.resolve({})}
 if(n==='BudgetNative'&&m==='biometryType')return Promise.resolve({type:'faceId'});
 if(n==='Filesystem'&&m==='readFile')return Promise.reject(new Error('no file'));
 if(n==='Filesystem'&&m==='writeFile')return Promise.resolve({uri:'file:///tmp/'+a.path});
 if(n==='LocalNotifications'&&m==='requestPermissions')return Promise.resolve({display:'granted'});
 if(m==='addListener'){(window.__lis=window.__lis||[]).push([n,a,arguments[1]]);return Promise.resolve({remove(){}})}
 return Promise.resolve({})}})}};`;

const now = Math.floor(Date.now() / 1000);
const API = {
  'open.er-api.com': { result: 'success', rates: { EUR: 1, USD: 1.08, UAH: 45.1, PLN: 4.3, CZK: 25.2, GBP: 0.85, CHF: 0.95 } },
  'api.coingecko.com': { btc: { usd: 97000, eur: 89800, uah: 4050000, usd_24h_change: 1.5, eur_24h_change: 1.4 }, eth: { usd: 3500, eur: 3240, usd_24h_change: -2.1, eur_24h_change: -2 } },
  'query1.finance.yahoo.com': { chart: { result: [{ meta: { currency: 'USD', regularMarketPrice: 250, chartPreviousClose: 245 } }] } },
  'client-info': { name: 'Test', accounts: [{ id: 'acc1', currencyCode: 980, balance: 1234500, type: 'black', maskedPan: ['537541******1234'] }, { id: 'acc2', currencyCode: 978, balance: 50000, type: 'eur', maskedPan: [] }] },
  'statement': [
    { id: 'm3', time: now - 3600, description: 'Сільпо', mcc: 5411, amount: -45000, balance: 1234500 },
    { id: 'm2', time: now - 86400, description: 'Uklon', mcc: 4121, amount: -15000, balance: 1279500 },
    { id: 'm1', time: now - 2 * 86400, description: 'Зарплата', mcc: 4829, amount: 3000000, balance: 1294500 }]
};

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(WWW, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); r.end(fs.readFileSync(f));
  }).listen(0);
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'uk-UA', timezoneId: 'Europe/Berlin' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  let monoCalls = 0;
  await pg.route('**/vendor/capacitor.js', r => r.fulfill({ body: MOCK_CAP, contentType: 'text/javascript' }));
  await pg.route(/https:\/\/(open\.er-api\.com|api\.coingecko\.com|query1\.finance\.yahoo\.com|api\.monobank\.ua)\/.*/, r => {
    const u = r.request().url(); let body;
    if (u.includes('monobank')) { monoCalls++; if (r.request().headers()['x-token'] !== 'T'.repeat(40)) return r.fulfill({ status: 403, body: '{}' }); body = u.includes('client-info') ? API['client-info'] : API.statement; }
    else body = API[new URL(u).host];
    r.fulfill({ body: JSON.stringify(body), contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
  });
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
  await pg.goto(base); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => !!window.NAT && NAT.native), 'нативний шар підключено');
  ok(await pg.evaluate(() => __calls.some(c => c[0] === 'BudgetNative' && c[1] === 'setWidget')), 'дані для віджета надіслано при старті');
  // Додати витрату
  await pg.evaluate(() => { F = 'exp'; addSheet(); });
  await pg.waitForTimeout(400);
  await pg.fill('#a', '12.50').catch(() => {});
  await pg.fill('#n', 'REWE').catch(() => {});
  await pg.click('[data-a="ok"]');
  await pg.waitForTimeout(900);
  const w = await pg.evaluate(() => { const c = __calls.filter(c => c[1] === 'setWidget').pop(); return c && JSON.parse(c[2].json); });
  ok(w && w.v === 1 && typeof w.today === 'number' && w.dim >= 28, 'формат даних віджета: ' + JSON.stringify(w).slice(0, 160));
  ok(await pg.evaluate(() => __calls.some(c => c[0] === 'Filesystem' && c[1] === 'writeFile' && c[2].path === 'budget-data.json')), 'копія даних у файлі Documents');
  // monobank
  await pg.evaluate(() => { tab = 'more'; render(); }); await pg.waitForTimeout(300);
  await pg.click('[data-a="mono"]'); await pg.waitForTimeout(400);
  await pg.fill('#mt', 'X'.repeat(40)); await pg.click('[data-a="mono-link"]'); await pg.waitForTimeout(500);
  ok((await pg.textContent('#mm2')).includes('Токен не підходить'), 'неправильний токен відхилено');
  await pg.fill('#mt', 'T'.repeat(40)); await pg.click('[data-a="mono-link"]'); await pg.waitForTimeout(800);
  ok(await pg.locator('select[data-mono="acc1"]').count() === 1, 'список карток monobank');
  await pg.screenshot({ path: path.join(OUT, 'mono.png') });
  await pg.selectOption('select[data-mono="acc1"]', 'new'); await pg.waitForTimeout(200);
  await pg.click('[data-a="mono-sync"]'); await pg.waitForTimeout(1200);
  const st = await pg.evaluate(() => { const a = S.acc.find(a => a.mono === 'acc1'); return { n: S.tx.filter(t => t.mid).length, bal: a && bal(a), cats: S.tx.filter(t => t.mid).map(t => t.c), msg: $('mm2') && $('mm2').textContent }; });
  ok(st.n === 3, 'імпортовано 3 операції monobank: ' + st.cats.join(', '));
  ok(st.bal === 1234500, 'баланс нового рахунку = баланс monobank (' + st.bal + ')');
  await pg.click('[data-a="mono-sync"]'); await pg.waitForTimeout(1200);
  ok(await pg.evaluate(() => S.tx.filter(t => t.mid).length) === 3, 'повторна синхронізація без дублів');
  ok(await pg.evaluate(() => !JSON.stringify(S).includes('TTTTTTTTTT')), 'токен не потрапляє в дані/копію');
  // Ціни
  await pg.evaluate(() => { S.assets.push({ id: 1, k: 'crypto', s: 'BTC', n: 'Bitcoin', lg: 'c:btc', q: 'USD', px: 1, qty: 0.1, cost: 800000, price: 80000, man: 1 }, { id: 2, k: 'stock', s: 'AAPL', n: 'Apple', lg: 's:apple', q: 'USD', px: 1, qty: 2, cost: 40000, price: 200, man: 1 }); save(); shut(); refreshPrices(false); });
  await pg.waitForTimeout(1200);
  const pr = await pg.evaluate(() => S.assets.map(a => a.s + '=' + a.price + '/' + a.ch).join(' ') + ' UAH=' + S.rates.UAH);
  ok(/BTC=97000\/1.5/.test(pr) && /AAPL=250/.test(pr) && /UAH=45.1/.test(pr), 'онлайн-ціни і курси: ' + pr);
  // Захист
  await pg.evaluate(() => { tab = 'more'; render(); }); await pg.click('[data-a="ios-sec"]'); await pg.waitForTimeout(400);
  await pg.click('[data-a="ios-bio"]'); await pg.waitForTimeout(300);
  await pg.click('[data-a="ios-rev"]'); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => S.bio === 1 && S.ntf.review === 1), 'Face ID і нагадування вмикаються');
  ok(await pg.evaluate(() => __calls.some(c => c[0] === 'LocalNotifications' && c[1] === 'schedule')), 'нагадування заплановано');
  await pg.screenshot({ path: path.join(OUT, 'security.png') });
  await pg.evaluate(() => { shut(); lock(); }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !$('lk').classList.contains('on')), 'Face ID розблоковує (мок)');
  // Посилання з віджета
  await pg.evaluate(() => { const l = __lis.find(l => l[0] === 'App' && l[1] === 'appUrlOpen'); l[2]({ url: 'budget://add' }); }); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => $('sh').classList.contains('on')), 'посилання budget://add відкриває додавання');
  await pg.evaluate(() => { shut(); tab = 'home'; render(); }); await pg.waitForTimeout(1200);
  await pg.screenshot({ path: path.join(OUT, 'home.png') });
  ok(errs.length === 0, 'без помилок JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); srv.close();
})();
