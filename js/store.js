// Состояние приложения: хранение, миграция со старой версии, резервные копии.
import { EX } from './exercises.js';

export const KEY = 'forma_v2';
const OLD_KEY = 'forma_state';

export const pad = n => String(n).padStart(2, '0');
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; // местная дата, не UTC
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const diffDays = (a, b) => Math.round((parse(a) - parse(b)) / 864e5);
export const weekStart = s => addDays(s, -((parse(s).getDay() + 6) % 7));

export function fresh() {
  return {
    v: 2,
    profile: {
      onboarded: false, name: '', sex: 'm', age: 25, height: 175, startW: 65, goal: 12, activity: 1.55,
      place: 'home', db: 5, bar: false, days: [1, 3, 5], time: '18:00', created: ymd(),
    },
    settings: { sound: true, vibro: true },
    nut: { adj: 0, lastAdj: null },
    weights: [], measurements: [], workouts: [],
    variants: {}, active: null,
    food: {}, water: {}, kcalDays: {}, customFoods: [], recent: [],
    ach: {}, lastBackup: null,
    legacy: { total: 0, totals: {}, history: [] },
  };
}

const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);
const num = (v, def = 0) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : def);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = v => (Array.isArray(v) ? v : []);
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
const idStr = v => String(v).replace(/[^\w-]/g, '');
const foodRow = f => ({
  id: idStr(f.id ?? ''), n: String(f.n ?? ''), g: num(f.g), k: num(f.k), p: num(f.p), f: num(f.f), c: num(f.c), meal: num(f.meal),
});

// Приводит что угодно (в том числе файл резервной копии) к корректной структуре.
export function normalize(raw) {
  const base = fresh(), s = obj(raw), p = obj(s.profile);
  const out = { ...base };
  const clamp = (v, a, b, d) => Math.min(b, Math.max(a, num(v, d)));
  out.profile = {
    onboarded: !!p.onboarded, name: String(p.name ?? '').slice(0, 30), sex: p.sex === 'f' ? 'f' : 'm',
    age: clamp(p.age, 12, 90, 25), height: clamp(p.height, 130, 220, 175), startW: clamp(p.startW, 30, 250, 65),
    goal: clamp(p.goal, 1, 25, 12), activity: clamp(p.activity, 1.2, 2, 1.55), place: p.place === 'gym' ? 'gym' : 'home',
    db: clamp(p.db, 1, 60, 5), bar: !!p.bar,
    days: [...new Set(arr(p.days).map(Number).filter(d => d >= 0 && d <= 6))], // 0 = вс
    time: /^\d\d:\d\d$/.test(p.time) ? p.time : '18:00', created: isDate(p.created) ? p.created : base.profile.created,
  };
  if (!out.profile.days.length) out.profile.days = [1, 3, 5];
  out.settings = { sound: obj(s.settings).sound !== false, vibro: obj(s.settings).vibro !== false };
  out.nut = { adj: clamp(obj(s.nut).adj, -600, 1200, 0), lastAdj: isDate(obj(s.nut).lastAdj) ? s.nut.lastAdj : null };
  out.weights = arr(s.weights).filter(w => isDate(w?.date) && num(w.kg) >= 30 && num(w.kg) <= 250)
    .map(w => ({ date: w.date, kg: num(w.kg) })).sort(byDate);
  out.measurements = arr(s.measurements).filter(m => isDate(m?.date)).map(m => {
    const r = { date: m.date };
    for (const k of ['chest', 'arms', 'waist', 'thigh', 'shoulders']) if (num(m[k]) > 0) r[k] = num(m[k]);
    return r;
  }).sort(byDate);
  out.workouts = arr(s.workouts).filter(w => isDate(w?.date)).map(w => ({
    id: num(w.id), date: w.date, dur: num(w.dur), place: w.place === 'gym' ? 'gym' : 'home', day: clamp(w.day, 0, 2, 0),
    deload: !!w.deload, prs: num(w.prs),
    items: arr(w.items).map(i => ({
      ex: idStr(i?.ex), planned: num(i?.planned, 3),
      sets: arr(i?.sets).map(x => ({ w: num(x?.w), r: num(x?.r) })),
    })),
  })).sort(byDate);
  for (const [k, v] of Object.entries(obj(s.variants))) out.variants[idStr(k)] = idStr(v);
  const a = obj(s.active), items = arr(a.items).filter(i => EX[i?.ex] && arr(i.sets).length);
  if (num(a.start) && items.length) out.active = {
    start: num(a.start), place: a.place === 'gym' ? 'gym' : 'home', day: clamp(a.day, 0, 2, 0), deload: !!a.deload,
    warm: !!a.warm, cur: clamp(a.cur, 0, items.length - 1, 0), restUntil: num(a.restUntil), restLen: num(a.restLen),
    items: items.map(i => ({
      ex: i.ex, planned: num(i.planned, 3), kind: String(i.kind ?? ''), note: String(i.note ?? ''),
      sets: i.sets.map(x => ({ w: num(x?.w), r: num(x?.r), t: num(x?.t), done: !!x?.done, at: num(x?.at) })),
    })),
  };
  for (const [d, list] of Object.entries(obj(s.food))) if (isDate(d)) out.food[d] = arr(list).map(foodRow);
  for (const [d, v] of Object.entries(obj(s.water))) if (isDate(d)) out.water[d] = num(v);
  for (const [d, v] of Object.entries(obj(s.kcalDays))) if (isDate(d) && v) out.kcalDays[d] = true;
  out.customFoods = arr(s.customFoods).map(foodRow);
  out.recent = arr(s.recent).map(idStr).slice(0, 12);
  for (const [k, v] of Object.entries(obj(s.ach))) out.ach[idStr(k)] = isDate(v) ? v : ymd();
  out.lastBackup = isDate(s.lastBackup) ? s.lastBackup : null;
  const l = obj(s.legacy);
  out.legacy = {
    total: num(l.total),
    totals: Object.fromEntries(Object.entries(obj(l.totals)).map(([k, v]) => [idStr(k), num(v)])),
    history: arr(l.history).filter(h => isDate(h?.date)).map(h => ({ date: h.date, title: String(h.title ?? '') })),
  };
  return out;
}

// Переносит данные первой версии «ФОРМЫ». Старая запись остаётся нетронутой.
export function migrate(old) {
  const o = obj(old), s = fresh();
  s.weights = arr(o.weights);
  s.measurements = arr(o.measurements);
  const last = [...s.weights].filter(w => isDate(w?.date)).sort(byDate).at(-1);
  if (last) s.profile.startW = last.kg;
  s.profile.bar = !!o.barEverUsed;
  for (const id of arr(o.achievementsUnlocked)) s.ach[id] = isDate(o.lastCompletedDate) ? o.lastCompletedDate : ymd();
  s.legacy = {
    total: num(o.totalWorkouts), totals: obj(o.totals),
    history: arr(o.history).map(h => ({ date: h?.date, title: h?.dayTitle })),
  };
  return normalize(s);
}

function load() {
  if (typeof localStorage === 'undefined') return fresh();
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const cur = read(KEY);
  if (cur) return normalize(cur);
  // Нечитаемую запись не затираем молча, а откладываем в сторону.
  const broken = localStorage.getItem(KEY);
  if (broken) localStorage.setItem(KEY + '_broken', broken);
  const old = read(OLD_KEY);
  return old ? migrate(old) : fresh();
}

export const S = load();
let onFail = () => {};
export const onSaveFail = f => { onFail = f; };
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { onFail(e); }
}
export function replaceState(next) {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, next);
  save();
}
