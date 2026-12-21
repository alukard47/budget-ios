/* ---------- скинути все: з PIN-кодом або словом-підтвердженням ---------- */
var RST={bad:0,until:0};
function resetSheet(){var pin=!!S.pin;open('<h3>Скинути все</h3><div class="card note">Видалиться все: операції, рахунки, категорії, цілі, борги, інвестиції і налаштування. Програма стане як нова.</div>'+
'<button class="btn s2" data-a="data">Спершу зберегти резервну копію</button>'+
(pin?'<label for="rsp">Введи свій PIN-код</label><input id="rsp" type="password" inputmode="numeric" autocomplete="off">':
'<label for="rsp">Щоб підтвердити, напиши слово СКИНУТИ</label><input id="rsp" autocomplete="off" autocapitalize="characters"><div class="mut" style="font-size:13px;margin-top:6px">Порада: встанови PIN-код у «Ще» — тоді скидання буде лише за паролем.</div>')+
(S.mono?'<label class="chk"><input type="checkbox" id="rsm" checked> Також видалити токен monobank з телефону</label>':'')+
'<div class="cs" id="rse" style="color:var(--acc2)"></div><button class="btn" data-a="rsgo">Скинути все</button><button class="btn s2" data-a="x">Скасувати</button>')}
function resetDo(){var mono=$('rsm')&&$('rsm').checked;try{localStorage.setItem('budget-v2-undo',JSON.stringify(S))}catch(e){}
if(mono&&window.NAT&&NAT.secret)NAT.secret.del('mono');S=def();S.cats.forEach(function(c){c.l=0});fix();save();RST.bad=0;
open('<h3>Готово</h3><div class="card note">Усе скинуто. Програма як нова.</div><button class="btn s2" data-a="rsundo">Ой, повернути все назад</button><button class="btn" data-a="x">Почати з нуля</button>');render()}
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a;
if(a==='reset'){resetSheet()}
else if(a==='rsgo'){if(Date.now()<RST.until){$('rse').textContent='Забагато спроб. Зачекай '+Math.ceil((RST.until-Date.now())/1000)+' с.';return}
 var v=val('rsp').trim();if(!v){$('rsp').focus();return}
 var fail=function(){RST.bad++;if(RST.bad>=5){RST.until=Date.now()+60000;RST.bad=0}$('rse').textContent=S.pin?'Невірний PIN-код.':'Напиши саме слово СКИНУТИ.';$('rsp').value='';$('rsp').focus()};
 if(S.pin)sha(v).then(function(h){if(h===S.pin)resetDo();else fail()});else if(v.toUpperCase()==='СКИНУТИ')resetDo();else fail()}
else if(a==='rsundo'){try{var o=JSON.parse(localStorage.getItem('budget-v2-undo'));if(o&&o.acc){S=o;fix();save();localStorage.removeItem('budget-v2-undo')}}catch(err){}shut();render()}});
HQ.reset=['Скинути все','Видаляє всі дані в програмі на цьому телефоні. Захищено PIN-кодом, якщо він встановлений. Відразу після скидання можна повернути все назад.'];
