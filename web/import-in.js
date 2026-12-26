/* ---------- імпорт виписок: CSV, Excel, OFX, QIF; будь-який банк ---------- */
var XLSX_URL='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',IMP=null,IMPL=null,IMPS=[],IMPLAST=null;
// Розбір CSV з лапками і переносами рядків усередині полів
function csvRows(t){t=String(t||'').replace(/^\uFEFF/,'');var first=t.split(/\r?\n/).filter(function(l){return l.trim()}).slice(0,40),best=',',bs=0;
[';','\t',',','|'].forEach(function(s){var n=first.map(function(l){return splitRow(l,s).length}),m=Math.max.apply(null,n.concat([0]));var k=n.filter(function(x){return x===m}).length;if(m>1&&m*k>bs){bs=m*k;best=s}});
var R=[],row=[],c='',q=false;for(var i=0;i<t.length;i++){var ch=t[i];
if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
else if(ch==='"')q=true;else if(ch===best){row.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(c);c='';if(row.some(function(x){return x.trim()}))R.push(row);row=[]}else c+=ch}
row.push(c);if(row.some(function(x){return x.trim()}))R.push(row);return R.map(function(r){return r.map(function(x){return x.trim()})})}
function ofxRows(t){var R=[['date','amount','name','memo','id']];(t.match(/<STMTTRN>[\s\S]*?(<\/STMTTRN>|(?=<STMTTRN>)|$)/gi)||[]).forEach(function(b){
function g(k){var m=b.match(new RegExp('<'+k+'>([^<\\r\\n]*)','i'));return m?m[1].trim():''}var d=g('DTPOSTED');R.push([d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8),g('TRNAMT'),g('NAME')||g('PAYEE'),g('MEMO'),g('FITID')])});return R}
function qifRows(t){var R=[['date','amount','name','memo']],c={};t.split(/\r?\n/).forEach(function(l){var k=l[0],v=l.slice(1).trim();
if(k==='D')c.d=v.replace(/'/g,'/');else if(k==='T'||k==='U')c.a=v;else if(k==='P')c.p=v;else if(k==='M')c.m=v;else if(k==='^'){if(c.d)R.push([c.d,c.a||'',c.p||'',c.m||'']);c={}}});return R}
function textRows(t){if(/<STMTTRN>/i.test(t))return ofxRows(t);if(/^!Type:/im.test(t))return qifRows(t);return csvRows(t)}
// Кодування: UTF-8, інакше Windows-1251 (кирилиця) або Windows-1252 (німецькі банки)
function decodeBuf(buf){try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){}
var a=new TextDecoder('windows-1251').decode(buf),cy=(a.match(/[а-яіїєґ]/gi)||[]).length,b=new TextDecoder('windows-1252').decode(buf),de=(b.match(/[äöüß]/gi)||[]).length;return cy>de*3?a:b}
function xlsxLib(){if(window.XLSX)return Promise.resolve();if(IMPL)return IMPL;IMPL=new Promise(function(ok,no){var s=document.createElement('script');s.src=XLSX_URL;s.onload=ok;s.onerror=function(){IMPL=null;no(new Error('lib'))};document.head.appendChild(s)});return IMPL}
function xlsxRows(buf){var wb=XLSX.read(new Uint8Array(buf),{type:'array',cellDates:true}),best=[];wb.SheetNames.forEach(function(n){var r=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''});if(r.length>best.length)best=r});
return best.map(function(r){return r.map(function(x){if(x instanceof Date)return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());return String(x==null?'':x).trim()})}).filter(function(r){return r.some(function(x){return x})})}

// Колонки: шукаємо рядок-заголовок і вгадуємо зміст кожної колонки
var IK={d:[/^дата( і час)?( операції| транзакції| проведення)?$/,/^date$/,/^(completed|started|booking|transaction|value|posting) date$/,/^buchungstag$/,/^buchungsdatum$/,/^datum$/,/^valuta(datum)?$/,/^wertstellung$/,/дата/,/date/,/datum/],
a:[/сума в валюті картки/,/^сума( операції)?$/,/^amount( \(.*\))?$/,/^betrag( \(.*\))?$/,/^umsatz/,/^net$/,/^gross$/,/^sum(me)?$/,/^value$/,/^montant$/,/^kwota$/,/сума/,/amount/,/betrag/],
o:[/^(debit|debit amount|paid out|money out|withdrawals?|soll|ausgang|outflow|витрат[аи]|списання|видаток)$/],i:[/^(credit|credit amount|paid in|money in|deposits?|haben|eingang|inflow|надходження|зарахування|прихід)$/],
sh:[/^(soll\/haben|s\/h|debit\/credit|dr\/cr)$/],m:[/^merchant$/,/продавець|мерчант/],
pr:[/^payer( name)?$/,/^auftraggeber/,/платник/],cp:[/^payee( name)?$/,/^payer( name)?$/,/beg(ü|ue)nstigter|empf(ä|ae)nger|auftraggeber|zahlungspflichtiger/,/counterparty|^name$|контрагент|отримувач|одержувач|платник/],
ds:[/деталі операції|^опис|призначення|^description$|^details$|verwendungszweck/,/payment reference|^reference$|^memo$|^note$|нотатка|^назва|^text$|коментар|buchungstext/],
id:[/^(transferwise id|id|transaction id|reference number|fitid|id транзакції|номер операції)$/],st:[/^(state|status|статус)$/],ty:[/transaction details type/,/^type$/,/^тип( операції)?$/,/transaction type/],
mcc:[/^mcc$/],hold:[/card holder full name|cardholder|karteninhaber|власник картки|держатель/],cur:[/^(currency|валюта|w(ä|ae)hrung|waehrung)( картки)?$/],bl:[/^(running |closing )?balance( after)?( \(.*\))?$/,/^(залишок|баланс)( після| на рахунку| картки)?.*$/,/^(saldo|kontostand)( nach.*)?$/]};
var NOT_A=/balance|баланс|залишок|saldo|fee|комісі|кешбек|cashback|exchange|rate|курс|tax|до комісій/;
function findCol(H,list,skip){for(var j=0;j<list.length;j++)for(var i=0;i<H.length;i++){if(skip&&skip(H[i]))continue;if(list[j].test(H[i]))return i}return -1}
function impDetect(R){var best=-1,bh=0;for(var r=0;r<Math.min(R.length,40);r++){var H=R[r].map(function(x){return x.toLowerCase().replace(/\s+/g,' ').trim()});
var sc=(findCol(H,IK.d)>-1?2:0)+(findCol(H,IK.a,function(h){return NOT_A.test(h)})>-1||findCol(H,IK.o)>-1?2:0)+(findCol(H,IK.ds)>-1||findCol(H,IK.cp)>-1?1:0);if(sc>bh){bh=sc;best=r}if(sc>=5)break}
if(bh<4)return null;var H=R[best].map(function(x){return x.toLowerCase().replace(/\s+/g,' ').trim()}),mp={h:best,H:R[best]};
['d','o','i','sh','m','pr','cp','hold','ds','id','st','ty','mcc','cur','bl'].forEach(function(k){mp[k]=findCol(H,IK[k])});mp.a=findCol(H,IK.a,function(h){return NOT_A.test(h)});
if(mp.a>-1&&mp.o>-1&&mp.i>-1)mp.a=-1;if(mp.ds===mp.cp)mp.ds=-1;
var hs=H.join('|');mp.bank=/transferwise id/.test(hs)?'Wise':/mcc/.test(hs)&&/сума в валюті картки/.test(hs)?'monobank':/started date/.test(hs)&&/product/.test(hs)?'Revolut':/payee/.test(hs)&&/amount \(eur\)/.test(hs)?'N26':
/beg(ü|ue)nstigter|auftraggeber/.test(hs)?'Німецький банк':/gross/.test(hs)&&/net/.test(hs)?'PayPal':/категорія/.test(hs)&&/картка/.test(hs)?'ПриватБанк':'';
// Порядок дня і місяця визначаємо по всьому файлу
var dm=0,md=0;R.slice(best+1).forEach(function(r){var m=String(r[mp.d]||'').match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/);if(m){if(+m[1]>12)dm++;if(+m[2]>12)md++}});mp.mdy=md>dm;return mp}
var MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12,mär:3,mai:5,okt:10,dez:12,січ:1,лют:2,бер:3,кві:4,тра:5,чер:6,лип:7,сер:8,вер:9,жов:10,лис:11,гру:12};
function impDate(x,mdy){x=String(x||'').trim();var m=x.match(/^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})/);if(m)return m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);
m=x.match(/^(\d{4})(\d{2})(\d{2})/);if(m)return m[1]+'-'+m[2]+'-'+m[3];
m=x.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/);if(m){var y=m[3].length===2?'20'+m[3]:m[3],a=+m[1],b=+m[2];if(mdy||b>12){var t=a;a=b;b=t}return y+'-'+pad(b)+'-'+pad(a)}
m=x.toLowerCase().match(/(\d{1,2})\.?\s+([a-zа-яäöüії]{3})[a-zа-яäöüії.]*\s+(\d{4})/);if(m&&MON[m[2]])return m[3]+'-'+pad(MON[m[2]])+'-'+pad(+m[1]);
m=x.toLowerCase().match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/);if(m&&MON[m[1]])return m[3]+'-'+pad(MON[m[1]])+'-'+pad(+m[2]);
if(/^\d{5}(\.\d+)?$/.test(x)){var d=new Date(Date.UTC(1899,11,30)+Math.floor(+x)*864e5);return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}return ''}
function impName(s){return String(s||'').replace(/^(карткова транзакція на суму|card transaction of)\s+[\d\s.,]+\s*[a-z]{3}\s+(в|issued by|at)\s+/i,'')
.replace(/^(надіслано гроші до|sent money to|отримано гроші від|received money from|payment to|payment from|оплата|переказ на картку|переказ з картки|переказ)\s*:?\s*/i,'').replace(/\s{2,}/g,' ').trim()}
// Рядок файлу → операція або причина пропуску
function impRow(r,mp){var v=NaN;if(mp.a>-1)v=parseNum(r[mp.a]);else{var o=mp.o>-1?parseNum(r[mp.o]):NaN,i=mp.i>-1?parseNum(r[mp.i]):NaN;if(isFinite(o)&&o!==0)v=-Math.abs(o);else if(isFinite(i)&&i!==0)v=Math.abs(i)}
var d=impDate(r[mp.d],mp.mdy);if(!d||!isFinite(v)||v===0)return {skip:'bad'};
var ty=mp.ty>-1?String(r[mp.ty]||'').toLowerCase():'',ds=mp.ds>-1?r[mp.ds]||'':'';
if(mp.st>-1&&/revert|declin|fail|cancel|pending|скасов|відхил|storn/i.test(r[mp.st]||''))return {skip:'st'};
if(/conversion|exchange|обмін валют/.test(ty)||/^(converted|обмінено|конвертовано)\b/i.test(ds))return {skip:'fx'};
if(mp.sh>-1&&/^(s|soll|d|dr|debit)$/i.test(String(r[mp.sh]||'').trim()))v=-Math.abs(v);else if(v>0&&/^(debit|dr|списання|витрата|outgoing)$/.test(ty))v=-v;
var name=impName(mp.m>-1&&r[mp.m]?r[mp.m]:'')||impName((v>0&&mp.pr>-1&&r[mp.pr])?r[mp.pr]:mp.cp>-1?r[mp.cp]:'')||impName(ds)||(mp.ds>-1?ds:'');
if(ds&&name!==ds&&mp.m<0&&mp.cp>-1&&r[mp.cp]&&!/^(карткова|card transaction|надіслано|отримано|sent money|received money)/i.test(ds))name+=' · '+ds;
var cpC=mp.cp>-1?r[mp.cp]:'',prC=mp.pr>-1?r[mp.pr]:'',xid=mp.id>-1?String(r[mp.id]||''):'',fee=/^fee-/i.test(xid)||/^(wise charges for|комісія за|charges? for|fee for)\b/i.test(String(ds).trim());if(fee&&!/^Комісія/.test(name))name='Комісія · '+name;ds=String(ds).replace(/\((fee|комісія|комісії)[^)]*\)/gi,'').trim();
return {fee:fee,bl:mp.bl>-1?parseNum(r[mp.bl]):NaN,cpn:v>0?(prC||cpC):(cpC&&cpC!==prC?cpC:prC||cpC),raw:ds,d:d,v:v,n:name.slice(0,120),id:mp.id>-1?r[mp.id]:'',mcc:mp.mcc>-1?+(r[mp.mcc]||0)||0:0,cur:mp.cur>-1?String(r[mp.cur]||'').toUpperCase():''}}
function impAll(R,mp){var L=[],k={bad:0,st:0,fx:0};R.slice(mp.h+1).forEach(function(r){var x=impRow(r,mp);if(x.skip)k[x.skip]++;else L.push(x)});return {L:L,k:k}}
function importRows(R,mp,accId){var res=impAll(R,mp),add=0,dup=0,fix1=0,ac=accOf(accId),before=live();
if(mp.hold>-1){S.self=S.self||[];R.slice(mp.h+1).forEach(function(r){var h=String(r[mp.hold]||'').trim();if(h&&!S.self.some(function(x){return fzKey(x)===fzKey(h)}))S.self.push(h)})}
res.L.forEach(function(x){var a=Math.round(Math.abs(x.v)*100),t=x.v<0?'exp':'in';
var self=x.cpn&&window.isSelf&&isSelf(x.cpn);
var old=before.filter(function(o){return o.acc===accId&&((x.id&&o.xid===x.id)||(o.d===x.d&&o.a===a&&(o.t===t||o.t==='tr')&&(o.n||'').replace(/^Переказ собі · /,'')===x.n))})[0];if(!old&&t==='exp'&&typeof wpMatch==='function'){var wm=wpMatch(before,accId,x.d,a);if(wm){wm.a=a;if(x.id)wm.xid=x.id;delete wm.ap;dup++;return}}if(old){if(old.ap){if(x.id)old.xid=x.id;delete old.ap}if(old.t==='exp'&&!old.rv&&!old.man&&old.sub==='Комісії'&&!x.fee){delete old.sub;var gc=guess(x.n,x.mcc)||other();if(gc!==old.c)old.c=gc;var gs=subGuess(x.n);if(gs&&gs.c===old.c)old.sub=gs.s;fix1++}
if(self&&old.t==='exp'&&!old.rv&&!old.man){old.t='tr';old.c='Переказ';old.n='Переказ собі · '+old.n}
else if(x.v>0&&((old.t==='tr'&&!old.to)||(old.t==='adj'&&self&&!old.rv&&!old.man))){var nt=self&&!selfInc()?'adj':'in';if(old.t!==nt||nt==='in'){if(nt==='adj'){old.t='adj';old.c='Переказ'}else{old.t='in';old.c='Дохід';old.n=self?'Поповнення · '+x.n:x.n}fix1++}}dup++;return}
if(self&&x.v>0&&selfInc()){S.tx.push({id:uid()+(RK++),d:x.d,t:'in',a:a,acc:accId,c:'Дохід',n:'Поповнення · '+x.n,r:snap(ac.cur),rv:0,xid:x.id||undefined});add++;return}
if(self){S.tx.push({id:uid()+(RK++),d:x.d,t:x.v>0?'adj':'tr',a:a,acc:accId,c:'Переказ',n:'Переказ собі · '+x.n,r:snap(ac.cur),rv:0,xid:x.id||undefined});add++;return}
var r={id:uid()+(RK++),d:x.d,t:t,a:a,acc:accId,c:t==='in'?'Дохід':x.fee?other():(guess(x.n,x.mcc)||(x.raw?guess(x.raw):'')||other()),n:x.n,r:snap(ac.cur),rv:0};if(x.mcc)r.mcc=x.mcc;if(x.id)r.xid=x.id;
if(x.fee&&t==='exp')r.sub='Комісії';else if(t==='exp'&&window.subGuess){var sg=subGuess(x.n)||(x.raw?subGuess(x.raw):null);if(sg&&sg.c===r.c)r.sub=sg.s}S.tx.push(r);add++});
var anc=impAnchor(res.L,ac);if(typeof recat==='function')recat();save();IMPLAST={add:add,dup:dup,fx:res.k.fx,st:res.k.st,bad:res.k.bad,fix:fix1,anc:anc?ac.id:0};return 'Додано '+add+', дублів пропущено '+dup+(res.k.fx?', обмінів валют пропущено '+res.k.fx:'')+(res.k.st?', скасованих пропущено '+res.k.st:'')+(res.k.bad?', порожніх або незрозумілих рядків '+res.k.bad:'')+(fix1?', виправлено раніше імпортованих: '+fix1:'')+(anc?'. Залишок рахунку звірено з випискою: '+fm(bal(ac),ac.cur):'')+'. Нові операції чекають в «Огляді операцій».'}
// Якщо у виписці є колонка залишку — підганяємо початковий залишок рахунку, щоб баланс збігся з банком
function impAnchor(L,ac){var B=L.filter(function(x){return isFinite(x.bl)&&(!x.cur||x.cur===ac.cur)});if(!B.length)return 0;var asc=B[0].d<=B[B.length-1].d,last=B[0];
B.forEach(function(x){if(x.d>last.d||(x.d===last.d&&asc))last=x});var D=last.d,b=Math.round(last.bl*100),s=0;
live().forEach(function(t){if(t.d>D)return;if(t.acc===ac.id){if(t.t==='exp'||t.t==='tr')s-=t.a;else if(t.t==='in'||t.t==='adj')s+=t.a}if(t.t==='tr'&&t.to===ac.id)s+=t.toa});ac.open=b-s;return 1}
// Підтвердження після імпорту: вікно імпорту закривається, показуємо підсумок
function impDone(T,n,sk,an){var pn=pending().length,row=function(l,v,c){return v?'<div class="t"><span>'+l+'</span><span'+(c?' class="'+c+'"':'')+'>'+v+'</span></div>':''};
open('<div class="impok"><div class="okc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h3>'+(T.add?'Імпорт завершено':'Нових операцій немає')+'</h3><div class="mut">'+(n>1?'Файлів: '+n+(sk?', пропущено: '+sk:''):(T.add?'Виписку додано.':'Усе з цього файлу вже є в програмі.'))+'</div></div>'+
'<div class="card impst">'+row('Додано операцій',T.add,'in')+row('Вже були, пропущено',T.dup)+row('Виправлено старих записів',T.fix)+row('Обміни валют, пропущено',T.fx)+row('Скасовані, пропущено',T.st)+row('Незрозумілі рядки',T.bad)+
(an||[]).map(function(id){var a=accOf(+id);return row('Залишок «'+esc(a.n)+'»',fm(bal(a),a.cur))}).join('')+'</div>'+
(pn&&T.add?'<button class="btn" data-a="review">Перевірити нові операції ('+pn+')</button><button class="btn s2" data-a="x">Готово</button>':'<button class="btn" data-a="x">Готово</button>'))}
// Поповнення з власного рахунку: якщо того рахунку в програмі немає (рахунок один) — для бюджету це дохід
function selfInc(){return S.acc.filter(function(a){return a.k!=='lend'}).length<2}
// Ремонт: «(fee: …)» в описі картки помилково робило покупку «Комісією»
(function(){var ch=0;live().forEach(function(t){if(t.t!=='exp'||t.rv||t.man)return;
if(/^fee-/i.test(t.xid||'')){if(!/^Комісія/.test(t.n)){t.n='Комісія · '+t.n;ch++}return}
if(t.sub==='Комісії'&&!/\bfee\b|комісі|charge|geb(ü|ue)hr|^wise$/i.test(t.n)){delete t.sub;ch++}});if(ch)save()})();
function importCsv(txt,accId){var R=textRows(txt),mp=impDetect(R);if(!mp)return 'Не знайшов колонки «дата» і «сума». Перевір, що це виписка у форматі CSV.';return importRows(R,mp,accId)}

// Вікно імпорту з попереднім переглядом і вибором колонок
function impSheet(){IMP=null;IMPS=[];open('<h3>Імпорт виписки</h3><div class="mut" style="font-size:14px">Підходить файл будь-якого банку: <b style="color:var(--ink)">CSV, Excel (XLSX, XLS), OFX, QIF</b>. monobank, ПриватБанк, Wise, Revolut, N26, PayPal, Sparkasse, ING, DKB та інші. Колонки знайдуться самі, а якщо ні — вибери їх нижче.<br><br>Файл читається тільки на цьому телефоні.</div>'+
'<label for="cva">Рахунок</label><select id="cva">'+opts(S.acc)+'</select><label class="btn s2" for="imf" style="display:flex;align-items:center;justify-content:center;margin-top:12px;cursor:pointer">Вибрати файли виписок</label><input id="imf" type="file" multiple accept=".csv,.txt,.tsv,.xlsx,.xls,.ods,.ofx,.qfx,.qif,text/csv,text/plain,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none">'+
'<div class="cs" id="imn"></div><details style="margin-top:10px"><summary class="mut" style="font-size:14px;cursor:pointer">Або встав текст CSV</summary><textarea id="cv" style="margin-top:8px"></textarea></details><div id="imp"></div><div class="cs" id="cvr"></div><button class="btn" data-a="impgo">Імпортувати</button><button class="btn s2" data-a="x">Закрити</button>')}
var IMPE={h:0,d:-1,a:-1,o:-1,i:-1,sh:-1,m:-1,pr:-1,cp:-1,ds:-1,id:-1,st:-1,ty:-1,mcc:-1,cur:-1};
function impMake(R,name){var mp=impDetect(R),e={R:R,name:name,mp:mp||Object.assign({H:R[0]||[]},IMPE),ok:!!mp,acc:0};
if(mp&&mp.cur>-1){var cs={};R.slice(mp.h+1).forEach(function(r){var c=String(r[mp.cur]||'').toUpperCase();if(c)cs[c]=1});var cc=Object.keys(cs);e.cur=cc;
if(cc.length===1){var m2=S.acc.filter(function(a){return a.cur===cc[0]})[0];if(m2)e.acc=m2.id}}return e}
function impSet(R,name){IMPS=[impMake(R,name)];impShow()}
function impShow(){var lb=document.querySelector('label[for="cva"]'),multi=IMPS.length>1;if(lb)lb.style.display=multi?'none':'';if($('cva'))$('cva').style.display=multi?'none':'';
if(!multi){IMP=IMPS[0]||null;if(IMP&&IMP.acc&&accOf(+val('cva')).cur!==accOf(IMP.acc).cur)$('cva').value=String(IMP.acc);$('imn').textContent=IMP&&IMP.name?IMP.name:'';if(IMP)impView();else $('imp').innerHTML='';return}
IMP=null;$('imn').textContent='Файлів: '+IMPS.length+'. Для кожного вибери рахунок.';impMulti()}
function impMulti(){var b=$('imp');if(!b)return;var dv=+val('cva');
b.innerHTML=IMPS.map(function(e,i){var L=e.ok?impAll(e.R,e.mp).L:[],ac=accOf(e.acc||dv),cur=e.cur&&e.cur.length===1?e.cur[0]:'';
return '<div class="card note imfile" style="margin-top:12px"><div class="t" style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><b style="word-break:break-word">'+esc(e.name||'Файл')+'</b><button class="x" data-a="imrm" data-v="'+i+'" aria-label="Прибрати файл">×</button></div>'+
(L.length?'<div style="margin-top:4px">'+(e.mp.bank?esc(e.mp.bank)+': ':'')+L.length+' операцій, '+impRange(L)+'</div><label for="ima-'+i+'">Рахунок</label><select id="ima-'+i+'" data-i="'+i+'">'+opts(S.acc,e.acc||dv)+'</select>'+(cur&&cur!==ac.cur?'<div style="margin-top:6px">Увага: у файлі валюта '+esc(cur)+', а рахунок у '+esc(ac.cur)+'.</div>':'')
:'<div style="margin-top:4px">Не знайшов колонки дати і суми. Завантаж цей файл окремо, щоб вибрати їх вручну.</div>')+'</div>'}).join('')}
function impSel(k,lab){var H=IMP.mp.H||[];return '<label for="im-'+k+'">'+lab+'</label><select id="im-'+k+'" data-k="'+k+'"><option value="-1">—</option>'+H.map(function(h,i){return '<option value="'+i+'"'+(IMP.mp[k]===i?' selected':'')+'>'+esc(h||('Колонка '+(i+1)))+'</option>'}).join('')+'</select>'}
function impView(){var b=$('imp');if(!b||!IMP)return;var mp=IMP.mp,res=mp.d>-1&&(mp.a>-1||mp.o>-1||mp.i>-1)?impAll(IMP.R,mp):{L:[],k:{}},L=res.L;
var cur=IMP.cur&&IMP.cur.length===1?IMP.cur[0]:'',ac=accOf(+val('cva'));
b.innerHTML=(L.length?'<div class="card note" style="margin-top:12px"><b>'+(mp.bank?esc(mp.bank)+': ':'')+L.length+' операцій</b>, '+impRange(L)+(cur&&cur!==ac.cur?'<br>Увага: у файлі валюта '+esc(cur)+', а рахунок у '+esc(ac.cur)+'.':'')+'</div>'+
'<div class="card">'+L.slice(0,4).map(function(x){return '<div class="tx"><div class="m"><div>'+esc(x.n||'—')+'</div><div>'+x.d.split('-').reverse().join('.')+'</div></div><div class="s" style="color:'+(x.v<0?'var(--neg,#ff6b6b)':'var(--in,#35c46a)')+'">'+(x.v<0?'−':'+')+fm(Math.round(Math.abs(x.v)*100),ac.cur)+'</div></div>'}).join('')+'</div>'
:'<div class="card note" style="margin-top:12px">Не вдалося знайти колонки самостійно. Вибери, де дата і сума.</div>')+
'<details'+(L.length?'':' open')+' style="margin-top:8px"><summary class="mut" style="font-size:14px;cursor:pointer">Колонки файлу</summary>'+impSel('d','Дата')+impSel('a','Сума (мінус = витрата)')+impSel('o','Або окремо: витрата')+impSel('i','і надходження')+impSel('m','Магазин')+impSel('cp','Отримувач або платник')+impSel('ds','Опис')+'</details>'}
function impRange(L){var D=L.map(function(x){return x.d}).sort();return D[0].split('-').reverse().join('.')+' – '+D[D.length-1].split('-').reverse().join('.')}
function impRead(f){return new Promise(function(done){var nm='«'+f.name+'»',ext=(f.name.split('.').pop()||'').toLowerCase();
if(ext==='pdf')return done({err:nm+': PDF не підходить, у застосунку банку вибери експорт у CSV або Excel.'});
var fr=new FileReader();fr.onerror=function(){done({err:nm+': не вдалося прочитати файл.'})};fr.onload=function(){var buf=fr.result,u=new Uint8Array(buf.slice(0,2));
try{if(/^(xlsx|xls|ods)$/.test(ext)||(u[0]===0x50&&u[1]===0x4b)){$('imn').textContent='Відкриваю Excel…';
xlsxLib().then(function(){done(impMake(xlsxRows(buf),nm))}).catch(function(){done({err:nm+': для Excel потрібен інтернет (перший раз). Або збережи файл як CSV.'})});return}
done(impMake(textRows(decodeBuf(buf)),nm))}catch(er){done({err:nm+': не вдалося розібрати файл.'})}};fr.readAsArrayBuffer(f)})}
function impFiles(fs){$('cvr').textContent='';$('imn').textContent=fs.length>1?'Читаю '+fs.length+' файли…':'Читаю «'+fs[0].name+'»…';var errs=[],p=Promise.resolve();
fs.forEach(function(f){p=p.then(function(){return impRead(f)}).then(function(e){if(e.err)errs.push(e.err);else{IMPS=IMPS.filter(function(x){return x.name!==e.name});IMPS.push(e)}})});
p.then(function(){impShow();if(errs.length)$('cvr').textContent=errs.join(' ')})}
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a;
if(a==='csvi'){e.stopImmediatePropagation();e.stopPropagation();impSheet()}
else if(a==='imrm'){IMPS.splice(+b.dataset.v,1);impShow()}
else if(a==='impgo'&&IMPS.length>1){var T={add:0,dup:0,fx:0,st:0,bad:0,fix:0},n=0,sk=0,an={};IMPS.forEach(function(x){var mp=x.mp;if(!x.ok||mp.d<0||(mp.a<0&&mp.o<0&&mp.i<0)){sk++;return}importRows(x.R,mp,x.acc||+val('cva'));n++;Object.keys(T).forEach(function(k){T[k]+=IMPLAST[k]||0});if(IMPLAST.anc)an[IMPLAST.anc]=1});
IMPS=[];IMP=null;render();impDone(T,n,sk,Object.keys(an))}
else if(a==='impgo'){if(!IMP&&val('cv').trim())impSet(textRows(val('cv')),null);if(!IMP){$('cvr').textContent='Спершу вибери файл виписки.';return}
var mp=IMP.mp;if(mp.d<0||(mp.a<0&&mp.o<0&&mp.i<0)){$('cvr').textContent='Вибери колонки дати і суми.';return}importRows(IMP.R,mp,+val('cva'));var L1=IMPLAST;IMPS=[];IMP=null;render();impDone(L1,1,0,L1.anc?[L1.anc]:[])}},true);
document.addEventListener('change',function(e){var t=e.target;if(t.id==='imf'&&t.files&&t.files[0]){var fs=Array.prototype.slice.call(t.files);t.value='';impFiles(fs)}
else if(t.id&&t.id.indexOf('ima-')===0&&IMPS[+t.dataset.i]){IMPS[+t.dataset.i].acc=+t.value;impMulti()}
else if(t.id&&t.id.indexOf('im-')===0&&IMP){IMP.mp[t.dataset.k]=+t.value;if(t.dataset.k==='d'){var dm=0,md=0;IMP.R.slice(IMP.mp.h+1).forEach(function(r){var m=String(r[IMP.mp.d]||'').match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-]/);if(m){if(+m[1]>12)dm++;if(+m[2]>12)md++}});IMP.mp.mdy=md>dm}impView()}
else if(t.id==='cva'&&IMP)impView();else if(t.id==='cva'&&IMPS.length>1)impMulti()});
var IMPT=0;document.addEventListener('input',function(e){if(e.target.id==='cv'){clearTimeout(IMPT);IMPT=setTimeout(function(){var v=val('cv');if(v.trim())impSet(textRows(v),'Текст із поля');},400)}});

// Відомі мережі, яких бракувало (лише якщо ще не задані)
(function(){var X={'döner':'Кафе','doner':'Кафе','restaurant':'Кафе','restaurace':'Кафе','ristorante':'Кафе','pizza':'Кафе','bistro':'Кафе','bäckerei':'Кафе','baeckerei':'Кафе','subway':'Кафе','cafe':'Кафе','coffee':'Кафе',
'ryde':'Транспорт','dott scooter':'Транспорт','flixbus':'Транспорт','hvv':'Транспорт','deutsche bahn':'Транспорт','db vertrieb':'Транспорт','ryanair':'Транспорт','wizz':'Транспорт',
'telekom':'Житло','o2 ':'Житло','telegram':'Розваги','anthropic':'Розваги','youtube':'Розваги','apple.com':'Розваги','museum':'Розваги','muzeum':'Розваги','kino':'Розваги','cinema':'Розваги','steam':'Розваги',
'rossmann':'Здоровʼя','dm drogerie':'Здоровʼя','dm-drogerie':'Здоровʼя','barber':'Інше','friseur':'Інше'};for(var k in X)if(!KW[k])KW[k]=X[k]})();
