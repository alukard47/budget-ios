// Збирає www/ з веб-версії (web/index.html) для iPhone:
// підміняє можливості Claude (хмара, пошук цін, завантаження) на нативні.
// Запуск: node scripts/build-web.js
const fs = require('fs'), path = require('path');
const R = p => path.join(__dirname, '..', p);
let h = fs.readFileSync(R('web/index.html'), 'utf8');
const ios = fs.readFileSync(R('web/ios-in.js'), 'utf8');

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
rep('<script src="catalog.js"></script>', '<script src="vendor/capacitor.js"></script><script src="native.js"></script><script src="catalog.js"></script>');

// 2. Ціни і курси: прямі API замість пошуку Claude
cut('return SAMPLE.limits().then(function(l){', "{webSearch:true})})", 'return NAT.prices(arr)');

// 3. AI-розкладка потребує Claude: ховаємо кнопку
rep('if(SAMPLE&&L.some(', 'if(SAMPLE&&SAMPLE.json&&L.some(');

// 4. Збереження: файл у Documents + дані для віджета
rep('try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}', 'var J=JSON.stringify(S);try{localStorage.setItem(KEY,J)}catch(e){}if(window.NAT)NAT.saved(J,widgetSum());');

// 5. Хмара Claude → дані на iPhone
cut('function cloudInit(){', "}).catch(function(){setCS('err')})}", "function cloudInit(){setCS('off');if(window.NAT){SAMPLE=NAT;DL=NAT;NAT.restoreIfEmpty();if(NAT.native)iosInit()}}");
h = h.replace(/off:'[^']*'/, "off:'Дані зберігаються на цьому iPhone і потрапляють у його резервну копію iCloud. Для переносу на інший пристрій збережи копію файлом.'");
rep("SAMPLE?'Ринкову ціну не знайдено, вкажи вручну.':'Онлайн-ціна доступна, коли сторінка відкрита в Claude. Вкажи ціну вручну.'", "'Ринкову ціну не знайдено, вкажи вручну.'");

// 6. Блокування: PIN + Face ID
rep('function lock(){if(!S.pin)return;', 'function lockPin(){');

// 7. Розділ «Ще»: monobank і захист
rep('<button class="btn s2" data-a="csvi">', '<button class="btn s2" data-a="mono">monobank: автоматичні операції</button><button class="btn s2" data-a="ios-sec">Face ID і нагадування</button><button class="btn s2" data-a="csvi">');

// 8. Нативний код усередині основного скрипта (бачить S, render, guess…)
rep('\nrunRec();\nvar HOT=', '\n' + ios + '\nrunRec();\nvar HOT=');

fs.mkdirSync(R('www/vendor'), { recursive: true });
fs.writeFileSync(R('www/index.html'), h);
fs.copyFileSync(R('web/catalog.js'), R('www/catalog.js'));
fs.copyFileSync(R('node_modules/@capacitor/core/dist/capacitor.js'), R('www/vendor/capacitor.js'));
console.log('www/ зібрано: ' + (h.length / 1024).toFixed(0) + ' КБ');
