/* ---------- Apple Pay → Бюджет: покупки карткою Wise з автоматизації «Команд» iPhone ---------- */
/* Команда після кожної оплати дописує рядок WISEPAY|дата|сума|продавець у файл і копіює файл у буфер.
   Програма читає буфер (або сам файл), додає нові покупки і пропускає вже додані. Нічого не йде в інтернет. */
var WPT=0;
function wpHash(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return 'w'+(h>>>0).toString(36)}
var WPCUR=[[/€|\bEUR\b/i,'EUR'],[/Kč|\bCZK\b|крон/i,'CZK'],[/zł|\bPLN\b/i,'PLN'],[/£|\bGBP\b/i,'GBP'],[/₴|грн|\bUAH\b/i,'UAH'],[/\bCHF\b/i,'CHF'],[/\bHUF\b|\bFt\b/,'HUF'],[/\$|\bUSD\b/i,'USD']];
function wpCur(s){for(var i=0;i<WPCUR.length;i++)if(WPCUR[i][0].test(s))return WPCUR[i][1];return ''}
function wpDate(s){s=String(s||'').trim();var m=s.match(/(\d{4})-(\d{2})-(\d{2})/),d='';
if(m)d=m[1]+'-'+m[2]+'-'+m[3];else if((m=s.match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})/)))d=(m[3].length===2?'20'+m[3]:m[3])+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);
else{var x=new Date(s.replace(/\s(at|о|в)\s/,' '));d=isNaN(x)?'':ymd(x)}
var n=iso();return !d||d>n?n:d}
function wpParse(txt){var L=[],seen={};String(txt||'').split(/\r?\n/).forEach(function(line){line=line.trim();var i=line.indexOf('WISEPAY|');if(i<0)return;line=line.slice(i);
var p=line.split('|'),k=wpHash(line);if(seen[k])return;seen[k]=1;var am=p[2]||'',v=Math.abs(parseNum(am));if(!isFinite(v)||!v){L.push({bad:1});return}
L.push({k:k,d:wpDate(p[1]),v:Math.round(v*100),cur:wpCur(am),n:String(p[3]||'').replace(/\s+/g,' ').trim().slice(0,120)||'Покупка Apple Pay',raw:am.trim()})});return L}
function wpAccs(){return S.acc.slice()}
function wpAcc(cur){var A=wpAccs(),f=function(fn){return A.filter(fn)[0]};
if(S.wpa){var s=f(function(a){return a.id===S.wpa});if(s&&(!cur||s.cur===cur||!f(function(a){return /wise/i.test(a.n)&&a.cur===cur})))return s}
return (cur&&f(function(a){return /wise/i.test(a.n)&&a.cur===cur}))||f(function(a){return /wise/i.test(a.n)})||(cur&&f(function(a){return a.cur===cur}))||A[0]||S.acc[0]}
function wpDays(a,b){return Math.abs(Date.parse(a)-Date.parse(b))/864e5}
// Пошук покупки Apple Pay, яку потім принесла виписка Wise (CSV): та сама сума (±3% для іншої валюти) у межах 3 днів
function wpMatch(list,acc,d,a){var best=null,bd=9;list.forEach(function(o){if(!o.ap||o.acc!==acc||o.t!=='exp'||o.xid)return;var dd=wpDays(o.d,d);if(dd>3)return;
if(!(o.a===a||(o.oc&&Math.abs(o.a-a)<=Math.max(5,a*.03))))return;if(dd<bd){bd=dd;best=o}});return best}
function wpAdd(txt){var L=wpParse(txt),k={add:0,dup:0,bad:0,nr:0,all:0},all=live();
L.forEach(function(x){if(x.bad){k.bad++;return}k.all++;
S.wpk=S.wpk||{};if(S.wpk[x.k]||S.tx.some(function(t){return t.wp===x.k})){k.dup++;return}
var cur=x.cur||'',ac=wpAcc(cur),a=x.v;
if(cur&&cur!==ac.cur){var rf=cur==='EUR'?1:S.rates[cur],rt=ac.cur==='EUR'?1:S.rates[ac.cur];if(!rf||!rt){k.nr++;return}a=Math.round(x.v/rf*rt)}
// уже є з виписки (імпорт був раніше) — не дублюємо
if(all.some(function(o){return o.acc===ac.id&&o.t==='exp'&&!o.ap&&wpDays(o.d,x.d)<=3&&(o.a===a||(cur&&cur!==ac.cur&&Math.abs(o.a-a)<=Math.max(5,a*.03)))&&(o.xid||o.mid)})){
S.wpk[x.k]=x.d;k.dup++;return}
var r={id:uid()+(RK++),d:x.d,t:'exp',a:a,acc:ac.id,c:guess(x.n)||other(),n:x.n,r:snap(ac.cur),rv:0,wp:x.k,ap:1};
if(cur&&cur!==ac.cur){r.oc=cur;r.oa=x.raw}
if(window.subGuess||typeof subGuess==='function'){var sg=subGuess(x.n);if(sg&&sg.c===r.c)r.sub=sg.s}
S.tx.push(r);k.add++});
if(S.wpk){var ks=Object.keys(S.wpk);if(ks.length>1500)ks.sort(function(p,q){return S.wpk[p]<S.wpk[q]?-1:1}).slice(0,ks.length-1500).forEach(function(q){delete S.wpk[q]})}
if(k.add){S.wpOn=1;S.wpLast=Date.now()}if(k.add||k.dup)save();return k}
function wpMsg(k){if(!k.all&&!k.bad)return 'У буфері немає покупок Apple Pay. Перевір, що команда налаштована.';
return k.add?'Додано '+k.add+' '+plural(k.add,'покупку','покупки','покупок')+(k.nr?', без курсу валюти: '+k.nr:''):(k.nr?'Немає курсу валюти для '+k.nr+' покупок. Онови курси в налаштуваннях.':'Нових покупок немає')}
function wpToast(msg,rv){var t=$('seltoast');if(!t){t=document.createElement('div');t.id='seltoast';document.body.appendChild(t)}
t.innerHTML='<span>'+esc(msg)+'</span>'+(rv?'<button data-a="review">Переглянути</button>':'');t.classList.add('on');clearTimeout(WPT);WPT=setTimeout(function(){t.classList.remove('on')},6000)}
function wpDone(k){var m=wpMsg(k);render();if($('sh').classList.contains('on')&&$('wpst'))$('wpst').textContent=m;wpToast(m,k.add>0)}
function wpPull(){if(!navigator.clipboard||!navigator.clipboard.readText){wpFile();return}
navigator.clipboard.readText().then(function(t){wpDone(wpAdd(t))}).catch(function(){wpToast('Не вдалося прочитати буфер. Вибери файл budget-wise.txt.');wpFile()})}
function wpFile(){var f=$('wpf');if(!f){f=document.createElement('input');f.type='file';f.id='wpf';f.accept='.txt,text/plain';f.multiple=true;f.style.display='none';document.body.appendChild(f)}f.value='';f.click()}
document.addEventListener('change',function(e){if(e.target.id!=='wpf')return;var F=Array.prototype.slice.call(e.target.files||[]);if(!F.length)return;
Promise.all(F.map(function(f){return f.text?f.text():new Promise(function(ok){var r=new FileReader();r.onload=function(){ok(r.result)};r.readAsText(f)})})).then(function(T){wpDone(wpAdd(T.join('\n')))})});
function wpSheet(){var A=wpAccs(),cur=wpAcc('');
open('<h3>Покупки Apple Pay</h3><div class="card note">Кожна оплата карткою Wise через Apple Pay сама записується командою iPhone. Тут ти забираєш нові покупки одним дотиком — категорія підставиться сама, дублі пропускаються. Дані нікуди не надсилаються.</div>'+
'<button class="btn" data-a="wpp">Забрати покупки</button><button class="btn s2" data-a="wpfile">Вибрати файл budget-wise.txt</button><div class="cs" id="wpst">'+(S.wpLast?'Востаннє забрано: '+new Date(S.wpLast).toLocaleString('uk-UA',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'')+'</div>'+
'<label for="wpa">Рахунок Wise</label><select id="wpa">'+A.map(function(a){return '<option value="'+a.id+'"'+(a.id===cur.id?' selected':'')+'>'+esc(a.n)+' ('+a.cur+')</option>'}).join('')+'</select>'+
'<label class="chk"><input type="checkbox" id="wpon"'+(S.wpOn?' checked':'')+'> Кнопка «Забрати покупки» на головній</label>'+
'<h2 style="margin-top:24px">Як налаштувати (один раз)</h2><div class="card note" style="font-size:14px;line-height:1.55"><ol style="margin:0;padding-left:20px">'+
'<li>Відкрий програму <b>Команди</b> → <b>Автоматизація</b> → <b>+</b> → <b>Транзакція</b> (Transaction).</li>'+
'<li>Вибери картку <b>Wise</b>, увімкни <b>Запускати одразу</b> → <b>Далі</b> → <b>Нова пуста автоматизація</b>.</li>'+
'<li>Додай дію <b>Текст</b> і склади рядок:<br><b>WISEPAY|</b>Поточна дата<b>|</b>Сума<b>|</b>Продавець<br>«Поточна дата», «Сума» і «Продавець» — це змінні: тапни над клавіатурою. У даті вибери формат <b>ISO 8601</b>.</li>'+
'<li>Додай дію <b>Додати до текстового файлу</b> (Append to Text File): файл <b>budget-wise.txt</b>, увімкни <b>Новий рядок</b>.</li>'+
'<li>Додай дію <b>Отримати файл</b> (Get File) з тим самим файлом, а потім <b>Скопіювати в буфер</b>.</li>'+
'<li>Готово. Після оплати відкрий «Бюджет» і натисни <b>Забрати покупки</b> → <b>Вставити</b>.</li></ol></div>'+
'<p class="mut" style="font-size:13px">Нові покупки потрапляють в «Огляд операцій». Коли пізніше імпортуєш виписку Wise, ці покупки впізнаються і не задвояться. Перекази й поповнення команда не бачить — їх приносить виписка.</p>'+
'<button class="btn s2" data-a="x">Закрити</button>')}
document.addEventListener('change',function(e){var id=e.target.id;if(id==='wpa'){S.wpa=+e.target.value;save()}else if(id==='wpon'){S.wpOn=e.target.checked?1:0;save();render()}});
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a;if(!/^wp/.test(a))return;e.stopImmediatePropagation();e.preventDefault();
if(a==='wps')wpSheet();else if(a==='wpp')wpPull();else if(a==='wpfile')wpFile()},true);
var _renderWp=render;render=function(){var r=_renderWp.apply(this,arguments);
var cs=document.querySelector('#m button[data-a="csvi"]');if(cs&&!document.querySelector('#m button[data-a="wps"]'))cs.insertAdjacentHTML('afterend','<button class="btn s2" data-a="wps">Покупки Apple Pay (Wise) — автоматично</button>');
var hr=document.querySelector('#m .hero');if(tab==='home'&&S.wpOn&&hr&&!document.querySelector('#m .ban[data-a="wpp"]'))hr.insertAdjacentHTML('beforebegin','<button class="ban card" data-a="wpp" style="margin:0 0 12px"><span class="dot" style="background:var(--in)"></span><div><b>Забрати покупки Apple Pay</b><span>Нові оплати карткою Wise'+(S.wpLast?' · востаннє '+new Date(S.wpLast).toLocaleDateString('uk-UA',{day:'numeric',month:'short'}):'')+'</span></div></button>');
return r};
HQ.wpay=['Покупки Apple Pay','Команда iPhone записує кожну оплату карткою Wise. Натисни «Забрати покупки», і вони з’являться тут з категоріями.'];
