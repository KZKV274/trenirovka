// Анимированная фигура. Поза задаётся тазом (h), плечом (s), кистями и стопами,
// а колени и локти вычисляются обратной кинематикой, поэтому длина рук и ног всегда постоянна.
const L = { torso: 46, arm: 24, leg: 32 };
const NS = 'http://www.w3.org/2000/svg';

// Прямое тело от стоп до плеч (планки, отжимания)
const line = (ax, ay, sy, hand, x = {}) => {
  const len = L.leg * 2 + L.torso, dx = Math.sqrt(len * len - (ay - sy) ** 2), k = (L.leg * 2 - .5) / len;
  return { h: [ax + dx * k, ay + (sy - ay) * k], s: [ax + dx, sy], foot: [ax, ay], toe: [ax + 3, ay + 11], hand, ...x };
};
const stand = { h: [110, 93], s: [111, 47], foot: [112, 156], foot2: [108, 156] };
const deep = { h: [84, 124], s: [110, 86], foot: [112, 156], foot2: [108, 156] };
const bent = { h: [92, 98], s: [137, 90], foot: [112, 156], foot2: [108, 156] };
const lying = { h: [116, 152], s: [70, 152], hd: 180 };
const bench = { h: [112, 111], s: [66, 110], hd: 180, foot: [140, 156], foot2: [134, 156] };
const spl = { h: [108, 94], s: [110, 48], foot: [116, 156], foot2: [64, 124] };
const splLow = { h: [102, 123], s: [108, 77], foot: [116, 156], foot2: [64, 124] };
const box = (x, y, w, h = 160 - y) => ({ k: 'box', x, y, w, h });

// a → b – крайние точки движения; hl – работающие части тела; props – снаряды
const A = {
  push: { a: line(44, 148, 110, [146, 158]), b: line(44, 148, 145, [146, 158]), hl: 'arm torso' },
  pushpack: { a: line(44, 148, 110, [146, 158]), b: line(44, 148, 145, [146, 158]), hl: 'arm torso', props: [{ k: 'pack', at: 'back' }] },
  pushfeet: { a: line(46, 122, 111, [148, 158]), b: line(46, 122, 146, [148, 158]), hl: 'arm torso', props: [box(26, 135, 36)] },
  pushknee: {
    a: { h: [96.4, 138], s: [134.4, 112], foot: [48, 133], toe: [40, 126], hand: [136, 158] },
    b: { h: [101.7, 151], s: [147, 146], foot: [48, 133], toe: [40, 126], hand: [136, 158] }, hl: 'arm torso',
  },
  tap: { a: line(44, 148, 110, [146, 158], { hand2: [146, 158] }), b: line(44, 148, 110, [146, 158], { hand2: [136, 116] }), hl: 'torso' },
  plank: { a: line(44, 148, 134, [176, 158]), b: line(44, 148, 131, [176, 158]), hl: 'torso', slow: 1 },
  pike: {
    a: { h: [112, 99], s: [152, 120], foot: [84, 154], hand: [176, 158] },
    b: { h: [120, 100], s: [148, 137], foot: [84, 154], hand: [170, 158] }, hl: 'arm',
  },
  pikefeet: {
    a: { h: [122, 74], s: [146, 113], foot: [82, 118], hand: [158, 158] },
    b: { h: [124, 90], s: [144, 131], foot: [82, 118], hand: [160, 158] }, hl: 'arm', props: [box(62, 131, 34)],
  },
  dips: {
    a: { h: [108, 86], s: [113, 40], foot: [86, 138], hand: [114, 88] },
    b: { h: [102, 112], s: [122, 70], foot: [76, 152], hand: [114, 88] }, hl: 'arm torso', props: [{ k: 'rail', x: 90, y: 92, w: 50 }],
  },
  squat: { a: { ...stand, hand: [150, 62] }, b: { ...deep, hand: [154, 88] }, hl: 'thigh' },
  goblet: { a: { ...stand, hand: [128, 62] }, b: { ...deep, hand: [128, 98] }, hl: 'thigh', props: [{ k: 'dbv', at: 'hand' }] },
  squatpack: { a: { ...stand, hand: [122, 60] }, b: { ...deep, hand: [122, 98] }, hl: 'thigh', props: [{ k: 'pack', at: 'back' }] },
  squatbar: { a: { ...stand, hand: [106, 48] }, b: { ...deep, hand: [106, 88] }, hl: 'thigh', props: [{ k: 'bar', at: 'hand' }] },
  lunge: {
    a: { ...stand, hand: [116, 92] },
    b: { h: [104, 125], s: [108, 79], foot: [130, 156], foot2: [68, 150], hand: [112, 124] }, hl: 'thigh', props: [{ k: 'db', at: 'hand' }],
  },
  bulgarian: { a: { ...spl, hand: [120, 62] }, b: { ...splLow, hand: [118, 92] }, hl: 'thigh', props: [box(40, 134, 34), { k: 'pack', at: 'back' }] },
  bulgariandb: { a: { ...spl, hand: [114, 94] }, b: { ...splLow, hand: [112, 123] }, hl: 'thigh', props: [box(40, 134, 34), { k: 'db', at: 'hand' }] },
  row1: {
    a: { ...bent, foot2: [78, 156], hand: [134, 135], hand2: [158, 124] },
    b: { ...bent, foot2: [78, 156], hand: [116, 104], hand2: [158, 124] }, hl: 'torso arm', props: [box(146, 128, 36), { k: 'db', at: 'hand' }],
  },
  rowpack: { a: { ...bent, hand: [134, 135] }, b: { ...bent, hand: [114, 108] }, hl: 'torso arm', props: [{ k: 'pack', at: 'hand' }] },
  rowbar: { a: { ...bent, hand: [132, 134] }, b: { ...bent, hand: [112, 108] }, hl: 'torso arm', props: [{ k: 'bar', at: 'hand' }] },
  pullover: {
    a: { ...lying, foot: [152, 156], hand: [74, 106] }, b: { ...lying, foot: [152, 156], hand: [28, 134] }, hl: 'torso arm', props: [{ k: 'pack', at: 'hand' }],
  },
  pullup: {
    a: { h: [116, 114], s: [118, 68], foot: [94, 152], hand: [120, 21] },
    b: { h: [106, 84], s: [112, 38], foot: [84, 122], hand: [120, 21] }, hl: 'torso arm', props: [{ k: 'rail', x: 60, y: 17, w: 120 }],
  },
  hangraise: {
    a: { h: [115, 104], s: [118, 58], foot: [112, 158], hand: [120, 11] },
    b: { h: [113, 104], s: [115, 58], foot: [170, 82], hand: [120, 11] }, hl: 'torso', props: [{ k: 'rail', x: 60, y: 7, w: 120 }],
  },
  bridge: { a: { ...lying, foot: [152, 156], hand: [118, 157] }, b: { ...lying, h: [115, 132], foot: [152, 156], hand: [118, 157] }, hl: 'thigh torso' },
  bridge1: {
    a: { ...lying, foot: [152, 156], foot2: [178, 136], hand: [118, 157] },
    b: { ...lying, h: [115, 132], foot: [152, 156], foot2: [172, 106], hand: [118, 157] }, hl: 'thigh torso',
  },
  hinge: { a: { ...stand, hand: [118, 92] }, b: { ...bent, hand: [122, 132] }, hl: 'thigh' },
  rdlpack: { a: { ...stand, hand: [118, 92] }, b: { ...bent, hand: [124, 132] }, hl: 'thigh', props: [{ k: 'pack', at: 'hand' }] },
  rdlbar: { a: { ...stand, hand: [118, 92] }, b: { ...bent, hand: [122, 132] }, hl: 'thigh', props: [{ k: 'bar', at: 'hand' }] },
  deadlift: {
    a: { ...stand, hand: [118, 92] }, b: { h: [86, 116], s: [124, 91], foot: [112, 156], foot2: [108, 156], hand: [122, 138] },
    hl: 'thigh torso', props: [{ k: 'bar', at: 'hand' }],
  },
  pressdb: { a: { ...stand, hand: [126, 50] }, b: { ...stand, hand: [114, 1] }, hl: 'arm', props: [{ k: 'db', at: 'hand' }] },
  ohp: { a: { ...stand, hand: [126, 50] }, b: { ...stand, hand: [113, 1] }, hl: 'arm', props: [{ k: 'bar', at: 'hand', r: 13 }] },
  curl: { a: { ...stand, hand: [115, 94] }, b: { ...stand, hand: [129, 56] }, hl: 'arm', props: [{ k: 'db', at: 'hand' }] },
  curlpack: { a: { ...stand, hand: [117, 93] }, b: { ...stand, hand: [131, 58] }, hl: 'arm', props: [{ k: 'pack', at: 'hand' }] },
  tricable: { a: { ...stand, hand: [130, 58] }, b: { ...stand, hand: [122, 91] }, hl: 'arm', props: [{ k: 'cable', x: 150, y: -14 }] },
  lateral: {
    a: { h: [120, 93], s: [120, 47], foot: [131, 156], foot2: [109, 156], hand: [141, 92], hand2: [99, 92] },
    b: { h: [120, 93], s: [120, 47], foot: [131, 156], foot2: [109, 156], hand: [179, 48], hand2: [99, 92] }, front: 1, hl: 'arm', props: [{ k: 'db', at: 'hand' }],
  },
  lateral2: {
    a: { h: [120, 93], s: [120, 47], foot: [131, 156], foot2: [109, 156], hand: [141, 92], hand2: [99, 92] },
    b: { h: [120, 93], s: [120, 47], foot: [131, 156], foot2: [109, 156], hand: [179, 48], hand2: [61, 48] }, front: 1, hl: 'arm', props: [{ k: 'db', at: 'hand' }, { k: 'db', at: 'hand2' }],
  },
  jack: {
    a: { h: [120, 93], s: [120, 47], foot: [126, 156], foot2: [114, 156], hand: [141, 92], hand2: [99, 92] },
    b: { h: [120, 90], s: [120, 44], foot: [153, 144], foot2: [87, 144], hand: [152, 3], hand2: [88, 3] }, front: 1, hl: '', fast: 1,
  },
  circles: { orbit: 1, a: { ...stand, hand: [150, 47] }, b: { ...stand, hand: [72, 47] }, hl: 'arm' },
  calf: {
    a: { h: [110, 95], s: [111, 49], foot: [112, 157], toe: [124, 153], hand: [138, 74] },
    b: { h: [111, 83], s: [112, 37], foot: [113, 145], toe: [124, 153], hand: [138, 74] }, hl: 'shin', props: [box(118, 155, 26, 5), { k: 'post', x: 142 }],
  },
  deadbug: {
    a: { ...lying, foot: [148, 120], foot2: [148, 120], hand: [74, 106], hand2: [74, 106] },
    b: { ...lying, foot: [178, 146], foot2: [148, 120], hand: [74, 106], hand2: [26, 138] }, hl: 'torso',
  },
  legraise: { a: { ...lying, foot: [179, 146], hand: [118, 157] }, b: { ...lying, foot: [124, 90], hand: [118, 157] }, hl: 'torso' },
  bench: { a: { ...bench, hand: [70, 63] }, b: { ...bench, hand: [82, 96] }, hl: 'torso arm', props: [box(38, 120, 90, 8), box(56, 128, 8), box(104, 128, 8), { k: 'bar', at: 'hand' }] },
  incline: {
    a: { h: [108, 116], s: [74, 85], foot: [142, 156], foot2: [136, 156], hand: [84, 39] },
    b: { h: [108, 116], s: [74, 85], foot: [142, 156], foot2: [136, 156], hand: [96, 74] }, hl: 'torso arm',
    props: [{ k: 'slant', p: [[56, 82], [104, 126], [128, 126]] }, box(100, 130, 8), { k: 'db', at: 'hand' }],
  },
  latpull: {
    a: { h: [110, 120], s: [109, 74], foot: [138, 156], hand: [122, 29] }, b: { h: [110, 120], s: [106, 74], foot: [138, 156], hand: [128, 70] },
    hl: 'torso arm', props: [box(92, 129, 38), { k: 'cable', x: 126, y: -18 }, { k: 'grip', at: 'hand' }],
  },
  cablerow: {
    a: { h: [84, 136], s: [90, 91], foot: [143, 134], hand: [136, 104] }, b: { h: [84, 136], s: [82, 90], foot: [143, 134], hand: [98, 110] },
    hl: 'torso arm', props: [box(62, 145, 42), { k: 'post', x: 156, y: 112 }, { k: 'cable', x: 222, y: 104 }, { k: 'grip', at: 'hand' }],
  },
  legpress: {
    a: { h: [92, 132], s: [56, 104], foot: [139, 92], hand: [96, 124] }, b: { h: [92, 132], s: [56, 104], foot: [114, 110], hand: [96, 124] },
    hl: 'thigh', props: [{ k: 'slant', p: [[42, 100], [88, 142], [112, 142]] }, { k: 'plate' }],
  },
  legcurl: {
    a: { h: [104, 110], s: [58, 110], hd: 180, foot: [167, 112], foot2: [167, 112], hand: [70, 140] },
    b: { h: [104, 110], s: [58, 110], hd: 180, foot: [140, 81], foot2: [140, 81], hand: [70, 140] },
    kneeS: -1, hl: 'thigh', props: [box(42, 121, 94, 8), box(60, 129, 8), box(118, 129, 8)],
  },
};
export const ANIMS = Object.keys(A);

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function ik(p, q, len, side) {
  let dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
  const max = len * 2 - .01;
  if (d > max) { q = [p[0] + dx / d * max, p[1] + dy / d * max]; dx = q[0] - p[0]; dy = q[1] - p[1]; d = max; }
  const k = Math.sqrt(Math.max(0, len * len - d * d / 4));
  return [[(p[0] + q[0]) / 2 + side * dy / d * k, (p[1] + q[1]) / 2 - side * dx / d * k], q];
}

function solve(def, t, time) {
  const { a, b } = def, P = {};
  for (const k of ['h', 's', 'hand', 'foot']) P[k] = mix(a[k], b[k], t);
  for (const k of ['hand2', 'foot2', 'toe']) if (a[k] && b[k]) P[k] = mix(a[k], b[k], t);
  if (def.orbit) { const w = time / 1000 * 3.4; P.hand = [111 + Math.cos(w) * 47, 47 + Math.sin(w) * 47]; }
  // длина торса постоянна
  const dx = P.s[0] - P.h[0], dy = P.s[1] - P.h[1], d = Math.hypot(dx, dy);
  P.s = [P.h[0] + dx / d * L.torso, P.h[1] + dy / d * L.torso];
  const sw = def.front ? 13 : 0, hw = def.front ? 8 : 0;
  const at = (p, o) => [p[0] + o, p[1]];
  const ang = a.hd !== undefined ? a.hd * Math.PI / 180 : Math.atan2(dy, dx);
  P.head = [P.s[0] + Math.cos(ang) * 19, P.s[1] + Math.sin(ang) * 19 - (a.hd ? 2 : 0)];
  const arm = (h, o, s) => { const sh = at(P.s, o), [e, q] = ik(sh, h, L.arm, s); return [sh, e, q]; };
  const leg = (f, o, s) => { const hp = at(P.h, o), [k, q] = ik(hp, f, L.leg, s); return [hp, k, q]; };
  const ks = def.kneeS || 1;
  P.arm1 = arm(P.hand, sw, def.front ? 1 : -1);
  P.arm2 = P.hand2 ? arm(P.hand2, -sw, -1) : null;
  P.leg1 = leg(P.foot, hw, ks);
  P.leg2 = P.foot2 ? leg(P.foot2, -hw, def.front ? -1 : ks) : null;
  return P;
}

const el = (tag, at, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in at) e.setAttribute(k, at[k]);
  parent?.appendChild(e);
  return e;
};
const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');

function build(svg, def) {
  svg.replaceChildren();
  svg.setAttribute('viewBox', '16 -22 208 188');
  const hl = (def.hl || '').split(' '), c = k => hl.includes(k) ? ' hot' : '';
  el('line', { x1: 24, y1: 163, x2: 216, y2: 163, class: 'f-floor' }, svg);
  const back = el('g', {}, svg), body = el('g', {}, svg), front = el('g', {}, svg), upd = [];
  const poly = (cls, get, g) => { const e = el('polyline', { class: cls }, g); upd.push(P => e.setAttribute('points', pts(get(P)))); };
  for (const p of def.props || []) {
    if (p.k === 'box') el('rect', { x: p.x, y: p.y, width: p.w, height: p.h, rx: 3, class: 'f-box' }, back);
    if (p.k === 'rail') { el('line', { x1: p.x, y1: p.y, x2: p.x + p.w, y2: p.y, class: 'f-rail' }, back); }
    if (p.k === 'post') el('line', { x1: p.x, y1: p.y ?? 20, x2: p.x, y2: 160, class: 'f-rail' }, back);
    if (p.k === 'slant') el('polyline', { points: pts(p.p), class: 'f-slant' }, back);
    if (p.k === 'cable') { const e = el('line', { x1: p.x, y1: p.y, class: 'f-cable' }, back); upd.push(P => { e.setAttribute('x2', P.arm1[2][0]); e.setAttribute('y2', P.arm1[2][1]); }); }
    if (p.k === 'plate') { const e = el('line', { class: 'f-slant' }, front); upd.push(P => { const [x, y] = P.leg1[2]; for (const [k, v] of [['x1', x - 8], ['y1', y - 22], ['x2', x + 22], ['y2', y + 16]]) e.setAttribute(k, v); }); }
    if (!p.at) continue;
    const g = el('g', {}, p.at === 'back' ? back : front);
    if (p.k === 'db') { el('rect', { x: -9, y: -3, width: 18, height: 6, rx: 2, class: 'f-iron' }, g); el('rect', { x: -13, y: -8, width: 7, height: 16, rx: 2, class: 'f-iron' }, g); el('rect', { x: 6, y: -8, width: 7, height: 16, rx: 2, class: 'f-iron' }, g); }
    if (p.k === 'dbv') { el('rect', { x: -3, y: -8, width: 6, height: 18, rx: 2, class: 'f-iron' }, g); el('rect', { x: -8, y: -13, width: 16, height: 7, rx: 2, class: 'f-iron' }, g); el('rect', { x: -8, y: 7, width: 16, height: 7, rx: 2, class: 'f-iron' }, g); }
    if (p.k === 'bar') { const r = p.r || 17; el('circle', { r, class: 'f-disc' }, g); el('circle', { r: r * .62, class: 'f-disc2' }, g); el('circle', { r: 3.5, class: 'f-iron' }, g); }
    if (p.k === 'grip') el('circle', { r: 5, class: 'f-iron' }, g);
    if (p.k === 'pack') {
      if (p.at === 'back') { el('rect', { x: -15, y: -3, width: 30, height: 21, rx: 7, class: 'f-pack' }, g); el('rect', { x: -9, y: 10, width: 18, height: 6, rx: 3, class: 'f-pack2' }, g); }
      else { el('rect', { x: -13, y: -2, width: 26, height: 27, rx: 7, class: 'f-pack' }, g); el('rect', { x: -8, y: 11, width: 16, height: 9, rx: 3, class: 'f-pack2' }, g); }
    }
    upd.push(P => {
      if (p.at === 'back') { // рюкзак закреплён на спине и повторяет наклон торса
        const m = mix(P.h, P.s, .66), a = Math.atan2(P.s[1] - P.h[1], P.s[0] - P.h[0]) * 180 / Math.PI;
        g.setAttribute('transform', `translate(${m[0]} ${m[1]}) rotate(${a}) scale(1 -1) translate(0 6)`);
      } else { const h = (p.at === 'hand2' ? P.arm2 : P.arm1)[2]; g.setAttribute('transform', `translate(${h[0]} ${h[1]})`); }
    });
  }
  const foot = (k) => P => { const f = P[k][2]; return [f, k === 'leg1' && P.toe ? P.toe : def.front ? [f[0] + (k === 'leg1' ? 6 : -6), f[1] + 3] : [f[0] + 11, f[1] + 3]]; };
  if (def.a.foot2) { poly('f-thigh dim', P => P.leg2.slice(0, 2), back); poly('f-shin dim', P => P.leg2.slice(1), back); poly('f-foot dim', foot('leg2'), back); }
  if (def.a.hand2) poly('f-arm dim' + (def.front && def.props?.length > 1 ? ' hot' : ''), P => P.arm2, back);
  poly('f-shin' + c('shin'), P => P.leg1.slice(1), body);
  poly('f-foot', foot('leg1'), body);
  poly('f-thigh' + c('thigh'), P => P.leg1.slice(0, 2), body);
  poly('f-torso' + c('torso'), P => [P.h, P.s], body);
  if (def.front) poly('f-arm', P => [P.arm1[0], [P.s[0] - 13, P.s[1]]], body);
  const head = el('circle', { r: 9.5, class: 'f-head' }, body);
  upd.push(P => { head.setAttribute('cx', P.head[0]); head.setAttribute('cy', P.head[1]); });
  poly('f-arm' + c('arm'), P => P.arm1, body);
  return P => upd.forEach(f => f(P));
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const live = new Set();
let raf = 0;
function tick(now) {
  for (const f of live) {
    if (!f.svg.isConnected) { live.delete(f); continue; }
    const T = f.def.fast ? 900 : f.def.slow ? 4200 : 3000, x = (now % T) / T;
    // быстрее усилие, медленнее возврат, короткие паузы в крайних точках
    const e = v => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, v)))) / 2;
    const t = x < .55 ? e(x / .48) : 1 - e((x - .6) / .34);
    f.draw(solve(f.def, t, now));
  }
  raf = live.size ? requestAnimationFrame(tick) : 0;
}

export const figure = (anim, cls = '') => `<svg class="fig ${cls}" data-fig="${anim}" aria-hidden="true"></svg>`;
// Оживляет все фигуры внутри root; класс still оставляет статичную позу
export function mountFigures(root = document) {
  root.querySelectorAll('svg[data-fig]:not([data-on])').forEach(svg => {
    const def = A[svg.dataset.fig];
    if (!def) return;
    svg.dataset.on = 1;
    const draw = build(svg, def);
    draw(solve(def, svg.classList.contains('still') ? .85 : .5, 0));
    if (!svg.classList.contains('still') && !calm()) live.add({ svg, def, draw });
  });
  if (live.size && !raf) raf = requestAnimationFrame(tick);
}
