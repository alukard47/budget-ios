/* ---------- iPhone: віджет, monobank, Face ID, нагадування ---------- */
function widgetSum(){try{var now=iso(),cm=now.slice(0,7),M0=M;M=cm;var s=stats(cm),sf=safe(s),lim=0,top=[];
S.cats.forEach(function(c){var L=limitOf(c),sp=s.by[c.n]||0;if(L>0)lim+=L;if(sp>0)top.push({n:c.n,v:sp,l:L})});M=M0;
var c=S.disp||'EUR',k=c==='EUR'?1:(S.rates[c]||1),r=function(v){return Math.round(v*k)/100};
top.sort(function(a,b){return b.v-a.v});
var pf=S.assets.length?pfTotals(S.assets):null;
return{v:1,ts:Date.now(),day:now,month:cm,cur:c,hide:!!S.hide,has:sf.p.v>0,today:r(sf.today),rest:r(sf.rest),
dim:new Date(+cm.slice(0,4),+cm.slice(5,7),0).getDate(),exp:r(s.e),inc:r(s.i),budget:r(sf.p.v),lim:r(lim),pend:pending().length,
top:top.slice(0,4).map(function(x){return{n:x.n,v:r(x.v),l:r(x.l)}}),
pf:pf?{t:r(pf.t),pp:Math.round(pf.pp*10)/10,d:r(pf.d)}:null}}catch(e){return null}}
function hm(){return new Date().toLocaleTimeString('uk-UA',{hour:'2-digit',minute:'2-digit'})}

var MONO={busy:0,msg:'',info:null,it:0};
var MONOCUR={980:'UAH',978:'EUR',840:'USD',985:'PLN',826:'GBP',203:'CZK',756:'CHF'};
function monoCfg(){if(!S.mono)S.mono={map:{},last:{}};return S.mono}
function monoMsg(m){MONO.msg=m;if($('mm2'))$('mm2').textContent=m}
function monoErr(e){return e&&e.code==='rate_limited'?'monobank дозволяє один запит на хвилину. Спробуй трохи пізніше.':e&&e.code==='auth'?'Токен не підходить. Створи новий на api.monobank.ua.':e&&e.code==='net'?'Немає зʼєднання з monobank.':'monobank зараз не відповідає.'}
function monoName(a){var t={black:'Чорна',white:'Біла',platinum:'Platinum',iron:'Iron',fop:'ФОП',yellow:'Жовта',eAid:'єПідтримка',madeInUkraine:'Зроблено в Україні'}[a.type]||'';return ('monobank '+t+' '+(MONOCUR[a.currencyCode]||'')).replace(/\s+/g,' ').trim()}
function monoInfo(tk){if(MONO.info&&Date.now()-MONO.it<65e3)return Promise.resolve(MONO.info);return NAT.mono.info(tk).then(function(j){MONO.info=j;MONO.it=Date.now();return j})}
function monoSheet(){NAT.secret.get('mono').then(function(tk){var h='<h3>monobank</h3>';
if(!tk){open(h+'<div class="mut" style="font-size:14px">Операції з карток підтягуватимуться самі, з категоріями за MCC. Токен лише читає виписку, зберігається '+(NAT.native?'в Keychain цього iPhone':'лише на цьому пристрої')+' і нікуди більше не передається.</div><ol class="mut" style="font-size:14px;padding-left:20px;line-height:1.5"><li>Відкрий у Safari <b style="color:var(--ink)">api.monobank.ua</b>.</li><li>Увійди через застосунок monobank.</li><li>Скопіюй токен і встав його нижче.</li></ol>'+fld('mt','Токен','')+'<button class="btn" data-a="mono-link">Підключити</button><div class="cs" id="mm2"></div><button class="btn s2" data-a="x">Скасувати</button>');return}
var cfg=monoCfg();open(h+'<div class="mut" style="font-size:14px">Обери для кожної картки, куди записувати операції. Нові операції підтягуються при кожному відкритті програми і чекають у тижневому огляді.</div><div class="card" id="mol" style="margin-top:10px"><div class="empty">Завантажую картки…</div></div><div class="cs" id="mm2">'+esc(MONO.msg||(cfg.at?'Остання синхронізація: '+new Date(cfg.at).toLocaleString('uk-UA',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):''))+'</div><button class="btn" data-a="mono-sync">Синхронізувати зараз</button><button class="btn s2" data-a="mono-off">Відключити monobank</button><button class="btn s2" data-a="x">Закрити</button>');
monoInfo(tk).then(function(j){if(!$('mol'))return;var L=(j.accounts||[]).filter(function(a){return MONOCUR[a.currencyCode]});
$('mol').innerHTML=L.map(function(a){var cur=MONOCUR[a.currencyCode],m=cfg.map[a.id],nm=monoName(a);
var opts='<option value="">Не імпортувати</option>'+(m?'':'<option value="new">Новий рахунок «'+esc(nm)+'»</option>')+S.acc.filter(function(x){return x.cur===cur}).map(function(x){return '<option value="'+x.id+'"'+(m===x.id?' selected':'')+'>'+esc(x.n)+'</option>'}).join('');
return '<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="tx" style="border:0;padding:0 0 8px">'+lgHtml('m:m:#000')+'<div class="m"><div>'+esc(nm)+'</div><div>'+esc((a.maskedPan||[])[0]||'')+'</div></div><div class="s">'+fm(a.balance,cur)+'</div></div><select data-mono="'+esc(a.id)+'" data-cur="'+cur+'" data-nm="'+esc(nm)+'" aria-label="Куди записувати операції '+esc(nm)+'">'+opts+'</select></div>'}).join('')||'<div class="empty">Карток не знайдено.</div>'})
.catch(function(e){if($('mol'))$('mol').innerHTML='<div class="empty">'+esc(monoErr(e))+'</div>'})})}
function monoMap(sel){var cfg=monoCfg(),id=sel.dataset.mono,v=sel.value;
if(v==='new'){var bl=0;((MONO.info||{}).accounts||[]).forEach(function(a){if(a.id===id)bl=a.balance});var na={id:uid(),n:sel.dataset.nm,cur:sel.dataset.cur,open:bl,lg:'m:m:#000',mono:id};S.acc.push(na);cfg.map[id]=na.id;
sel.querySelector('option[value="new"]').remove();var o=document.createElement('option');o.value=na.id;o.textContent=na.n;o.selected=true;sel.appendChild(o);cfg.last[id]=Date.now()-864e5}
else if(v){cfg.map[id]=+v}else delete cfg.map[id];save();monoMsg('Збережено. Натисни «Синхронізувати зараз».')}
function monoSync(manual){if(MONO.busy||!window.NAT)return;NAT.secret.get('mono').then(function(tk){var cfg=monoCfg(),ids=Object.keys(cfg.map);
if(!tk||!ids.length){if(manual)monoMsg('Обери, куди записувати хоча б одну картку.');return}
MONO.busy=1;var add=0,i=0,now=Math.floor(Date.now()/1000);
(function next(){if(i>=ids.length){MONO.busy=0;cfg.at=Date.now();save();monoMsg(add?'Додано '+add+' '+plural(add,'операцію','операції','операцій')+'. Вони чекають у тижневому огляді.':'Нових операцій немає. Перевірено о '+hm()+'.');render();return}
var id=ids[i++],acc=accOf(cfg.map[id]);if(!acc.id){delete cfg.map[id];return next()}
var from=Math.max(now-31*86400+120,Math.floor((cfg.last[id]||Date.now()-30*864e5)/1000)-2*86400);
monoMsg('Завантажую «'+acc.n+'»…');
NAT.mono.statement(tk,id,from,now).then(function(L){var seen={};S.tx.forEach(function(t){if(t.mid)seen[t.mid]=1});L=Array.isArray(L)?L:[];
L.forEach(function(o){if(!o||!o.id||seen[o.id]||!o.amount)return;var n=String(o.description||'').trim(),t=o.amount<0?'exp':'in',a=Math.abs(o.amount);
var r={id:uid()+(RK++),d:ymd(new Date(o.time*1000)),t:t,a:a,acc:acc.id,c:t==='in'?'Дохід':(guess(n,o.mcc)||other()),n:n,r:snap(acc.cur),rv:0,mid:o.id};if(o.mcc)r.mcc=o.mcc;if(o.comment)r.tags=String(o.comment).slice(0,80);S.tx.push(r);seen[o.id]=1;add++});
if(acc.mono===id&&L.length&&L[0].balance!=null)acc.open=(acc.open||0)+(L[0].balance-bal(acc));
cfg.last[id]=Date.now();if(i<ids.length){save();monoMsg('Чекаю хвилину: monobank дозволяє один запит на хвилину…');setTimeout(next,61000)}else next()})
.catch(function(e){MONO.busy=0;save();monoMsg(monoErr(e));if(manual)render()})})()})}
function monoAuto(){var c=S.mono;if(c&&Object.keys(c.map||{}).length&&Date.now()-(c.at||0)>15*6e4)monoSync(false)}

function secSheet(){var n=S.ntf||{};NAT.bio.available().then(function(bt){var nm=bt==='touchId'?'Touch ID':bt==='opticId'?'Optic ID':'Face ID';
var sw=function(a,on,t,d){return '<div class="tx" style="align-items:center"><div class="m"><div>'+t+'</div><div>'+d+'</div></div><button class="sw'+(on?' on':'')+'" data-a="'+a+'" role="switch" aria-checked="'+(on?'true':'false')+'" aria-label="'+t+'"><i></i></button></div>'};
open('<h3>Захист і нагадування</h3><div class="card">'+(bt!=='none'?sw('ios-bio',S.bio,nm,'Питати при відкритті програми'):'<div class="empty">'+(NAT.native?'Face ID не налаштовано на цьому iPhone. Можна поставити PIN.':'Face ID і нагадування доступні лише в програмі для iPhone. В онлайн-версії захищай вхід PIN-кодом.')+'</div>')+
(NAT.native?sw('ios-rev',n.review,'Огляд тижня','Щопонеділка о 19:00')+sw('ios-day',n.daily,'Вечірнє нагадування','Щодня о 21:00: записати витрати'):'')+'</div><div class="cs" id="sm2"></div><button class="btn s2" data-a="pin">PIN-код</button><button class="btn s2" data-a="x">Закрити</button>')})}
function ntfApply(){NAT.notifications(S.ntf||{}).then(function(r){if(r==='denied'&&$('sm2'))$('sm2').textContent='Сповіщення вимкнено в Параметрах iPhone → Бюджет → Сповіщення.'})}
function bioGo(){NAT.bio.auth('Відкрити бюджет').then(function(){$('lk').classList.remove('on');$('lkp').innerHTML=''}).catch(function(){})}
function lock(){if(!S.pin&&!S.bio)return;if(S.pin)lockPin();else{$('lk').classList.add('on');$('lkp').innerHTML=''}
if(S.bio&&window.NAT){$('lkp').insertAdjacentHTML('afterbegin','<h3>Бюджет заблоковано</h3><button class="btn" data-a="ios-bgo">Відкрити з Face ID</button>'+(S.pin?'<div class="cs" style="margin:14px 0 0">Або PIN:</div>':''));if(S.pin)$('lkp').querySelector('h3:nth-of-type(2)').remove();bioGo()}}

document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b||!window.NAT)return;var a=b.dataset.a;
if(b.closest('.tabs'))NAT.haptic();
if(a==='mono'){MONO.msg='';monoSheet()}
else if(a==='mono-link'){var tk=val('mt').trim().replace(/\s+/g,'');if(tk.length<20){$('mt').focus();monoMsg('Встав токен повністю.');return}
monoMsg('Перевіряю токен…');NAT.mono.info(tk).then(function(j){MONO.info=j;MONO.it=Date.now();return NAT.secret.set('mono',tk)}).then(function(){MONO.msg='';monoSheet()}).catch(function(e){monoMsg(monoErr(e))})}
else if(a==='mono-sync'){monoSync(true)}
else if(a==='mono-off'){if(b.dataset.arm){NAT.secret.del('mono');delete S.mono;MONO.info=null;save();shut();render()}else{b.dataset.arm=1;b.textContent='Натисни ще раз: токен буде видалено з iPhone'}}
else if(a==='ios-sec'){secSheet()}
else if(a==='ios-bio'){if(S.bio){S.bio=0;save();secSheet()}else NAT.bio.auth('Увімкнути вхід за обличчям').then(function(){S.bio=1;save();secSheet()}).catch(function(){if($('sm2'))$('sm2').textContent='Не вдалося підтвердити.'})}
else if(a==='ios-rev'||a==='ios-day'){var n=S.ntf=S.ntf||{},k=a==='ios-rev'?'review':'daily';n[k]=n[k]?0:1;save();secSheet();ntfApply()}
else if(a==='ios-bgo'){bioGo()}});
document.addEventListener('change',function(e){if(e.target.dataset&&e.target.dataset.mono!=null)monoMap(e.target)});
function iosInit(){var PA=0,DAY=iso();
NAT.on('pause',function(){PA=Date.now();save(1)});
NAT.on('resume',function(){if(PA&&Date.now()-PA>60e3&&(S.pin||S.bio))lock();if(iso()!==DAY){DAY=iso();M=DAY.slice(0,7);runRec();render()}save(1);monoAuto();autoPrices()});
NAT.on('link',function(v){if($('lk').classList.contains('on'))return;if(v==='add'){F='exp';addSheet()}else if(v==='review'){reviewSheet()}else if(v==='pf'||v==='home'||v==='plan'){goTab(v);render()}});
if(S.ntf&&(S.ntf.review||S.ntf.daily))ntfApply();
setTimeout(monoAuto,1500);save(1)}
