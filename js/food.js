import { S, ymd, addDays } from './store.js';
import * as E from './engine.js';
import { FOODS, FOOD, CATS, RECIPES, calc, recipeTotals } from './foods.js';
import { act, bus, icon, sheet, closeSheet, toast, awardToast, stepper, valOf, readNum, esc, f0, f1, dLong, commit, $ } from './ui.js';
import { ring } from './charts.js';
import { macro } from './today.js';

export const MEALS = ['Завтрак', 'Обед', 'Ужин', 'Перекусы'];
let day = ymd(), auto = true; // auto – экран сам переходит на новый день после полуночи
let ctx = { meal: 0, q: '', cat: -1 };
const mealNow = () => { const h = new Date().getHours(); return h < 11 ? 0 : h < 16 ? 1 : h < 18 ? 3 : h < 22 ? 2 : 3; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const find = id => FOOD[id] || S.customFoods.find(f => f.id === id);
const curDay = () => (auto ? (day = ymd()) : day);

export function resetFoodDay() { auto = true; }
export function food() {
  curDay();
  const n = E.nutrition(S), t = E.dayTotals(S, day), list = S.food[day] || [], left = n.kcal - t.k, isT = day === ymd(), glasses = Math.round(n.water / .25), wat = S.water[day] || 0;
  const rec = RECIPES.map(r => ({ r, t: recipeTotals(r) }));
  const fit = [...rec].sort((a, b) => Math.abs(a.t.k - left) - Math.abs(b.t.k - left))[0];
  return {
    html: `<div class="row sb"><h1 class="page-t">Питание</h1></div>
    <div class="row sb mt12"><button class="ib" data-a="foodDay" data-d="-1" aria-label="Предыдущий день">${icon('left')}</button><b>${isT ? 'Сегодня' : day === addDays(ymd(), -1) ? 'Вчера' : dLong(day)}</b><button class="ib" data-a="foodDay" data-d="1" aria-label="Следующий день" ${isT ? 'disabled style="opacity:.3"' : ''}>${icon('right')}</button></div>
    <section class="panel mt12"><div class="row" style="gap:20px">${ring(t.k, n.kcal, { size: 148, w: 13, inner: `<b class="num" style="font-size:42px">${f0(t.k)}</b><span class="mut xs">из ${f0(n.kcal)} ккал</span>` })}<div class="grow col" style="gap:14px">${macro('Белок', t.p, n.protein, '--prot')}${macro('Углеводы', t.c, n.carbs, '--carb')}${macro('Жиры', t.f, n.fat, '--fat')}</div></div>
      <button class="btn primary mt20" data-a="foodAdd">${icon('plus')}Добавить еду</button></section>
    ${isT && left > 250 && t.k > 0 ? `<div class="coach">${icon('bowl')}<div class="grow"><b>Осталось ${f0(left)} ккал</b><span class="sm mut">Хорошо подойдёт «${fit.r.n}»: ${f0(fit.t.k)} ккал и ${f0(fit.t.p)} г белка.</span><br><button class="btn ghost fit" data-a="recipe" data-id="${fit.r.id}">Открыть рецепт</button></div></div>` : ''}
    <section>${list.length ? MEALS.map((m, i) => { const l = list.filter(f => f.meal === i); return l.length ? `<div class="meal"><h3>${m}</h3><span class="mut sm">${f0(l.reduce((a, f) => a + f.k, 0))} ккал</span></div><div class="list">${l.map(f => `<button data-a="foodEdit" data-id="${f.id}"><span class="grow">${esc(f.n)}<br><span class="mut sm">${f.g ? `${f0(f.g)} г, ` : ''}белок ${f0(f.p)} г</span></span><b class="num" style="font-size:22px">${f0(f.k)}</b></button>`).join('')}</div>` : ''; }).join('')
      : `<div class="empty"><b>Дневник пуст</b>${(S.food[addDays(day, -1)] || []).length ? '' : 'Добавь первое блюдо: хватит и примерной порции'}</div>`}
      ${(S.food[addDays(day, -1)] || []).length && !list.length ? `<button class="btn ghost" data-a="foodCopy">${icon('copy')}Повторить предыдущий день</button>` : ''}</section>
    <section class="sec"><div class="row sb"><h2 class="sec-t">Вода</h2><span class="mut sm">${f1(wat * .25, 2)} из ${f1(n.water, 2)} л</span></div><div class="water">${Array.from({ length: glasses }, (_, i) => `<button class="${i < wat ? 'on' : ''}" data-a="water" data-v="${i + 1}" aria-label="${i + 1}-й стакан" aria-pressed="${i < wat}"></button>`).join('')}</div></section>
    <section class="sec"><h2 class="sec-t">Рецепты на массу</h2><div class="scroll">${rec.map(({ r, t }) => `<button class="rec" data-a="recipe" data-id="${r.id}"><span class="mut xs">${r.tag}</span><b>${r.n}</b><span><span class="num">${f0(t.k)}</span> <span class="mut sm">ккал</span></span><span class="mut sm">${f0(t.p)} г белка, ${r.time} мин</span></button>`).join('')}</div></section>
    <section class="sec"><h2 class="sec-t">Откуда норма</h2><p class="mut sm">Для удержания веса тебе нужно около ${f0(n.keep)} ккал. Сверху ${f0(n.kcal - n.keep)} ккал на рост. Это стартовая оценка: через две недели взвешиваний приложение сравнит темп с целью и предложит поправку.</p></section>`,
  };
}
act.foodDay = b => { const d = addDays(day, +b.dataset.d); if (d > ymd()) return; day = d; auto = d === ymd(); bus.render(); };
act.water = b => { const v = +b.dataset.v; curDay(); S.water[day] = S.water[day] === v ? v - 1 : v; if (S.settings.vibro) navigator.vibrate?.(8); commit(); };
act.foodCopy = () => { S.food[day] = (S.food[addDays(day, -1)] || []).map(f => ({ ...f, id: uid() })); changed('Скопировано'); };

function changed(msg) {
  E.noteKcal(S, day);
  const aw = E.checkAwards(S);
  commit();
  if (msg) toast(msg, 'bowl');
  awardToast(aw);
}
function add(n, m, g, id, meal = ctx.meal) {
  curDay();
  (S.food[day] ??= []).push({ id: uid(), n, g, k: Math.round(m.k), p: E.round1(m.p), f: E.round1(m.f), c: E.round1(m.c), meal });
  if (id) S.recent = [id, ...S.recent.filter(x => x !== id)].slice(0, 12);
}

const rows = () => {
  const q = ctx.q.trim().toLowerCase().replace(/ё/g, 'е'), all = [...S.customFoods, ...FOODS];
  let l;
  if (q) l = all.filter(f => f.n.toLowerCase().replace(/ё/g, 'е').includes(q));
  else if (ctx.cat >= 0) l = FOODS.filter(f => f.cat === ctx.cat);
  else { const r = S.recent.map(find).filter(Boolean); l = r.length ? [...r, ...S.customFoods.filter(f => !r.includes(f))] : ['egg', 'oatmilk', 'chicken', 'rice', 'plov', 'tvorog5', 'banana', 'milk', 'bread'].map(find); }
  return l.length ? l.map(f => `<button data-a="foodPick" data-id="${f.id}"><span class="grow">${esc(f.n)}<br><span class="mut sm">${f0(f.k)} ккал, белок ${f1(f.p)} г на 100 г</span></span>${icon('plus', 'mut')}</button>`).join('') : `<div class="empty" style="display:block"><b>Не нашлось</b>Создай свой продукт кнопкой ниже</div>`;
};
function listSheet(keep) {
  sheet(`<h2 class="sh-t">Добавить еду</h2><div class="scroll" style="margin:0 -20px;padding:2px 20px">${MEALS.map((m, i) => `<button class="chip" data-a="foodMeal" data-v="${i}" aria-pressed="${i === ctx.meal}">${m}</button>`).join('')}</div>
    <input class="mt12" id="fq" type="search" placeholder="Найти продукт или блюдо" value="${esc(ctx.q)}" autocomplete="off" enterkeyhint="search" aria-label="Поиск еды">
    <div class="scroll mt12" style="margin:12px -20px 0;padding:2px 20px"><button class="chip" data-a="foodCat" data-v="-1" aria-pressed="${ctx.cat < 0}">${S.recent.length ? 'Недавние' : 'Частые'}</button>${CATS.map((c, i) => `<button class="chip" data-a="foodCat" data-v="${i}" aria-pressed="${ctx.cat === i}">${c}</button>`).join('')}</div>
    <div class="list mt8" id="fl" style="min-height:44dvh">${rows()}</div>
    <div class="g2 mt12"><button class="btn ghost sm" data-a="foodQuick">Только калории</button><button class="btn ghost sm" data-a="foodNew">Свой продукт</button></div>`, {
    keep, after: r => { $('#fq', r).oninput = e => { ctx.q = e.target.value; $('#fl', r).innerHTML = rows(); }; },
  });
}
act.foodAdd = () => { ctx = { meal: mealNow(), q: '', cat: -1 }; if (bus.tab !== 'food') resetFoodDay(); listSheet(); };
act.foodMeal = b => { ctx.meal = +b.dataset.v; listSheet(true); };
act.foodCat = b => { ctx.cat = +b.dataset.v; ctx.q = ''; listSheet(true); };

const preview = (f, g) => { const m = calc(f, g); return `<b class="num" style="font-size:58px">${f0(m.k)}</b> <span class="mut">ккал</span><p class="mut sm mt8">белок ${f0(m.p)} г, жиры ${f0(m.f)} г, углеводы ${f0(m.c)} г</p>`; };
act.foodPick = b => {
  const f = find(b.dataset.id), p = f.g || 100;
  sheet(`<h2 class="sh-t">${esc(f.n)}</h2><div class="center mt12" id="pv">${preview(f, p)}</div>
    <div class="row wrapx gap8 mt20" style="justify-content:center">${[.5, 1, 1.5, 2].map(k => `<button class="chip" data-a="foodG" data-v="${Math.round(p * k)}">${k === 1 ? `1 ${f.portion || 'порция'}`.replace(/^1 (?=\d)/, '') : `× ${f1(k)}`}</button>`).join('')}</div>
    <div class="mt20">${stepper('fg', 'граммы', p, 10, { min: 1, max: 3000 })}</div><button class="btn primary mt20" data-a="foodPut" data-id="${f.id}">Добавить: ${MEALS[ctx.meal].toLowerCase()}</button>
    ${FOOD[f.id] ? '' : `<button class="btn ghost mt8" data-a="foodForget" data-id="${f.id}">${icon('trash')}Удалить продукт из базы</button>`}<button class="btn ghost mt8" data-a="foodBack">Назад к списку</button>`,
  { after: r => { $('#fg', r).oninput = () => { $('#pv', r).innerHTML = preview(f, valOf('fg')); }; } });
};
act.foodBack = () => listSheet();
act.foodG = b => { const e = $('#fg'); e.value = b.dataset.v; e.dispatchEvent(new Event('input')); };
act.foodPut = b => { const f = find(b.dataset.id), g = valOf('fg', 100); add(f.n, calc(f, g), g, f.id); closeSheet(); changed(`${f.n}: +${f0(calc(f, g).k)} ккал`); };
act.foodForget = b => { S.customFoods = S.customFoods.filter(f => f.id !== b.dataset.id); S.recent = S.recent.filter(x => x !== b.dataset.id); commit(); listSheet(); };

act.foodQuick = () => sheet(`<h2 class="sh-t">Только калории</h2><p class="mut sm">Поел в кафе или лень считать: запиши на глаз</p><label class="f mt20">Что это было<input id="qn" placeholder="Обед в кафе" maxlength="40"></label><div class="g2 mt12"><label class="f">Калории<input id="qk" inputmode="numeric" placeholder="600"></label><label class="f">Белок, г<input id="qp" inputmode="numeric" placeholder="30"></label></div><button class="btn primary mt20" data-a="foodQuickPut">Добавить</button><button class="btn ghost mt8" data-a="foodBack">Назад к списку</button>`);
act.foodQuickPut = () => { const k = readNum($('#qk').value), p = readNum($('#qp').value) || 0; if (!k || k < 1 || k > 6000) return toast('Впиши калории числом', 'alert'); add($('#qn').value.trim() || 'Еда на глаз', { k, p, f: 0, c: 0 }, 0); closeSheet(); changed(`+${f0(k)} ккал`); };
act.foodNew = () => sheet(`<h2 class="sh-t">Свой продукт</h2><p class="mut sm">Цифры с упаковки, на 100 г</p><label class="f mt20">Название<input id="nn" maxlength="40" value="${esc(ctx.q)}"></label><div class="g2 mt12"><label class="f">Калории<input id="nk" inputmode="decimal"></label><label class="f">Белок, г<input id="np" inputmode="decimal"></label><label class="f">Жиры, г<input id="nf" inputmode="decimal"></label><label class="f">Углеводы, г<input id="nc" inputmode="decimal"></label></div><label class="f mt12">Обычная порция, г<input id="ng" inputmode="numeric" placeholder="100"></label><button class="btn primary mt20" data-a="foodNewPut">Сохранить</button><button class="btn ghost mt8" data-a="foodBack">Назад к списку</button>`);
act.foodNewPut = () => {
  const v = id => Math.max(0, readNum($('#' + id).value) || 0), n = $('#nn').value.trim(), k = v('nk');
  if (!n) return toast('Впиши название', 'alert');
  if (!k || k > 900) return toast('Калории на 100 г: от 1 до 900', 'alert');
  const f = { id: 'my_' + uid(), n, k, p: v('np'), f: v('nf'), c: v('nc'), g: v('ng') || 100, meal: 0 };
  S.customFoods.unshift(f); commit(); act.foodPick({ dataset: { id: f.id } });
};
act.foodEdit = b => {
  const f = S.food[day].find(x => x.id === b.dataset.id);
  sheet(`<h2 class="sh-t">${esc(f.n)}</h2><p class="mut">${f0(f.k)} ккал, белок ${f1(f.p)} г, жиры ${f1(f.f)} г, углеводы ${f1(f.c)} г</p>${f.g ? `<div class="mt20">${stepper('eg', 'граммы', f.g, 10, { min: 1, max: 3000 })}</div>` : ''}
  <div class="row wrapx gap8 mt20">${MEALS.map((m, i) => `<button class="chip" data-a="foodMove" data-id="${f.id}" data-v="${i}" aria-pressed="${f.meal === i}">${m}</button>`).join('')}</div>
  ${f.g ? `<button class="btn primary mt20" data-a="foodResize" data-id="${f.id}">Сохранить</button>` : ''}<button class="btn ghost mt8" data-a="foodDel" data-id="${f.id}">${icon('trash')}Удалить</button>`);
};
act.foodMove = b => { S.food[day].find(x => x.id === b.dataset.id).meal = +b.dataset.v; closeSheet(); commit(); };
act.foodResize = b => { const f = S.food[day].find(x => x.id === b.dataset.id), g = valOf('eg', f.g), k = g / f.g; Object.assign(f, { g, k: Math.round(f.k * k), p: E.round1(f.p * k), f: E.round1(f.f * k), c: E.round1(f.c * k) }); closeSheet(); changed('Порция изменена'); };
act.foodDel = b => {
  const l = S.food[day], i = l.findIndex(x => x.id === b.dataset.id), [f] = l.splice(i, 1);
  closeSheet(); changed();
  toast(`Удалено: ${f.n}`, 'trash', () => { l.splice(i, 0, f); changed(); });
};
act.recipe = b => {
  const r = RECIPES.find(x => x.id === b.dataset.id), t = recipeTotals(r);
  ctx.meal = mealNow();
  sheet(`<p class="mut sm mt8">${r.tag}, ${r.time} мин</p><h2 class="sh-t">${r.n}</h2><div class="row" style="gap:22px;align-items:flex-end"><span><b class="num" style="font-size:58px;color:var(--am)">${f0(t.k)}</b> ккал</span><span class="mut sm" style="padding-bottom:6px">белок ${f0(t.p)} г<br>жиры ${f0(t.f)}, углеводы ${f0(t.c)} г</span></div>
    <div class="list mt12">${r.items.map(([id, g]) => `<div style="min-height:46px"><span class="grow">${FOOD[id].n}</span><span class="mut">${g} г</span></div>`).join('')}</div><ol class="cues mt8">${r.how.map(h => `<li>${h}</li>`).join('')}</ol>
    <button class="btn primary mt12" data-a="recipePut" data-id="${r.id}">${icon('plus')}Записать в дневник</button>`);
};
act.recipePut = b => { const r = RECIPES.find(x => x.id === b.dataset.id), t = recipeTotals(r); if (bus.tab !== 'food') resetFoodDay(); add(r.n, t, r.items.reduce((a, i) => a + i[1], 0)); closeSheet(); changed(`${r.n}: +${f0(t.k)} ккал`); };
