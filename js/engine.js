// Вся логика без интерфейса: подбор нагрузки, питание, прогноз, статистика, награды.
import { EX, LOADS, program } from './exercises.js';
import { ymd, addDays, diffDays, weekStart } from './store.js';

const r5 = (x, s = 5) => Math.round(x / s) * s;
export const round1 = x => Math.round(x * 10) / 10;

/* ——————————— Нагрузка ——————————— */

export const stepOf = e => e.step ?? LOADS[e.load].step;
export const maxOf = e => e.wmax ?? LOADS[e.load].max;
export const minOf = e => LOADS[e.load].min;
// Дома вес гантели менять нечем, поэтому растём в повторах, а потом усложняем движение
export const loadable = e => !['bw', 'db'].includes(e.load);

export function resolve(s, base) {
  const id = s.variants[base];
  return EX[id] ? id : base;
}
export function dayPlan(s, day, place = s.profile.place) {
  const d = program(place, s.profile.bar)[day], used = new Set();
  const ex = d.ex.map(base => {
    let id = resolve(s, base);
    if (used.has(id)) id = base; // не ставим одно упражнение дважды в один день
    used.add(id);
    return { base, id };
  });
  return { ...d, ex };
}

export function pastItems(s, id) {
  const out = [];
  for (let i = s.workouts.length - 1; i >= 0; i--) {
    const w = s.workouts[i];
    for (const it of w.items) if (it.ex === id && it.sets.length) out.push({ ...it, date: w.date, deload: w.deload });
  }
  return out;
}
export function workWeight(sets) { // самый частый вес, при равенстве – меньший
  const n = {};
  for (const x of sets) n[x.w] = (n[x.w] || 0) + 1;
  return +Object.keys(n).sort((a, b) => n[b] - n[a] || a - b)[0];
}
function verdict(e, it) {
  const w = workWeight(it.sets), reps = it.sets.filter(x => x.w >= w).map(x => x.r);
  return {
    w, reps,
    top: reps.length >= it.planned && reps.every(r => r >= e.range[1]),
    low: reps.reduce((a, b) => a + b, 0) / reps.length < e.range[0],
  };
}

// Двойная прогрессия: сначала добираем повторы до верха коридора, затем добавляем вес.
export function target(s, id, deload = false) {
  const e = EX[id], [lo, hi] = e.range, step = stepOf(e);
  const sets = deload ? 2 : e.sets;
  const fill = v => Array(sets).fill(v);
  const past = pastItems(s, id).filter(i => !i.deload);
  const cap = w => Math.min(maxOf(e), Math.max(minOf(e), w));
  if (!past.length) {
    const w = e.load === 'db' ? s.profile.db : e.start;
    const note = e.load === 'bw' ? (e.time ? 'Держи, пока техника чистая' : 'Остановись, когда останется 1–2 повтора в запасе')
      : e.load === 'db' ? 'Если легко, делай медленнее: 3 секунды вниз'
        : 'Первый раз: подбери вес, чтобы осталось 2 повтора в запасе';
    return { w, reps: fill(lo), sets, kind: 'new', note };
  }
  const v = verdict(e, past[0]), v2 = past[1] && verdict(e, past[1]);
  if (deload) return { w: loadable(e) ? cap(r5(v.w * .85, step)) : v.w, reps: fill(lo), sets, kind: 'deload', note: 'Лёгкая неделя: работай вполсилы' };
  if (v.top) {
    if (loadable(e) && v.w < maxOf(e)) {
      const w = cap(v.w + step);
      return { w, reps: fill(lo), sets, kind: 'up', note: `Все подходы на максимуме: +${round1(w - v.w)} кг` };
    }
    return { w: v.w, reps: fill(e.time ? hi : hi + 1), sets, kind: 'max', note: e.next ? 'Ты перерос это упражнение, пора усложнять' : 'Замедли опускание до 4 секунд' };
  }
  if (v.low && v2 && v2.low && v2.w === v.w && loadable(e) && v.w > minOf(e)) {
    const w = cap(Math.min(v.w - step, r5(v.w * .9, step)));
    return { w, reps: fill(lo), sets, kind: 'down', note: 'Два раза подряд не хватило повторов: снижаем вес и заходим снова' };
  }
  const add = e.time ? 5 : 1;
  const reps = Array.from({ length: sets }, (_, i) => {
    const last = v.reps[i] ?? v.reps.at(-1);
    return Math.max(lo, Math.min(hi, last + add));
  });
  return { w: v.w, reps, sets, kind: 'reps', note: e.time ? 'Продержись на 5 секунд дольше' : 'Добавь хотя бы 1 повтор к прошлому разу' };
}

export function upgradeFor(s, id) {
  const e = EX[id], last = pastItems(s, id).find(i => !i.deload);
  if (!e.next || !last || (EX[e.next].needBar && !s.profile.bar)) return null;
  const v = verdict(e, last);
  return v.top && (!loadable(e) || v.w >= maxOf(e)) ? e.next : null;
}
export function downgradeFor(s, id) {
  const e = EX[id], p = pastItems(s, id).filter(i => !i.deload);
  if (!e.prev || p.length < 2) return null;
  const [a, b] = [verdict(e, p[0]), verdict(e, p[1])];
  const atMin = !loadable(e) || a.w <= Math.max(minOf(e), e.start);
  return a.low && b.low && atMin ? e.prev[0] : null;
}
export function alternatives(s, id, taken = []) {
  const e = EX[id], place = s.profile.place;
  return Object.values(EX).filter(x => x.id !== id && x.grp === e.grp && (x.place === place || x.place === 'any')
    && (!x.needBar || s.profile.bar || place === 'gym') && !taken.includes(x.id));
}

// Условная сила подхода. Доля веса тела считается от постоянных 70 кг,
// чтобы набор массы сам по себе не выглядел рекордом.
export function score(e, w, r) {
  if (!r) return 0;
  if (e.time) return r;
  const load = e.bwf * 70 + w;
  return (load || 1) * (r === 1 ? 1 : 1 + r / 30);
}
export const bestScore = (e, sets) => Math.max(0, ...sets.map(x => score(e, x.w, x.r)));
export const isGymLoad = e => ['bar', 'db2', 'mach'].includes(e.load) && !e.bwf;

export function records(s) {
  const best = {};
  for (const w of s.workouts) for (const it of w.items) {
    const e = EX[it.ex];
    if (!e) continue;
    for (const x of it.sets) {
      const v = score(e, x.w, x.r);
      if (v > (best[it.ex]?.v || 0)) best[it.ex] = { v, w: x.w, r: x.r, date: w.date };
    }
  }
  return best;
}
export function strengthSeries(s, id) {
  const e = EX[id];
  return s.workouts.flatMap(w => w.items.filter(i => i.ex === id && i.sets.length && !w.deload)
    .map(i => ({ date: w.date, v: round1(bestScore(e, i.sets)) })));
}
export function tonnage(items, bw = 65) {
  let t = 0;
  for (const it of items) {
    const e = EX[it.ex];
    if (!e || e.time) continue;
    for (const x of it.sets) t += (e.bwf * bw + x.w * (e.load === 'db2' && !e.side ? 2 : 1)) * x.r * (e.side ? 2 : 1);
  }
  return Math.round(t);
}

/* ——————————— Цикл и расписание ——————————— */

export const CYCLE = { build: 18, deload: 3 };
export function phase(s) {
  const n = s.workouts.length % (CYCLE.build + CYCLE.deload);
  return { n, week: Math.floor(n / 3) + 1, inWeek: n % 3, deload: n >= CYCLE.build };
}
export const nextDay = s => (s.workouts.length ? (s.workouts.at(-1).day + 1) % 3 : 0);

export function schedule(s, today = ymd()) {
  const dow = d => (new Date(d + 'T12:00').getDay());
  const doneToday = s.workouts.some(w => w.date === today);
  const isPlan = d => s.profile.days.includes(dow(d));
  let next = doneToday ? addDays(today, 1) : today;
  while (!isPlan(next)) next = addDays(next, 1);
  return { doneToday, trainToday: !doneToday && isPlan(today), next };
}

/* ——————————— Питание ——————————— */

// Сглаженный вес: дневные скачки воды почти не влияют. С даты restart (старт цели) отсчёт начинается заново.
export function trend(weights, restart = '') {
  let t = null, prev = null;
  return weights.map(w => {
    if (t === null || (w.date >= restart && prev < restart)) t = w.kg;
    else t += (w.kg - t) * (1 - Math.pow(.8, Math.min(14, Math.max(1, diffDays(w.date, prev)))));
    prev = w.date;
    return { date: w.date, kg: w.kg, t: Math.round(t * 100) / 100 };
  });
}
const goalTrend = s => trend(s.weights, s.profile.created).filter(x => x.date >= s.profile.created);
export const curWeight = s => goalTrend(s).at(-1)?.t ?? s.profile.startW;
export const gained = s => round1(curWeight(s) - s.profile.startW);

export function nutrition(s) {
  const p = s.profile, w = curWeight(s);
  const bmr = 10 * w + 6.25 * p.height - 5 * p.age + (p.sex === 'f' ? -161 : 5);
  const keep = bmr * p.activity;
  const kcal = r5(keep + 350 + s.nut.adj, 50);
  const protein = r5(w * 1.8), fat = r5(kcal * .27 / 9);
  return { kcal, keep: r5(keep, 50), protein, fat, carbs: r5((kcal - protein * 4 - fat * 9) / 4), water: r5(w * .035, .25) };
}

// Скорость набора, кг в неделю: наклон прямой по взвешиваниям за 4 недели
export function rate(s, today = ymd(), since = null) {
  const from = [addDays(today, -28), s.profile.created, since || ''].sort().at(-1);
  const p = s.weights.filter(w => w.date >= from && w.date <= today).map(w => [diffDays(w.date, from), w.kg]);
  if (p.length < 4 || p.at(-1)[0] - p[0][0] < 10) return null;
  const mx = p.reduce((a, b) => a + b[0], 0) / p.length, my = p.reduce((a, b) => a + b[1], 0) / p.length;
  const k = p.reduce((a, b) => a + (b[0] - mx) * (b[1] - my), 0) / p.reduce((a, b) => a + (b[0] - mx) ** 2, 0);
  return Math.round(k * 700) / 100;
}
export const PACE = { lo: .2, plan: .35, hi: .5 };

export function calorieAdvice(s, today = ymd()) {
  const r = rate(s, today, s.nut.lastAdj);
  if (r === null) return null;
  if (r < PACE.lo && s.nut.adj < 1000) return { d: 150, r };
  if (r > .6 && s.nut.adj > -450) return { d: -150, r };
  return null;
}
export function weightAlarm(s, today = ymd()) { // резкое падение веса
  const recent = s.weights.filter(w => diffDays(today, w.date) <= 14 && diffDays(today, w.date) >= 0);
  if (recent.length < 2) return null;
  const drop = Math.max(...recent.map(w => w.kg)) - recent.at(-1).kg;
  return drop >= 2.5 ? round1(drop) : null;
}
export function forecast(s, today = ymd()) {
  const left = s.profile.startW + s.profile.goal - curWeight(s);
  if (left <= 0) return { done: true };
  const r = rate(s, today), real = r !== null && r >= .1;
  const pace = real ? Math.min(r, .7) : PACE.plan;
  return { left: round1(left), pace, real, date: addDays(today, Math.ceil(left / pace * 7)) };
}

export function dayTotals(s, d) {
  const t = { k: 0, p: 0, f: 0, c: 0 };
  for (const f of s.food[d] || []) for (const k in t) t[k] += f[k];
  return t;
}
export function noteKcal(s, d) {
  if (dayTotals(s, d).k >= nutrition(s).kcal * .9) s.kcalDays[d] = true;
  else delete s.kcalDays[d];
}

/* ——————————— Статистика и награды ——————————— */

export const allDates = s => [...s.legacy.history.map(h => h.date), ...s.workouts.map(w => w.date)];

export function weekStreak(s, today = ymd()) {
  const n = {};
  for (const d of new Set(allDates(s))) { const w = weekStart(d); n[w] = (n[w] || 0) + 1; }
  const need = s.profile.days.length;
  let w = weekStart(today), c = (n[w] || 0) >= need ? 1 : 0;
  for (w = addDays(w, -7); (n[w] || 0) >= need; w = addDays(w, -7)) c++;
  return c;
}
export function muscleSets(s, today = ymd()) {
  const from = addDays(today, -6), m = {};
  for (const w of s.workouts) if (w.date >= from && w.date <= today) for (const it of w.items) {
    for (const [k, v] of Object.entries(EX[it.ex]?.m || {})) m[k] = (m[k] || 0) + v * it.sets.length;
  }
  return m;
}
const LEG = {
  push: ['pushups_classic', 'pushups_narrow', 'pushups_wide', 'dips_bar', 'chair_dips'],
  squat: ['squats_classic', 'squats_sumo', 'lunges', 'jump_squats'], pull: ['pullups'],
  core: ['situps', 'leg_raises', 'russian_twist', 'hanging_leg_raises'],
};
export function stats(s) {
  const fam = {}, bw = curWeight(s);
  for (const k in LEG) fam[k] = LEG[k].reduce((a, x) => a + (s.legacy.totals[x] || 0), 0);
  let prs = 0, ton = 0;
  for (const w of s.workouts) {
    prs += w.prs;
    ton += tonnage(w.items, bw);
    for (const it of w.items) {
      const e = EX[it.ex];
      if (e?.fam) fam[e.fam] += it.sets.reduce((a, x) => a + x.r, 0) * (e.side ? 2 : 1);
    }
  }
  const tr = goalTrend(s);
  return {
    n: s.workouts.length + s.legacy.total, own: s.workouts.length, prs, ton, fam, streak: weekStreak(s),
    peak: Math.max(0, ...tr.map(x => x.t - s.profile.startW)), weigh: s.weights.length,
    kcal: Object.keys(s.kcalDays).length, meas: s.measurements.length, gym: s.workouts.some(w => w.place === 'gym'),
    up: Object.keys(s.variants).some(b => EX[b]?.next && s.variants[b] !== b && !(EX[b].prev || []).includes(s.variants[b])),
  };
}

const RANKS = ['Новичок', 'Разогрев', 'Крепыш', 'Атлет', 'Силач', 'Зверь', 'Титан', 'Легенда'];
export function level(s) {
  const st = stats(s);
  const xp = Math.round(st.n * 100 + st.prs * 50 + st.weigh * 10 + st.kcal * 25 + st.peak * 200 + Object.keys(s.ach).length * 50);
  let n = 1;
  const need = k => 300 * k * (k - 1) / 2 + 200 * (k - 1); // опыт, с которого начинается уровень k
  while (xp >= need(n + 1)) n++;
  return { xp, n, from: need(n), to: need(n + 1), rank: RANKS[Math.min(RANKS.length - 1, Math.floor((n - 1) / 2))] };
}

// Идентификаторы из первой версии сохранены: открытое раньше остаётся открытым
const T = (id, icon, group, title, desc, cur, goal) => ({ id, icon, group, title, desc, cur, goal });
export const AWARDS = [
  T('kg_1', 'scale', 'Масса', 'Лёд тронулся', 'Набери первый килограмм', s => s.peak, 1),
  T('kg_3', 'scale', 'Масса', 'Футболка жмёт', 'Набери 3 кг', s => s.peak, 3),
  T('kg_5', 'scale', 'Масса', 'Минус дрищ', 'Набери 5 кг', s => s.peak, 5),
  T('kg_10', 'medal', 'Масса', 'Десятка на гриф', 'Набери 10 кг', s => s.peak, 10),
  T('kg_15', 'medal', 'Масса', 'Другой человек', 'Набери 15 кг', s => s.peak, 15),
  T('kcal_1', 'bowl', 'Масса', 'Тарелка пуста', 'Выполни норму калорий за день', s => s.kcal, 1),
  T('kcal_14', 'bowl', 'Масса', 'Ешь как взрослый', 'Норма калорий 14 дней', s => s.kcal, 14),
  T('kcal_60', 'bowl', 'Масса', 'Повар в шоке', 'Норма калорий 60 дней', s => s.kcal, 60),
  T('pr_1', 'chart', 'Сила', 'Сильнее, чем вчера', 'Первый личный рекорд', s => s.prs, 1),
  T('pr_25', 'chart', 'Сила', 'Рекордсмен', '25 личных рекордов', s => s.prs, 25),
  T('pr_100', 'chart', 'Сила', 'Потолок пробит', '100 личных рекордов', s => s.prs, 100),
  T('level_up', 'up', 'Сила', 'Новая сложность', 'Перейди на более сложное упражнение', s => +s.up, 1),
  T('ton_10', 'dumbbell', 'Сила', 'Поднял грузовик', '10 тонн за всё время', s => s.ton / 1000, 10),
  T('ton_100', 'dumbbell', 'Сила', 'Поднял синего кита', '100 тонн за всё время', s => s.ton / 1000, 100),
  T('gym_1', 'dumbbell', 'Сила', 'Новый дом', 'Первая тренировка в зале', s => +s.gym, 1),
  T('first_workout', 'bolt', 'Дисциплина', 'Первый блин не комом', 'Заверши первую тренировку', s => s.n, 1),
  T('workouts_10', 'bolt', 'Дисциплина', 'Не сдулся', '10 тренировок', s => s.n, 10),
  T('workouts_25', 'bolt', 'Дисциплина', 'Втянулся', '25 тренировок', s => s.n, 25),
  T('workouts_50', 'bolt', 'Дисциплина', 'Дивана больше не существует', '50 тренировок', s => s.n, 50),
  T('workouts_100', 'medal', 'Дисциплина', 'Легенда района', '100 тренировок', s => s.n, 100),
  T('week_1', 'flame', 'Дисциплина', 'Неделя по плану', 'Выполни план недели', s => s.streak, 1),
  T('week_4', 'flame', 'Дисциплина', 'Месяц железной воли', '4 недели подряд по плану', s => s.streak, 4),
  T('week_12', 'flame', 'Дисциплина', 'Уже не отмажешься', '12 недель подряд по плану', s => s.streak, 12),
  T('measure_first', 'ruler', 'Дисциплина', 'Рулетка в деле', 'Первый замер тела', s => s.meas, 1),
  T('pushups_100', 'push', 'Объём', 'Руки-базуки', '100 отжиманий и жимов', s => s.fam.push, 100),
  T('pushups_500', 'push', 'Объём', 'Руки-базуки Pro', '500 отжиманий и жимов', s => s.fam.push, 500),
  T('pushups_1500', 'push', 'Объём', 'Терминатор', '1500 отжиманий и жимов', s => s.fam.push, 1500),
  T('squats_300', 'up', 'Объём', 'Ноги-колонны', '300 приседаний и выпадов', s => s.fam.squat, 300),
  T('squats_1500', 'up', 'Объём', 'Ходят легенды о твоих ногах', '1500 приседаний и выпадов', s => s.fam.squat, 1500),
  T('pullups_50', 'pull', 'Объём', 'Тяга к большему', '50 повторов на спину', s => s.fam.pull, 50),
  T('pullups_1000', 'pull', 'Объём', 'Царь спины', '1000 повторов на спину', s => s.fam.pull, 1000),
  T('core_1000', 'flame', 'Объём', 'Кубики грузятся', '1000 повторов на пресс', s => s.fam.core, 1000),
];
export function checkAwards(s, today = ymd()) {
  const st = stats(s), got = [];
  for (const a of AWARDS) if (!s.ach[a.id] && a.cur(st) >= a.goal) { s.ach[a.id] = today; got.push(a); }
  return got;
}

/* ——————————— Завершение тренировки ——————————— */

export function finishWorkout(s, today = ymd()) {
  const a = s.active, before = records(s), prs = [];
  const items = a.items.map(i => ({ ex: i.ex, planned: i.planned, sets: i.sets.filter(x => x.done && x.r > 0).map(x => ({ w: x.w, r: x.r })) }))
    .filter(i => i.sets.length);
  if (!items.length) { s.active = null; return null; }
  for (const it of items) {
    const e = EX[it.ex], old = before[it.ex];
    if (!old || a.deload) continue;
    const top = it.sets.reduce((m, x) => (score(e, x.w, x.r) > score(e, m.w, m.r) ? x : m));
    if (score(e, top.w, top.r) > old.v + 1e-6) prs.push({ ex: it.ex, now: top, old });
  }
  const w = {
    id: a.start, date: ymd(new Date(a.start)) > today ? today : ymd(new Date(a.start)), place: a.place, day: a.day, deload: a.deload,
    dur: Math.max(1, Math.round((Date.now() - a.start) / 6e4)), prs: prs.length, items,
  };
  // забытая открытой тренировка не должна давать «8 часов в зале»
  const last = Math.max(0, ...a.items.flatMap(i => i.sets.map(x => x.at || 0)));
  if (last) w.dur = Math.max(1, Math.round((last - a.start) / 6e4));
  s.workouts.push(w);
  s.active = null;
  const next = items.map(it => ({ ex: it.ex, up: upgradeFor(s, it.ex), down: downgradeFor(s, it.ex), t: target(s, it.ex) }));
  return { w, prs, next, ton: tonnage(items, curWeight(s)), awards: checkAwards(s, today) };
}
export function setVariant(s, place, from, to) { // меняет упражнение во всех днях, где оно стоит
  for (let d = 0; d < 3; d++) for (const { base, id } of dayPlan(s, d, place).ex) if (id === from) {
    if (base === to) delete s.variants[base]; else s.variants[base] = to;
  }
}
