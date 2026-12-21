// Знімки онлайн-версії так, як вона виглядає на iPhone 15 Pro після «На початковий екран»:
// 393×852 pt, Dynamic Island, рядок стану, безпечні зони, без панелей Safari.
// Запуск: node scripts/build-web.js web && node tests/phone-preview.js [папка] [--empty]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), http = require('http');
const SITE = path.join(__dirname, '..', 'site');
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(__dirname, '..', 'docs', 'preview');
const EMPTY = process.argv.includes('--empty');
fs.mkdirSync(OUT, { recursive: true });
const W = 393, H = 852, TOP = 59, BOTTOM = 34;

function sample() {
  const d = new Date(), m = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), day = k => m + '-' + String(Math.min(k, d.getDate())).padStart(2, '0');
  const tx = [[1, 'in', 320000, 'Дохід', 'Зарплата'], [2, 'exp', 85000, 'Житло', 'Оренда'], [3, 'exp', 4250, 'Продукти', 'Сільпо'], [5, 'exp', 3120, 'Продукти', 'АТБ'], [6, 'exp', 1800, 'Кафе', 'Кава'],
    [8, 'exp', 2400, 'Транспорт', 'Uklon'], [9, 'exp', 1299, 'Розваги', 'Netflix'], [11, 'exp', 5600, 'Продукти', 'Novus'], [12, 'exp', 2300, 'Кафе', 'Glovo'], [14, 'exp', 3900, 'Здоровʼя', 'Аптека']]
    .map((x, i) => ({ id: i + 1, d: day(x[0]), t: x[1], a: x[2], acc: 1, c: x[3], n: x[4], r: 1 }));
  const now = Date.now();
  return { rates: { USD: 1.08, UAH: 45, PLN: 4.3, CZK: 25, GBP: .85, CHF: .95 }, acc: [{ id: 1, n: 'monobank Чорна', cur: 'EUR', open: 150000, lg: 'm:m:#000' }], tx, goals: [{ id: 1, n: 'Відпустка', target: 150000, saved: 62000, cur: 'EUR' }], debts: [], rec: [], rules: {}, mem: ['Я'], madj: {},
    assets: [{ id: 11, k: 'crypto', s: 'BTC', n: 'Bitcoin', lg: 'c:btc', q: 'USD', px: 1, qty: 0.05, cost: 380000, price: 97000, ch: 1.5, pts: now }, { id: 12, k: 'stock', s: 'AAPL', n: 'Apple', lg: 's:apple', q: 'USD', px: 1, qty: 10, cost: 210000, price: 250, ch: -0.8, pts: now }],
    cats: [{ n: 'Продукти', l: 40000 }, { n: 'Житло', l: 90000 }, { n: 'Транспорт', l: 10000 }, { n: 'Кафе', l: 8000 }, { n: 'Розваги', l: 6000 }, { n: 'Здоровʼя', l: 5000 }, { n: 'Інше', l: 5000 }], pts: now, fxt: now };
}

function frame(png, time) {
  const img = 'data:image/png;base64,' + png.toString('base64');
  return `<html><body style="margin:0;background:transparent"><div style="width:${W + 24}px;height:${H + 24}px;border-radius:68px;background:#2a2d33;padding:12px;box-sizing:border-box;box-shadow:inset 0 0 0 2px #50545c">
<div style="position:relative;width:${W}px;height:${H}px;border-radius:56px;overflow:hidden;background:#000">
<img src="${img}" style="width:${W}px;height:${H}px;display:block">
<div style="position:absolute;top:11px;left:50%;transform:translateX(-50%);width:126px;height:37px;border-radius:19px;background:#000"></div>
<div style="position:absolute;top:18px;left:46px;font:600 17px -apple-system,'SF Pro Text',Helvetica,Arial;color:#fff">${time}</div>
<div style="position:absolute;top:21px;right:36px;display:flex;gap:6px;align-items:center">
 <svg width="18" height="12"><rect x="0" y="8" width="3" height="4" rx="1" fill="#fff"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="#fff"/><rect x="10" y="3" width="3" height="9" rx="1" fill="#fff"/><rect x="15" y="0" width="3" height="12" rx="1" fill="#fff"/></svg>
 <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.5l2.4-2.6a3.4 3.4 0 0 0-4.8 0zM3.6 6.8a6.3 6.3 0 0 1 8.8 0l1.4-1.5a8.4 8.4 0 0 0-11.6 0zM.8 3.9a10.3 10.3 0 0 1 14.4 0L16 3A11.6 11.6 0 0 0 0 3z" fill="#fff"/></svg>
 <svg width="27" height="13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="#fff" stroke-opacity=".4"/><rect x="2" y="2" width="17" height="9" rx="2" fill="#fff"/><rect x="25" y="4.5" width="1.5" height="4" rx=".7" fill="#fff" fill-opacity=".4"/></svg>
</div>
<div style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:#fff"></div>
</div></div></body></html>`;
}

(async () => {
  const srv = http.createServer((q, r) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    f = path.join(SITE, f); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    const t = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }[path.extname(f)] || 'application/octet-stream';
    r.writeHead(200, { 'content-type': t }); r.end(fs.readFileSync(f));
  }).listen(0);
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'uk-UA', timezoneId: 'Europe/Berlin',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148', serviceWorkers: 'block' });
  // Безпечні зони iPhone 15 Pro (Chromium сам їх не емулює)
  await ctx.addInitScript(([t, b, s]) => {
    if (s) localStorage.setItem('budget-v2', s);
    document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('style').forEach(st => {
      st.textContent = st.textContent.replace(/env\(safe-area-inset-top,\s*0px\)/g, t + 'px').replace(/env\(safe-area-inset-bottom,\s*0px\)/g, b + 'px');
    }));
  }, [TOP, BOTTOM, EMPTY ? '' : JSON.stringify(sample())]);
  const pg = await ctx.newPage();
  await pg.route(/https:\/\/(open\.er-api|api\.coingecko|query1\.finance\.yahoo|api\.monobank)/, r => r.abort());
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  await pg.goto(base); await pg.waitForTimeout(1600);
  const shots = [];
  const take = async (name, fn) => { if (fn) { await pg.evaluate(fn); await pg.waitForTimeout(1300); } shots.push([name, await pg.screenshot()]); };
  await take('1-home');
  await take('2-plan', () => { goTab('plan'); render(); });
  await take('3-portfolio', () => { goTab('pf'); render(); });
  await take('4-more', () => { goTab('more'); render(); });
  await take('5-add', () => { goTab('home'); render(); F = 'exp'; addSheet(); });
  const fp = await br.newPage({ viewport: { width: W + 24, height: H + 24 }, deviceScaleFactor: 2 });
  const files = [];
  for (const [n, png] of shots) {
    await fp.setContent(frame(png, '9:41')); await fp.waitForTimeout(200);
    const f = path.join(OUT, n + '.png'); await fp.screenshot({ path: f, omitBackground: true }); files.push(f);
  }
  // Усі екрани разом
  const imgs = files.map(f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'));
  const sp = await br.newPage({ viewport: { width: 5 * (W + 24) + 6 * 40, height: H + 24 + 80 }, deviceScaleFactor: 1 });
  await sp.setContent(`<html><body style="margin:0;background:linear-gradient(135deg,#2b3446,#14171d);display:flex;gap:40px;padding:40px;box-sizing:border-box">${imgs.map(s => `<img src="${s}" style="width:${W + 24}px">`).join('')}</body></html>`);
  await sp.waitForTimeout(300); await sp.screenshot({ path: path.join(OUT, 'all.png') });
  console.log('Знімки: ' + OUT);
  await br.close(); srv.close();
})();
