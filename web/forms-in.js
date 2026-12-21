/* ---------- типи рахунків і підказки з памʼяттю ---------- */
GL.cash='M3 7h18v10H3zM9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M6.5 10v4M17.5 10v4';
GL.safe='M4 4h16v15H4zM6.5 19v2M17.5 19v2M9 11.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 8.5v1M17 9v5';
GL.pig='M4 12a7 6 0 0 1 12.5-3.5H19v3.5l-1.6 1-.9 4H14v-2H9v2H6.6l-.8-2.6L4 13.5zM15 8.5V6.5l-2 1M14.5 11h.01';
GL.card='M3 6h18v12H3zM3 10h18M7 14.5h4';
GL.hand='M3 13h3l5 3.5 8-4.5a1.6 1.6 0 0 0-2.2-2.3L13 11.5M6 13l3.5-3h4.2a1.3 1.3 0 0 1 0 2.6H11M3 11v8';
var ACCT=[{k:'bank',n:'Банк, картка',g:'bank',d:'Рахунок у банку'},{k:'cash',n:'Готівка',g:'cash',d:'Гаманець, сейф удома'},{k:'dep',n:'Депозит',g:'safe',d:'Вклад під відсотки'},
{k:'save',n:'Заощадження',g:'pig',d:'Скарбничка, банка, ціль'},{k:'credit',n:'Кредитна картка',g:'card',d:'Борг банку з мінусом'},{k:'lend',n:'Мені винні',g:'hand',d:'Позичив комусь, чекаю назад'},{k:'other',n:'Інше',g:'case',d:'Електронний гаманець, PayPal…'}];
var ACCNAMES={cash:['Готівка','Гаманець','Готівка EUR','Готівка UAH','Готівка USD','Сейф'],dep:['Депозит','Вклад','Термінований депозит'],save:['Заощадження','Скарбничка','Подушка безпеки','На відпустку','На авто'],
credit:['Кредитна картка','Кредитка'],lend:['Мені винні'],other:['PayPal','Wise','Revolut','Payoneer','Електронний гаманець']};
function acctOf(k){return ACCT.filter(function(x){return x.k===k})[0]||ACCT[0]}
function accTypeSel(id,k){return '<select id="'+id+'">'+ACCT.map(function(x){return '<option value="'+x.k+'"'+(x.k===(k||'bank')?' selected':'')+'>'+x.n+'</option>'}).join('')+'</select>'}
function accSorted(){var o=ACCT.map(function(x){return x.k});return S.acc.slice().sort(function(a,b){return o.indexOf(a.k||'bank')-o.indexOf(b.k||'bank')})}
function accSub(a){var t=acctOf(a.k);return (a.k&&a.k!=='bank'&&t.n!==a.n?t.n+' · ':'')+a.cur+(a.rate?' · '+String(a.rate).replace('.',',')+'% річних':'')}
var ACCK=null,RETADD=null;
function typeSheet(){ACCK=null;CURB=null;open('<h3>Новий рахунок</h3><div class="card">'+ACCT.map(function(x){return '<button class="tx" data-a="atype" data-v="'+x.k+'">'+lgHtml('b:'+x.g)+'<div class="m"><div>'+x.n+'</div><div>'+x.d+'</div></div></button>'}).join('')+'</div><button class="btn s2" data-a="accx">Скасувати</button>')}
function bankSheet(){CURB=null;open('<h3>Банк</h3><input id="bs" type="search" placeholder="Пошук банку" autocomplete="off"><div class="card" id="bl" style="margin-top:10px">'+bankList('')+'</div><button class="btn s2" data-a="accx">Скасувати</button>')}
function accForm(b){CURB=b&&b.lg?b:null;var k=(ACCK&&ACCK.k)||'bank';
open('<h3>Новий рахунок</h3>'+(CURB?'<div class="pv">'+lgHtml(CURB.lg,'xl')+'<div><b>'+esc(b.n)+'</b></div></div>':'')+
'<label for="ak">Тип</label>'+accTypeSel('ak',k)+
'<label for="an">'+(k==='lend'?'Хто винен':'Назва')+'</label><input id="an" autocomplete="off" value="'+esc(b&&b.n||'')+'">'+sugBox('an')+
'<label for="acu">Валюта</label>'+curSel('acu',b&&b.cur)+
fld('ao',k==='lend'?'Скільки винні':k==='credit'?'Поточний борг (з мінусом, напр. -250)':'Початковий баланс','0',1)+
'<div id="arw"'+(k==='dep'||k==='save'?'':' style="display:none"')+'>'+fld('ar','Ставка, % річних (необовʼязково)','',1)+'</div>'+
'<button class="btn" data-a="sacc">Зберегти</button><button class="btn s2" data-a="accx">Скасувати</button>');sugInit()}
function accBack(na){var R=RETADD;RETADD=null;if(!R){shut();return}F=R.F;addSheet();
['a','n','tg','d'].forEach(function(k){if($(k)&&R[k]!=null)$(k).value=R[k]});
if($('c')&&R.c>-1){$('c').selectedIndex=R.c;$('sb').innerHTML=subSel(R.c)}if($('ac')&&na)$('ac').value=String(na.id);sugInit()}

/* Підказки: спочатку твоє (частіше вище), потім готовий список; фільтр під час набору */
var INC_SUG=['Зарплата','Аванс','Премія','Фріланс','Підробіток','Кешбек','Відсотки по депозиту','Дивіденди','Продаж речей','Подарунок','Повернення боргу','Оренда','Соцвиплата','Повернення податку','Пенсія','Стипендія','Відшкодування'];
var TR_SUG=['Поповнення депозиту','Зняття готівки','На заощадження','Погашення кредитки','Обмін валюти','Поповнення картки','Позичив','Повернули борг','Між своїми картками'];
function rankSug(mem,pre,q){q=(q||'').trim().toLowerCase();var seen={},o=[];
function add(s){var l=s.toLowerCase();if(seen[l]||l===q)return;seen[l]=1;o.push(s)}mem.forEach(add);pre.forEach(add);
if(!q)return o;var st=[],inc=[];o.forEach(function(s){var l=s.toLowerCase();if(l.indexOf(q)===0)st.push(s);else if(l.indexOf(q)>-1)inc.push(s)});return st.concat(inc)}
function memOf(fn){var c={},last={},nm={};live().forEach(function(t,i){fn(t).forEach(function(s){s=String(s||'').trim();if(!s)return;var l=s.toLowerCase();c[l]=(c[l]||0)+1;last[l]=i;nm[l]=s})});
return Object.keys(c).sort(function(a,b){return c[b]-c[a]||last[b]-last[a]}).map(function(l){return nm[l]})}
function kwNames(){return Object.keys(KW).filter(function(k){return k.length>2}).map(function(k){return k.length<=4?k.toUpperCase():k.charAt(0).toUpperCase()+k.slice(1)})}
var SUGF={
n:function(q){var ty=F==='tr'?'tr':F==='in'?'in':'exp';return rankSug(memOf(function(t){return t.t===ty?[t.n]:[]}),ty==='in'?INC_SUG:ty==='tr'?TR_SUG:kwNames(),q)},
tg:function(q){var w=q.split(/\s+/),last=w.pop()||'';var used={};w.forEach(function(x){used[x.toLowerCase()]=1});
return rankSug(memOf(function(t){return String(t.tags||'').split(/[ ,]+/)}),['робота','відпустка','подарунок','дім','діти','авто','здоровʼя','чек'],last).filter(function(s){return !used[s.toLowerCase()]})},
et:function(q){return SUGF.tg(q)},
en:function(q){return rankSug(memOf(function(t){return [t.n]}),[],q)},
an:function(q){var k=$('ak')?$('ak').value:'bank';return rankSug([],k==='bank'||k==='credit'||k==='dep'?(window.BANKS||[]).map(function(b){return b.n}).concat(ACCNAMES[k]||[]):(ACCNAMES[k]||[]),q)}};
function sugBox(id){return '<div class="sug" id="sg-'+id+'"></div>'}
function sugFill(id){var b=$('sg-'+id),inp=$(id);if(!b||!inp||!SUGF[id])return;var L=SUGF[id](inp.value).slice(0,14);
b.innerHTML=L.map(function(s){return '<button type="button" data-a="sug" data-f="'+id+'" data-v="'+esc(s)+'">'+esc(s)+'</button>'}).join('');b.style.display=L.length?'':'none';b.scrollLeft=0}
function sugInit(){Object.keys(SUGF).forEach(function(id){if($('sg-'+id))sugFill(id)})}
var _open=open;open=function(h){_open(h);sugInit()};
var _addSheet=addSheet;addSheet=function(){_addSheet.apply(this,arguments);var n=$('n');if(n)n.placeholder=F==='in'?'Наприклад: Зарплата':F==='tr'?'Наприклад: Поповнення депозиту':'Наприклад: Сільпо';sugInit()};

document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,v=b.dataset.v;
if(a==='sug'){var id=b.dataset.f,inp=$(id);if(!inp)return;
 if(id==='tg'||id==='et'){var w=inp.value.split(/\s+/);w.pop();w.push(v);inp.value=w.filter(Boolean).join(' ')+' '}else inp.value=v;
 inp.dispatchEvent(new Event('input',{bubbles:true}));if(id!=='tg'&&id!=='et')$('sg-'+id).style.display='none'}
else if(a==='atype'){var t=acctOf(v);ACCK={k:v,lg:'b:'+t.g};if(v==='bank')bankSheet();else accForm({n:'',cur:S.disp||'EUR'})}
else if(a==='accx'){if(RETADD)accBack(null);else shut()}});
document.addEventListener('input',function(e){var t=e.target;if(SUGF[t.id])sugFill(t.id)});
document.addEventListener('change',function(e){var t=e.target;
if(t.id==='ac'&&t.value==='new'&&$('a')){RETADD={F:F,a:val('a'),n:val('n'),tg:val('tg'),d:val('d'),c:$('c')?$('c').selectedIndex:-1};typeSheet()}
else if(t.id==='ak'){var k=t.value;if($('arw'))$('arw').style.display=k==='dep'||k==='save'?'':'none';if(!CURB&&ACCK&&ACCK.k!=='bank')ACCK.lg='b:'+acctOf(k).g;sugFill('an')}
else if(t.id==='ak2'){var ac=S.acc.filter(function(q){return String(q.id)===t.dataset.id})[0];if(ac){ac.k=t.value;if(!ac.lg||ac.lg.indexOf('b:')===0)ac.lg='b:'+acctOf(t.value).g;save();render()}}});

/* ---------- підкатегорії ---------- */
var SUBPRE={'Машина':['Паливо','Страховка','Амортизація','Податок','Ремонт і ТО','Шини','Паркування','Мийка','Штрафи','Кредит або лізинг'],
'Житло':['Оренда','Комуналка','Електрика','Опалення','Вода','Інтернет','Ремонт','Меблі'],'Продукти':['Супермаркет','Ринок','Напої','Побутова хімія','Солодке'],
'Транспорт':['Таксі','Громадський транспорт','Проїзний','Поїзди','Літаки'],'Кафе':['Ресторан','Кава','Доставка','Фастфуд'],
'Розваги':['Кіно','Підписки','Ігри','Концерти','Подорожі','Хобі'],'Здоровʼя':['Аптека','Лікар','Стоматолог','Спорт','Аналізи','Страховка'],
'Одяг':['Одяг','Взуття','Аксесуари'],'Діти':['Садок і школа','Гуртки','Іграшки','Одяг'],'Звʼязок':['Мобільний','Інтернет'],'Інше':['Подарунки','Благодійність','Комісії']};
var SUBKW=[[/aral|shell|esso|\bjet\b|totalenergies|tankstelle|okko|окко|\bwog\b|\bupg\b|socar|orlen|\bomv\b|\bmol\b|agip|заправ|бензин|дизель|\bпальне|паливо/i,'Паливо'],
[/kfz.?steuer|податок на авто|транспортний податок|\bналог/i,'Податок'],[/kfz.?versicherung|\bhuk\b|осаго|автоцивілка|каско|страхування авто/i,'Страховка'],
[/werkstatt|шиномонтаж|\bсто\b|\btüv\b|dekra|\batu\b|автосервіс|ремонт авто|техогляд|inspektion|ölwechsel|заміна масла/i,'Ремонт і ТО'],
[/reifen|шини|резина/i,'Шини'],[/parkhaus|parken|parkplatz|парковк|паркінг/i,'Паркування'],[/waschanlage|car ?wash|автомийк|мийка/i,'Мийка'],
[/bußgeld|bussgeld|штраф/i,'Штрафи'],[/амортизац/i,'Амортизація']];
function carCat(){var c=S.cats.filter(function(x){return /^(машина|авто|автомобіль)$/i.test(x.n)})[0];return c&&c.n}
(function(){if(S.subv)return;S.subv=1;if(!carCat())S.cats.push({n:'Машина',l:0,subs:SUBPRE['Машина'].slice()});save()})();
var SCI=0;
function subSel(i){SCI=i;var c=S.cats[i];if(!c)return '';return '<label for="sc">Підкатегорія</label><input id="sc" autocomplete="off" placeholder="Вибери або впиши свою">'+sugBox('sc').replace('></div>','>'+sugChips('sc',SUGF.sc(''))+'</div>')}
function sugChips(id,L){return L.slice(0,14).map(function(s){return '<button type="button" data-a="sug" data-f="'+id+'" data-v="'+esc(s)+'">'+esc(s)+'</button>'}).join('')}
SUGF.sc=function(q){var c=S.cats[SCI];if(!c)return [];var all=function(x){return rankSug(memOf(function(t){return t.t==='exp'&&t.c===c.n?[t.sub]:[]}).concat(c.subs||[]),SUBPRE[c.n]||[],x)};if(q&&all('').some(function(s){return s.toLowerCase()===q.trim().toLowerCase()}))return all('');return rankSug(memOf(function(t){return t.t==='exp'&&t.c===c.n?[t.sub]:[]}).concat(c.subs||[]),SUBPRE[c.n]||[],q)};
// Що це: спершу твоя історія з такою ж нотаткою, потім ключові слова для машини
function subGuess(n){n=String(n||'').trim();if(!n)return null;var l=n.toLowerCase(),L=live();
for(var i=L.length-1;i>=0;i--){var t=L[i];if(t.t==='exp'&&t.sub&&String(t.n||'').trim().toLowerCase()===l&&hasCat(t.c))return {c:t.c,s:t.sub}}
var car=carCat();if(car)for(var j=0;j<SUBKW.length;j++)if(SUBKW[j][0].test(n))return {c:car,s:SUBKW[j][1]};return null}
var _guess=guess;guess=function(n,m){var x=subGuess(n);return x?x.c:_guess(n,m)};
function subAuto(n){var x=subGuess(n);if(!x||!$('c'))return;var i=S.cats.map(function(c){return c.n}).indexOf(x.c);if(i<0)return;
if($('c').selectedIndex!==i){$('c').selectedIndex=i;$('sb').innerHTML=subSel(i)}if($('sc')&&!$('sc').dataset.man){$('sc').value=x.s;sugFill('sc')}}
document.addEventListener('input',function(e){var t=e.target;if(t.id==='n'&&$('sc'))subAuto(t.value);else if(t.id==='sc'&&e.isTrusted)t.dataset.man=1});
document.addEventListener('click',function(e){var b=e.target.closest('[data-a="sug"][data-f="sc"]');if(b&&$('sc'))$('sc').dataset.man=1},true);
// Нова підкатегорія запамʼятовується в категорії
document.addEventListener('click',function(e){var b=e.target.closest('[data-a="ok"]');if(!b||!$('sc')||!$('c'))return;var s=val('sc').trim(),c=S.cats[$('c').selectedIndex];
if(s&&c){c.subs=c.subs||[];if(!c.subs.some(function(x){return x.toLowerCase()===s.toLowerCase()}))c.subs.push(s)}},true);
function subBreak(cc){var by={},tot=0;mtx().forEach(function(t){if(t.t==='exp'&&t.c===cc.n){var k=t.sub||'Без підкатегорії',e=teur(t);by[k]=(by[k]||0)+e;tot+=e}});
var K=Object.keys(by).sort(function(a,b){return by[b]-by[a]});if(!K.length||(K.length===1&&K[0]==='Без підкатегорії'))return '';
return '<h2>Підкатегорії</h2><div class="card">'+K.map(function(k){var pc=tot?Math.round(by[k]/tot*100):0;return '<div class="it"><div class="t"><span>'+esc(k)+'</span><span>'+fmD(by[k])+' · '+pc+'%</span></div><div class="bar" style="margin-top:8px"><i style="width:'+Math.max(2,pc)+'%"></i></div></div>'}).join('')+'</div>'}
