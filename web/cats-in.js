/* ---------- розумніший розподіл по категоріях ---------- */
// Нові категорії, яких бракувало для звичайних покупок і поїздок
(function(){if(S.catv>=1)return;S.catv=1;[['Покупки',['Одяг','Взуття','Косметика','Книги','Техніка','Дім','Онлайн-покупки','Подарунки']],['Подорожі',['Готелі','Квитки','Екскурсії']]].forEach(function(x){if(!hasCat(x[0]))S.cats.push({n:x[0],l:0,subs:x[1].slice()})});save()})();
SUBPRE['Покупки']=['Одяг','Взуття','Косметика','Книги','Техніка','Дім','Онлайн-покупки','Подарунки'];SUBPRE['Подорожі']=['Готелі','Квитки','Екскурсії'];
if(SUBPRE['Розваги'].indexOf('Ігрові автомати')<0)SUBPRE['Розваги'].push('Ігрові автомати','Враження');
// Платіжні посередники перед назвою магазину: «SumUp *Cosmos Arcade» → «Cosmos Arcade»
var PROC=/^\s*(paypal|sumup|sum up|sq|sp|pix|nyx|zettle|izettle|stripe|klarna|ppro|google|curve|vivid|payu|adyen|mollie|ccbill|fs|tst|dri|lsp|lpg|hlu|amzn mktp|amzn)\s*\*\s*/i;
function rkey(n){return String(n||'').replace(PROC,'').toLowerCase().replace(/[0-9"'«»*#№.,()\/\\_:;!?+-]+/g,' ').trim().split(/\s+/).filter(Boolean).slice(0,2).join(' ')}
// Загальні слова і мережі: [шаблон, категорія, підкатегорія]
var GEN=[
[/^wise$|\bfee\b|geb(ü|ue)hr|комісія|kontof(ü|ue)hrung/i,'Інше','Комісії'],
[/e-?d[aá]lnice|vignette|vinieta|vinjeta|autobahn ?maut|\btoll\b|péage|peage|mautstelle/i,'Машина','Дороги'],
[/thermal|lázn|lazn|\bspa\b|wellness|hotel|hostel|recepce|rezeption|ubytov|booking\.com|airbnb|pension\b/i,'Подорожі',''],
[/jídeln|jideln|restaurace|hospoda|pivnice|kavárn|kavarn|bistro|trattoria|pizzeria/i,'Кафе',''],
[/petrol|benzina|čerpac|cerpac|tankstelle|\bomv\b|\bmol\b|orlen|\beni\b|agip|total ?energies/i,'Машина','Паливо'],
[/cukr[aá]rn|pek[aá]rn|konditorei|sushki|sushi/i,'Кафе',''],
[/military|army ?shop|outdoor|decathlon|intersport/i,'Покупки',''],
[/e-?center|edeka|marktkauf|rewe|aldi|lidl|penny|kaufland|globus|\breal\b|famila|\bspar\b|billa|albert|tesco|carrefour|biedronka|netto|norma|nahkauf|denns|alnatura|bio company|getränke|asia ?markt|supermarkt|lebensmittel/i,'Продукти','Супермаркет'],
[/gastro|restaurant|ristorante|restaurace|pizzeria|pizza|imbiss|grill|sushi|burger|kebab|d(ö|o)ner|caf(é|e)\b|coffee|kaffee|bistro|\bbar\b|\bpub\b|b(ä|ae)ckerei|backhaus|bäcker|\beat\b|food|kantine|mensa|vapiano|nordsee|starbucks|mcdonald|kfc|subway|wolt|lieferando|uber ?eats|deliveroo|glovo/i,'Кафе'],
[/hotel|marriott|hilton|\bibis\b|motel|hostel|airbnb|booking\.com|accor|radisson|\bnh\b|novotel|mercure|holiday inn|best western|pension|ferienwohnung/i,'Подорожі','Готелі'],
[/ryanair|lufthansa|eurowings|wizz|easyjet|condor|airline|airport|flughafen/i,'Подорожі','Квитки'],
[/apotheke|pharm|аптека|\barzt|praxis|klinik|zahn|optik|fielmann|physio|labor/i,'Здоровʼя'],
[/itunes|apple\.com|apple services|google play|youtube|netflix|disney|spotify|prime video|dazn|sky\b|openai|chatgpt|anthropic|claude|telegram|patreon|twitch|xbox|playstation|nintendo|steam/i,'Розваги','Підписки'],
[/arcade|spielhalle|casino|loot|game|gaming|bowling|escape|kino|cinema|cinemaxx|museum|muzeum|theater|theatre|zoo|tierpark|konzert|eventim|ticketmaster|jochen schweizer|mydays|freizeit|trampolin/i,'Розваги'],
[/douglas|flaconi|sephora|rossmann|\bdm\b|drogerie|m(ü|ue)ller|parfum|kosmetik|friseur|barber|beauty|nails/i,'Покупки','Косметика'],
[/thalia|hugendubel|buchhandlung|\bbuch|bücher|\bbooks?\b/i,'Покупки','Книги'],
[/h&m|h & m|zara|primark|tk ?maxx|c&a|deichmann|zalando|about you|snipes|foot ?locker|nike|adidas|puma|uniqlo|mango|bershka|pull ?&? ?bear|new yorker|peek|galeria|karstadt|decathlon|intersport|trekkinn|sportscheck/i,'Покупки','Одяг'],
[/mediamarkt|media markt|saturn|cyberport|notebooksbilliger|conrad|apple store|gravis|rozetka|comfy|foxtrot|eldorado/i,'Покупки','Техніка'],
[/ikea|action|tedi|\bkik\b|woolworth|depot|xxxl|möbel|moebel|obi\b|bauhaus|hornbach|toom|hagebau|baumarkt|епіцентр|jysk/i,'Покупки','Дім'],
[/amazon|amzn|aliexpress|temu|shein|ebay|otto\b|etsy|wish\.com|kleinanzeigen|vinted|prom\.ua|olx/i,'Покупки','Онлайн-покупки'],
[/\bdb\b|bahn|hvv|bvg|mvg|vbb|rmv|flixbus|\btaxi|uber|bolt|free ?now|\btier\b|\blime\b|dott|\bvoi\b|share ?now|miles|sixt|europcar|ryde|\bmvv\b|öpnv/i,'Транспорт'],
[/park(haus|platz|ing|en)|apcoa|contipark|q-park|mfi betriebs/i,'Машина','Паркування'],
[/telekom|vodafone|o2\b|1&1|congstar|aldi talk|киевстар|київстар|lifecell/i,'Житло','Інтернет'],
[/\bgez\b|rundfunk|stadtwerke|vattenfall|e\.on|eon\b|\bstrom\b|gas\b|wasser|miete|hausverwaltung/i,'Житло','Комуналка']];
function genHit(n){n=String(n||'').replace(PROC,'');for(var i=0;i<GEN.length;i++){var g=GEN[i];if(g[0].test(n)&&hasCat(g[1]))return g}return null}
var _guessCt=guess;guess=function(n,m){var r=_guessCt(n,m);if(r&&r!==other())return r;var g=genHit(n);return g?g[1]:r||''};
var _sgCt=subGuess;subGuess=function(n){var x=_sgCt(n);if(x)return x;var g=genHit(n);return g&&g[2]?{c:g[1],s:g[2]}:null};

// Свої імена (власник картки з виписки): переказ собі — не витрата
function isSelf(n){var k=fzKey(n);return !!k&&(S.self||[]).some(function(s){return fzKey(s)===k})}
// Перерозподіл: «Інше», яке ти ще не перевіряв, розкладається заново щоразу, коли словник стає кращим
function recat(){var o=other(),ch=0;live().forEach(function(t){if(t.rv||t.man)return;
if(t.t==='exp'&&isSelf(t.n)){t.t='tr';t.c='Переказ';t.n='Переказ собі · '+t.n;ch++;return}
if(t.t!=='exp'||t.c!==o)return;var c=guess(t.n,t.mcc);if(c&&c!==o){t.c=c;var s=subGuess(t.n);if(s&&s.c===c&&!t.sub)t.sub=s.s;ch++}});if(ch)save();return ch}
recat();
// Виправив категорію одного запису → такі самі неперевірені записи отримують її теж
function spread(x){if(!x||x.t!=='exp')return;var k=fzKey(rkey(x.n)),o=other(),n=0;if(!k)return;live().forEach(function(t){if(t!==x&&t.t==='exp'&&!t.rv&&t.c===o&&fzKey(rkey(t.n))===k){t.c=x.c;n++;var sel=document.querySelector('[data-rc="'+t.id+'"]');if(sel)sel.value=x.c}});if(n)save();return n}
document.addEventListener('change',function(e){var t=e.target;if(t.dataset&&t.dataset.rc){var x=S.tx.filter(function(q){return String(q.id)===t.dataset.rc})[0];if(x){x.man=1;spread(x)}}});
document.addEventListener('click',function(e){var b=e.target.closest('[data-a="esave"]');if(!b)return;var id=b.dataset.v;setTimeout(function(){var x=S.tx.filter(function(q){return String(q.id)===id})[0];if(x){x.man=1;spread(x);render()}},0)});
(function(){var c=S.cats.filter(function(x){return x.n==='Машина'})[0];if(c&&c.subs&&c.subs.indexOf('Дороги')<0){c.subs.push('Дороги');save()}})();
// Одноразово: перерахувати неперевірені витрати з кращими правилами (виправлення «huk» у прізвищах, комісії, Чехія)
(function(){if((S.recv||0)>=2)return;var o=other(),ch=0;live().forEach(function(t){if(t.t!=='exp'||t.rv||t.man)return;
if(t.c==='Машина'&&t.sub==='Страховка'&&!/\bhuk\b|versicherung|insur|страх|осаго|каско|allianz/i.test(t.n)){delete t.sub;t.c=o;ch++}
if(/^Комісія · /.test(t.n)){if(t.c!==o||t.sub!=='Комісії'){t.c=o;t.sub='Комісії';ch++}return}
var c=guess(t.n,t.mcc);if(c&&c!==o&&c!==t.c){t.c=c;delete t.sub;ch++}var sg=subGuess(t.n);if(sg&&sg.c===t.c&&t.sub!==sg.s){t.sub=sg.s;ch++}});S.recv=2;save()})();
