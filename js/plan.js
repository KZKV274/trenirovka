import { S } from './store.js';
import { EX, MUSCLES, LOADS } from './exercises.js';
import * as E from './engine.js';
import { act, bus, icon, sheet, closeSheet, seg, commit, toast, f1, dShort, plural } from './ui.js';
import { figure, mountFigures } from './figure.js';
import { estMin } from './today.js';

const unit = e => (e.time ? 'сек' : 'повт.');
export const setTxt = (e, w, r) => `${w ? `${f1(w, 2)} кг × ` : ''}${r}${e.time ? ' сек' : ''}`;

export function plan() {
  const ph = E.phase(S), nx = E.nextDay(S), H = [48, 58, 68, 78, 88, 100, 42];
  return {
    html: `<h1 class="page-t">План</h1><div class="mt20">${seg('place', S.profile.place, [['home', 'Дома'], ['gym', 'В зале']])}</div>
    <section class="sec"><h2 class="sec-t">${ph.deload ? 'Лёгкая неделя' : `Неделя ${ph.week} из 7`}</h2><div class="weeks" aria-hidden="true">${H.map((h, i) => `<i class="${i + 1 < ph.week ? 'on' : i + 1 === ph.week ? 'cur' : ''}" style="height:${h}%;--p:${ph.inWeek / 3 * 100}%"></i>`).join('')}</div>
    <p class="mut sm mt12">Шесть недель нагрузка растёт, на седьмой мышцы и суставы отдыхают. Три тренировки идут по кругу: пропустил день – просто продолжай со следующей.</p></section>
    ${[0, 1, 2].map(i => { const d = E.dayPlan(S, i); return `<section class="day ${i === nx ? 'next' : ''}"><div class="day-h"><span class="let">${'ABC'[i]}</span><div class="grow"><h3>${d.t}</h3><span class="mut sm">${i === nx ? 'Следующая, ' : ''}около ${estMin(d)} минут</span></div><button class="ib" data-a="woStart" data-d="${i}" aria-label="Начать тренировку ${'ABC'[i]}">${icon('play')}</button></div>
      <div class="list">${d.ex.map(({ id }) => { const e = EX[id], t = E.target(S, id, ph.deload); return `<button class="exr" data-a="exInfo" data-id="${id}">${figure(e.anim, 'still')}<span class="grow"><b>${e.name}</b><span class="mut sm">${t.sets} × ${t.reps[0]} ${unit(e)}${e.side ? ' на сторону' : ''}${t.w ? `, ${f1(t.w, 2)} кг` : ''}</span></span>${E.upgradeFor(S, id) ? `<span class="tag">${icon('up')}</span>` : ''}${icon('right', 'mut')}</button>`; }).join('')}</div></section>`; }).join('')}
    <section class="sec"><h2 class="sec-t">Как растёт нагрузка</h2><ol class="cues"><li>Сначала добавляешь повторы: каждый раз хотя бы на один больше.</li><li>Все подходы дошли до верхней границы – приложение добавит вес или предложит упражнение сложнее.</li><li>Два раза подряд не хватило сил – вес снизится, чтобы ты зашёл на него снова.</li></ol></section>`,
  };
}
act.place = b => { S.profile.place = b.dataset.v; commit(); };

export function ladder(id) { // цепочка от самого простого варианта к самому сложному
  let a = id; const seen = new Set();
  while (EX[a].prev && !seen.has(a)) { seen.add(a); a = EX[a].prev[0]; }
  const out = [a]; while (EX[out.at(-1)].next) out.push(EX[out.at(-1)].next);
  return out.includes(id) ? out : [id, ...(EX[id].next ? [EX[id].next] : [])];
}
act.exInfo = b => {
  const id = b.dataset.id, e = EX[id], past = E.pastItems(S, id).slice(0, 5), rec = E.records(S)[id], ld = ladder(id), wo = b.dataset.wo;
  const inPlan = [0, 1, 2].some(i => E.dayPlan(S, i).ex.some(x => x.id === id)) && !wo, alts = inPlan ? E.alternatives(S, id) : [];
  sheet(`<div class="exhead">${figure(e.anim)}</div><h2 class="sh-t">${e.name}</h2>
    <p class="mut sm">${Object.entries(e.m).map(([k, v]) => (v === 1 ? `<b style="color:var(--ac);font-weight:600">${MUSCLES[k]}</b>` : MUSCLES[k])).join(', ')}. ${e.range[0]}–${e.range[1]} ${e.time ? 'секунд' : 'повторов'}${e.side ? ' на каждую сторону' : ''}, отдых ${e.rest} сек${e.load !== 'bw' ? `, ${LOADS[e.load].label}` : ''}</p>
    <ol class="cues mt12">${e.cues.map(c => `<li>${c}</li>`).join('')}</ol>
    ${rec ? `<h3 class="sec-t mt20">Последние подходы</h3><div class="list sm">${past.map(p => `<div style="min-height:44px"><span class="mut" style="width:62px">${dShort(p.date)}</span><span class="grow">${p.sets.map(x => setTxt(e, x.w, x.r)).join(' · ')}</span></div>`).join('')}</div><p class="tag mt8">${icon('medal')}Рекорд: ${setTxt(e, rec.w, rec.r)}, ${dShort(rec.date)}</p>` : ''}
    ${ld.length > 1 ? `<h3 class="sec-t mt20">Лестница сложности</h3>${inPlan ? '<p class="mut sm" style="margin-top:-6px">Нажми на ступень, чтобы перейти на неё</p>' : ''}<div class="ladder mt8">${ld.map(x => (x === id || !inPlan || (EX[x].needBar && !S.profile.bar) ? `<div class="${x === id ? 'on' : ''}">${EX[x].name}</div>` : `<button data-a="variant" data-from="${id}" data-to="${x}">${EX[x].name}</button>`)).join('')}</div>` : ''}
    ${alts.length ? `<h3 class="sec-t mt20">Заменить в программе</h3><div class="row wrapx gap8">${alts.map(x => `<button class="chip" data-a="variant" data-from="${id}" data-to="${x.id}">${x.name}</button>`).join('')}</div>` : ''}`, { after: mountFigures });
};
act.variant = b => { const { from, to } = b.dataset; E.setVariant(S, S.profile.place, from, to); closeSheet(); commit(); toast(`Теперь: ${EX[to].name}`, 'swap'); };
