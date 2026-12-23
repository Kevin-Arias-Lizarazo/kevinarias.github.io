// NEON FANG - articulated fighters: poses are data, limbs are solved with 2-bone IK
import { Pix, cached } from './pix.js';

export const SW = 88, SH = 80, OX = 44, OY = 66; // sprite canvas and feet origin
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);
const BASE = { hx: 0, hy: -13, lean: 0.12, head: 0, fF: [6, 0], fB: [-5, 0], hF: [8, -1], hB: [6, 2], rot: 0, wa: -0.9, squash: 0, aim: 0 };
const P = (o) => ({ ...BASE, ...o });
function blend(a, b, t) {
  const r = {};
  for (const k in a) r[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], t)) : lerp(a[k], b[k], t);
  return r;
}
// keyframes: list of [time, pose]
function keys(list, t) {
  for (let i = 0; i < list.length - 1; i++) if (t < list[i + 1][0]) return blend(list[i][1], list[i + 1][1], ease((t - list[i][0]) / (list[i + 1][0] - list[i][0])));
  return list[list.length - 1][1];
}
function gait(a, stride, lift, lean) {
  const f = (o) => [Math.cos(a + o) * stride, -Math.max(0, Math.sin(a + o)) * lift];
  return P({ hy: -14 + Math.abs(Math.sin(a)) * 1.6, lean, fF: f(0), fB: f(Math.PI), hF: [-Math.cos(a) * 8 + 2, 4 - Math.abs(Math.cos(a)) * 3], hB: [Math.cos(a) * 8 + 1, 4 - Math.abs(Math.cos(a)) * 3], wa: 2.5 + Math.cos(a) * 0.3 });
}
const POSES = {
  idle: (t) => { const s = Math.sin(t * 0.09); return P({ hy: -13 + s * 0.7, hF: [8, -1 + s * 0.8], hB: [5, 2 + s * 0.6], wa: -0.9 + s * 0.08 }); },
  run: (t) => gait(t * 0.27, 9, 6, 0.3),
  sprint: (t) => gait(t * 0.38, 12, 7, 0.62),
  crouch: () => P({ hy: -6, hx: -1, lean: 0.32, fF: [7, 0], fB: [-6, 0], hF: [8, 0], hB: [5, 3] }),
  jump: () => P({ hy: -16, fF: [5, -8], fB: [-5, -2], hF: [6, -8], hB: [-7, 1], wa: -1.4 }),
  fall: () => P({ hy: -15, lean: 0.05, fF: [6, -3], fB: [-6, -5], hF: [8, -7], hB: [-8, -5], wa: -0.5 }),
  flip: (t, h) => P({ hy: -14, lean: 0.5, fF: [4, -9], fB: [-2, -8], hF: [5, 3], hB: [3, 4], rot: (22 - (h?.flip ?? 0)) * 0.29 }),
  p1: (t) => keys([[0, P({ hF: [1, 1], hB: [6, -1], lean: -0.05, wa: -2.2 })], [3, P({ hF: [13, -2], hB: [1, 2], lean: 0.32, hx: 2, wa: 0.05 })], [8, P({ hF: [12, -1], hB: [2, 2], lean: 0.3, hx: 2, wa: 0.3 })], [15, BASE]], t),
  p2: (t) => keys([[0, P({ hF: [4, -5], hB: [-3, 0], lean: -0.02, wa: -2 })], [3, P({ hF: [-2, 3], hB: [14, -3], lean: 0.42, hx: 3, fF: [8, 0], wa: 1.6 })], [9, P({ hF: [0, 3], hB: [13, -2], lean: 0.4, hx: 3, fF: [8, 0], wa: 1.8 })], [16, BASE]], t),
  p3: (t) => keys([[0, P({ lean: 0.35, fF: [2, -6], hy: -12, wa: -2.4, hF: [-4, -4] })], [6, P({ lean: -0.55, fF: [17, -15], fB: [-3, 0], hF: [10, -6], hB: [-8, 2], hy: -14, wa: 0.1 })], [13, P({ lean: -0.5, fF: [16, -13], fB: [-3, 0], hF: [9, -4], hB: [-8, 3], wa: 0.6 })], [26, BASE]], t),
  up: (t) => keys([[0, P({ hy: -7, lean: 0.5, hF: [3, 8], hB: [2, 4], wa: 1.4 })], [5, P({ hy: -16, lean: -0.2, hF: [5, -13], hB: [-4, 5], fB: [-5, -2], wa: -1.5 })], [13, P({ hy: -15, lean: -0.25, hF: [3, -13], hB: [-4, 5], wa: -1.9 })], [25, BASE]], t),
  low: (t) => keys([[0, P({ hy: -6, lean: 0.2, fF: [3, -1] })], [4, P({ hy: -6, hx: -4, lean: -0.35, fF: [17, -2], fB: [-6, 0], hF: [10, 6], hB: [-7, 8], wa: 0.3 })], [11, P({ hy: -6, hx: -3, lean: -0.3, fF: [16, -1], fB: [-6, 0], hF: [9, 6], hB: [-7, 8], wa: 0.6 })], [19, P({ hy: -6, lean: 0.3 })]], t),
  air: (t) => keys([[0, P({ hy: -17, lean: 0.5, fF: [3, -10], fB: [-4, -9], wa: -2 })], [4, P({ hy: -17, lean: -0.35, fF: [15, -7], fB: [-6, -10], hF: [9, 3], hB: [-8, -2], wa: 0.7 })], [21, P({ hy: -16, lean: -0.2, fF: [12, -5], fB: [-6, -8], hF: [8, 3], hB: [-8, -2], wa: 1 })]], t),
  rush: (t) => keys([[0, P({ lean: 0.4 })], [4, P({ lean: 0.85, hx: 4, hy: -12, fF: [10, 0], fB: [-14, -1], hF: [13, -1], hB: [10, 3], wa: 0 })], [16, P({ lean: 0.8, hx: 4, hy: -12, fF: [10, 0], fB: [-14, 0], hF: [13, 0], hB: [10, 3], wa: 0.1 })], [25, BASE]], t),
  hv: (t) => keys([[0, P({ hy: -10, lean: -0.35, hF: [-6, -9], hB: [-4, -8], hx: -3, wa: -2.7 })], [9, P({ hy: -11, lean: -0.45, hF: [-7, -11], hB: [-3, -11], hx: -4, wa: -2.9 })], [12, P({ hy: -9, lean: 0.75, hF: [13, 5], hB: [10, 6], hx: 5, fF: [12, 0], fB: [-9, 0], wa: 0.7 })], [20, P({ hy: -9, lean: 0.75, hF: [12, 7], hB: [9, 7], hx: 5, fF: [12, 0], fB: [-9, 0], wa: 0.9 })], [32, BASE]], t),
  slide: (t) => (t < 22 ? P({ hy: -5, hx: -5, lean: -0.75, fF: [18, -2], fB: [1, 0], hF: [6, 8], hB: [-8, 9], wa: 0.2 }) : P({ hy: -6, lean: 0.3 })),
  dive: (t) => (t < 7 ? P({ hy: -17, lean: -0.3, fF: [5, -9], fB: [-4, -9], hF: [-3, -13], hB: [-5, -11], wa: -2.4 }) : P({ hy: -16, lean: 0.55, fF: [9, -2], fB: [-8, -10], hF: [11, 7], hB: [8, 8], wa: 1.2 })),
  land: () => P({ hy: -7, lean: 0.55, fF: [9, 0], fB: [-8, 0], hF: [10, 9], hB: [-8, -3], wa: 0.6 }),
  wind: (t) => P({ hy: -10, lean: -0.2, hx: -3, hF: [-7, -4], hB: [8, -3], fF: [7, 0], fB: [-8, 0], wa: -2.7, head: Math.sin(t) * 0.04 }),
  cast: (t) => P({ hy: -15, lean: -0.08, hF: [11, -8 + Math.sin(t * 0.5)], hB: [-10, -8 - Math.sin(t * 0.5)], fF: [5, 0], fB: [-5, 0], wa: -1.2 }),
  raise: () => P({ hy: -14, lean: -0.3, hF: [1, -13], hB: [-3, -12], fF: [6, 0], fB: [-6, 0], wa: -2 }),
  slam: () => P({ hy: -7, lean: 0.75, hF: [11, 9], hB: [8, 10], fF: [9, 0], fB: [-8, 0], wa: 0.9 }),
  spin: () => P({ hy: -12, lean: 0.05, hF: [13, 0], hB: [-13, 0], fF: [6, 0], fB: [-6, 0], wa: 0 }),
  dazed: (t) => { const s = Math.sin(t * 0.12); return P({ hy: -12, lean: 0.25 + s * 0.2, head: s * 0.3, hF: [3, 9], hB: [-2, 9], hx: s * 2, wa: 1.5 }); },
  block: (t) => P({ hy: -12, lean: -0.08, hF: [6 * Math.min(1, t / 4) + 2, -6], hB: [7, -2], fF: [7, 0], fB: [-6, 0], wa: -1.4 }),
  blink: () => P({ lean: 0.7, fF: [8, -2], fB: [-9, -3], hF: [-6, 2], hB: [-7, 0], wa: 2.8 }),
  hurt: () => P({ lean: -0.5, head: -0.4, hF: [6, 5], hB: [-5, 4], hx: -2, fF: [7, -2], wa: 1.5 }),
  knock: (t) => P({ lean: -0.4, head: -0.4, hF: [7, -7], hB: [-5, -8], fF: [7, -8], fB: [2, -5], rot: -Math.min(1.35, t * 0.1), wa: 2 }),
  down: () => P({ lean: 0, head: -0.1, hF: [6, 7], hB: [-6, 5], fF: [4, 0], fB: [-3, -1], hy: -14, rot: -1.55, squash: 1, wa: 2.4 }),
  getup: (t) => keys([[0, P({ rot: -1.3, squash: 1, hy: -13 })], [7, P({ hy: -5, lean: 0.8, hF: [8, 9], hB: [6, 9], fF: [6, 0], fB: [-8, 0] })], [14, BASE]], t),
  special: (t, h) => h.def.id === 'volt' ? P({ lean: 0.9, hx: 4, hy: -11, fF: [11, -1], fB: [-14, -2], hF: [13, -1], hB: [-6, -4], wa: 0 })
    : h.def.id === 'rin' ? P({ hy: -16, lean: -0.1, fF: [3, -4], fB: [-3, -2], hF: [9, -9 + Math.sin(t * 0.8) * 2], hB: [-9, -9 - Math.sin(t * 0.8) * 2], wa: -1.5 })
      : h.slam ? P({ hy: -7, lean: 0.7, fF: [9, 0], fB: [-8, 0], hF: [8, 10], hB: [4, 11] }) : P({ hy: -15, lean: -0.3, fF: [6, -7], fB: [-6, -6], hF: [3, -13], hB: [-1, -13] }),
  cmd: (t, h) => h.def.id === 'bruta' ? (t < 14 ? P({ lean: 0.8, hx: 3, hy: -11, fF: [10, 0], fB: [-12, -1], hF: [2, 8], hB: [10, 0] }) : P({ hy: -16, lean: -0.3, hF: [5, -14], hB: [-5, 5], fF: [5, -9], fB: [-4, -2] }))
    : h.def.id === 'volt' ? keys([[0, P({ hF: [-6, -5], lean: -0.2, wa: -2.6 })], [7, P({ hF: [13, 1], lean: 0.5, hx: 3, fF: [9, 0], wa: 0.5 })], [24, BASE]], t)
      : P({ hF: [12, -4], hB: [3, -11], lean: 0.1, wa: -1.2 }),
  dead: (t) => (t < 24 ? P({ lean: -0.4, head: -0.5, hF: [7, -8], hB: [-6, -7], fF: [7, -9], fB: [1, -4], rot: -Math.min(1.5, t * 0.075), wa: 2.2 }) : POSES.down(t)),
  fatal: (t, h) => {
    if (t < 28) return P({ lean: 0.5, hF: [-5, -3], hB: [4, 0], hx: 2, wa: -2.6 });
    if (t < 100) return POSES[['p1', 'p2', 'up', 'p3'][Math.floor(t / 9) % 4]]((t % 9) * 1.1, h);
    return POSES.win(t);
  },
  win: (t) => P({ hy: -14 + Math.sin(t * 0.14) * 0.6, lean: -0.12, hF: [4, -14], hB: [-4, 6], wa: -1.6 }),
};
export const namedPose = (n, t, h = { def: {} }) => (POSES[n] ?? POSES.idle)(t, h);

export function heroPose(h) {
  const id = h.anim, loop = id === 'idle' || id === 'run' || id === 'sprint';
  return namedPose(id, loop ? h.clock : h.st === 'atk' && id !== 'dive' ? h.t * h.def.atkSpeed : h.t, h);
}

function ik(ax, ay, tx, ty, l, bend) {
  let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || 0.01; const m = l * 2 - 0.1;
  if (d > m) { tx = ax + (dx / d) * m; ty = ay + (dy / d) * m; dx = tx - ax; dy = ty - ay; d = m; }
  const b = Math.atan2(dy, dx) + Math.acos(Math.min(1, d / (2 * l))) * bend;
  return [ax + Math.cos(b) * l, ay + Math.sin(b) * l, tx, ty];
}

// ------------------------------------------------------------------ looks
// rT torso radii (chest, hip), rL leg radii, rA arm radii, leg/arm bone lengths
const LOOKS = {
  volt: { suit: '#1b3f8f', limb: '#2458c8', boot: '#e8f4ff', glove: '#e8f4ff', skin: '#e2a878', accent: '#25e0ff', s: 1, rT: [5.4, 4], rL: [3.1, 2.5], rA: [2.5, 2.2], leg: 7.6, arm: 6.4, torso: 10.5 },
  rin: { suit: '#5a1f86', limb: '#2e1650', boot: '#ff5ad0', glove: '#ffd0f0', skin: '#f4c8a4', accent: '#ff5ad0', s: 0.95, rT: [4.6, 3.4], rL: [2.7, 2.1], rA: [2.1, 1.9], leg: 7.6, arm: 6.2, torso: 10 },
  bruta: { suit: '#b8401c', limb: '#6a4a3a', boot: '#8d98a8', glove: '#a8b4c4', skin: '#8a5638', accent: '#ffb02a', s: 1.1, rT: [7.6, 5.8], rL: [4.2, 3.8], rA: [3.4, 4.6], leg: 7.4, arm: 6.8, torso: 11 },
  grunt: { suit: '#57406e', limb: '#3c2f52', boot: '#221a30', glove: '#7a5f92', skin: '#9a8fae', accent: '#ff3a4a', s: 1, rT: [5.4, 4.2], rL: [3, 2.6], rA: [2.6, 2.4], leg: 7.4, arm: 6.2, torso: 10 },
  thrower: { suit: '#2f6a62', limb: '#23464a', boot: '#182a30', glove: '#4a8a80', skin: '#c89a78', accent: '#ffb03a', s: 1, rT: [5,4], rL: [2.9,2.5], rA: [2.4,2.2], leg: 7.5, arm: 6.4, torso: 10.4 },
  dummy: { suit: '#c8924a', limb: '#9a6a34', boot: '#6a4422', glove: '#e8c07a', skin: '#e8c07a', accent: '#ff3a4a', s: 1, rT: [5.6, 4.4], rL: [2.7, 2.5], rA: [2.4, 2.4], leg: 7.4, arm: 6.2, torso: 10 },
  ninja: { suit: '#2c2a48', limb: '#22203a', boot: '#14121f', glove: '#4a4670', skin: '#d8a888', accent: '#e8304a', s: 1, rT: [4.8,3.6], rL: [2.7,2.2], rA: [2.2,2], leg: 7.5, arm: 6.4, torso: 10.4 },
  brute: { suit: '#5a3a5c', limb: '#40304c', boot: '#2a2030', glove: '#8a94a8', skin: '#a87a8a', accent: '#ff3a3a', s: 1.22, rT: [8,6.6], rL: [4,3.6], rA: [3.8,4], leg: 7.5, arm: 6.6, torso: 10.4 },
  tallo: { suit: '#2f7a3a', limb: '#3a5a2c', boot: '#6a4428', glove: '#8ad05a', skin: '#a8d87a', accent: '#ff4a9a', s: 1.02, rT: [4.8,3.8], rL: [2.6,2.2], rA: [2.1,1.9], leg: 7.5, arm: 6.4, torso: 10.4 },
  oxido: { suit: '#a8482a', limb: '#5a5468', boot: '#7a7488', glove: '#9a94a8', skin: '#c88a5a', accent: '#ffc83a', s: 1.1, rT: [7,5], rL: [3.6,3.2], rA: [3.4,3], leg: 7.5, arm: 6.4, torso: 10.4 },
  excavador: { suit: '#8a5a2a', limb: '#4a4458', boot: '#2a2434', glove: '#d8902a', skin: '#d8a078', accent: '#ffc82a', s: 1, rT: [7,6.2], rL: [3.4,3], rA: [3,2.8], leg: 7.5, arm: 6.4, torso: 10.4 },
  centinela: { suit: '#4a6aa8', limb: '#c8d4e8', boot: '#4a80c8', glove: '#4a80c8', skin: '#dfe8f8', accent: '#4ad0ff', s: 1.05, rT: [5.8,4], rL: [2.9,2.6], rA: [2.5,2.4], leg: 7.5, arm: 6.4, torso: 10.4 },
  caravana: { suit: '#e8c078', limb: '#a8682e', boot: '#6a3a1c', glove: '#d84a2a', skin: '#9a5a34', accent: '#ffcf4a', s: 1.02, rT: [5.2,4.2], rL: [2.9,2.4], rA: [2.4,2.1], leg: 7.5, arm: 6.4, torso: 10.4 },
  yeti: { suit: '#b8d4f0', limb: '#8ab0dc', boot: '#5a86b8', glove: '#7ad0ff', skin: '#7a9ad0', accent: '#a8ecff', s: 1.12, rT: [7.4,6], rL: [3.8,3.4], rA: [3.6,3.6], leg: 7.5, arm: 6.4, torso: 10.4 },
  prensa: { suit: '#6a4a3a', limb: '#4a3a44', boot: '#2a2028', glove: '#c8a078', skin: '#d89a70', accent: '#ffd23a', s: 1.08, rT: [6.2,4.8], rL: [3.3,2.9], rA: [3.1,2.8], leg: 7.5, arm: 6.4, torso: 10.4 },
  especimen: { suit: '#4a8a34', limb: '#6ab83a', boot: '#3a6a28', glove: '#b8f06a', skin: '#8ad84a', accent: '#ff4ad8', s: 1.05, rT: [5.6,4.4], rL: [2.8,2.6], rA: [2.6,2.8], leg: 7.5, arm: 7, torso: 10.4 },
  serpiente: { suit: '#3a2a78', limb: '#2a1e5a', boot: '#8a6aff', glove: '#c8b0ff', skin: '#e0c0b0', accent: '#a88aff', s: 1, rT: [4.6,3.4], rL: [2.6,2.1], rA: [2.1,1.9], leg: 7.5, arm: 6.4, torso: 10.4 },
  boss10b: { suit: '#e8a82a', limb: '#c8862a', boot: '#fff0a0', glove: '#fff0a0', skin: '#ffc83a', accent: '#ff3a5a', s: 1.2, rT: [6.4,5], rL: [3.2,2.8], rA: [3,2.8], leg: 7.5, arm: 7, torso: 10.4 },
  boss10c: { suit: '#5a0c2c', limb: '#3a0c24', boot: '#ff3a4a', glove: '#ff5a3a', skin: '#3a0c24', accent: '#ff3a4a', s: 1.22, rT: [6.8,4.6], rL: [3.2,2.6], rA: [3.2,2.8], leg: 7.5, arm: 7.4, torso: 10.4 },
  shield: { suit: '#36538c', limb: '#27385e', boot: '#18203a', glove: '#5f86c8', skin: '#9a8fae', accent: '#7fe8ff', s: 1.08, rT: [6.6, 5], rL: [3.6, 3.2], rA: [3, 2.8], leg: 7.2, arm: 6.2, torso: 10.4 },
  lobber: { suit: '#8a7430', limb: '#5a4a24', boot: '#2c2414', glove: '#b89a48', skin: '#9a8fae', accent: '#9dff4d', s: 1, rT: [6.8, 6], rL: [3.4, 3], rA: [2.8, 2.6], leg: 6.6, arm: 6, torso: 9.6 },
  mutant: { suit: '#4d8a3a', limb: '#3a6e34', boot: '#2c5428', glove: '#9ae05a', skin: '#6fb04a', accent: '#ff4ad8', s: 1.05, rT: [7, 4.6], rL: [3.4, 2.4], rA: [3, 3.4], leg: 7, arm: 8, torso: 10 },
  boss10: { suit: '#2a2036', limb: '#3a2c48', boot: '#c8962a', glove: '#f0e6d8', skin: '#e8d8c8', accent: '#ff3a5a', s: 1.2, rT: [5.6, 4.4], rL: [2.9, 2.4], rA: [2.6, 2.3], leg: 8.2, arm: 7, torso: 11.6 },
};

// gear: overrides what the figure holds (picked weapon, or 'none')
const BAREARM = new Set(['bruta', 'mutant', 'brute', 'oxido', 'especimen', 'tallo', 'prensa']);
const BANDS = { dummy: ['#6a4422', '#ffffff'], tallo: ['#c8e07a', ''], oxido: ['#3a2430', '#c8582a'], excavador: ['#3a2418', '#e8a83a'], centinela: ['#4ad0ff', '#f4f8ff'], caravana: ['#8a3a1c', ''], yeti: ['#5a86b8', '#f4faff'], prensa: ['#3a2418', '#8a5a34'], especimen: ['#ff4ad8', ''], serpiente: ['#5ae0ff', '#7a5ae0'], ninja: ['#e8304a', ''], boss10b: ['#fff0a0', '#ffd86a'], boss10c: ['#ff5a3a', '#7a1438'] };

export function figure(id, pose, t = 0, gear = '') {
  const wind = (t >> 3) % 4;
  let k = id + gear + (L_WIND.has(id) ? wind : 0);
  for (const n in BASE) { const v = pose[n]; k += Array.isArray(v) ? ',' + Math.round(v[0] * 2) + ',' + Math.round(v[1] * 2) : ',' + Math.round(v * (n === 'lean' || n === 'rot' || n === 'wa' || n === 'head' ? 10 : 2)); }
  return cached(k, () => paint(id, pose, wind, gear));
}

function paint(id, q, wind, gear) {
  const L = LOOKS[id], S = L.s, p = new Pix(SW, SH);
  const cr = Math.cos(q.rot), sr = Math.sin(q.rot), py = OY - 15 * S, lift = q.squash * 11 * S;
  const T = (x, y) => { const dx = x - OX, dy = y - py; return [OX + dx * cr - dy * sr, py + dx * sr + dy * cr + lift]; };
  const limb = (a, b, r0, r1, c) => { const u = T(...a), v = T(...b); p.limb(u[0], u[1], v[0], v[1], r0 * S, r1 * S, c); };
  const ball = (a, rx, ry, c) => { const u = T(...a); p.ball(u[0], u[1], rx * S, ry * S, c); };
  const poly = (pts, c, tn) => p.poly(pts.map((v) => T(...v)), c, tn);
  const mark = (a, w, h, c) => { const u = T(...a); p.flat(u[0], u[1], w, h, c); };
  const hip = [OX + q.hx * S, OY + q.hy * S], up = [Math.sin(q.lean), -Math.cos(q.lean)], fw = [Math.cos(q.lean), Math.sin(q.lean)];
  const at = (b, u, f) => [b[0] + (up[0] * u + fw[0] * f) * S, b[1] + (up[1] * u + fw[1] * f) * S];
  const chest = at(hip, L.torso, 0), neck = at(chest, 3, 0.5);
  const ha = q.lean * 0.55 + q.head, hu = [Math.sin(ha), -Math.cos(ha)], hf = [Math.cos(ha), Math.sin(ha)];
  const head = [neck[0] + hu[0] * 5.5 * S, neck[1] + hu[1] * 5.5 * S];
  const H = (f, u) => [head[0] + (hf[0] * f + hu[0] * u) * S, head[1] + (hf[1] * f + hu[1] * u) * S]; // head space: forward, up
  const leg = (foot, side, c) => {
    const r = [hip[0] + side * 1.6 * S, hip[1]], k = ik(r[0], r[1], OX + foot[0] * S, OY + (foot[1] - 2) * S, L.leg * S, -1), a = [k[0], k[1]], b = [k[2], k[3]];
    limb(r, a, L.rL[0], L.rL[1], c); limb(a, b, L.rL[1], L.rL[1] * 0.9, c);
    if (id === 'bruta' || id === 'shield' || id.startsWith('boss10')) ball(a, L.rL[1] * 0.9, L.rL[1] * 0.9, L.boot);
    limb([b[0] - 0.6 * S, b[1] + 0.4 * S], [b[0] + 3.4 * S, b[1] + S], L.rL[1] * 0.95, 1.7, L.boot);
  };
  const arm = (hand, side, c) => {
    const s = at(chest, -1, side * 2.4), k = ik(s[0], s[1], s[0] + hand[0] * S, s[1] + hand[1] * S, L.arm * S, 1), a = [k[0], k[1]], b = [k[2], k[3]];
    limb(s, a, L.rA[0], L.rA[1] * 0.9, c); limb(a, b, L.rA[1] * 0.85, L.rA[1], id === 'bruta' ? L.glove : c); ball(b, L.rA[1] * 1.12, L.rA[1] * 1.12, L.glove); return b;
  };
  const wv = [0, 1, 0, -1][wind];

  // ---- behind the body: hair, scarf, cape, mortar tube
  if (id === 'rin') {
    const b = at(chest, -2, -3), w = at(hip, 1, -2);
    poly([H(-1, 5), H(-6, 3), [b[0] - 8 * S, b[1] + 6 * S + wv], [b[0] - 5 * S, b[1] + 11 * S + wv], [b[0] + 1, b[1] + 2]], '#ff9ae4', 1);
    poly([[w[0] + 3, w[1] - 2], [w[0] - 4, w[1]], [w[0] - 10 * S + wv, w[1] + 11 * S], [w[0] - 3 * S, w[1] + 9 * S]], L.suit, 1);
  }
  if (id === 'volt') { const n = at(chest, 2, -2), m = [n[0] - 9 * S, n[1] + 1 + wv * 1.6]; limb(n, m, 2.2, 1.6, '#ff3d7f'); limb(m, [n[0] - 16 * S, n[1] + 2 - wv * 2], 1.6, 0.9, '#ff3d7f'); }
  if (id === 'boss10' || id === 'boss10b') { const n = at(chest, 1, -3); poly([[n[0] + 4, n[1] - 2], [n[0] - 5, n[1]], [n[0] - 15 + wv * 2, OY - 3], [n[0] - 2, OY - 6]], '#c01c44', 2); poly([[n[0] - 3, n[1] + 4], [n[0] - 5, n[1]], [n[0] - 15 + wv * 2, OY - 3], [n[0] - 9, OY - 5]], '#c01c44', 1); }
  if (id === 'lobber') { const n = at(chest, -2, -8); limb([n[0], n[1] + 4], [n[0], n[1] - 5], 4.4, 4.4, '#9a5a2c'); limb([n[0] - 4, n[1]], [n[0] + 4, n[1]], 0.8, 0.8, '#d8d0b8'); }
  if (id === 'ninja' || id === 'serpiente' || id === 'caravana') { const n = at(chest, 3, -2), c = id === 'ninja' ? '#e8304a' : id === 'caravana' ? '#d84a2a' : '#5a3aa8', m = [n[0] - 8 * S, n[1] + 1 + wv * 1.6]; limb(n, m, 2, 1.5, c); limb(m, [n[0] - 14 * S, n[1] + 3 - wv * 2], 1.5, 0.8, c); }
  if (id === 'yeti') { const n = at(chest, 1, -3); limb(n, at(hip, 0, -4), 6, 5, '#f4faff'); }
  if (id === 'tallo') { const n = H(-3, 3); for (let i = 0; i < 4; i++) limb(n, [n[0] - 7 * S + i, n[1] + (4 + i * 4) * S + wv], 1.8, 0.8, i % 2 ? '#4a9a34' : '#6bc048'); }
  const hB = arm(q.hB, -1, BAREARM.has(id) ? L.skin : L.limb);
  leg(q.fB, -1, L.limb); leg(q.fF, 1, L.limb);

  // ---- torso
  limb(at(hip, 0, 0), at(chest, -1, 0), L.rT[1], L.rT[0], L.suit);
  if (id === 'volt') { limb(at(chest, 0, 1), at(hip, 2, 2), 1.2, 0.9, L.accent); limb(at(hip, 1, -4), at(hip, 1, 4), 1.3, 1.3, '#0c1c48'); }
  if (id === 'rin') { limb(at(hip, 0, -2), at(hip, -6, -3 + wv * 0.5), 3.4, 3, L.suit); limb(at(hip, 0, 2), at(hip, -5, 3), 2.8, 2.2, L.suit); limb(at(hip, 1.5, -3), at(hip, 1.5, 3.4), 1.3, 1.3, '#ffd24a'); ball(at(chest, -1.5, 2.6), 1.6, 1.6, L.accent); }
  if (id === 'bruta') { ball(at(chest, 1, -1), 6.6, 3.8, '#8d98a8'); limb(at(hip, 1, -5), at(hip, 1, 6), 1.8, 1.8, '#3a2418'); ball(at(hip, 1, 4), 2, 2, L.accent); limb(at(chest, -3, 5), at(hip, 5, 5), 1, 1, L.accent); }
  if (id === 'grunt' || id === 'thrower' || id === 'shield' || id === 'brute') { ball(at(chest, -1.5, 1), 4.2 * (L.rT[0] / 5.4), 3.4, L.glove); limb(at(hip, 1, -4), at(hip, 1, 4), 1.4, 1.4, '#14101e'); }
  if (id === 'mutant') for (const u of [2, 5, 8]) ball(at(hip, u, -4.4), 1.8, 1.8, '#c04ad0');
  if (BANDS[id]) { const [belt, plate] = BANDS[id]; if (plate) ball(at(chest, -1.5, 1), 4.6 * (L.rT[0] / 5.4), 3.6, plate); limb(at(chest, 0, -3), at(hip, 3, 4), 0.9, 0.9, belt); limb(at(hip, 1, -4), at(hip, 1, 4.4), 1.5, 1.5, belt); }
  if (id === 'boss10' || id === 'boss10b') { poly([at(chest, 1, 0), at(chest, 0, 5), at(hip, 3, 2)], '#f0e6d8', 3); limb(at(chest, 0, 3), at(hip, 4, 3), 1, 0.6, L.accent); limb(at(hip, 1, -4), at(hip, 1, 4), 1.3, 1.3, L.boot); }

  // ---- heads
  switch (id) {
    case 'volt':
      ball(head, 5.4, 5.6, L.skin); poly([H(-6, -2), H(-6, 4), H(-2, 3), H(-3, -3)], '#b8d8f4', 2);
      poly([H(-6, 0), H(-8, 5), H(-3, 5), H(-5, 10), H(1, 6.4), H(4, 10), H(5, 4), H(5.5, 1.8), H(-2, 2)], '#f4fbff', 3);
      limb(H(-1, 0.6), H(5, 0.6), 1.7, 1.7, '#25e0ff'); mark(H(4, 1), 1, 1, '#ffffff'); break;
    case 'rin':
      ball(head, 5, 5.4, L.skin); poly([H(-5.6, -3), H(-6, 4), H(-2, 6.6), H(3, 6), H(5.6, 2.5), H(1, 2.4), H(-1.6, -1), H(-3, -4)], '#ff9ae4', 3);
      poly([H(-8, 4), H(8, 5.4), H(5, 7.4), H(-5, 6.4)], '#7a2cb4', 2); poly([H(-4, 6), H(4, 6.6), H(0, 11), H(-6 + wv * 0.4, 15), H(-4, 10)], '#7a2cb4', 2); limb(H(-4, 6.4), H(4.4, 6.8), 0.9, 0.9, '#ff5ad0');
      mark(H(3, 1.4), 1, 2, '#ff2ab8'); break;
    case 'bruta':
      ball(head, 5.2, 5.4, L.skin); poly([H(-6, -2), H(-6, 4), H(-2, 6.6), H(3, 6.4), H(6, 3), H(5.4, 1.6), H(-1, 1.6), H(-2, -3)], '#a8b4c4', 2); limb(H(-4, 4.6), H(3, 5), 1.4, 1.4, '#dfe8f4');
      limb(H(4.6, 3.6), H(9, 9.6), 2.2, 0.7, '#fff0d0'); limb(H(1.6, 6), H(2.6, 9), 1.5, 0.6, '#fff0d0'); mark(H(2.6, 0.6), 2, 1, '#ffe14d'); limb(H(1, -3.6), H(4, -3.4), 0.7, 0.7, '#4a2414'); break;
    case 'grunt': ball(head, 5.4, 5.6, L.suit); ball(H(1.4, -2), 4, 3, '#2a2238'); limb(H(0, 0.6), H(5, 0.6), 1.3, 1.3, L.accent); limb(H(-3, 5), H(-6, 8), 1.4, 0.7, L.glove); break;
    case 'thrower': ball(head, 5, 5.2, L.skin); poly([H(-6, 0), H(6, 1.6), H(4, 6), H(-1, 8), H(-5, 5)], L.suit, 3); poly([H(-3, -1), H(5, -1), H(4, -5), H(-3, -5)], L.accent, 2); mark(H(3, 0.8), 2, 1, '#1a1020'); break;
    case 'dummy': ball(head, 5.6, 5.8, L.skin); ball(H(1.4, 0.4), 3.6, 3.6, '#ffffff'); ball(H(1.6, 0.4), 2.4, 2.4, L.accent); mark(H(1.6, 1), 1, 1, '#ffffff'); limb(H(-4, 4), H(4, 4.4), 0.9, 0.9, '#9a6a34'); break;
    case 'ninja': ball(head, 5, 5.4, L.suit); poly([H(-1, 2), H(5.4, 2), H(5.4, -0.6), H(-1, -0.6)], L.skin, 2); mark(H(3, 1), 2, 1, '#ff2a3a'); limb(H(-5, 3.4), H(5, 3.6), 0.9, 0.9, '#e8304a'); break;
    case 'brute': ball(head, 5, 5, L.skin); limb(H(-4, 3), H(4, 3.4), 1.6, 1.6, '#4a3a5a'); ball(H(2, -3), 4, 2.6, '#8a94a8'); mark(H(3, 0.8), 2, 1, '#ff3a3a'); limb(H(-3, 5), H(-5, 8), 1.2, 0.5, '#e8dcc8'); limb(H(3, 5), H(6, 8), 1.2, 0.5, '#e8dcc8'); break;
    case 'tallo': ball(head, 4.8, 5.4, L.skin); for (let i = 0; i < 6; i++) { const a = 0.5 + i * 0.5; poly([H(Math.cos(a) * 3, 2 + Math.sin(a) * 2), H(Math.cos(a - 0.3) * 9, 2 + Math.sin(a - 0.3) * 8), H(Math.cos(a + 0.4) * 8, 2 + Math.sin(a + 0.4) * 8)], '#ff4a9a', i % 2 ? 2 : 3); } ball(H(0, 5), 2.4, 2, '#ffe14d'); mark(H(3, 0.8), 1, 2, '#1a3010'); break;
    case 'oxido': ball(head, 5.2, 5.6, '#8a8498'); limb(H(0, 0.6), H(5, 0.6), 1.2, 1.2, '#ff2a3a'); poly([H(1, -2), H(6, -2), H(4, -6), H(0, -6)], '#5a5468', 1); for (const f of [-3.6, 0, 3.6]) poly([H(f - 1.8, 4), H(f + 1.8, 4), H(f, 11)], '#ffc83a', 3); limb(H(-5, 4.2), H(5, 4.4), 1.3, 1.3, '#d86a2a'); break;
    case 'excavador': ball(head, 5, 5.2, L.skin); poly([H(-3, -1), H(6, -1.6), H(5, -8), H(0, -9), H(-3, -5)], '#d8dce4', 2); limb(H(-5.6, 2.8), H(7, 2.8), 1, 1, '#ffc82a'); ball(H(0, 4.6), 5.4, 4, '#ffc82a'); ball(H(4, 5), 2.2, 2.2, '#fffbe0'); mark(H(3, 1), 2, 1, '#2a1410'); break;
    case 'centinela': ball(head, 5, 5.8, '#dfe8f8'); poly([H(-1, 3), H(6, 2.6), H(5.4, -2), H(0, -2.6)], '#10182c', 2); limb(H(1, 0.6), H(5, 0.6), 0.9, 0.9, '#4ad0ff'); limb(H(-4, 3), H(-8, 9), 1.2, 0.4, '#4a80c8'); break;
    case 'caravana': ball(head, 5, 5.2, L.skin); poly([H(-5, -1), H(5.6, -1), H(4, -6), H(-3, -6)], '#d84a2a', 2); ball(H(-0.6, 4.4), 6, 3.8, '#f0e0b8'); limb(H(-5, 3), H(5, 3.6), 0.9, 0.9, '#c8a060'); ball(H(3.4, 5), 1.6, 1.6, '#4ad0ff'); mark(H(3, 0.8), 2, 1, '#2a1410'); break;
    case 'yeti': ball(head, 6.4, 6.6, '#f4faff'); ball(H(1.6, -0.4), 4.4, 4.4, L.skin); limb(H(-3, 5), H(-7, 10), 1.8, 0.5, '#e8d8a8'); limb(H(2, 6), H(4, 11), 1.8, 0.5, '#e8d8a8'); mark(H(3, 1), 2, 1, '#ff3a4a'); mark(H(3, -2.6), 1, 2, '#ffffff'); mark(H(5, -2.6), 1, 2, '#ffffff'); break;
    case 'prensa': ball(head, 5, 5.4, L.skin); limb(H(-3, 4), H(-9, 1), 2.4, 1.4, '#e8502a'); ball(H(-1, 4.6), 5, 3, '#e8502a'); poly([H(0, 3.4), H(6.4, 3), H(5.6, -5), H(1, -6)], '#6a6478', 2); limb(H(2, 0.6), H(5.6, 0.4), 1, 1, '#ffd23a'); break;
    case 'especimen': ball(head, 6, 6, L.skin); ball(H(2, 1), 3.8, 3.8, '#f4fff0'); mark(H(3, 2.4), 2, 3, '#ff2ac0'); poly([H(0, -3), H(6.4, -2.6), H(5, -5.6), H(1, -5.6)], '#1a3010', 0); for (const f of [1, 3, 5]) mark(H(f, -2.8), 1, 1, '#ffffff'); limb(H(-2, 5), H(-5, 10 + wv), 1, 0.6, L.skin); ball(H(-5, 11 + wv), 1.6, 1.6, '#ff4ad8'); break;
    case 'serpiente': poly([H(-6, -4), H(-8, 3), H(-3, 9), H(3, 9), H(7, 4), H(5, -1)], '#5a3aa8', 2); ball(head, 4.4, 5, L.skin); poly([H(-1, 3), H(6, 3), H(4, 7), H(-2, 7)], '#8a6aff', 3); mark(H(2.6, 1), 2, 1, '#ffe14d'); mark(H(3, 5.6), 1, 1, '#ff5ad0'); break;
    case 'boss10b': ball(head, 5.4, 6, '#ffc83a'); limb(H(1, 0.6), H(5.6, 0.6), 1, 1, '#2a0a18'); mark(H(3, 1), 2, 1, '#ff2a3a'); poly([H(1, -2), H(6, -2), H(4, -6), H(0, -6)], '#c8862a', 1); for (const f of [-4, 0, 4]) poly([H(f - 2, 4), H(f + 2, 4), H(f * 1.2, 12)], '#fff0a0', 3); break;
    case 'boss10c': ball(head, 5.4, 6, '#3a0c24'); limb(H(-3, 5), H(-8, 12), 2, 0.5, '#ff5a3a'); limb(H(2, 6), H(6, 13), 2, 0.5, '#ff5a3a'); mark(H(1, 2), 2, 2, '#ffe14d'); mark(H(4, 2), 2, 2, '#ffe14d'); poly([H(0, -2), H(6.4, -1.4), H(5, -6), H(0, -6)], '#ff3a2a', 3); for (const f of [1, 3, 5]) mark(H(f, -2), 1, 2, '#ffffff'); break;
    case 'shield': ball(head, 5.6, 5.8, L.glove); poly([H(0, 2), H(6, 2), H(5, -5), H(1, -5)], '#141c34', 2); limb(H(1.4, 0.4), H(5, 0.4), 0.9, 0.9, L.accent); limb(H(-5, 5), H(2, 7.4), 1.8, 1.2, '#ff4a5a'); break;
    case 'lobber': ball(head, 5.6, 5, L.suit); limb(H(-5.6, 1), H(6.4, 1), 1.5, 1.5, '#c8a850'); ball(H(3, -1.4), 1.7, 1.7, L.accent); ball(H(-0.6, -1.4), 1.7, 1.7, L.accent); break;
    case 'mutant': ball(H(1, -1), 6, 5, L.skin); poly([H(1, -4), H(8, -3), H(7, -6), H(2, -7)], '#2a0a24', 1); for (const f of [2, 4, 6]) mark(H(f, -4), 1, 2, '#f4ffd8'); for (const [f, u] of [[3, 1.4], [0, 2.4], [5.4, 1.8]]) mark(H(f, u), 2, 2, L.accent); break;
    case 'boss10': ball(head, 4.8, 6, L.skin); poly([H(-5, -2), H(-5, 5), H(0, 7), H(5.4, 5), H(1, 3.6), H(-2, 1)], '#1a1420', 2); for (const f of [-3, 0.4, 4]) poly([H(f - 1.8, 5.6), H(f + 1.8, 5.6), H(f, 11)], '#ffc83a', 3); limb(H(-5, 5.6), H(5.4, 5.6), 1, 1, '#ffc83a'); mark(H(3, 1), 2, 1, '#ff1a3a'); break;
  }

  // ---- front arm and gear
  const hF = arm(q.hF, 1, BAREARM.has(id) ? L.skin : L.limb), w = T(...hF), A = q.wa + q.rot, ca = Math.cos(A), sa = Math.sin(A);
  if (id === 'bruta') for (const h of [hB, hF]) { const u = T(...h); p.box(u[0] - 5, u[1] - 4, 10, 8, '#a8b4c4'); p.flat(u[0] - 3, u[1] - 1, 6, 1, '#ffb02a'); }
  if (id === 'mutant') for (const h of [hB, hF]) { const u = T(...h); for (const d of [-0.5, 0, 0.5]) p.limb(u[0], u[1], u[0] + Math.cos(d + 0.3) * 6, u[1] + Math.sin(d + 0.3) * 6, 1.3, 0.5, '#f0ffd0'); }
  if (id === 'grunt') p.limb(w[0], w[1], w[0] + ca * 11, w[1] + sa * 11, 1.4, 1.9, '#c8ccd8');
  if (id === 'shield' && gear !== 'none') { p.box(w[0] + 1, w[1] - 13, 6, 26, '#5f9ad8'); p.flat(w[0] + 3, w[1] - 9, 2, 18, '#bff4ff'); }
  if (id === 'rin' && !gear) { p.limb(w[0] - ca * 7, w[1] - sa * 7, w[0] + ca * 9, w[1] + sa * 9, 0.9, 0.9, '#ffd24a'); p.ball(w[0] + ca * 11, w[1] + sa * 11, 3, 3, '#ff5ad0'); }
  if (id === 'yeti' || id === 'boss10c') for (const h of [hB, hF]) { const u = T(...h); p.ball(u[0], u[1], 5, 5, id === 'yeti' ? '#7ad0ff' : '#ff3a4a'); for (const d of [-0.6, 0, 0.6]) p.limb(u[0], u[1], u[0] + Math.cos(d) * 7, u[1] + Math.sin(d) * 7, 1.6, 0.4, id === 'yeti' ? '#e8faff' : '#ffb0a0'); }
  const tool = gear || TOOLS[id];
  if (tool) for (const [h, a] of tool === 'twin' ? [[T(...hB), A + 0.5], [w, A]] : [[w, A]]) drawTool(p, tool, h[0], h[1], a);
  p.outline();
  if (tool === 'laserblade') { p.line(w[0] + ca * 3, w[1] + sa * 3, w[0] + ca * 21, w[1] + sa * 21, '#4ad0ff', 2); p.line(w[0] + ca * 3, w[1] + sa * 3, w[0] + ca * 20, w[1] + sa * 20, '#ffffff', 1); }
  if (id === 'volt' && !gear) for (const [h, a] of [[w, A], [T(...hB), A + 0.5]]) { // energy blades glow over the outline
    const x = Math.cos(a), y = Math.sin(a), l = 14;
    p.line(h[0] + x * 2, h[1] + y * 2, h[0] + x * l, h[1] + y * l, '#25e0ff', 2); p.line(h[0] + x * 2, h[1] + y * 2, h[0] + x * (l - 1), h[1] + y * (l - 1), '#ffffff', 1);
  }
  return p.canvas();
}

const L_WIND = new Set(['rin', 'volt', 'boss10', 'boss10b', 'ninja', 'serpiente', 'caravana', 'tallo']);
const TOOLS = { boss10: 'saber', boss10b: 'saber', ninja: 'katana', thrower: 'dagger', brute: 'mazo', tallo: 'whip', oxido: 'pipe', excavador: 'drill', caravana: 'twin', prensa: 'forge', serpiente: 'twin', centinela: 'laserblade' };
function drawTool(p, k, x, y, a) {
  const c = Math.cos(a), s = Math.sin(a), at = (d, o = 0) => [x + c * d - s * o, y + s * d + c * o], L = (d0, d1, r0, r1, col, o0 = 0, o1 = 0) => { const u = at(d0, o0), v = at(d1, o1); p.limb(u[0], u[1], v[0], v[1], r0, r1, col); };
  switch (k) {
    case 'katana': L(-5, 1, 1.2, 1.2, '#7a2030'); L(1.5, 1.5, 0.9, 0.9, '#ffc83a', -2.6, 2.6); L(3, 23, 1.4, 0.8, '#e4eefc'); break;
    case 'lanza': L(-13, 22, 0.9, 0.9, '#a86a34'); L(21, 31, 2.8, 0.4, '#e4eefc'); L(19, 20, 1.6, 1.6, '#ff4a5a'); break;
    case 'mazo': L(-6, 15, 1.1, 1.1, '#8a5a34'); L(17, 17, 4.6, 4.6, '#8d98a8', -4, 4); L(17, 17, 1.5, 1.5, '#ffc83a', -4, 4); break;
    case 'forge': L(-7, 17, 1.3, 1.3, '#6a4a3a'); L(20, 20, 5.6, 5.6, '#6a6478', -5, 5); L(24, 24, 1.8, 1.8, '#ff8a2a', -5, 5); break;
    case 'dagger': L(-2, 1, 1, 1, '#5a3a2a'); L(2, 9, 1.3, 0.4, '#e4eefc'); break;
    case 'saber': L(-3, 1, 1.2, 1.2, '#a01838'); L(1, 20, 1.4, 0.5, '#ffe08a'); break;
    case 'whip': L(-3, 5, 1.5, 1.3, '#7a4a2a'); L(5, 10, 1.1, 0.8, '#6bc048', 0, 4); L(10, 5, 0.8, 0.6, '#8ae05a', 4, 9); break;
    case 'pipe': L(-5, 17, 1.7, 1.7, '#8a94a8'); L(17, 17, 2.4, 2.4, '#c8582a', -2, 4); break;
    case 'drill': L(0, 5, 4.6, 5, '#d8902a'); L(6, 18, 4.8, 0.4, '#dfe8f4'); L(9, 9, 0.7, 0.7, '#6a7488', -3, 3); L(13, 13, 0.6, 0.6, '#6a7488', -2, 2); break;
    case 'twin': L(-2, 1, 1.1, 1.1, '#5a2a3a'); L(2, 9, 1.4, 1.5, '#ffe9b0', 0, -1); L(9, 16, 1.5, 0.5, '#ffe9b0', -1, 2); break;
  }
}

// enemy state -> pose
export function enemyPose(e) {
  const t = e.t, k = e.kind;
  if (e.dizzy > 0) { const s = Math.sin(e.clock * 0.12); return P({ hy: -12, lean: 0.25 + s * 0.2, head: s * 0.3, hF: [3, 9], hB: [-2, 9], hx: s * 2, wa: 1.5 }); }
  if (e.stun > 0) return e.onGround ? POSES.hurt() : POSES.knock(8);
  const p = Math.abs(e.vx) > 0.25 && e.onGround ? gait(e.clock * 0.17, 7, 4, 0.14) : POSES.idle(e.clock);
  if (k === 'grunt' || k === 'dummy') {
    if (e.s === 'swing') return t < 20 ? P({ hF: [-3, -10], lean: -0.25, wa: -2.4 }) : t < 32 ? P({ hF: [13, 3], lean: 0.45, hx: 3, wa: 0.6 }) : P({ hF: [9, 7], lean: 0.4, wa: 1.2 });
    return { ...p, wa: -1.2 };
  }
  if (k === 'ninja') return e.s === 'slash' ? (t < 20 ? POSES.wind(0) : t < 36 ? POSES.rush(6) : POSES.land()) : e.s === 'back' ? POSES.flip(0, { flip: 22 - e.t }) : { ...p, lean: p.lean + 0.2, hF: [-4, 4], wa: 2.6 };
  if (k === 'brute') return e.s === 'smash' ? (t < 32 ? POSES.raise() : POSES.slam()) : { ...p, hF: [5, 4], hB: [2, 5], wa: -1.9 };
  if (k === 'thrower') return e.s === 'aim' ? (t < 26 ? P({ hF: [-6, -9], hB: [9, -2], lean: -0.25, wa: -2.4 }) : P({ hF: [13, 0], lean: 0.4, hx: 2, wa: 0.2 })) : e.s === 'stab' ? (t < 16 ? POSES.wind(0) : POSES.p1(5)) : p;
  if (k === 'shield') {
    if (e.s === 'bash') return t < 22 ? P({ hF: [3, 0], lean: -0.25, hx: -2 }) : t < 34 ? P({ hF: [12, 0], lean: 0.5, hx: 4, fF: [9, 0] }) : P({ hF: [8, 6], lean: 0.4 });
    return { ...p, hF: [8, 1] };
  }
  if (k === 'lobber') return e.s === 'load' ? (t < 24 ? P({ hy: -12, lean: -0.3, hF: [0, -13], hB: [-4, -12] }) : P({ hF: [12, -2], hB: [9, 0], lean: 0.45 })) : { ...p, hF: [6, 4], hB: [4, 5] };
  if (k === 'mutant') {
    if (e.s === 'crouch') return P({ hy: -7, lean: 0.9, hF: [6, 8], hB: [2, 9] });
    if (e.s === 'leap' && !e.onGround) return P({ hy: -14, lean: 0.8, hF: [12, -5], hB: [10, 0], fF: [2, -4], fB: [-10, -5] });
    if (e.claw > 0) return P({ hF: [e.claw < 6 ? 13 : -4, -4], lean: 0.6, hx: 3 });
    return { ...p, lean: 0.55, hF: [9, 6 + Math.sin(e.clock * 0.1)], hB: [5, 8] };
  }
  return p;
}
