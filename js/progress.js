import { S, ymd, addDays, parse } from './store.js';
import { EX, MUSCLES } from './exercises.js';
import * as E from './engine.js';
import { act, bus, icon, sheet, closeSheet, confirmSheet, toast, awardToast, seg, readNum, esc, f0, f1, signed, dShort, dLong, plural, commit, $ } from './ui.js';
import { lineChart, kg } from './charts.js';
import { setTxt } from './plan.js';

let tab = 'w', range = 90, exSel = null, month = 0;
act.pTab = b => { tab = b.dataset.v; bus.render(true); };
act.pRange = b => { range = +b.dataset.v; bus.render(); };
act.pMonth = b => { month = Math.min(0, month + +b.dataset.d); bus.render(); };
const st = (v, t, c = '') => `<div class="st"><b class="num" ${c}>${v}</b><span>${t}</span></div>`;

export function progress() {
  const v = { w: weight, s: strength, b: body, h: history }[tab]();
  return { html: `<h1 class="page-t">Прогресс</h1><div class="mt20">${seg('pTab', tab, [['w', 'Вес'], ['s', 'Сила'], ['b', 'Тело'], ['h', 'История']])}</div>${v.html}`, after: v.after };
}

function weight() {
  const all = E.trend(S.weights, S.profile.created), from = addDays(ymd(), -range), d = all.filter(x => x.date >= from), r = E.rate(S), fc = E.forecast(S), goal = S.profile.startW + S.profile.goal;
  if (!all.length) return { html: `<div class="empty mt20"><b>Пока нет взвешиваний</b>Запиши первый вес, и здесь появится график с прогнозом</div><button class="btn primary" data-a="weigh">Записать вес</button>` };
  return {
    html: `<div class="g2 mt20">${st(f1(E.curWeight(S)), 'кг сейчас, сглаженно')}${st(signed(E.gained(S)) || '0', 'кг с начала')}${st(r === null ? '–' : signed(r) || '0', r === null ? 'темп: нужны 10 дней взвешиваний' : `кг в неделю, цель ${f1(E.PACE.lo)}–${f1(E.PACE.hi)}`)}${st(fc.done ? 'Есть!' : dShort(fc.date), fc.done ? 'цель взята' : `${parse(fc.date).getFullYear()} год, ${fc.real ? 'при твоём темпе' : 'при плановом темпе'}`)}</div>
    <section class="panel mt20"><div class="row sb"><b>Вес и тренд</b><div class="row" style="gap:4px">${[[30, 'Месяц'], [90, '3 мес'], [3650, 'Всё']].map(([v, t]) => `<button class="chip" style="padding:4px 11px" data-a="pRange" data-v="${v}" aria-pressed="${range === v}">${t}</button>`).join('')}</div></div>
      ${d.length ? '<div class="chart mt20" id="cw"></div><p class="mut xs mt8">Серые точки – взвешивания, линия – тренд без скачков воды</p>' : '<div class="empty">За этот срок взвешиваний нет</div>'}<button class="btn ghost mt12" data-a="weigh">${icon('scale')}Записать вес</button></section>
    <section class="sec"><h2 class="sec-t">Взвешивания</h2><div class="list">${[...S.weights].reverse().slice(0, 12).map((w, i, a) => `<div style="min-height:52px"><span class="grow mut">${dLong(w.date)}</span>${a[i + 1] ? `<span class="mut sm">${signed(E.round1(w.kg - a[i + 1].kg)) || '0'}</span>` : ''}<b class="num" style="font-size:22px">${f1(w.kg)}</b><button class="ib bare" style="width:40px" data-a="wDel" data-v="${w.date}" aria-label="Удалить ${dLong(w.date)}">${icon('x', 'mut')}</button></div>`).join('')}</div></section>`,
    after: r => d.length && lineChart($('#cw', r), d.map(x => ({ date: x.date, y: x.t, dot: x.kg })), { goal, fmt: kg, label: 'Вес' }),
  };
}
act.wDel = b => { const i = S.weights.findIndex(w => w.date === b.dataset.v), [w] = S.weights.splice(i, 1); commit(); toast('Взвешивание удалено', 'trash', () => { S.weights.splice(i, 0, w); commit(); }); };

function strength() {
  const rec = E.records(S), ids = Object.keys(rec).filter(id => EX[id]).sort((a, b) => E.strengthSeries(S, b).length - E.strengthSeries(S, a).length);
  if (!ids.length) return { html: `<div class="empty mt20"><b>Здесь будет твоя сила</b>После первой тренировки появятся графики и рекорды по каждому упражнению</div>` };
  if (!rec[exSel]) exSel = ids[0];
  const e = EX[exSel], raw = E.strengthSeries(S, exSel), first = raw[0]?.v || 1, gym = E.isGymLoad(e);
  const ser = gym || e.time ? raw : raw.map(x => ({ ...x, v: Math.round(x.v / first * 1000) / 10 })), fmt = v => (gym ? kg(v) : e.time ? `${f0(v)} сек` : `${f1(v)}%`);
  const m = E.muscleSets(S), stt = E.stats(S);
  return {
    html: `<div class="g2 mt20">${st(stt.prs, plural(stt.prs, 'личный рекорд', 'личных рекорда', 'личных рекордов'))}${st(stt.ton >= 1000 ? f1(stt.ton / 1000) : f0(stt.ton), stt.ton >= 1000 ? 'тонн поднято всего' : 'кг поднято всего')}</div>
    <section class="panel mt20"><label class="f">Упражнение<select id="exSel">${ids.map(i => `<option value="${i}" ${i === exSel ? 'selected' : ''}>${EX[i].name}</option>`).join('')}</select></label>
      ${ser.length ? `<div class="chart mt28" id="cs"></div><p class="mut xs mt8">${gym ? 'Расчётный максимум на один повтор' : e.time ? 'Лучшее удержание' : 'Сила относительно первой тренировки: учитывает повторы и добавленный вес'}</p>` : '<p class="mut sm mt12">Пока были только лёгкие тренировки</p>'}
      <p class="tag mt12">${icon('medal')}Рекорд: ${setTxt(e, rec[exSel].w, rec[exSel].r)}, ${dShort(rec[exSel].date)}</p></section>
    <section class="sec"><h2 class="sec-t">Нагрузка по мышцам за 7 дней</h2><p class="mut sm" style="margin:-6px 0 12px">Подходы. Отметка – 8 в неделю: от неё рост идёт уверенно</p>${Object.entries(MUSCLES).map(([k, n]) => `<div class="msl"><span>${n}</span><span class="bar"><i style="width:${Math.min(100, (m[k] || 0) / 16 * 100)}%"></i></span><b class="num" style="font-size:19px">${f1(m[k] || 0)}</b></div>`).join('')}</section>
    <section class="sec"><h2 class="sec-t">Рекорды</h2><div class="list">${ids.map(i => `<button data-a="exInfo" data-id="${i}"><span class="grow">${EX[i].name}<br><span class="mut sm">${dLong(rec[i].date)}</span></span><b class="num" style="font-size:21px">${setTxt(EX[i], rec[i].w, rec[i].r)}</b></button>`).join('')}</div></section>`,
    after: r => { $('#exSel', r).onchange = ev => { exSel = ev.target.value; bus.render(); }; if (ser.length) lineChart($('#cs', r), ser.map(x => ({ date: x.date, y: x.v })), { fmt, h: 180, minPad: gym ? 2 : 5, label: e.name }); },
  };
}

const MF = [['chest', 'Грудь'], ['arms', 'Рука, бицепс'], ['shoulders', 'Плечи'], ['waist', 'Талия'], ['thigh', 'Бедро']];
let mSel = 'arms';
function body() {
  const have = MF.filter(([k]) => S.measurements.some(m => m[k]));
  if (!have.length) return { html: `<div class="empty mt20"><b>Замеров пока нет</b>Снимай раз в месяц: видно, растут мышцы или только живот</div><button class="btn primary" data-a="measure">${icon('ruler')}Снять замеры</button>` };
  if (!have.some(([k]) => k === mSel)) mSel = have[0][0];
  const ser = k => S.measurements.filter(m => m[k]).map(m => ({ date: m.date, y: m[k] })), d = ser(mSel);
  return {
    html: `<section class="list mt20">${have.map(([k, n]) => { const s = ser(k), df = E.round1(s.at(-1).y - s[0].y); return `<button data-a="mSel" data-v="${k}" aria-pressed="${k === mSel}"><span class="grow">${n}</span>${s.length > 1 ? `<span class="mut sm">${signed(df) || '0'} см</span>` : ''}<b class="num" style="font-size:28px;${k === mSel ? 'color:var(--ac)' : ''}">${f1(s.at(-1).y)}</b></button>`; }).join('')}</section>
    <section class="panel mt12"><b>${MF.find(([k]) => k === mSel)[1]}, см</b><div class="chart mt20" id="cb"></div></section><button class="btn primary mt20" data-a="measure">${icon('ruler')}Новые замеры</button>
    <section class="sec"><h2 class="sec-t">Все замеры</h2><div class="list sm">${[...S.measurements].reverse().map(m => `<div><span class="mut" style="width:62px">${dShort(m.date)}</span><span class="grow">${MF.filter(([k]) => m[k]).map(([k, n]) => `${n.split(',')[0].toLowerCase()} ${f1(m[k])}`).join(', ')}</span><button class="ib bare" style="width:40px" data-a="mDel" data-v="${m.date}" aria-label="Удалить замеры ${dShort(m.date)}">${icon('x', 'mut')}</button></div>`).join('')}</div></section>`,
    after: r => lineChart($('#cb', r), d, { fmt: v => `${f1(v)} см`, h: 170, label: 'Замеры' }),
  };
}
act.mSel = b => { mSel = b.dataset.v; bus.render(); };
act.mDel = b => { const i = S.measurements.findIndex(m => m.date === b.dataset.v), [m] = S.measurements.splice(i, 1); commit(); toast('Замеры удалены', 'trash', () => { S.measurements.splice(i, 0, m); commit(); }); };
act.measure = () => {
  const l = S.measurements.at(-1) || {};
  sheet(`<h2 class="sh-t">Замеры</h2><p class="mut sm">Утром, мышцы расслаблены. Заполни, что можешь, в сантиметрах</p><div class="g2 mt20">${MF.map(([k, n]) => `<label class="f">${n}<input id="m_${k}" inputmode="decimal" placeholder="${l[k] ? f1(l[k]) : ''}"></label>`).join('')}</div><button class="btn primary mt20" data-a="measureSave">Сохранить</button>`);
};
act.measureSave = () => {
  const m = {};
  for (const [k, n] of MF) { const s = $('#m_' + k).value.trim(); if (!s) continue; const v = readNum(s); if (!v || v < 10 || v > 250) return toast(`${n}: проверь число`, 'alert'); m[k] = E.round1(v); }
  if (!Object.keys(m).length) return toast('Заполни хотя бы одно поле', 'alert');
  const t = ymd(), old = S.measurements.find(x => x.date === t);
  if (old) Object.assign(old, m); else S.measurements.push({ date: t, ...m });
  const aw = E.checkAwards(S); closeSheet(); commit(); toast('Замеры сохранены', 'ruler'); awardToast(aw);
};

function history() {
  const now = new Date(), a = new Date(now.getFullYear(), now.getMonth() + month, 1, 12), y = a.getFullYear(), mo = a.getMonth(), n = new Date(y, mo + 1, 0).getDate(), off = (a.getDay() + 6) % 7, done = new Set(E.allDates(S)), t = ymd();
  const list = [...S.workouts].reverse(), old = S.legacy.history, total = E.stats(S).n;
  return {
    html: `<section class="panel mt20"><div class="row sb"><button class="ib bare" data-a="pMonth" data-d="-1" aria-label="Предыдущий месяц">${icon('left')}</button><b style="text-transform:capitalize">${a.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }).replace(' г.', '')}</b><button class="ib bare" data-a="pMonth" data-d="1" aria-label="Следующий месяц" ${month === 0 ? 'disabled style="opacity:.3"' : ''}>${icon('right')}</button></div>
      <div class="cal mt12">${['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map(d => `<span>${d}</span>`).join('')}${'<i></i>'.repeat(off)}${Array.from({ length: n }, (_, i) => { const d = ymd(new Date(y, mo, i + 1)); return `<i class="${done.has(d) ? 'd' : ''} ${d === t ? 't' : ''}">${i + 1}</i>`; }).join('')}</div></section>
    <section class="sec"><h2 class="sec-t">${total ? `${total} ${plural(total, 'тренировка', 'тренировки', 'тренировок')}` : 'Тренировки'}</h2>${list.length || old.length ? `<div class="list">${list.slice(0, 40).map(w => `<button data-a="woInfo" data-id="${w.id}"><span class="num" style="font-size:36px;color:var(--ac);width:26px">${'ABC'[w.day]}</span><span class="grow">${dLong(w.date)}<br><span class="mut sm">${w.dur} мин, ${f0(E.tonnage(w.items, E.curWeight(S)))} кг${w.prs ? `, ${w.prs} ${plural(w.prs, 'рекорд', 'рекорда', 'рекордов')}` : ''}</span></span>${icon('right', 'mut')}</button>`).join('')}${old.slice(0, 20).map(h => `<div><span class="grow">${esc(h.title)}<br><span class="mut sm">${dLong(h.date)}, старая программа</span></span></div>`).join('')}</div>` : '<div class="empty"><b>Начни с первой</b>Все тренировки сохранятся здесь</div>'}</section>`,
  };
}
act.woInfo = b => {
  const w = S.workouts.find(x => x.id === +b.dataset.id);
  sheet(`<h2 class="sh-t">Тренировка ${'ABC'[w.day]}</h2><p class="mut">${dLong(w.date)}, ${w.dur} мин, ${w.place === 'gym' ? 'в зале' : 'дома'}${w.deload ? ', лёгкая неделя' : ''}</p><div class="list mt12">${w.items.filter(i => EX[i.ex]).map(i => `<div><span class="grow">${EX[i.ex].name}<br><span class="mut sm">${i.sets.map(x => setTxt(EX[i.ex], x.w, x.r)).join(' · ')}</span></span></div>`).join('')}</div><button class="btn ghost mt12" data-a="woDel" data-id="${w.id}">${icon('trash')}Удалить тренировку</button>`);
};
act.woDel = b => confirmSheet('Удалить тренировку?', 'Подходы и рекорды из неё пропадут из статистики.', 'Удалить', () => { S.workouts = S.workouts.filter(w => w.id !== +b.dataset.id); commit(); toast('Тренировка удалена', 'trash'); }, true);

export function awards() {
  const lv = E.level(S), stt = E.stats(S), got = Object.keys(S.ach).filter(id => E.AWARDS.some(a => a.id === id)).length;
  return {
    html: `<h1 class="page-t">${lv.rank}</h1><div><div class="xp"><i style="width:${(lv.xp - lv.from) / (lv.to - lv.from) * 100}%"></i></div><div class="row sb sm mut"><span>Уровень ${lv.n}</span><span>ещё ${f0(lv.to - lv.xp)} очков</span></div><p class="mut sm mt12">Очки дают тренировки, рекорды, взвешивания, выполненная норма калорий и каждый набранный килограмм.</p></div>
    ${['Масса', 'Сила', 'Дисциплина', 'Объём'].map(g => `<section class="sec"><h2 class="sec-t">${g}</h2><div class="aws">${E.AWARDS.filter(a => a.group === g).map(a => { const on = S.ach[a.id], c = Math.min(a.goal, a.cur(stt)); return `<button class="aw ${on ? 'on' : ''}" data-a="award" data-id="${a.id}"><span class="disc" style="--p:${Math.floor(c / a.goal * 100)}%"><span>${icon(a.icon)}</span></span>${a.title}</button>`; }).join('')}</div></section>`).join('')}<p class="foot">Открыто ${got} из ${E.AWARDS.length}</p>`,
  };
}
act.award = b => {
  const a = E.AWARDS.find(x => x.id === b.dataset.id), on = S.ach[a.id], c = Math.min(a.goal, a.cur(E.stats(S)));
  sheet(`<div class="aw ${on ? 'on' : ''} mt20" style="font-size:16px"><span class="disc" style="--p:${c / a.goal * 100}%;transform:scale(1.35);margin:18px auto 34px"><span>${icon(a.icon)}</span></span></div><h2 class="sh-t center" style="margin-right:0">${a.title}</h2><p class="center mut">${a.desc}</p><p class="center mt12">${on ? `Получена ${dLong(on)}` : `Сейчас ${f1(c)} из ${f0(a.goal)}`}</p>`);
};
