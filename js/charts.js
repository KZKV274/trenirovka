// Графики и штанга-прогресс (чистый SVG).
import { f1, f0, dShort, $ } from './ui.js';
import { diffDays } from './store.js';

// Штанга: один блин – один килограмм цели. Блины надеваются по очереди слева и справа.
export function barbell(got, goal, o = {}) {
  const n = Math.max(1, Math.round(goal)), side = Math.ceil(n / 2), gap = Math.min(17, 122 / side), w = Math.max(5, gap - 3.5);
  let s = '';
  for (let i = 0; i < n; i++) {
    const right = i % 2, k = Math.floor(i / 2), h = 96 - k * Math.min(6, 44 / side), y = 60 - h / 2;
    const x = right ? 232 + k * gap : 128 - k * gap - w, fill = Math.max(0, Math.min(1, got - i));
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" class="pl-off"/>`;
    if (fill > 0) s += `<g class="pl" style="--dx:${right ? 90 : -90}px;--i:${i}"><rect x="${x}" y="${y + h * (1 - fill)}" width="${w}" height="${h * fill}" rx="3" fill="url(#plg)"/>${fill === 1 ? `<rect x="${x + 1.5}" y="${y + 6}" width="1.5" height="${h - 12}" rx="1" fill="#fff" opacity=".35"/>` : ''}</g>`;
  }
  return `<svg class="barbell ${o.still ? 'still' : ''}" viewBox="0 0 360 120" role="img" aria-label="Набрано ${f1(Math.max(0, got))} из ${f1(goal)} кг">
    <defs><linearGradient id="plg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffb23a"/><stop offset=".55" stop-color="#ff5e3a"/><stop offset="1" stop-color="#c93518"/></linearGradient>
    <linearGradient id="stl" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f4f1ec"/><stop offset=".5" stop-color="#8f8a88"/><stop offset="1" stop-color="#4b474c"/></linearGradient></defs>
    <g class="bb"><rect x="2" y="55.5" width="356" height="9" rx="4.5" fill="url(#stl)"/><rect x="132" y="57" width="96" height="6" rx="3" fill="url(#stl)"/>${s}
    <rect x="128.5" y="48" width="7" height="24" rx="2" fill="url(#stl)"/><rect x="224.5" y="48" width="7" height="24" rx="2" fill="url(#stl)"/></g></svg>`;
}

export function ring(val, max, { size = 120, w = 10, cls = '', inner = '' } = {}) {
  const r = (size - w) / 2, c = 2 * Math.PI * r, k = Math.min(1, max ? val / max : 0);
  return `<div class="ring ${cls}" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${w}" class="r-bg"/>
  <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${w}" class="r-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - k)}" style="--c:${c}" ${k ? '' : 'opacity="0"'}/></svg><div class="r-in">${inner}</div></div>`;
}

// data: [{date, y, dot?}] ; y – линия, dot – отдельная точка измерения; goal – пунктир цели
export function lineChart(el, data, o = {}) {
  if (!el) return;
  const W = el.clientWidth || 320, H = o.h || 200, L = 38, R = 14, Tp = 16, B = 26, fmt = o.fmt || f1;
  const all = data.flatMap(d => [d.y, d.dot ?? d.y]).concat(o.goal && o.showGoal ? [o.goal] : []);
  let lo = Math.min(...all), hi = Math.max(...all);
  const padY = Math.max((hi - lo) * .15, o.minPad ?? 1); lo -= padY; hi += padY;
  const raw = (hi - lo) / 3, mag = 10 ** Math.floor(Math.log10(raw)), stp = [1, 2, 5, 10].map(m => m * mag).find(s => s >= raw);
  const span = Math.max(1, diffDays(data.at(-1).date, data[0].date));
  const X = d => data.length === 1 ? (L + W - R) / 2 : L + diffDays(d, data[0].date) / span * (W - L - R), Y = v => Tp + (hi - v) / (hi - lo) * (H - Tp - B);
  let g = '';
  for (let v = Math.ceil(lo / stp) * stp; v <= hi; v += stp) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${f1(v)}</text>`;
  const p = data.map(d => `${X(d.date).toFixed(1)},${Y(d.y).toFixed(1)}`), last = data.at(-1);
  const goal = o.goal && o.goal < hi && o.goal > lo ? `<line x1="${L}" x2="${W - R}" y1="${Y(o.goal)}" y2="${Y(o.goal)}" class="goal"/><text x="${W - R}" y="${Y(o.goal) - 6}" text-anchor="end">цель ${f1(o.goal)}</text>` : '';
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || 'График'}: от ${fmt(data[0].y)} до ${fmt(last.y)}">
    <defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff5e3a" stop-opacity=".28"/><stop offset="1" stop-color="#ff5e3a" stop-opacity="0"/></linearGradient></defs>${g}${goal}
    ${data.length > 1 ? `<path class="area" d="M${p[0]}L${p.join('L')}L${X(last.date)},${H - B}L${X(data[0].date)},${H - B}Z" fill="url(#ar)"/><path class="ln" pathLength="1" d="M${p.join('L')}"/>` : ''}
    ${data.map(d => d.dot === undefined ? '' : `<circle cx="${X(d.date)}" cy="${Y(d.dot)}" r="2.5" class="raw"/>`).join('')}
    <circle cx="${X(last.date)}" cy="${Y(last.y)}" r="5" class="end"/>
    <text x="${L}" y="${H - 6}">${dShort(data[0].date)}</text>${data.length > 1 ? `<text x="${W - R}" y="${H - 6}" text-anchor="end">${dShort(last.date)}</text>` : ''}
    <g class="cur" visibility="hidden"><line y1="${Tp}" y2="${H - B}" class="cr"/><circle r="5" class="end"/></g></svg><div class="tip" hidden></div>`;
  const cur = $('.cur', el), tip = $('.tip', el);
  const show = e => {
    const x = e.clientX - el.getBoundingClientRect().left;
    const d = data.reduce((a, b) => Math.abs(X(b.date) - x) < Math.abs(X(a.date) - x) ? b : a), cx = X(d.date);
    cur.setAttribute('visibility', 'visible');
    cur.children[0].setAttribute('x1', cx); cur.children[0].setAttribute('x2', cx);
    cur.children[1].setAttribute('cx', cx); cur.children[1].setAttribute('cy', Y(d.y));
    tip.hidden = false; tip.innerHTML = `<b>${fmt(d.dot ?? d.y)}</b> <span>${dShort(d.date)}${d.dot !== undefined ? ` · тренд ${fmt(d.y)}` : ''}</span>`;
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, cx - tip.offsetWidth / 2)) + 'px';
  };
  const hide = () => { cur.setAttribute('visibility', 'hidden'); tip.hidden = true; };
  el.onpointermove = show; el.onpointerdown = show; el.onpointerleave = hide; el.onpointercancel = hide;
}
export const kg = v => `${f1(v)} кг`;
export { f0 };
