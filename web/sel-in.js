/* ---------- Вибір кількох операцій і видалення разом ---------- */
var SELM=0,SELS={},SELUNDO=null,SELT=0;
function selN(){return Object.keys(SELS).length}
var _txListSel=txList;txList=function(){var h=_txListSel();if(!SELM)return h;
return h.replace(/<div class="tx" data-a="edit" data-v="([^"]+)"/g,function(m,id){return '<div class="tx sel'+(SELS[id]?' on':'')+'" data-a="selt" data-v="'+id+'" role="checkbox" aria-checked="'+(SELS[id]?'true':'false')+'"'})};
function selBar(){var n=selN();return '<div class="selbar">'+(SELM?'<span>'+(n?'Вибрано: '+n:'Торкнись операцій, щоб вибрати')+'</span><button data-a="selall">Усі</button><button data-a="selx">Готово</button>':'<button data-a="selm">Вибрати кілька</button>')+'</div>'}
function selAct(){var a=$('selact');if(!SELM||!selN()){if(a)a.remove();return}
if(!a){a=document.createElement('div');a.id='selact';document.body.appendChild(a)}
a.innerHTML='<button class="btn" data-a="seldel">Видалити ('+selN()+')</button>'}
function selDeco(){if(tab!=='tx'){SELM=0;SELS={};selAct();return}var sg=document.querySelector('#m .seg');if(sg&&!document.querySelector('#m .selbar'))sg.insertAdjacentHTML('afterend',selBar());selAct()}
var _renderSel=render;render=function(){var r=_renderSel.apply(this,arguments);selDeco();return r};
function selRedraw(){var l=$('lst');if(l)l.innerHTML=txList();var b=document.querySelector('#m .selbar');if(b)b.outerHTML=selBar();selAct()}
function selToast(n){var t=$('seltoast');if(!t){t=document.createElement('div');t.id='seltoast';document.body.appendChild(t)}
t.innerHTML='<span>Видалено: '+n+'</span><button data-a="selundo">Повернути</button>';t.classList.add('on');clearTimeout(SELT);SELT=setTimeout(function(){t.classList.remove('on');SELUNDO=null},7000)}
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,v=b.dataset.v;
if(!/^sel/.test(a))return;e.stopImmediatePropagation();e.preventDefault();
if(a==='selm'){SELM=1;SELS={};selRedraw()}
else if(a==='selx'){SELM=0;SELS={};selRedraw()}
else if(a==='selt'){if(SELS[v])delete SELS[v];else SELS[v]=1;b.classList.toggle('on',!!SELS[v]);b.setAttribute('aria-checked',SELS[v]?'true':'false');var sb=document.querySelector('#m .selbar');if(sb)sb.outerHTML=selBar();selAct()}
else if(a==='selall'){var R=document.querySelectorAll('#lst .tx.sel'),all=Array.prototype.every.call(R,function(x){return SELS[x.dataset.v]});SELS={};if(!all)Array.prototype.forEach.call(R,function(x){SELS[x.dataset.v]=1});selRedraw()}
else if(a==='seldel'){var n=selN();open('<h3>Видалити '+n+' '+plural(n,'операцію','операції','операцій')+'?</h3><div class="mut" style="font-size:14px">Баланс рахунків і статистика перерахуються. Одразу після видалення можна натиснути «Повернути».</div><button class="btn rd" data-a="seldo">Видалити</button><button class="btn s2" data-a="x">Скасувати</button>')}
else if(a==='seldo'){var ids=Object.keys(SELS);S.tx.forEach(function(q){if(SELS[String(q.id)])q.del=1});SELUNDO=ids;SELM=0;SELS={};save();shut();render();selToast(ids.length)}
else if(a==='selundo'){if(SELUNDO){var U={};SELUNDO.forEach(function(i){U[i]=1});S.tx.forEach(function(q){if(U[String(q.id)])delete q.del});SELUNDO=null;save();render()}var t=$('seltoast');if(t)t.classList.remove('on')}
},true);

/* ---------- Кнопка «Назад»: повертає на попередній екран або місяць ---------- */
var HIST=[];
function navSnap(){return {tab:tab,M:M,TF:TF,Q:Q,y:window.scrollY||0}}
function navSame(a,b){return a.tab===b.tab&&a.M===b.M&&a.TF===b.TF&&a.Q===b.Q}
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a;
if(a==='back'){e.stopImmediatePropagation();e.preventDefault();var p=HIST.pop();if(!p)return;shut();var d=TORD.indexOf(p.tab)-TORD.indexOf(tab);
$('m').style.setProperty('--dx',(d>0?24:-24)+'px');ANIM=1;PTAB=p.tab;tab=p.tab;M=p.M;TF=p.TF;Q=p.Q;render();window.scrollTo(0,p.y);if(tab==='pf'&&window.autoPrices)autoPrices();return}
if(!/^(tab|mo|go|gom)$/.test(a))return;var s0=navSnap();
setTimeout(function(){if(!navSame(s0,navSnap())){HIST.push(s0);if(HIST.length>40)HIST.shift();var bk=document.querySelector('#m [data-a="back"]');if(bk)bk.disabled=false}},0)},true);
var _navBk=nav;nav=function(){var h=_navBk();return h.replace('<div class="nav">','<div class="nav"><button class="ib bk" data-a="back" aria-label="Назад"'+(HIST.length?'':' disabled')+'><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 010 11H11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="nmo">').replace(/<\/div>$/,'</div></div>')};
var _renderBk=render;render=function(){var r=_renderBk.apply(this,arguments);var m=$('m');if(m&&!m.querySelector('.nav'))m.insertAdjacentHTML('afterbegin','<div class="nav nb"><button class="ib bk" data-a="back" aria-label="Назад"'+(HIST.length?'':' disabled')+'><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 010 11H11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>');return r};
