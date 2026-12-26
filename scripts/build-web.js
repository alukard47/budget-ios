// Збирає www/ з веб-версії (web/index.html) для iPhone:
// підміняє можливості Claude (хмара, пошук цін, завантаження) на нативні.
// Запуск: node scripts/build-web.js        → www/ для програми iPhone
//         node scripts/build-web.js web    → site/ для онлайн-версії (GitHub Pages)
const fs = require('fs'), path = require('path');
const WEB = process.argv[2] === 'web';
const R = p => path.join(__dirname, '..', p);
let h = fs.readFileSync(R('web/index.html'), 'utf8');
const ios = fs.readFileSync(R('web/ios-in.js'), 'utf8');
const rcpt = fs.readFileSync(R('web/receipt-in.js'), 'utf8');
const forms = fs.readFileSync(R('web/forms-in.js'), 'utf8');
const imp = fs.readFileSync(R('web/import-in.js'), 'utf8');
const fuzzy = fs.readFileSync(R('web/fuzzy-in.js'), 'utf8');
const help = fs.readFileSync(R('web/help-in.js'), 'utf8');
const cats = fs.readFileSync(R('web/cats-in.js'), 'utf8');
const reset = fs.readFileSync(R('web/reset-in.js'), 'utf8');
const sel = fs.readFileSync(R('web/sel-in.js'), 'utf8');
const wpay = fs.readFileSync(R('web/wpay-in.js'), 'utf8');

function rep(from, to) {
  const n = h.split(from).length - 1;
  if (n !== 1) throw new Error('Шаблон знайдено ' + n + ' разів: ' + from.slice(0, 80));
  h = h.replace(from, () => to);
}
function cut(start, end, to) {
  const a = h.indexOf(start); if (a < 0) throw new Error('Не знайдено: ' + start.slice(0, 80));
  const b = h.indexOf(end, a); if (b < 0) throw new Error('Не знайдено кінець: ' + end.slice(0, 80));
  h = h.slice(0, a) + to + h.slice(b + end.length);
}

// 1. Голова сторінки: без мітки галереї Claude, з нативними скриптами
h = h.replace(/<link rel="artifact-thumbnail"[^>]*>\s*/, '').replace(/<meta name="claude:[^>]*>\s*/g, '');
if (WEB) {
  rep('<meta name="theme-color" content="#0A0A0B">', '<meta name="theme-color" content="#0A0A0B"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Бюджет"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png"><link rel="manifest" href="manifest.webmanifest">');
  rep('<script src="catalog.js"></script>', '<script src="native.js"></script><script src="catalog.js"></script><script>if("serviceWorker" in navigator){var HADSW=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener("controllerchange",function(){if(HADSW)location.reload()});addEventListener("load",function(){navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(function(r){r.update()}).catch(function(){})});document.addEventListener("visibilitychange",function(){if(!document.hidden)navigator.serviceWorker.getRegistration().then(function(r){if(r)r.update()})})}</script>');
} else {
  rep('<script src="catalog.js"></script>', '<script src="vendor/capacitor.js"></script><script src="native.js"></script><script src="catalog.js"></script>');
}

// 1б. Сторінка не ширша за екран (анімація переходу зсувала розкладку), місяць як «Грудень 2026 р.»
rep('</head>', '<style>html,body{overflow-x:hidden}#m{overflow-x:clip}.nav b{text-transform:none}</style></head>');
rep('</head>', '<style>' + fs.readFileSync(R('web/theme.css'), 'utf8') + '</style></head>');
rep("<b>'+d.toLocaleDateString('uk-UA',{month:'long',year:'numeric'})+'</b>", "<b>'+(function(x){return x.charAt(0).toUpperCase()+x.slice(1)})(d.toLocaleDateString('uk-UA',{month:'long',year:'numeric'}))+'</b>");
rep('Ціни й курси валют знаходить Claude в інтернеті, вони можуть відставати від біржі.', 'Ціни: CoinGecko (крипта), Yahoo Finance (акції), курси валют: open.er-api.com. Можуть відставати від біржі.');

// 2. Ціни і курси: прямі API замість пошуку Claude
cut('return SAMPLE.limits().then(function(l){', "{webSearch:true})})", 'return NAT.prices(arr)');

// 3. AI-розкладка потребує Claude: ховаємо кнопку
rep('if(SAMPLE&&L.some(', 'if(SAMPLE&&SAMPLE.json&&L.some(');

// 4. Збереження: файл у Documents + дані для віджета
rep('try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}', 'var J=JSON.stringify(S);try{localStorage.setItem(KEY,J)}catch(e){}if(window.NAT)NAT.saved(J,widgetSum());');

// 5. Хмара Claude → дані на iPhone
cut('function cloudInit(){', "}).catch(function(){setCS('err')})}", "function cloudInit(){setCS('off');if(window.NAT){SAMPLE=NAT;DL=NAT;NAT.restoreIfEmpty();iosInit()}}");
h = h.replace(/off:'[^']*'/, "off:'"+(WEB?'Дані зберігаються лише на цьому пристрої, у цьому браузері. Регулярно зберігай копію файлом: якщо видалити значок з головного екрана, дані зникнуть.':'Дані зберігаються на цьому iPhone і потрапляють у його резервну копію iCloud. Для переносу на інший пристрій збережи копію файлом.')+"'");
rep("SAMPLE?'Ринкову ціну не знайдено, вкажи вручну.':'Онлайн-ціна доступна, коли сторінка відкрита в Claude. Вкажи ціну вручну.'", "'Ринкову ціну не знайдено, вкажи вручну.'");

// 6. Блокування: PIN + Face ID
rep('function lock(){if(!S.pin)return;', 'function lockPin(){');

// 7. Розділ «Ще»: monobank і захист
rep('<button class="btn s2" data-a="csvi">', '<button class="btn s2" data-a="mono">monobank: автоматичні операції</button><button class="btn s2" data-a="ios-sec">'+(WEB?'Захист':'Face ID і нагадування')+'</button><button class="btn s2" data-a="csvi">');

// 8. Нативний код усередині основного скрипта (бачить S, render, guess…)
rep('\nrunRec();\nvar HOT=', '\n' + ios + '\n' + rcpt + '\n' + forms + '\n' + imp + '\n' + fuzzy + '\n' + cats + '\n' + help + '\n' + reset + '\n' + sel + '\n' + wpay + '\nrunRec();\nvar HOT=');
rep('\'<label for="a">Сума</label><input class="amt" id="a" inputmode="decimal" placeholder="0">\'', '(F===\'exp\'?rcptUi():\'\')+\'<label for="a">Сума</label><input class="amt" id="a" inputmode="decimal" placeholder="0">\'');

if (WEB) {
  const O = R('site');
  fs.rmSync(O, { recursive: true, force: true }); fs.mkdirSync(O, { recursive: true });
  fs.writeFileSync(path.join(O, 'index.html'), h);
  for (const f of ['catalog.js']) fs.copyFileSync(R('web/' + f), path.join(O, f));
  fs.copyFileSync(R('www/native.js'), path.join(O, 'native.js'));
  for (const f of ['icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest']) fs.copyFileSync(R('web/pwa/' + f), path.join(O, f));
  const ver = require('crypto').createHash('sha1').update(h + fs.readFileSync(R('www/native.js')) + fs.readFileSync(R('web/catalog.js'))).digest('hex').slice(0, 10);
  fs.writeFileSync(path.join(O, 'sw.js'), fs.readFileSync(R('web/pwa/sw.js'), 'utf8').replace('__VER__', ver));
  fs.writeFileSync(path.join(O, '.nojekyll'), '');
  console.log('site/ зібрано: ' + (h.length / 1024).toFixed(0) + ' КБ, версія ' + ver);
} else {
  fs.mkdirSync(R('www/vendor'), { recursive: true });
  fs.writeFileSync(R('www/index.html'), h);
  fs.copyFileSync(R('web/catalog.js'), R('www/catalog.js'));
  fs.copyFileSync(R('node_modules/@capacitor/core/dist/capacitor.js'), R('www/vendor/capacitor.js'));
  console.log('www/ зібрано: ' + (h.length / 1024).toFixed(0) + ' КБ');
}
