// Экран тренировки: разминка, подходы, отдых, итоги.
import { S, save } from './store.js';
import { EX, WARMUP } from './exercises.js';
import * as E from './engine.js';
import { act, bus, icon, $, sheet, closeSheet, confirmSheet, toast, chime, unlockAudio, confetti, stepper, valOf, mmss, f0, f1, dLong, countUp, awardToast, plural } from './ui.js';
import { ring } from './charts.js';
import { figure, mountFigures } from './figure.js';
import { setTxt } from './plan.js';

const root = () => $('#workout');
let sel = null;    // подход, открытый для правки
let hold = null;   // идущий отсчёт упражнения на время {t0, len}
let warm = null;   // разминка {i, end, left}
let timer = 0, lock = null, lastBeep = 0, result = null, shown = null;

export const isOpen = () => root().classList.contains('on');
const A = () => S.active;
const curSet = it => { const i = it.sets.findIndex(x => !x.done); return i < 0 ? it.sets.length - 1 : i; };
const allDone = it => it.sets.every(x => x.done);

async function wake(on) {
  try { if (on) lock = await navigator.wakeLock?.request('screen'); else { await lock?.release(); lock = null; } } catch { /* экран может гаснуть, это не ошибка */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && isOpen()) { wake(true); loop(); } });

act.woStart = b => {
  unlockAudio();
  if (A()) { closeSheet(); return open(); }
  const day = +b.dataset.d, ph = E.phase(S), d = E.dayPlan(S, day);
  S.active = {
    start: Date.now(), place: S.profile.place, day, deload: ph.deload, warm: true, cur: 0, restUntil: 0, restLen: 0,
    items: d.ex.map(({ id }) => mkItem(id, ph.deload)),
  };
  warm = null; save(); open();
};
function mkItem(id, deload) {
  const t = E.target(S, id, deload);
  return { ex: id, planned: t.sets, kind: t.kind, note: t.note, sets: t.reps.map(r => ({ w: t.w, r, t: r, done: false, at: 0 })) };
}
act.woOpen = () => { unlockAudio(); open(); };
function open() {
  result = null; sel = null; shown = null;
  root().inert = false; root().classList.add('on'); $('#app').inert = true;
  wake(true); draw(); root().scrollTop = 0;
  clearInterval(timer); timer = setInterval(loop, 200);
}
export function minimize() {
  if (hold) hold = null;
  if (warm) { warm = null; }
  root().classList.remove('on'); root().inert = true; $('#app').inert = false;
  clearInterval(timer); wake(false); bus.render();
}
act.woMin = minimize;

/* ——— Отрисовка ——— */
function draw() {
  const el = root();
  if (result) el.innerHTML = finish();
  else if (!A()) return minimize();
  else el.innerHTML = A().warm ? warmup() : exercise();
  mountFigures(el);
}
const head = mid => `<div class="row"><button class="ib" data-a="woMin" aria-label="Свернуть тренировку">${icon('down')}</button>${mid}</div>`;

function warmup() {
  const i = warm?.i ?? 0, w = WARMUP[i], left = warm ? warm.left : w.s;
  return `<div class="wo">${head(`<div class="segs">${WARMUP.map((_, k) => `<button tabindex="-1" aria-hidden="true"><i style="--p:${k < i ? 100 : 0}%"></i></button>`).join('')}</div><button class="chip" data-a="woSkipWarm">Пропустить</button>`)}
    <div class="stage swapin">${figure(w.a)}</div><p class="mut">Разминка, ${i + 1} из ${WARMUP.length}</p><h2>${w.n}</h2><p class="mut mt8">${w.h}</p>
    <div class="rest hold mt20">${ring(left, w.s, { size: 104, w: 9, inner: `<span class="num" id="tm">${Math.ceil(left)}</span>` })}<div class="grow col gap8"><button class="btn primary" data-a="warmGo">${icon(warm?.end ? 'stop' : 'play')}${warm?.end ? 'Пауза' : warm ? 'Продолжить' : 'Начать'}</button><button class="btn ghost" data-a="warmNext">Дальше</button></div></div></div>`;
}
act.warmGo = () => { unlockAudio(); warm ??= { i: 0, left: WARMUP[0].s, end: 0 }; if (warm.end) { warm.left = Math.max(0, (warm.end - Date.now()) / 1000); warm.end = 0; } else warm.end = Date.now() + warm.left * 1000; draw(); };
act.warmNext = () => {
  const run = !!warm?.end, i = (warm?.i ?? 0) + 1;
  if (i >= WARMUP.length) return act.woSkipWarm();
  warm = { i, left: WARMUP[i].s, end: run ? Date.now() + WARMUP[i].s * 1000 : 0 }; draw();
};
act.woSkipWarm = () => { warm = null; A().warm = false; A().start = Date.now(); save(); chime('go'); draw(); };

const plates = w => { let r = (w - 20) / 2; const o = []; for (const p of [25, 20, 15, 10, 5, 2.5, 1.25]) while (r >= p - 1e-9) { o.push(f1(p, 2)); r -= p; } return o.join(' + '); };
function exercise() {
  const a = A(), it = a.items[a.cur], e = EX[it.ex], si = sel ?? curSet(it), s = it.sets[si], rest = a.restUntil > Date.now(), step = E.stepOf(e), fresh = shown !== a.cur + it.ex;
  shown = a.cur + it.ex;
  const last = E.pastItems(S, it.ex).find(i => !i.deload), done = allDone(it), every = a.items.every(allDone);
  const ramp = e.load === 'bar' && s.w >= 40 && !it.sets.some(x => x.done) ? `Разминочные: 20 × 10, ${f1(Math.round(s.w * .5 / 2.5) * 2.5)} × 5, ${f1(Math.round(s.w * .75 / 2.5) * 2.5)} × 3` : '';
  let bottom;
  if (rest) bottom = `<div class="rest">${ring((a.restUntil - Date.now()) / 1000, a.restLen, { size: 124, w: 10, inner: `<span class="num" id="tm">${mmss(Math.ceil((a.restUntil - Date.now()) / 1000))}</span>` })}<div class="grow col gap8"><span class="mut sm">Отдых. Дальше подход ${si + 1}: <b style="color:var(--tx)">${setTxt(e, s.w, s.r)}</b></span><button class="btn ghost" data-a="restAdd">+30 секунд</button><button class="btn ghost" data-a="restSkip">Я готов</button></div></div>`;
  else if (hold) bottom = `<div class="rest hold">${ring((Date.now() - hold.t0) / 1000, hold.len, { size: 124, w: 10, inner: '<span class="num" id="tm">0</span>' })}<div class="grow col gap8"><span class="mut sm">Держи ${hold.len} секунд</span><button class="btn primary" data-a="holdStop">${icon('stop')}Закончить</button></div></div>`;
  else if (done && sel === null) bottom = every ? `<button class="btn primary" data-a="woFinish">${icon('medal')}Завершить тренировку</button>` : `<button class="btn primary" data-a="woNext">Дальше: ${EX[a.items[nextIdx()].ex].name}</button>`;
  else bottom = `<div class="row" style="align-items:flex-start">${E.loadable(e) || e.load === 'db' ? stepper('sw', e.load === 'db2' ? 'кг в каждой руке' : e.load === 'pack' ? 'рюкзак, кг' : 'вес, кг', s.w, step, { max: 500, cls: 'grow' }) : ''}${stepper('sr', e.time ? 'секунд' : e.side ? 'повторов на сторону' : 'повторов', s.r, e.time ? 5 : 1, { max: 600, cls: 'grow' })}</div>
    ${e.load === 'bar' ? `<p class="mut sm center mt8" id="plt">${plateTxt(s.w)}</p>` : ''}
    ${e.time && !s.done ? `<button class="btn primary mt12" data-a="holdGo">${icon('play')}Засечь время</button>` : `<button class="btn primary mt12" data-a="setDone">${icon('check')}${s.done ? 'Сохранить подход' : `Подход ${si + 1} готов`}</button>`}${s.done ? '<button class="btn ghost mt8" data-a="setUndo">Отменить подход</button>' : ''}`;
  return `<div class="wo">${head(`<div class="segs">${a.items.map((x, i) => `<button class="${i === a.cur ? 'cur' : ''}" data-a="woGo" data-i="${i}" aria-label="${EX[x.ex].name}" ${i === a.cur ? 'aria-current="step"' : ''}><i style="--p:${x.sets.filter(q => q.done).length / x.sets.length * 100}%"></i></button>`).join('')}</div><button class="ib" data-a="woFinish" aria-label="Завершить тренировку">${icon('check')}</button>`)}
    <div class="stage ${fresh ? 'swapin' : ''}">${figure(e.anim)}</div>
    <div class="row sb" style="align-items:flex-start"><h2 class="grow">${e.name}</h2><button class="ib" data-a="exInfo" data-wo="1" data-id="${it.ex}" aria-label="Техника">${icon('info')}</button><button class="ib" data-a="woSwap" aria-label="Заменить упражнение">${icon('swap')}</button></div>
    <p class="sm mt8 ${it.kind === 'up' ? 'tag' : 'mut'}">${it.kind === 'up' ? icon('up') : ''}${it.note}</p>${last ? `<p class="mut sm">Прошлый раз: ${last.sets.map(x => setTxt(e, x.w, x.r)).join(', ')}</p>` : ''}${ramp ? `<p class="mut sm">${ramp}</p>` : ''}
    <div class="sets">${it.sets.map((x, i) => `<button class="${x.done ? 'done' : ''} ${i === si && (!done || sel !== null) ? 'cur' : ''}" data-a="setSel" data-i="${i}" aria-label="Подход ${i + 1}${x.done ? ', выполнен' : ''}"><b>${x.r}${e.time ? ' с' : ''}</b>${x.w ? `${f1(x.w, 2)} кг` : `подход ${i + 1}`}</button>`).join('')}${it.sets.length < 6 ? `<button style="flex:0 0 46px;display:grid;place-items:center" data-a="setAdd" aria-label="Добавить подход">${icon('plus')}</button>` : ''}</div>${bottom}</div>`;
}
const plateTxt = w => (w < 20 ? 'Гриф легче 20 кг' : w === 20 ? 'Пустой гриф' : `На каждую сторону: ${plates(w)}`);
document.addEventListener('input', e => { if (e.target.id === 'sw' && $('#plt')) $('#plt').textContent = plateTxt(valOf('sw')); });
const nextIdx = () => { const a = A(), n = a.items.length; for (let k = 1; k <= n; k++) { const i = (a.cur + k) % n; if (!allDone(a.items[i])) return i; } return a.cur; };

/* ——— Подходы ——— */
function keep() { // не теряем введённые, но не подтверждённые цифры
  const it = A()?.items[A().cur]; if (!it || !$('#sr')) return;
  const s = it.sets[sel ?? curSet(it)];
  if (!s.done) { if ($('#sw')) s.w = valOf('sw', s.w); s.r = Math.round(valOf('sr', s.r)); }
}
act.woGo = b => { keep(); hold = null; sel = null; A().cur = +b.dataset.i; A().restUntil = 0; save(); draw(); };
act.woNext = () => { sel = null; A().cur = nextIdx(); save(); draw(); };
act.setSel = b => { keep(); hold = null; const i = +b.dataset.i; sel = sel === i ? null : i; A().restUntil = 0; save(); draw(); };
act.setAdd = () => { keep(); const it = A().items[A().cur], l = it.sets.at(-1); it.sets.push({ ...l, done: false, at: 0 }); sel = null; A().restUntil = 0; save(); draw(); };
act.setUndo = () => { const it = A().items[A().cur]; it.sets[sel].done = false; sel = null; save(); draw(); };
act.setDone = () => { unlockAudio(); const it = A().items[A().cur], s = it.sets[sel ?? curSet(it)]; complete($('#sw') ? valOf('sw', s.w) : s.w, Math.round(valOf('sr', s.r))); };
function complete(w, r) {
  const a = A(), it = a.items[a.cur], e = EX[it.ex], i = sel ?? curSet(it), s = it.sets[i], edit = s.done;
  if (!r) return toast('Ноль повторов не запишешь', 'alert');
  Object.assign(s, { w, r, done: true, at: s.at || Date.now() });
  if (!edit) for (const x of it.sets) if (!x.done && x.w !== w) x.w = w; // новый вес переносим на следующие подходы
  sel = null; hold = null;
  if (!edit) {
    const best = E.records(S)[it.ex];
    const isPr = best && !a.deload && E.score(e, w, r) > best.v + 1e-6 && !it.sets.some((x, k) => k !== i && x.done && E.score(e, x.w, x.r) >= E.score(e, w, r));
    if (isPr) { chime('win'); confetti(60); toast(`Рекорд: ${setTxt(e, w, r)}`, 'medal'); } else chime('done');
    if (!a.items.every(allDone)) {
      a.restLen = e.rest; a.restUntil = Date.now() + e.rest * 1000; lastBeep = 0;
      if (allDone(it)) a.cur = nextIdx();
    }
  }
  save(); draw();
}
act.holdGo = () => { unlockAudio(); const it = A().items[A().cur], len = Math.max(5, Math.round(valOf('sr', 30))); it.sets[sel ?? curSet(it)].r = len; hold = { t0: Date.now(), len }; lastBeep = 0; chime('tick'); draw(); };
act.holdStop = () => { const t = Math.floor((Date.now() - hold.t0) / 1000); if (t < 3) { hold = null; return draw(); } complete(0, Math.min(t, hold.len)); };
act.restAdd = () => { const a = A(); a.restUntil += 3e4; a.restLen += 30; save(); draw(); };
act.restSkip = () => { A().restUntil = 0; save(); draw(); };

/* ——— Таймеры: считаем от часов, поэтому свёрнутое приложение не сбивает время ——— */
function setRing(v, max, txt) {
  const tm = $('#tm', root()), c = $('.r-fg', root()); if (!tm) return;
  if (tm.textContent !== txt) tm.textContent = txt;
  const len = +c.getAttribute('stroke-dasharray'); c.removeAttribute('opacity'); c.setAttribute('stroke-dashoffset', len * (1 - Math.max(0, Math.min(1, v / max))));
}
function tickDown(left) { const s = Math.ceil(left); if (s <= 3 && s > 0 && s !== lastBeep) { lastBeep = s; chime('tick'); } }
function loop() {
  const a = A(); if (!isOpen() || !a || result) return;
  if (a.warm) {
    if (!warm?.end) return;
    const l = (warm.end - Date.now()) / 1000; tickDown(l);
    if (l <= 0) { chime('go'); lastBeep = 0; act.warmNext(); } else setRing(l, WARMUP[warm.i].s, String(Math.ceil(l)));
  } else if (hold) {
    const t = (Date.now() - hold.t0) / 1000; tickDown(hold.len - t);
    if (t >= hold.len) { const l = hold.len; chime('go'); complete(0, l); } else setRing(t, hold.len, String(Math.floor(t)));
  } else if (a.restUntil) {
    const l = (a.restUntil - Date.now()) / 1000; tickDown(l);
    if (l <= 0) { a.restUntil = 0; save(); if (l > -30) chime('go'); draw(); } else setRing(l, a.restLen, mmss(Math.ceil(l)));
  }
}

/* ——— Замена упражнения и завершение ——— */
act.woSwap = () => {
  const a = A(), it = a.items[a.cur], e = EX[it.ex], alts = E.alternatives(S, it.ex, a.items.map(i => i.ex));
  sheet(`<h2 class="sh-t">Заменить упражнение</h2><p class="mut sm">Только на сегодня. Насовсем меняется на экране «План».${it.sets.some(s => s.done) ? ' Выполненные подходы этого упражнения не сохранятся.' : ''}</p><div class="list mt12">${alts.map(x => `<button class="exr" data-a="woSwapTo" data-id="${x.id}">${figure(x.anim, 'still')}<span class="grow"><b>${x.name}</b><span class="mut sm">${x.range[0]}–${x.range[1]} ${e.time ? '' : 'повторов'}</span></span></button>`).join('') || '<div class="empty">Других вариантов под твой инвентарь нет</div>'}</div><button class="btn ghost mt12" data-a="woDrop">Пропустить упражнение</button>`, { after: mountFigures });
};
act.woSwapTo = b => { const a = A(); a.items[a.cur] = mkItem(b.dataset.id, a.deload); a.restUntil = 0; sel = null; hold = null; closeSheet(); save(); draw(); };
act.woDrop = () => {
  const a = A(); if (a.items.length === 1) return toast('Это последнее упражнение', 'alert');
  if (a.items[a.cur].sets.some(s => s.done)) { a.items[a.cur].sets = a.items[a.cur].sets.filter(s => s.done); a.cur = nextIdx(); } else { a.items.splice(a.cur, 1); a.cur = Math.min(a.cur, a.items.length - 1); }
  a.restUntil = 0; sel = null; hold = null; closeSheet(); save(); draw();
};
act.woFinish = () => {
  const a = A(), sets = a.items.flatMap(i => i.sets), n = sets.filter(s => s.done).length;
  if (!n) return confirmSheet('Закончить без подходов?', 'Ты ещё ничего не записал. Тренировка не сохранится.', 'Отменить тренировку', () => { S.active = null; save(); minimize(); }, true);
  if (n < sets.length) return confirmSheet('Закончить сейчас?', `Сделано ${n} из ${sets.length} подходов. Они сохранятся, и это тоже считается.`, 'Завершить тренировку', end);
  end();
};
function end() {
  result = E.finishWorkout(S); hold = null; sel = null; save(); draw(); root().scrollTop = 0;
  countUp(root()); confetti(150); chime('win'); awardToast(result.awards);
}
const PRAISE = ['Мощно!', 'Есть!', 'Красава!', 'Готово!', 'Вот это да!'];
function finish() {
  const { w, prs, next, ton } = result, ups = next.filter(n => n.up), more = next.filter(n => n.t.kind === 'up'), downs = next.filter(n => n.down);
  return `<div class="wo fin"><div class="mt28"></div><div class="boom">${PRAISE[S.workouts.length % PRAISE.length]}</div><p class="mut mt12">${dLong(w.date)}, тренировка ${'ABC'[w.day]}</p>
    <div class="g3 mt28"><div class="st"><b class="num" data-count="${w.dur}">${w.dur}</b><span>${plural(w.dur, 'минута', 'минуты', 'минут')}</span></div><div class="st"><b class="num" data-count="${ton}">${f0(ton)}</b><span>кг поднято</span></div><div class="st"><b class="num" data-count="${prs.length}">${prs.length}</b><span>${plural(prs.length, 'рекорд', 'рекорда', 'рекордов')}</span></div></div>
    <div class="mt20">${prs.map(p => `<div class="pr">${icon('medal')}<div class="grow">${EX[p.ex].name}<br><span class="mut sm">было ${setTxt(EX[p.ex], p.old.w, p.old.r)}</span></div><b class="num" style="font-size:25px">${setTxt(EX[p.ex], p.now.w, p.now.r)}</b></div>`).join('')}</div>
    ${ups.concat(downs).length || more.length ? `<div class="panel mt20" style="text-align:left"><h3 class="sec-t">В следующий раз</h3><div class="list">${ups.map(n => `<div><span class="grow">${EX[n.ex].name}: максимум взят<br><span class="mut sm">Дальше: ${EX[n.up].name}</span></span><button class="btn primary fit" data-a="fixVar" data-from="${n.ex}" data-to="${n.up}">Перейти</button></div>`).join('')}${downs.map(n => `<div><span class="grow">${EX[n.ex].name}: пока тяжело<br><span class="mut sm">Проще: ${EX[n.down].name}</span></span><button class="btn ghost fit" data-a="fixVar" data-from="${n.ex}" data-to="${n.down}">Упростить</button></div>`).join('')}${more.map(n => `<div><span class="grow">${EX[n.ex].name}</span><span class="tag">${icon('up')}${f1(n.t.w, 2)} кг</span></div>`).join('')}</div></div>` : ''}
    <div class="coach" style="text-align:left">${icon('bowl')}<div><b>Теперь еда</b><span class="sm mut">Поешь в ближайшие два часа: белок и углеводы, например рис с курицей. Без профицита калорий мышцам не из чего расти.</span></div></div>
    <div style="flex:1"></div><button class="btn primary mt20" data-a="woClose">На главную</button></div>`;
}
act.fixVar = b => { E.setVariant(S, result.w.place, b.dataset.from, b.dataset.to); const aw = E.checkAwards(S); save(); const s = document.createElement('span'); s.className = 'tag'; s.innerHTML = icon('check') + 'Заменено'; b.replaceWith(s); awardToast(aw); };
act.woClose = () => { result = null; minimize(); bus.go('today'); };
