import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh as blank, migrate, normalize, addDays, ymd, weekStart } from '../js/store.js';
import { EX, program } from '../js/exercises.js';
import * as E from '../js/engine.js';
import { FOODS, FOOD, RECIPES } from '../js/foods.js';

const T0 = '2026-03-02'; // понедельник
const fresh = () => { const s = blank(); s.profile.created = T0; return s; };
const wk = (date, ex, w, reps, o = {}) => ({ id: 1, date, dur: 40, place: 'home', day: 0, deload: false, prs: 0, items: [{ ex, planned: 3, sets: reps.map(r => ({ w, r })) }], ...o });

test('все упражнения программ и ссылки существуют', () => {
  for (const place of ['home', 'gym']) for (const bar of [true, false]) for (const d of program(place, bar)) {
    assert.equal(new Set(d.ex).size, 6);
    for (const id of d.ex) { assert.ok(EX[id], id); if (place === 'home' && !bar) assert.ok(!EX[id].needBar, id); }
  }
  for (const e of Object.values(EX)) if (e.next) { assert.ok(EX[e.next]); assert.equal(EX[e.next].grp, e.grp); }
  for (const r of RECIPES) for (const [id] of r.items) assert.ok(FOOD[id], id);
});
test('калории продуктов сходятся с БЖУ', () => {
  for (const f of FOODS) {
    const k = f.p * 4 + f.f * 9 + f.c * 4;
    assert.ok(Math.abs(k - f.k) <= Math.max(15, f.k * .14), `${f.n}: ${f.k} и ${k.toFixed(0)}`);
  }
});
test('прогрессия: повторы, затем вес', () => {
  const s = fresh();
  assert.equal(E.target(s, 'bench').kind, 'new');
  assert.equal(E.target(s, 'bench').w, 20);
  s.workouts.push(wk(T0, 'bench', 40, [8, 7, 6]));
  assert.deepEqual(E.target(s, 'bench').reps, [9, 8, 7]);
  s.workouts.push(wk(T0, 'bench', 40, [10, 10, 10]));
  const t = E.target(s, 'bench');
  assert.equal(t.kind, 'up'); assert.equal(t.w, 42.5); assert.deepEqual(t.reps, [6, 6, 6]);
});
test('неполное число подходов не считается максимумом', () => {
  const s = fresh();
  s.workouts.push(wk(T0, 'bench', 40, [10, 10]));
  assert.equal(E.target(s, 'bench').kind, 'reps');
});
test('два провала подряд снижают вес, разгрузка не влияет', () => {
  const s = fresh();
  s.workouts.push(wk(T0, 'bench', 60, [5, 4, 4]), wk(T0, 'bench', 60, [5, 5, 4]));
  assert.equal(E.target(s, 'bench').w, 55);
  s.workouts.push(wk(T0, 'bench', 50, [6, 6], { deload: true }));
  assert.equal(E.target(s, 'bench').w, 55);
});
test('вес тела: усложнение и упрощение', () => {
  const s = fresh();
  s.workouts.push(wk(T0, 'push_classic', 0, [15, 15, 15]));
  assert.equal(E.upgradeFor(s, 'push_classic'), 'push_feet');
  E.setVariant(s, 'home', 'push_classic', 'push_feet');
  assert.ok(E.dayPlan(s, 0).ex.some(x => x.id === 'push_feet'));
  s.workouts.push(wk(T0, 'push_feet', 0, [5, 4, 3]), wk(T0, 'push_feet', 0, [5, 4, 3]));
  assert.equal(E.downgradeFor(s, 'push_feet'), 'push_classic');
  E.setVariant(s, 'home', 'push_feet', 'push_classic');
  assert.deepEqual(s.variants, {});
});
test('в одном дне нет повторов упражнений при любых усложнениях', () => {
  const s = fresh();
  for (let i = 0; i < 5; i++) for (const e of Object.values(EX)) if (e.next) E.setVariant(s, 'home', e.id, e.next);
  for (let d = 0; d < 3; d++) { const ids = E.dayPlan(s, d).ex.map(x => x.id); assert.equal(new Set(ids).size, 6, ids.join()); }
});
test('рекорд не появляется от одного лишь набора веса', () => {
  const s = fresh(), done = (r) => ({ w: 0, r, done: true, at: Date.now() });
  const go = r => { s.active = { start: Date.now() - 6e5, place: 'home', day: 0, deload: false, items: [{ ex: 'push_classic', planned: 3, sets: [done(r), done(r)] }] }; return E.finishWorkout(s); };
  assert.equal(go(10).prs.length, 0);
  s.weights.push({ date: ymd(), kg: 90 });
  assert.equal(go(10).prs.length, 0);
  assert.equal(go(11).prs.length, 1);
  assert.equal(s.active, null);
});
test('питание: профицит и поправка по реальному весу', () => {
  const s = fresh(); Object.assign(s.profile, { startW: 64, height: 175, age: 30, activity: 1.55 });
  const n = E.nutrition(s);
  assert.equal(n.kcal, 2800); assert.equal(n.protein, 115);
  assert.ok(Math.abs(n.protein * 4 + n.fat * 9 + n.carbs * 4 - n.kcal) < 25);
  for (let i = 0; i <= 14; i += 2) s.weights.push({ date: addDays(T0, i), kg: 64 });
  const now = addDays(T0, 14);
  assert.equal(E.calorieAdvice(s, now).d, 150);
  s.nut.adj += 150; s.nut.lastAdj = now;
  assert.equal(E.nutrition(s).kcal, 2950);
  assert.equal(E.calorieAdvice(s, addDays(now, 1)), null, 'новый совет только после новых данных');
});
test('слишком быстрый набор снижает калории, нормальный не трогает', () => {
  const mk = per => { const s = fresh(); for (let i = 0; i <= 21; i += 3) s.weights.push({ date: addDays(T0, i), kg: 64 + per * i / 7 }); return E.calorieAdvice(s, addDays(T0, 21)); };
  assert.equal(mk(1).d, -150); assert.equal(mk(.35), null);
});
test('тревога при резком падении веса', () => {
  const s = fresh(); s.weights = [{ date: T0, kg: 69 }, { date: addDays(T0, 7), kg: 64 }];
  assert.equal(E.weightAlarm(s, addDays(T0, 8)), 5);
  assert.equal(E.weightAlarm(s, addDays(T0, 40)), null);
});
test('прогноз при плановом темпе', () => {
  const s = fresh(); s.profile.goal = 7;
  const f = E.forecast(s, T0);
  assert.equal(f.real, false); assert.equal(f.date, addDays(T0, 140));
});
test('серия недель и расписание', () => {
  const s = fresh();
  for (const d of [0, 2, 4, 7, 9, 11]) s.workouts.push(wk(addDays(T0, d), 'bench', 20, [6]));
  assert.equal(E.weekStreak(s, addDays(T0, 13)), 2);
  assert.equal(E.weekStreak(s, addDays(T0, 15)), 2, 'незаконченная неделя не рвёт серию');
  assert.equal(E.weekStreak(s, addDays(T0, 21)), 0);
  assert.equal(E.schedule(s, addDays(T0, 14)).trainToday, true);
  assert.equal(E.schedule(s, addDays(T0, 15)).next, addDays(T0, 16));
  assert.equal(weekStart('2026-03-08'), T0);
});
test('каждая седьмая неделя разгрузочная', () => {
  const s = fresh(); s.workouts = Array.from({ length: 18 }, () => wk(T0, 'bench', 20, [6]));
  assert.equal(E.phase(s).deload, true); assert.equal(E.phase(s).week, 7);
  s.workouts.push(...Array.from({ length: 3 }, () => wk(T0, 'bench', 20, [6])));
  assert.equal(E.phase(s).deload, false); assert.equal(E.phase(s).week, 1);
});
test('перенос данных первой версии', () => {
  const s = migrate({
    totalWorkouts: 12, totals: { pushups_classic: 130 }, achievementsUnlocked: ['workouts_10'], lastCompletedDate: '2026-02-01', barEverUsed: true,
    weights: [{ date: '2026-01-10', kg: 69 }, { date: '2026-01-17', kg: 64 }], measurements: [{ date: '2026-01-10', waist: 78, chest: null, arms: 31 }],
    history: [{ date: '2026-02-01', dayKey: 'push', dayTitle: 'Грудь и руки' }],
  });
  assert.equal(s.profile.startW, 64); assert.equal(s.profile.onboarded, false); assert.equal(s.profile.bar, true);
  assert.equal(E.stats(s).n, 12); assert.equal(E.stats(s).fam.push, 130);
  assert.equal(s.ach.workouts_10, '2026-02-01'); assert.equal(s.legacy.history[0].title, 'Грудь и руки');
  assert.deepEqual(s.measurements[0], { date: '2026-01-10', waist: 78, arms: 31 });
});
test('испорченная резервная копия не ломает приложение', () => {
  for (const bad of [null, 5, [], { profile: 7, weights: 'x', food: { a: 1 }, workouts: [null, { date: 'zz' }] }]) assert.equal(normalize(bad).v, 2);
  const s = normalize({ customFoods: [{ id: '"><img>', n: '<b>', k: '9<i>' }] });
  assert.equal(s.customFoods[0].id, 'img'); assert.equal(s.customFoods[0].k, 0);
});
test('старые взвешивания не искажают старт новой цели', () => {
  const s = fresh(); s.weights = [{ date: addDays(T0, -5), kg: 69 }, { date: T0, kg: 64 }]; s.profile.startW = 64;
  assert.equal(E.gained(s), 0); assert.equal(E.stats(s).peak, 0);
  s.weights.push({ date: addDays(T0, 7), kg: 65 });
  assert.ok(E.gained(s) > .5 && E.gained(s) <= 1);
});
