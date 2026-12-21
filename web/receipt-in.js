/* ---------- чеки: фото → магазин, сума, дата, категорія ---------- */
// Розпізнавання тексту на телефоні (Tesseract.js, без сервера): мови німецька, українська, англійська.
var RCPT={w:null,p:null,busy:0};
var TJS_URL='https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';
function rcptUi(){return '<label class="btn s2" for="rcf" style="display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;margin:4px 0 2px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Сфотографувати чек</label><input id="rcf" type="file" accept="image/*" style="display:none"><div class="cs" id="rcs" style="margin:0 2px 6px"></div>'}
function rcptMsg(m){if($('rcs'))$('rcs').innerHTML=m}
function rcptLib(){if(window.Tesseract)return Promise.resolve();if(RCPT.p)return RCPT.p;
RCPT.p=new Promise(function(ok,no){var s=document.createElement('script');s.src=TJS_URL;s.onload=ok;s.onerror=function(){RCPT.p=null;no(new Error('lib'))};document.head.appendChild(s)});return RCPT.p}
function rcptWorker(){if(RCPT.w)return Promise.resolve(RCPT.w);
return rcptLib().then(function(){return Tesseract.createWorker(['deu','ukr','eng'],1,{logger:function(m){if(!m||!m.status)return;var pc=m.progress?Math.round(m.progress*100)+'%':'';
rcptMsg(/recogniz/.test(m.status)?'Читаю чек… '+pc:/load|init|download/.test(m.status)?'Завантажую розпізнавання тексту… '+pc+'<br>Перший раз це до хвилини, далі працює швидко і без інтернету.':'')}})})
.then(function(w){RCPT.w=w;return w})}
// Зменшити і зробити сірим: швидше і точніше
function rcptImage(file){return new Promise(function(ok,no){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){var k=Math.min(1,2000/Math.max(im.width,im.height)),c=document.createElement('canvas');
c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);var x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);
var d=x.getImageData(0,0,c.width,c.height),p=d.data,lo=255,hi=0,i,g;for(i=0;i<p.length;i+=4){g=.299*p[i]+.587*p[i+1]+.114*p[i+2];p[i]=g;if(g<lo)lo=g;if(g>hi)hi=g}
var r=hi-lo>40?255/(hi-lo):1;for(i=0;i<p.length;i+=4){g=Math.max(0,Math.min(255,(p[i]-lo)*r));p[i]=p[i+1]=p[i+2]=g}x.putImageData(d,0,0);URL.revokeObjectURL(u);ok(c)};
im.onerror=function(){URL.revokeObjectURL(u);no(new Error('img'))};im.src=u})}

// Розбір тексту чека
var RC_TOTAL=[/zu\s*zahlen/i,/gesamt\s*summe|gesamtbetrag|endbetrag/i,/\bsumme\b|\bsumme\s*eur/i,/до\s*сплати/i,/\bсума\b|\bсума\s*до/i,/разом|всього|усього/i,/\bgesamt\b/i,/\btotal\b|\bamount\b/i,/\bbetrag\b/i];
var RC_SKIP=/mwst|ust\b|netto|steuer|rückgeld|ruckgeld|wechselgeld|gegeben|пдв|пдф|решта|здача|готівка\s*отр|payback|punkte|rabatt|bonus|знижк|pfand\s*rück/i;
var RC_CAT=[[/apotheke|аптека|pharmac/i,['Здоровʼя','Здоров\'я','Здоровя','Аптека']],[/tankstelle|benzin|diesel|super\s*e10|super\s*95|kraftstoff|бензин|дизель|а-95|а-92|паливо|okko|wog|aral|shell|esso|\bjet\b/i,['Транспорт','Авто','Паливо']],
[/restaurant|ristorante|pizzeria|bistro|imbiss|café|cafe|кафе|ресторан|кав'ярня|кавярня|бар\b|trinkgeld|bedienung|tisch/i,['Кафе','Ресторани']],[/drogerie|\bdm\b|rossmann|müller|kosmetik|косметика|watsons|eva\b/i,['Краса','Здоровʼя','Покупки']],
[/kleidung|textil|zara|h&m|primark|c&a|одяг|взуття/i,['Одяг','Покупки']],[/supermarkt|lebensmittel|markt|продукт|супермаркет|хліб|молоко|milch|brot|obst|gemüse/i,['Продукти']]];
function rcAmounts(l){var o=[],re=/(\d{1,3}(?:[. ]\d{3})+|\d+)\s?[,.]\s?(\d{2})(?!\d)/g,m;while((m=re.exec(l)))o.push(parseFloat(m[1].replace(/[. ]/g,'')+'.'+m[2]));return o}
function parseReceipt(text){var L=String(text||'').split(/\r?\n/).map(function(l){return l.replace(/\s+/g,' ').trim()}).filter(function(l){return l.length>1}),r={total:0,date:'',merchant:'',cat:'',raw:L};
// Сума: перший рядок за пріоритетом ключових слів; число з цього рядка або з наступного
for(var k=0;k<RC_TOTAL.length&&!r.total;k++)for(var i=0;i<L.length;i++){if(!RC_TOTAL[k].test(L[i])||RC_SKIP.test(L[i]))continue;
var a=rcAmounts(L[i]);if(!a.length&&L[i+1]&&!RC_SKIP.test(L[i+1]))a=rcAmounts(L[i+1]);if(a.length){r.total=a[a.length-1];break}}
if(!r.total){var all=[];L.forEach(function(l){if(!RC_SKIP.test(l))all=all.concat(rcAmounts(l))});all=all.filter(function(v){return v>0&&v<100000});if(all.length)r.total=Math.max.apply(null,all)}
// Дата: перша правдоподібна, не з майбутнього
var today=iso();for(var j=0;j<L.length&&!r.date;j++){var dm=L[j].match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b/)||L[j].match(/(\d{4})-(\d{2})-(\d{2})/);if(!dm)continue;
var d=dm[1].length===4?dm[1]+'-'+dm[2]+'-'+dm[3]:(dm[3].length===2?'20'+dm[3]:dm[3])+'-'+pad(dm[2])+'-'+pad(dm[1]);var mo=+d.slice(5,7),dd=+d.slice(8,10);
if(mo>=1&&mo<=12&&dd>=1&&dd<=31&&d<=today&&d>addM(today.slice(0,7),-24))r.date=d}
// Магазин: рядок з відомою назвою (ті самі слова, що й для категорій операцій), інакше перший змістовний рядок угорі
var clean=L.filter(function(l){return !RC_SKIP.test(l)}),low=clean.join('\n').toLowerCase(),head=clean.slice(0,8).join('\n').toLowerCase();
function rcFind(t){for(var key in KW){if(key.length<3)continue;if(new RegExp('(^|[^a-zа-яієїґ])'+key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-zа-яієїґ])','i').test(t))return key}return ''}
var mk=rcFind(head)||rcFind(low);if(mk)r.merchant=mk.length<=4?mk.toUpperCase():mk.charAt(0).toUpperCase()+mk.slice(1);
if(!r.merchant){var top=clean.slice(0,6).filter(function(l){return /[a-zа-яієїґ]{3}/i.test(l)&&!/\d{3,}|str\.|straße|strasse|вул|tel|www|http|@|kasse|bon\b/i.test(l)})[0];if(top)r.merchant=top.slice(0,40)}
// Категорія: правила й назви магазинів → слова в чеку
r.cat=(r.merchant&&guess(r.merchant))||guess(low)||'';
if(!r.cat){for(var c=0;c<RC_CAT.length&&!r.cat;c++)if(RC_CAT[c][0].test(low))r.cat=RC_CAT[c][1].filter(hasCat)[0]||''}
return r}
function rcptApply(r){var got=[];
if(r.total>0&&$('a')){$('a').value=String(r.total.toFixed(2)).replace(/\.00$/,'');got.push('сума '+esc(String(r.total.toFixed(2)).replace('.',',')))}
if(r.merchant&&$('n')&&!$('n').value.trim()){$('n').value=r.merchant;got.push('«'+esc(r.merchant)+'»')}
if(r.date&&$('d')){$('d').value=r.date;got.push(r.date.split('-').reverse().join('.'))}
if(r.cat&&$('c')){var i=S.cats.map(function(c){return c.n}).indexOf(r.cat);if(i>-1){$('c').selectedIndex=i;if($('sb'))$('sb').innerHTML=subSel(i);got.push('категорія «'+esc(r.cat)+'»')}}if(window.subAuto&&$('sc'))subAuto(r.merchant||'');
if($('tg')&&!/чек/.test($('tg').value))$('tg').value=($('tg').value+' чек').trim();
rcptMsg(got.length?'<b style="color:var(--ink)">Знайдено:</b> '+got.join(', ')+'.<br>'+(r.total?'Перевір і натисни «Зберегти».':'Суму не знайшов, впиши її вручну.'):'Не вдалося прочитати чек. Сфотографуй рівно, при доброму світлі, щоб чек займав увесь кадр.');
if(!r.total&&$('a'))$('a').focus()}
function rcptScan(file){if(RCPT.busy||!file)return;RCPT.busy=1;rcptMsg('Готую фото…');
Promise.all([rcptImage(file),Promise.race([rcptWorker(),new Promise(function(ok,no){setTimeout(function(){no(new Error('lib'))},120000)})])]).then(function(x){rcptMsg('Читаю чек…');return x[1].recognize(x[0])})
.then(function(res){RCPT.busy=0;rcptApply(parseReceipt(res&&res.data&&res.data.text))})
.catch(function(e){RCPT.busy=0;rcptMsg(e&&e.message==='lib'?'Немає інтернету для першого завантаження розпізнавання. Спробуй, коли буде звʼязок.':'Не вдалося прочитати фото. Спробуй ще раз.')})}
document.addEventListener('change',function(e){if(e.target.id==='rcf'&&e.target.files&&e.target.files[0]){rcptScan(e.target.files[0]);e.target.value=''}});
