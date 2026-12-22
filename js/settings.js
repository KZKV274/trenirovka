import { S, ymd, normalize, replaceState, fresh, save } from './store.js';
import * as E from './engine.js';
import { act, bus, icon, sheet, closeSheet, confirmSheet, toast, seg, stepper, valOf, f0, dLong, commit, $, $$ } from './ui.js';

export const ACT = [[1.4, 'Сидячая работа или учёба'], [1.55, 'Много хожу, на ногах'], [1.7, 'Физическая работа']];
export const DAYS = [[1, 'Пн'], [2, 'Вт'], [3, 'Ср'], [4, 'Чт'], [5, 'Пт'], [6, 'Сб'], [0, 'Вс']];
const sw = (k, on, t, sub) => `<label class="row" style="cursor:pointer"><span class="grow">${t}${sub ? `<br><span class="mut sm">${sub}</span>` : ''}</span><span class="sw"><input type="checkbox" data-sw="${k}" ${on ? 'checked' : ''}><i></i></span></label>`;

act.settings = () => {
  const p = S.profile, n = E.nutrition(S);
  sheet(`<h2 class="sh-t">Настройки</h2>
    <h3 class="sec-t mt12">Цель и тело</h3><div class="g2">${stepper('sGoal', 'набрать, кг', p.goal, 1, { min: 1, max: 25 })}${stepper('sStart', 'старт, кг', p.startW, .5, { min: 30, max: 250 })}${stepper('sH', 'рост, см', p.height, 1, { min: 130, max: 220 })}${stepper('sAge', 'возраст', p.age, 1, { min: 12, max: 90 })}</div>
    <div class="mt12">${seg('sSex', p.sex, [['m', 'Мужчина'], ['f', 'Женщина']])}</div>
    <label class="f mt12">Активность в жизни<select id="sAct">${ACT.map(([v, t]) => `<option value="${v}" ${v === p.activity ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <p class="mut sm mt8">Норма сейчас: ${f0(n.kcal)} ккал${S.nut.adj ? `, из них поправка ${S.nut.adj > 0 ? '+' : '−'}${Math.abs(S.nut.adj)}` : ''}</p>
    <h3 class="sec-t mt28">Тренировки</h3><p class="mut sm" style="margin-top:-6px">Лучше три дня с перерывом хотя бы в день</p><div class="days mt12">${DAYS.map(([v, t]) => `<button data-a="sDay" data-v="${v}" aria-pressed="${p.days.includes(v)}">${t}</button>`).join('')}</div>
    <div class="g2 mt12" style="align-items:end">${stepper('sDb', 'гантель, кг', p.db, 1, { min: 1, max: 60 })}<label class="f">Время тренировки<input type="time" id="sTime" value="${p.time}" style="min-height:64px"></label></div>
    <div class="list mt8">${sw('bar', p.bar, 'Есть турник и брусья', 'Добавит подтягивания и отжимания на брусьях')}${sw('sound', S.settings.sound, 'Звук таймера')}${sw('vibro', S.settings.vibro, 'Вибрация', 'На iPhone не поддерживается')}
    <button data-a="ics">${icon('cal')}<span class="grow">Напоминания в календарь<br><span class="mut sm">Файл с твоими днями тренировок</span></span></button></div>
    <h3 class="sec-t mt28">Данные</h3><p class="mut sm" style="margin-top:-6px">Хранятся только на этом устройстве. ${S.lastBackup ? `Последняя копия: ${dLong(S.lastBackup)}` : 'Копию ты ещё не сохранял'}</p>
    <div class="list"><button data-a="export">${icon('save')}<span class="grow">Сохранить копию</span></button><button data-a="import">${icon('load')}<span class="grow">Восстановить из копии</span></button><button data-a="wipe" style="color:var(--bad)">${icon('trash')}<span class="grow">Стереть всё</span></button></div>`, {
    after: r => {
      $$('[data-sw]', r).forEach(c => { c.onchange = () => { const k = c.dataset.sw; if (k === 'bar') S.profile.bar = c.checked; else S.settings[k] = c.checked; save(); }; });
    },
    onClose: () => bus.render(),
  });
  const live = () => {
    if (!$('#sGoal')) return;
    Object.assign(p, { goal: valOf('sGoal', p.goal), startW: valOf('sStart', p.startW), height: valOf('sH', p.height), age: Math.round(valOf('sAge', p.age)), db: valOf('sDb', p.db), activity: +$('#sAct').value, time: $('#sTime').value || p.time });
    save();
  };
  $('#sheetBody').oninput = live;
};
act.sSex = b => { S.profile.sex = b.dataset.v; $$('[data-a=sSex]').forEach(x => x.setAttribute('aria-pressed', x === b)); save(); };
act.sDay = b => {
  const v = +b.dataset.v, d = S.profile.days;
  if (d.includes(v)) { if (d.length === 1) return toast('Нужен хотя бы один день', 'alert'); d.splice(d.indexOf(v), 1); } else d.push(v);
  b.setAttribute('aria-pressed', d.includes(v)); save();
};

async function give(name, type, text) {
  const file = new File([text], name, { type });
  if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}
act.export = async () => {
  const prev = S.lastBackup; S.lastBackup = ymd();
  const ok = await give(`forma-${ymd()}.json`, 'application/json', JSON.stringify(S));
  if (!ok) S.lastBackup = prev;
  commit(); if (ok) toast('Копия готова. Храни её вне телефона', 'save');
};
act.import = () => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = async () => {
    let d; try { d = JSON.parse(await i.files[0].text()); } catch { d = null; }
    if (d?.v !== 2 || !d.profile) return toast('Это не копия «ФОРМЫ»', 'alert');
    const n = normalize(d);
    confirmSheet('Заменить данные?', `В копии ${n.workouts.length} тренировок и ${n.weights.length} взвешиваний. Всё, что сейчас в приложении, заменится.`, 'Заменить', () => { replaceState(n); bus.go('today'); toast('Данные восстановлены', 'load'); });
  };
  i.click();
};
act.wipe = () => confirmSheet('Стереть всё?', 'Тренировки, вес, питание и награды удалятся с устройства навсегда. Сначала сохрани копию.', 'Стереть', () => { replaceState(fresh()); location.reload(); }, true);
act.ics = () => {
  const p = S.profile, [h, m] = p.time.split(':'), C = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], d = new Date();
  while (!p.days.includes(d.getDay())) d.setDate(d.getDate() + 1);
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  give('forma.ics', 'text/calendar', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FORMA//RU', 'BEGIN:VEVENT', 'UID:forma-training', `DTSTAMP:${stamp}`, `DTSTART:${ymd(d).replace(/-/g, '')}T${h}${m}00`, 'DURATION:PT1H', `RRULE:FREQ=WEEKLY;BYDAY=${p.days.map(x => C[x]).join(',')}`, 'SUMMARY:Тренировка ФОРМА', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Тренировка через 30 минут', 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'));
};
