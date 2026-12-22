// Общие детали интерфейса: иконки, шторка, уведомления, звук, конфетти.
import { S, save, parse } from './store.js';

export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const act = {};                      // действия по data-a="имя"
export const bus = { render() {}, go() {} }; // заполняется в app.js
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const f1 = (x, d = 1) => (+x).toLocaleString('ru-RU', { maximumFractionDigits: d });
export const f0 = x => Math.round(x).toLocaleString('ru-RU');
export const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
export const signed = x => (x > 0 ? '+' : x < 0 ? '−' : '') + f1(Math.abs(x));
export const dShort = d => parse(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }).replace('.', '');
export const dLong = d => parse(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
export const dWeek = d => parse(d).toLocaleDateString('ru-RU', { weekday: 'long' });
export const readNum = v => { const n = parseFloat(String(v).replace(',', '.').replace(/\s/g, '')); return Number.isFinite(n) ? n : null; };
export const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const I = {
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z', dumbbell: 'M6.5 6v12M3.5 8.5v7M17.5 6v12M20.5 8.5v7M6.5 12h11',
  bowl: 'M3 11h18a9 9 0 0 1-5.5 8.3V21h-7v-1.7A9 9 0 0 1 3 11zM8 7.5c0-1.5 1.5-1.5 1.5-3M13 7.5c0-1.5 1.5-1.5 1.5-3',
  chart: 'M3 17l6-6 4 4 8-9M15 6h6v6', medal: 'M8 3l4 6 4-6M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 12.5v5',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M4.5 12.5l5 5 10-11',
  x: 'M6 6l12 12M18 6L6 18', swap: 'M4 8h14l-4-4M20 16H6l4 4', play: 'M7 4.5v15l12-7.5z', stop: 'M7 7h10v10H7z', right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7', down: 'M5 9l7 7 7-7',
  up: 'M12 20V5M5 12l7-7 7 7', drop: 'M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12z', scale: 'M5 4h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 4zM8 11a4 4 0 0 1 8 0zM12 11l1.5-2.5',
  ruler: 'M3 8h18v8H3zM7 8v3M11 8v4M15 8v3M19 8v0', cal: 'M4 6h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.5v.1',
  save: 'M12 3v12M7 10.5l5 5 5-5M4 20h16', load: 'M12 16V4M7 8.5l5-5 5 5M4 20h16', trash: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13', flame: 'M12 21a6.5 6.5 0 0 0 6.5-6.5C18.5 9 13 7.5 13.5 3 9 5 8.5 9 9 11c-1.5-.5-2-2-2-2-1 1.5-1.5 3.5-1.5 5.5A6.5 6.5 0 0 0 12 21z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.5 16.5L21 21', alert: 'M12 3.5L2.5 20h19zM12 10v4.5M12 17.300v.1', copy: 'M8 8h12v12H8zM16 8V4H4v12h4', home: 'M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z',
  push: 'M4 18h16M5 13l12-3M17 10v5M6.5 12.5v3M19.5 8.5v.1', pull: 'M4 4h16M9 4v6l3 3 3-3V4M12 13v7', timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M9.5 2.5h5', moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
};
export const icon = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;

/* ——— Шторка ——— */
let closeCb = null, opener = null;
export const sheetOpen = () => $('#sheet').classList.contains('on');
export function sheet(html, o = {}) {
  const el = $('#sheet'), body = $('#sheetBody');
  if (!sheetOpen()) opener = document.activeElement;
  body.innerHTML = html;
  closeCb = o.onClose || null;
  if (!o.keep) $('.sheet-panel').scrollTop = 0;
  el.classList.add('on');
  el.inert = false;
  $('#app').inert = true; $('#workout').inert = true;
  o.after?.(body);
  if (!o.keep) $('.sheet-panel').focus({ preventScroll: true });
}
export function closeSheet() {
  if (!sheetOpen()) return;
  $('#sheet').classList.remove('on');
  $('#sheet').inert = true;
  $('#workout').inert = false;
  $('#app').inert = $('#workout').classList.contains('on');
  const cb = closeCb; closeCb = null;
  opener?.isConnected && opener.focus({ preventScroll: true });
  cb?.();
}
act.close = closeSheet;
export function confirmSheet(title, text, yes, fn, danger = false) {
  sheet(`<h2 class="sh-t">${title}</h2><p class="mut">${text}</p><div class="col gap8 mt20">
    <button class="btn ${danger ? 'danger' : 'primary'}" id="cfYes">${yes}</button><button class="btn ghost" data-a="close">Отмена</button></div>`,
  { after: r => { $('#cfYes', r).onclick = () => { closeSheet(); fn(); }; } });
}

let tt;
export function toast(msg, ic = 'check', undo = null) {
  const t = $('#toast');
  t.innerHTML = `${icon(ic)}<span>${esc(msg)}</span>${undo ? '<button id="undo">Вернуть</button>' : ''}`;
  t.classList.add('on');
  if (undo) $('#undo').onclick = () => { t.classList.remove('on'); undo(); };
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('on'), undo ? 5000 : 2600);
}
export function awardToast(list) {
  if (list.length) setTimeout(() => { toast(`Награда: ${list[0].title}${list.length > 1 ? ` и ещё ${list.length - 1}` : ''}`, 'medal'); confetti(50); chime('win'); }, 500);
}

/* ——— Звук и вибрация ——— */
let ac;
export function unlockAudio() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { /* звука нет */ } }
export function chime(kind) {
  const seq = { tick: [[660, 0, .07]], done: [[520, 0, .08], [780, .08, .12]], go: [[700, 0, .12], [700, .18, .12], [1050, .36, .3]], win: [[523, 0, .14], [659, .12, .14], [784, .24, .14], [1047, .36, .4]] }[kind];
  if (S.settings.vibro) navigator.vibrate?.({ tick: 12, done: 35, go: [180, 90, 260], win: [60, 50, 60, 50, 180] }[kind]);
  if (!S.settings.sound || !ac) return;
  for (const [f, at, len] of seq) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
  }
}

/* ——— Конфетти ——— */
export function confetti(n = 110) {
  if (calm()) return;
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight;
  c.className = 'confetti'; document.body.append(c);
  const col = ['#ff5e3a', '#ffb23a', '#f4f1ec', '#3d8bd9'];
  const P = Array.from({ length: n }, (_, i) => ({ x: W / 2 + (Math.random() - .5) * 60, y: H * .42, vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 4, a: Math.random() * 6, va: (Math.random() - .5) * .4, r: 4 + Math.random() * 6, c: col[i % 4], o: i % 3 }));
  const t0 = performance.now(); let last = t0;
  (function loop(t) {
    const k = Math.min(3, (t - last) / 16.7); last = t;
    x.clearRect(0, 0, W, H);
    for (const p of P) {
      p.vy += .42 * k; p.vx *= .985; p.x += p.vx * k; p.y += p.vy * k; p.a += p.va * k;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - (t - t0) / 2600);
      if (p.o) x.fillRect(-p.r, -p.r * .35, p.r * 2, p.r * .7); else { x.beginPath(); x.arc(0, 0, p.r, 0, 7); x.arc(0, 0, p.r * .45, 0, 7, true); x.fill(); } // часть частиц – маленькие блины
      x.restore();
    }
    if (t - t0 < 2600) requestAnimationFrame(loop); else c.remove();
  })(t0);
}

/* ——— Искры за штангой ——— */
export function embers(cv) {
  if (!cv || calm()) return;
  const x = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1);
  const W = cv.clientWidth, H = cv.clientHeight; cv.width = W * d; cv.height = H * d; x.scale(d, d);
  const mk = y => ({ x: Math.random() * W, y: y ?? H + 5, v: .25 + Math.random() * .7, r: .6 + Math.random() * 1.7, p: Math.random() * 7 });
  const P = Array.from({ length: 26 }, () => mk(Math.random() * H));
  (function loop(t) {
    if (!cv.isConnected) return;
    if (!document.hidden) {
      x.clearRect(0, 0, W, H);
      P.forEach((p, i) => {
        p.y -= p.v; p.x += Math.sin(t / 900 + p.p) * .3;
        if (p.y < -5) P[i] = mk();
        x.globalAlpha = Math.max(0, Math.min(1, p.y / H)) * (.4 + .4 * Math.sin(t / 260 + p.p));
        x.fillStyle = i % 3 ? '#ff7a3a' : '#ffc46a'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
      });
    }
    requestAnimationFrame(loop);
  })(0);
}

// Плавный отсчёт чисел: <b data-count="12.5" data-sign>
export function countUp(root) {
  if (calm()) return;
  $$('[data-count]', root).forEach(e => {
    const to = +e.dataset.count, fmt = 'sign' in e.dataset ? signed : +e.dataset.count % 1 ? f1 : f0, end = e.textContent, t0 = performance.now();
    (function s(t) { const k = Math.min(1, (t - t0) / 900), v = to * (1 - Math.pow(1 - k, 4)); e.textContent = k < 1 ? fmt(Math.round(v * 10) / 10) : end; if (k < 1 && e.isConnected) requestAnimationFrame(s); })(t0);
  });
}

export const stepper = (id, label, v, step, o = {}) => `<div class="stepper ${o.cls || ''}"><label for="${id}">${label}</label><div class="st-row">
  <button type="button" data-a="step" data-for="${id}" data-d="${-step}" aria-label="Меньше">${icon('minus')}</button>
  <input id="${id}" inputmode="decimal" autocomplete="off" value="${f1(v, 2).replace(/\s/g, '')}" data-min="${o.min ?? 0}" data-max="${o.max ?? 999}">
  <button type="button" data-a="step" data-for="${id}" data-d="${step}" aria-label="Больше">${icon('plus')}</button></div></div>`;
export const valOf = (id, def = 0) => {
  const e = document.getElementById(id); if (!e) return def;
  const n = readNum(e.value); return n === null ? def : Math.min(+e.dataset.max, Math.max(+e.dataset.min, n));
};
act.step = b => {
  const e = document.getElementById(b.dataset.for);
  const v = Math.min(+e.dataset.max, Math.max(+e.dataset.min, Math.round(((readNum(e.value) ?? 0) + +b.dataset.d) * 100) / 100));
  e.value = f1(v, 2).replace(/\s/g, '');
  e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump');
  if (S.settings.vibro) navigator.vibrate?.(8);
  e.dispatchEvent(new Event('input', { bubbles: true }));
};
export const seg = (name, val, opts, cls = '') => `<div class="seg ${cls}" role="group">${opts.map(([v, t]) => `<button type="button" data-a="${name}" data-v="${v}" aria-pressed="${v === val}">${t}</button>`).join('')}</div>`;
export const commit = () => { save(); bus.render(); };
