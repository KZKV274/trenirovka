import { S, save, onSaveFail, ymd } from './store.js';
import { act, bus, $, $$, icon, toast, sheetOpen, closeSheet, countUp } from './ui.js';
import { mountFigures } from './figure.js';
import { today } from './today.js';
import { plan } from './plan.js';
import { food, resetFoodDay } from './food.js';
import { progress, awards } from './progress.js';
import { onboarding } from './onboarding.js';
import './settings.js';
import { isOpen, minimize } from './workout.js';

const TABS = [['today', 'Сегодня', 'home', today], ['plan', 'План', 'dumbbell', plan], ['food', 'Питание', 'bowl', food], ['progress', 'Прогресс', 'chart', progress], ['awards', 'Награды', 'medal', awards]];
let tab = 'today', drawn = ymd();

function render(enter = false) {
  const on = S.profile.onboarded, v = on ? TABS.find(t => t[0] === tab)[3]() : onboarding(), app = $('#app');
  drawn = ymd(); bus.tab = tab;
  document.body.classList.toggle('setup', !on);
  $('#nav').hidden = !on;
  app.className = enter === true ? 'enter' : '';
  if (!on) app.style.padding = 0; else app.style.padding = '';
  const sc = $$('.scroll', app).map(x => x.scrollLeft);
  app.innerHTML = v.html;
  if (enter !== true) { $$('.scroll', app).forEach((x, i) => { x.scrollLeft = sc[i] || 0; }); $$('.barbell', app).forEach(b => b.classList.add('still')); }
  v.after?.(app); mountFigures(app);
  if (enter === true) countUp(app);
  $$('#nav button').forEach((b, i) => { const c = b.dataset.v === tab; if (c) { b.setAttribute('aria-current', 'page'); $('#nav .pill').style.transform = `translateX(${i * 100}%)`; } else b.removeAttribute('aria-current'); });
}
function go(t) { if (t === 'food') resetFoodDay(); tab = t; render(true); scrollTo(0, 0); }
Object.assign(bus, { render: e => render(e), go });
act.tab = b => go(b.dataset.v);

$('#nav').innerHTML = `<div><span class="pill"></span>${TABS.map(([id, t, ic]) => `<button data-a="tab" data-v="${id}">${icon(ic)}${t}</button>`).join('')}</div>`;
$('.sheet-x .ib').innerHTML = icon('x');
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act[b.dataset.a]?.(b); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (sheetOpen()) closeSheet(); else if (isOpen()) minimize(); } });
document.addEventListener('focusin', e => { if (e.target.closest?.('.stepper') && e.target.matches('input')) e.target.select(); });
onSaveFail(() => toast('Память устройства заполнена, данные не сохраняются', 'alert'));

// Кнопка «назад» на Android закрывает шторку или тренировку, а не приложение
history.replaceState({ base: 1 }, ''); history.pushState({ guard: 1 }, '');
addEventListener('popstate', () => {
  if (sheetOpen()) closeSheet(); else if (isOpen()) minimize(); else if (S.profile.onboarded && tab !== 'today') go('today'); else return history.back();
  history.pushState({ guard: 1 }, '');
});
// После полуночи экран должен показывать новый день
document.addEventListener('visibilitychange', () => { if (!document.hidden && drawn !== ymd() && !sheetOpen() && !isOpen()) render(); });
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; if (!isOpen() && !sheetOpen()) render(); } });

save(); render(true);
navigator.storage?.persist?.().catch(() => {});

if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let asked = false;
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offer = w => { $('#update').hidden = false; $('#update button').onclick = () => { asked = true; w.postMessage('update'); }; };
    if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
}
