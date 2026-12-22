import { S, ymd, save } from './store.js';
import * as E from './engine.js';
import { act, bus, icon, seg, stepper, valOf, toast, confetti, chime, unlockAudio, f0, f1, dLong, $, embers, awardToast } from './ui.js';
import { barbell } from './charts.js';
import { figure, mountFigures } from './figure.js';
import { ACT, DAYS } from './settings.js';

let step = 0, push = 1;
const old = () => S.legacy.total > 0;
const opt = (a, v, on, ic, t, sub) => `<button class="opt" data-a="${a}" data-v="${v}" aria-pressed="${on}">${icon(ic)}<span class="grow"><b>${t}</b><span class="mut sm">${sub}</span></span></button>`;
const fcText = () => { const f = E.forecast(S); return `Примерно к ${dLong(f.date)} ${f.date.slice(0, 4)}. Это по ${Math.round(E.PACE.plan * 1000)} граммов в неделю: быстрее пойдёт в основном жир.`; };

const STEPS = [
  () => `<div class="body" style="text-align:center"><div class="hero" style="margin:0 -20px"><canvas></canvas>${barbell(12, 12)}</div><h1>Собери<br>свою форму</h1><p class="mut">${old() ? `Приложение полностью обновилось. История тренировок, вес и награды на месте. Пара вопросов, и начнём.` : 'Тренировки, питание и вес в одном плане. Каждый набранный килограмм станет блином на твоей штанге.'}</p></div>`,
  () => `<div class="body"><h1>О тебе</h1><p class="mut">Нужно, чтобы посчитать калории</p>${seg('obSex', S.profile.sex, [['m', 'Мужчина'], ['f', 'Женщина']])}<div class="g2">${stepper('oW', 'вес сейчас, кг', S.profile.startW, .5, { min: 30, max: 250 })}${stepper('oH', 'рост, см', S.profile.height, 1, { min: 130, max: 220 })}</div>${stepper('oA', 'возраст', S.profile.age, 1, { min: 12, max: 90 })}</div>`,
  () => `<div class="body"><h1>Цель</h1><div class="center"><span class="num" id="oG" style="font-size:112px">+${S.profile.goal}</span> <span class="mut">кг</span><div id="oB">${barbell(S.profile.goal, S.profile.goal, { still: 1 })}</div><input type="range" id="oR" min="3" max="20" value="${S.profile.goal}" aria-label="Сколько килограммов набрать"><p class="mut mt12" id="oF">${fcText()}</p></div></div>`,
  () => `<div class="body"><h1>Инвентарь</h1>${opt('obPlace', 'home', S.profile.place === 'home', 'home', 'Дома', 'Гантель, рюкзак с весом и своё тело')}${opt('obPlace', 'gym', S.profile.place === 'gym', 'dumbbell', 'В зале', 'Штанга и тренажёры, переключишь когда угодно')}
    ${S.profile.place === 'home' ? `${stepper('oDb', 'гантель, кг (не знаешь – взвесься с ней и без неё)', S.profile.db, 1, { min: 1, max: 60 })}${opt('obBar', '', S.profile.bar, 'pull', 'Есть турник и брусья', 'Можно на площадке рядом')}<div><p class="mut sm" style="margin-bottom:8px">Сколько отжиманий сделаешь подряд?</p>${seg('obPush', String(push), [['0', 'До 8'], ['1', '8–20'], ['2', 'Больше 20']])}</div>` : ''}</div>`,
  () => `<div class="body"><h1>Ритм</h1><p class="mut">Три дня в неделю с отдыхом между ними: мышцы растут, пока ты отдыхаешь</p><div class="days">${DAYS.map(([v, t]) => `<button data-a="obDay" data-v="${v}" aria-pressed="${S.profile.days.includes(v)}">${t}</button>`).join('')}</div><p class="mut sm">Жизнь вне тренировок</p>${ACT.map(([v, t], i) => opt('obAct', v, S.profile.activity === v, ['moon', 'bolt', 'dumbbell'][i], t, ['Меньше 7 тысяч шагов в день', '7–12 тысяч шагов', 'Стройка, склад, курьер'][i])).join('')}</div>`,
  () => { const n = E.nutrition(S), d = E.dayPlan(S, 0); return `<div class="body"><h1>План готов</h1><div class="g2"><div class="st"><b class="num">${f0(n.kcal)}</b><span>ккал в день</span></div><div class="st"><b class="num">${n.protein} г</b><span>белка в день</span></div><div class="st"><b class="num">${S.profile.days.length}</b><span>тренировки в неделю</span></div><div class="st"><b class="num">${f1(S.profile.startW + S.profile.goal)} кг</b><span>твоя цель</span></div></div><div class="exhead" style="margin:0 -20px">${figure('goblet')}</div><p class="mut">Первая тренировка: «${d.t}». Если есть болезни сердца, суставов или спины, сначала посоветуйся с врачом.</p></div>`; },
];

export function onboarding() {
  return {
    html: `<div class="ob"><div class="row">${step ? `<button class="ib" data-a="obBack" aria-label="Назад">${icon('left')}</button>` : ''}<div class="dots grow">${STEPS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div></div>${STEPS[step]()}<button class="btn primary" data-a="obNext">${step === 0 ? 'Поехали' : step === STEPS.length - 1 ? 'Начать путь' : 'Дальше'}</button></div>`,
    after: r => {
      embers($('canvas', r)); mountFigures(r);
      const g = $('#oR', r);
      if (g) g.oninput = () => { S.profile.goal = +g.value; $('#oG').textContent = '+' + g.value; $('#oB').innerHTML = barbell(+g.value, +g.value, { still: 1 }); $('#oF').textContent = fcText(); if (S.settings.vibro) navigator.vibrate?.(8); };
    },
  };
}
const keep = () => { const p = S.profile; if ($('#oW')) Object.assign(p, { startW: valOf('oW', p.startW), height: valOf('oH', p.height), age: Math.round(valOf('oA', p.age)) }); if ($('#oDb')) p.db = valOf('oDb', p.db); };
// Цель отсчитывается от веса, введённого сейчас; старые взвешивания остаются на графике
act.obNext = () => {
  unlockAudio(); keep();
  if (step === 1) { const t = ymd(), w = S.weights.find(x => x.date === t); if (w) w.kg = S.profile.startW; else S.weights.push({ date: t, kg: S.profile.startW }); S.weights.sort((a, b) => (a.date < b.date ? -1 : 1)); S.profile.created = t; }
  if (step < STEPS.length - 1) { step++; save(); return bus.render(true); }
  if (push === 0) Object.assign(S.variants, { push_classic: 'push_knee', push_pause: 'push_knee', pike: 'press_db' });
  if (push === 2) Object.assign(S.variants, { push_classic: 'push_feet' });
  S.profile.onboarded = true; S.profile.created = ymd(); step = 0;
  const aw = E.checkAwards(S); save(); bus.go('today'); confetti(140); chime('win'); awardToast(aw);
};
act.obBack = () => { keep(); step--; bus.render(true); };
act.obSex = b => { keep(); S.profile.sex = b.dataset.v; bus.render(); };
act.obPlace = b => { keep(); S.profile.place = b.dataset.v; bus.render(); };
act.obBar = () => { keep(); S.profile.bar = !S.profile.bar; bus.render(); };
act.obPush = b => { keep(); push = +b.dataset.v; bus.render(); };
act.obAct = b => { S.profile.activity = +b.dataset.v; bus.render(); };
act.obDay = b => { const v = +b.dataset.v, d = S.profile.days; if (d.includes(v)) { if (d.length === 1) return toast('Нужен хотя бы один день', 'alert'); d.splice(d.indexOf(v), 1); } else d.push(v); bus.render(); };
