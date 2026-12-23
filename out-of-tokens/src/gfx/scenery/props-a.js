import { Pix, C, bands, prism } from './kit.js';
import { frond } from './layers-a.js';

/** 3x5 pixel font for the short neon jokes. */
const F = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 9: '111101111001111',
  A: '010101111101101', B: '110101110101110', E: '111100110100111', I: '111010010010111', K: '101101110101101', N: '101111111111101', O: '111101101101111',
  P: '111101111100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', $: '011110010011110', '?': '111001011000010', ' ': '000000000000000',
};
export function text(s, x, y, str, c) { [...str].forEach((ch, k) => { const g = F[ch] || F[' ']; for (let i = 0; i < 15; i++) if (g[i] === '1') s.set(x + k * 4 + (i % 3), y + Math.floor(i / 3), C(c)); }); }

/** Builds a prop: fn(s, r) draws into a w x h canvas and may return lights. */
export function prop(w, h, fn, r, outline = '#120c1e') {
  const s = new Pix(w, h), lights = fn(s, r) || [];
  if (outline) s.outline(outline);
  return { img: s.canvas(), lights };
}

export const PA = {
  jungle: {
    fern: { w: 30, h: 22, low: true, make: (r) => prop(30, 22, (s) => { const n = 5 + Math.floor(r() * 3); for (let k = 0; k < n; k++) frond(s, 15, 21, 12 + r() * 6, -Math.PI / 2 + (k / (n - 1) - 0.5) * 2.4, (k < n / 2 ? -1 : 1) * 0.05, C('#2a7a3a'), C('#9ae060'), 3); }, r) },
    shroom: { w: 40, h: 58, make: (r) => prop(40, 58, (s) => {
      const hue = r() < 0.5 ? '#c040a0' : '#30a0c0', h = 40 + Math.floor(r() * 12);
      s.cap(20, 57, 21, 58 - h, 4, 3, '#d8c8e0'); s.ell(20, 58 - h, 18, 9, hue); s.ell(20, 61 - h, 15, 4, '#3a1a40', { sep: false });
      for (let k = 0; k < 5; k++) s.ell(9 + k * 5 + r() * 2, 53 - h + Math.abs(k - 2), 1.6, 1.2, '#ffe0f8');
      return [{ x: 18, y: 62 - h, w: 4, h: 2, c: hue === '#30a0c0' ? '#60f0ff' : '#ff70e0', per: 150, ph: Math.floor(r() * 150), soft: true, r: 12 }];
    }, r) },
    bulb: { w: 16, h: 34, make: (r) => prop(16, 34, (s) => { const bx = 6 + r() * 4; s.cap(8, 33, bx, 10, 1.4, 1, '#3a8a40'); s.ell(bx, 8, 4, 5, '#ff8a3a'); s.ell(4, 28, 4, 2, '#2a7a3a'); s.ell(12, 26, 4, 2, '#2a7a3a'); return [{ x: Math.round(bx) - 1, y: 7, w: 2, h: 2, c: '#ffb040', per: 120, ph: Math.floor(r() * 120), soft: true, r: 10 }]; }, r) },
    rock: { w: 30, h: 18, low: true, make: (r) => prop(30, 18, (s) => { s.ell(15, 12, 13, 7, '#5a4a6a'); s.ell(8, 14, 6, 4, '#4a3a5a'); s.ell(15, 6, 10, 2.5, '#3a8a3a'); }, r) },
    stump: { w: 26, h: 20, low: true, make: (r) => prop(26, 20, (s) => { s.box(5, 5, 16, 15, '#5a3424', { bevel: 2 }); s.ell(13, 5, 8, 2.5, '#c8905a'); s.ell(13, 5, 4, 1.2, '#8a5a34', { sep: false }); s.cap(4, 19, 0, 19, 2, 1, '#5a3424'); s.cap(21, 19, 25, 19, 2, 1, '#5a3424'); }, r) },
    reeds: { w: 18, h: 30, make: (r) => prop(18, 30, (s) => { for (let k = 0; k < 7; k++) { const x = 2 + k * 2, h = 14 + r() * 14; for (let j = 0; j < h; j++) s.set(x + Math.round(Math.sin(j * 0.1) * (k - 3) * 0.3), 29 - j, C(j > h - 4 ? '#e0a040' : '#2e8a3a')); } }, r) },
    totem: { w: 20, h: 44, make: (r) => prop(20, 44, (s) => { s.box(3, 6, 14, 38, '#5a5470', { bevel: 2 }); s.box(1, 2, 18, 6, '#6a6480', { bevel: 1 }); s.rect(5, 14, 3, 2, '#120c1e'); s.rect(12, 14, 3, 2, '#120c1e'); s.rect(7, 22, 6, 2, '#120c1e'); s.ell(10, 34, 6, 2, '#3a8a3a'); s.ell(4, 8, 3, 1.5, '#3a8a3a'); return [{ x: 5, y: 14, w: 3, h: 2, c: '#50ffd0', per: 200, ph: 0, glow: true }, { x: 12, y: 14, w: 3, h: 2, c: '#50ffd0', per: 200, ph: 0, glow: true }]; }, r) },
  },
  city: {
    car: { w: 48, h: 22, low: true, make: (r) => prop(48, 22, (s) => {
      const col = ['#6a2a3a', '#2a4a6a', '#5a5a2a', '#3a3a4a'][Math.floor(r() * 4)];
      s.box(2, 8, 44, 9, col, { bevel: 1 }); s.poly([[10, 9], [16, 2], [32, 2], [38, 9]], col); s.poly([[13, 8], [17, 4], [23, 4], [23, 8]], '#1a1c2a'); s.poly([[26, 8], [26, 4], [31, 4], [35, 8]], '#2a3048');
      s.ell(11, 18, 4.5, 4, '#1a1820'); s.ell(37, 18, 4.5, 4, '#1a1820'); s.ell(11, 18, 1.5, 1.5, '#6a6a7a'); s.px(44, 10, '#ffe0a0'); s.px(3, 10, '#ff3030');
      for (let k = 0; k < 6; k++) s.px(6 + r() * 36, 9 + r() * 6, '#8a4a2a');
    }, r) },
    neon: { w: 30, h: 46, make: (r) => prop(30, 46, (s) => {
      const t = ['402', '429', '503', 'NO $', 'TOKEN', 'BAR', '404'][Math.floor(r() * 7)], col = ['#ff3aa0', '#30e8ff', '#ffe040', '#a070ff'][Math.floor(r() * 4)], w = t.length * 4 + 5;
      s.cap(15, 45, 15, 16, 1.5, 1.5, '#3a3448'); s.box(15 - w / 2, 2, w, 13, '#1a1424', { bevel: 1 });
      text(s, Math.round(15 - w / 2) + 3, 6, t, col);
      return [{ x: Math.round(15 - w / 2) + 2, y: 4, w: w - 4, h: 9, c: col, per: 170, ph: Math.floor(r() * 170), flicker: true }, { x: 15, y: 9, w: 1, h: 1, c: col, per: 60, ph: 0, soft: true, r: 16 }];
    }, r) },
    lamp: { w: 22, h: 52, make: (r) => prop(22, 52, (s) => { const bent = r() < 0.4; s.cap(6, 51, 6, 8, 1.5, 1.2, '#4a4458'); s.cap(6, 8, bent ? 17 : 15, bent ? 12 : 5, 1, 1, '#4a4458'); s.ell(bent ? 17 : 15, bent ? 14 : 7, 3, 2, '#5a5468'); s.box(3, 46, 7, 6, '#3a3448'); return [{ x: bent ? 16 : 14, y: bent ? 15 : 8, w: 3, h: 1, c: '#ffd090', per: 60, ph: Math.floor(r() * 60), glow: true }]; }, r) },
    rubble: { w: 34, h: 18, low: true, make: (r) => prop(34, 18, (s) => { for (let k = 0; k < 6; k++) s.ell(5 + r() * 24, 11 + r() * 5, 4 + r() * 4, 3 + r() * 2, '#4a465a'); for (let k = 0; k < 3; k++) s.line(8 + k * 8, 10, 10 + k * 8 + r() * 6, 1 + r() * 4, '#8a4a30'); }, r) },
    hydrant: { w: 12, h: 16, low: true, make: (r) => prop(12, 16, (s) => { s.box(3, 4, 6, 11, '#b02a2a', { bevel: 1 }); s.ell(6, 4, 3, 2, '#d04040'); s.box(1, 7, 10, 3, '#901a1a'); s.box(2, 14, 8, 2, '#5a1a1a'); }, r) },
    vending: { w: 20, h: 32, make: (r) => prop(20, 32, (s) => { s.box(1, 1, 18, 31, '#2a3a6a', { bevel: 2 }); s.box(4, 4, 9, 18, '#0a1020'); s.box(14, 6, 3, 8, '#5a6a8a'); s.box(4, 25, 12, 4, '#0a0a14'); text(s, 4, 5, '$', '#ffe040'); return [{ x: 4, y: 4, w: 9, h: 18, c: '#40c0ff', per: 220, ph: Math.floor(r() * 200), flicker: true }, { x: 8, y: 12, w: 1, h: 1, c: '#40a0ff', per: 80, ph: 0, soft: true, r: 12 }]; }, r) },
    traffic: { w: 14, h: 50, make: (r) => prop(14, 50, (s) => { s.cap(7, 49, 6, 14, 1.3, 1.3, '#3a3a48'); s.box(3, 2, 8, 16, '#1e1e28', { bevel: 1 }); for (let k = 0; k < 3; k++) s.ell(7, 5 + k * 5, 1.6, 1.6, '#2a2a30'); return [{ x: 6, y: 9, w: 2, h: 2, c: '#ffb020', per: 50, ph: Math.floor(r() * 50), glow: true }]; }, r) },
  },
  cave: {
    crystalC: { w: 26, h: 30, make: (r) => crystals(r, ['#0a3a5a', '#1a9ab0', '#5af0ff', '#e0ffff'], '#40f0ff') },
    crystalM: { w: 26, h: 30, make: (r) => crystals(r, ['#3a0a4a', '#a02aa0', '#ff60f0', '#ffe0ff'], '#ff60f0') },
    stalag: { w: 18, h: 34, make: (r) => prop(18, 34, (s) => { s.poly([[2, 33], [16, 33], [10, 2 + r() * 6], [8, 4]], '#3a2e6a'); s.poly([[1, 33], [7, 33], [4, 20]], '#2c2256'); }, r) },
    shrooms: { w: 26, h: 18, low: true, make: (r) => prop(26, 18, (s) => { const L = []; for (let k = 0; k < 4; k++) { const x = 3 + k * 6 + r() * 2, h = 5 + r() * 9, c = k % 2 ? '#40e0f0' : '#e050f0'; s.cap(x, 17, x, 17 - h, 1, 1, '#b0a0d0'); s.ell(x, 17 - h, 3, 2, c); L.push({ x: Math.round(x), y: Math.round(17 - h), w: 1, h: 1, c, per: 140, ph: k * 30, soft: true, r: 7 }); } return L; }, r) },
    rocks: { w: 28, h: 16, low: true, make: (r) => prop(28, 16, (s) => { s.ell(10, 10, 9, 6, '#3a3068'); s.ell(20, 12, 7, 4, '#2c2458'); s.ell(16, 5, 4, 3, '#4a3e80'); }, r) },
    bones: { w: 30, h: 14, low: true, make: (r) => prop(30, 14, (s) => { s.ell(7, 8, 5, 4, '#d8d0c0'); s.px(5, 8, '#120c1e'); s.px(8, 8, '#120c1e'); for (let k = 0; k < 4; k++) s.cap(13 + k * 4, 13, 15 + k * 4, 5 + r() * 2, 1, 0.8, '#c8c0b0'); s.cap(12, 12, 29, 12, 1, 1, '#c8c0b0'); }, r) },
  },
};
function crystals(r, P, gc) {
  return prop(26, 30, (s) => {
    const Q = bands([P[0], P[1], P[2], P[3]], 6);
    s.ell(13, 27, 12, 3, '#2c2256');
    for (let c = 0; c < 4; c++) prism(s, 13 + (c - 1.5) * 4, 28, 10 + r() * 12 - Math.abs(c - 1.5) * 3, -Math.PI / 2 + (c - 1.5) * 0.45 + (r() - 0.5) * 0.15, 3.2, Q);
    return [{ x: 12, y: 16, w: 2, h: 2, c: gc, per: 180, ph: Math.floor(r() * 180), soft: true, r: 14 }];
  }, r);
}
