import { S, ymd, addDays, diffDays, weekStart, parse } from './store.js';
import { EX } from './exercises.js';
import * as E from './engine.js';
import { act, bus, icon, sheet, closeSheet, toast, awardToast, stepper, valOf, f1, f0, signed, dLong, dWeek, plural, embers, commit, $ } from './ui.js';
import { barbell, ring } from './charts.js';
import { figure } from './figure.js';

const TIPS = [
  ['moon', 'Сон растит мышцы', 'Меньше 7 часов сна – и половина тренировки впустую. Ложись сегодня на полчаса раньше.'],
  ['bowl', 'Не лезет еда? Пей её', 'Домашний гейнер из молока, банана и овсянки – почти тысяча калорий за три минуты.'],
  ['dumbbell', 'Оставляй 1–2 повтора в запасе', 'Полный отказ в каждом подходе только замедляет восстановление.'],
  ['timer', 'Не режь отдых', 'Для силы две минуты отдыха лучше одной: следующий подход выйдет тяжелее.'],
  ['bowl', 'Четыре приёма пищи', 'Трёх больших тарелок часто не хватает. Добавь четвёртый приём: творог с орехами перед сном.'],
  ['scale', 'Взвешивайся утром', 'После туалета и до еды. Так цифры честнее, а тренд точнее.'],
  ['up', 'Опускай медленно', 'Две-три секунды вниз делают домашние упражнения заметно тяжелее без лишнего веса.'],
];
export const estMin = d => Math.round((d.ex.reduce((a, { id }) => a + EX[id].sets * (EX[id].rest + (EX[id].side ? 75 : 40)), 0) / 60 + 4) / 5) * 5;

function coach() {
  const out = [], today = ymd(), drop = E.weightAlarm(S), adv = E.calorieAdvice(S), lastW = S.weights.at(-1), lastM = S.measurements.at(-1);
  if (drop) out.push(`<div class="coach red">${icon('alert')}<div><b>Вес упал на ${f1(drop)} кг за две недели</b><span class="sm">Это слишком быстро. Сбавь тренировки, ешь по норме. Если вес падает без понятной причины, сходи к врачу и сдай анализы: приложение тут не поможет.</span></div></div>`);
  else if (adv) out.push(`<div class="coach">${icon(adv.d > 0 ? 'up' : 'down')}<div class="grow"><b>${adv.d > 0 ? 'Пора есть больше' : 'Набираешь слишком быстро'}</b><span class="sm mut">Темп ${signed(adv.r)} кг в неделю, а нужно от ${f1(E.PACE.lo)} до ${f1(E.PACE.hi)}. ${adv.d > 0 ? 'Добавим' : 'Уберём'} ${Math.abs(adv.d)} ккал в день.</span><button class="btn ghost fit" data-a="kcalAdj" data-d="${adv.d}">Новая норма: ${f0(E.nutrition({ ...S, nut: { ...S.nut, adj: S.nut.adj + adv.d } }).kcal)} ккал</button></div></div>`);
  if (!lastW || diffDays(today, lastW.date) >= 4) out.push(`<div class="coach">${icon('scale')}<div class="grow"><b>${lastW ? 'Давно не взвешивался' : 'Запиши первый вес'}</b><span class="sm mut">Два-три взвешивания в неделю, и приложение само подстроит калории.</span></div></div>`);
  else if (E.phase(S).deload) out.push(`<div class="coach">${icon('moon')}<div><b>Лёгкая неделя</b><span class="sm mut">Два подхода вместо трёх и меньше вес. После неё сила обычно подскакивает.</span></div></div>`);
  else if (S.workouts.length >= 3 && (!lastM || diffDays(today, lastM.date) >= 28)) out.push(`<div class="coach">${icon('ruler')}<div class="grow"><b>Время замеров</b><span class="sm mut">Грудь, руки, бёдра: раз в месяц видно, куда идёт вес.</span><br><button class="btn ghost fit" data-a="measure">Снять замеры</button></div></div>`);
  else if (S.workouts.length >= 5 && (!S.lastBackup || diffDays(today, S.lastBackup) >= 30)) out.push(`<div class="coach">${icon('save')}<div class="grow"><b>Сохрани копию данных</b><span class="sm mut">Всё хранится только на этом устройстве. Файл спасёт историю, если телефон сломается.</span><br><button class="btn ghost fit" data-a="export">Сохранить файл</button></div></div>`);
  if (!out.length) { const t = TIPS[Math.floor(parse(today) / 864e5) % TIPS.length]; out.push(`<div class="coach">${icon(t[0])}<div><b>${t[1]}</b><span class="sm mut">${t[2]}</span></div></div>`); }
  return out.join('');
}

export function today() {
  const t = ymd(), g = E.gained(S), p = S.profile, fc = E.forecast(S), lv = E.level(S), sc = E.schedule(S), di = E.nextDay(S), d = E.dayPlan(S, di), n = E.nutrition(S), eat = E.dayTotals(S, t);
  const ws = weekStart(t), done = new Set(E.allDates(S)), streak = E.weekStreak(S), a = S.active;
  const status = fc.done ? 'Цель взята. Ставь новую в настройках' : `${f1(E.curWeight(S))} → ${f1(p.startW + p.goal)} кг${fc.real ? `, при твоём темпе к ${dLong(fc.date)}` : ''}`;
  let w;
  if (a) w = `<div class="today-w">${figure(EX[a.items[a.cur].ex].anim)}<h2>Тренировка идёт</h2><p class="mut sm meta">${a.items.reduce((x, i) => x + i.sets.filter(q => q.done).length, 0)} из ${a.items.reduce((x, i) => x + i.sets.length, 0)} подходов</p><button class="btn primary" data-a="woOpen">${icon('play')}Продолжить</button></div>`;
  else if (sc.trainToday) w = `<div class="today-w">${figure(EX[d.ex[0].id].anim)}<h2>${d.t}</h2><p class="mut sm meta">Тренировка ${'ABC'[di]}<br>${d.ex.length} упражнений<br>около ${estMin(d)} минут</p><button class="btn primary" data-a="woStart" data-d="${di}">${icon('bolt')}Начать тренировку</button></div>`;
  else w = `<div class="today-w">${figure(EX[d.ex[1].id].anim, 'still')}<h2>${sc.doneToday ? 'Готово на сегодня' : 'Отдых'}</h2><p class="mut sm meta">${sc.doneToday ? 'Теперь еда и сон' : 'Мышцы растут сейчас'}</p><div class="row sb wrapx"><p class="sm"><span class="mut">Следующая:</span> ${sc.next === addDays(t, 1) ? 'завтра' : dWeek(sc.next)}, «${d.t}»</p><button class="lnk" data-a="woStart" data-d="${di}">Начать сейчас${icon('right')}</button></div></div>`;
  return {
    html: `<header class="top"><span class="brand grow">ФОРМА</span><button class="lvl" data-a="tab" data-v="awards" aria-label="Уровень ${lv.n}, ${lv.rank}"><b>${lv.n}</b>${lv.rank}</button><button class="ib" data-a="settings" aria-label="Настройки">${icon('gear')}</button></header>
    <section class="hero"><canvas aria-hidden="true"></canvas><p class="mut">Набрано из ${f1(p.goal)} кг</p><div class="big"><span data-count="${g}" data-sign>${signed(g) || 0}</span><small>кг</small></div>${barbell(g, p.goal)}<p class="sm mut">${status}</p>
      <button class="btn ghost fit" style="margin:14px auto 0" data-a="weigh">${icon('scale')}Записать вес</button></section>
    ${w}
    <div>${coach()}</div>
    <section class="sec"><div class="row sb"><h2 class="sec-t">Неделя</h2>${streak ? `<span class="tag" style="margin-bottom:12px">${icon('flame')}${streak} ${plural(streak, 'неделя', 'недели', 'недель')} по плану</span>` : ''}</div><div class="week">${Array.from({ length: 7 }, (_, i) => { const x = addDays(ws, i), dt = parse(x); return `<div class="${done.has(x) ? 'done' : p.days.includes(dt.getDay()) && x >= t ? 'plan' : ''} ${x === t ? 'now' : ''}">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'][i]}<i>${dt.getDate()}</i></div>`; }).join('')}</div></section>
    <section class="sec"><h2 class="sec-t">Питание сегодня</h2><div class="panel"><div class="row" style="gap:20px">${ring(eat.k, n.kcal, { size: 124, w: 11, inner: `<b class="num" style="font-size:33px">${f0(Math.max(0, n.kcal - eat.k))}</b><span class="mut xs">${eat.k >= n.kcal ? 'норма есть' : 'ккал осталось'}</span>` })}
      <div class="grow col" style="gap:15px">${macro('Белок', eat.p, n.protein, '--prot')}<div class="mac"><div class="row sb"><span>Вода</span><span class="mut"><b style="color:var(--tx)">${f1((S.water[t] || 0) * .25, 2)}</b> / ${f1(n.water, 2)} л</span></div><div class="bar" style="--c:var(--fat)"><i style="width:${Math.min(100, (S.water[t] || 0) * 25 / n.water)}%"></i></div></div></div></div>
      <button class="btn ghost mt20" data-a="foodAdd">${icon('plus')}Добавить еду</button></div></section>
    <p class="foot">ПАПА ШАБДАН · сделано для себя</p>`,
    after: r => embers($('canvas', r)),
  };
}
export const macro = (n, v, max, c) => `<div class="mac"><div class="row sb"><span>${n}</span><span class="mut"><b style="color:var(--tx)">${f0(v)}</b> / ${f0(max)} г</span></div><div class="bar" style="--c:var(${c})"><i style="width:${Math.min(100, v / max * 100)}%"></i></div></div>`;

act.weigh = () => {
  const last = S.weights.at(-1)?.kg ?? S.profile.startW, today = ymd();
  sheet(`<h2 class="sh-t">Вес сегодня</h2><p class="mut sm">Лучше утром, до еды</p><div class="mt20">${stepper('wIn', 'килограммы', last, .1, { min: 30, max: 250 })}</div>
    <label class="f mt20">Дата<input type="date" id="wDate" value="${today}" max="${today}"></label><button class="btn primary mt20" data-a="weighSave">Сохранить</button>`);
};
act.weighSave = () => {
  const kg = E.round1(valOf('wIn')), date = $('#wDate').value || ymd();
  if (date > ymd()) return toast('Дата ещё не наступила', 'alert');
  const before = Math.floor(E.gained(S)), old = S.weights.find(w => w.date === date);
  if (old) old.kg = kg; else S.weights.push({ date, kg });
  S.weights.sort((a, b) => (a.date < b.date ? -1 : 1));
  const aw = E.checkAwards(S), now = Math.floor(E.gained(S));
  closeSheet(); commit();
  toast(now > before && now > 0 ? `Новый блин на штанге: +${now} кг` : `Записано: ${f1(kg)} кг`, 'scale');
  awardToast(aw);
};
act.kcalAdj = b => { S.nut.adj += +b.dataset.d; S.nut.lastAdj = ymd(); commit(); toast(`Норма: ${f0(E.nutrition(S).kcal)} ккал`, 'bowl'); };
