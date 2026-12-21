/* ---------- назви кирилицею і латиницею, з помилками: Лідл = LIDL = Lidel ---------- */
var FZCY={'а':'a','б':'b','в':'v','г':'h','ґ':'g','д':'d','е':'e','є':'ie','ж':'zh','з':'z','и':'i','і':'i','ї':'i','й':'i','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'ts','ч':'ch','ш':'sh','щ':'shch','ь':'','ъ':'','ю':'iu','я':'ia','ы':'i','э':'e','ё':'io'};
// Звуковий ключ: однаковий для «Лідл», «LIDL», «lidl»; «Реве» = «REWE», «Глово» = «Glovo»
var FZC={},FZN=0;function fzKey(s){s=String(s||'');if(FZC[s]!=null)return FZC[s];if(++FZN>5000){FZC={};FZN=0}return FZC[s]=fzKey0(s)}
function fzKey0(s){s=s.toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC');
var o='';for(var i=0;i<s.length;i++){var ch=s[i];o+=FZCY[ch]!=null?FZCY[ch]:ch}
return o.replace(/[ʼ'’`]/g,'').replace(/tsch/g,'ch').replace(/sch/g,'sh').replace(/ck/g,'k').replace(/ph/g,'f').replace(/th/g,'t').replace(/qu/g,'kv').replace(/q/g,'k').replace(/w/g,'v').replace(/x/g,'ks').replace(/kh/g,'h')
.replace(/c(?=[eiy])/g,'s').replace(/ch/g,'\u0001').replace(/c/g,'k').replace(/\u0001/g,'ch').replace(/g/g,'h').replace(/[yj]/g,'i').replace(/[^a-z0-9]+/g,' ').replace(/([a-z])\1+/g,'$1').trim()}
// Відстань з перестановкою сусідніх літер (Ldil → Lidl = 1)
function fzDist(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;var d=[],i,j;for(i=0;i<=a.length;i++){d[i]=[i];for(j=1;j<=b.length;j++)d[i][j]=i?0:j}
for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++){var c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[a.length][b.length]}
function fzThr(n){return n<4?0:n<7?1:2}
// Найкращий збіг тексту зі списком назв; повертає назву зі списку
function fzBest(text,list){var w=fzKey(text).split(' ').filter(Boolean),win=[];for(var i=0;i<w.length;i++){var s='';for(var j=i;j<Math.min(w.length,i+3);j++){s+=w[j];win.push(s)}}
var best=null,bs=9,bl=0;list.forEach(function(item){var kk=fzKey(item).replace(/ /g,'');if(!kk)return;
win.forEach(function(x){var sc=9;if(x===kk)sc=0;else if(kk.length>=4&&x.indexOf(kk)===0)sc=.5;else if(kk.length>=4&&x.length>=4&&x[0]===kk[0]&&!(kk.length<=4&&x.length===kk.length&&x.split('').sort().join('')!==kk.split('').sort().join(''))){var t=fzThr(kk.length),d=fzDist(x,kk,t);if(d<=t)sc=d}
if(sc<bs||(sc===bs&&kk.length>bl)){bs=sc;bl=kk.length;best=item}})});return bs<9?best:null}
// Памʼять: та сама назва в будь-якому написанні → твоя попередня категорія
function fzMem(n){var k=fzKey(n);if(!k)return null;var L=live();for(var i=L.length-1;i>=0;i--){var t=L[i];if(t.t==='exp'&&t.c&&hasCat(t.c)&&fzKey(t.n)===k)return t}return null}
var FZSUB={'Паливо':['aral','shell','esso','jet','totalenergies','okko','wog','upg','socar','orlen','omv','mol','agip','avia','tankstelle','заправка','бензин','дизель','пальне'],
'Страховка':['huk','allianz','осаго','каско','автоцивілка','versicherung'],'Ремонт і ТО':['werkstatt','шиномонтаж','автосервіс','техогляд','tüv','dekra'],'Паркування':['parkhaus','parken','парковка','паркінг'],'Мийка':['автомийка','waschanlage','carwash']};
function subGuess(n){n=String(n||'').trim();if(!n)return null;var m=fzMem(n);if(m&&m.sub)return {c:m.c,s:m.sub};
var car=carCat();if(car){for(var j=0;j<SUBKW.length;j++)if(SUBKW[j][0].test(n))return {c:car,s:SUBKW[j][1]};
for(var s in FZSUB)if(fzBest(n,FZSUB[s]))return {c:car,s:s}}return null}
var _guessFz=guess;guess=function(n,m){var r=_guessFz(n,m);if(r)return r;var t=fzMem(n);if(t)return t.c;var b=fzBest(n,Object.keys(KW));return b&&hasCat(KW[b])?KW[b]:''};
// Підказки: спершу точний початок, потім вміст, потім «звучить так само» або з помилкою
function rankSug(mem,pre,q){q=(q||'').trim().toLowerCase();var seen={},o=[];
function add(s){var l=String(s).toLowerCase();if(!s||seen[l]||l===q)return;seen[l]=1;o.push(s)}mem.forEach(add);pre.forEach(add);
if(!q)return o;var qk=fzKey(q).replace(/ /g,''),st=[],inc=[],fz=[];o.forEach(function(s){var l=s.toLowerCase();if(l.indexOf(q)===0)st.push(s);else if(l.indexOf(q)>-1)inc.push(s);
else if(qk){var k=fzKey(s),kk=k.replace(/ /g,'');if(k.split(' ').some(function(w){return w.indexOf(qk)===0})||kk.indexOf(qk)===0)fz.push(s);
else if(qk.length>=3&&kk[0]===qk[0]){var p=kk.slice(0,qk.length),t=fzThr(qk.length+1);if(fzDist(qk,p,t)<=t||fzDist(qk,kk,t)<=t)fz.push(s)}}});return st.concat(inc,fz)}
(function(){var X={'макдак':'Кафе','mcdonalds':'Кафе','бургер кінг':'Кафе','burger king':'Кафе','domino':'Кафе','dominos':'Кафе'};for(var k in X)if(!KW[k])KW[k]=X[k]})();
