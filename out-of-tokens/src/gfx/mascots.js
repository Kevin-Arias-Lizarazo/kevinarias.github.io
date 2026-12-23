import { sprite } from './sculpt.js';

/** Rescued AI companions: original parodies, never the real logos or mascots. Facing right, 34x34, feet at y=31. */
const D = '#20182c', W = '#ffffff';

function eyes(s, x, y, mood, gap = 6, col = D) {
  for (const ex of [x, x + gap]) {
    if (mood === 'happy') s.px(ex - 1, y + 1, col).px(ex, y, col).px(ex + 1, y + 1, col);
    else { s.box(ex - 1, y - 1, 2, 3, col, { flat: 2, sep: false }).px(ex - 1, y - 1, W); if (mood === 'sad') s.px(ex - 1, y + 3, '#7ad0ff').px(ex - 1, y + 4, '#7ad0ff'); }
  }
}
function mouth(s, x, y, mood, col = '#7a2a3c') {
  if (mood === 'sad') s.px(x, y + 1, col).px(x + 1, y, col).px(x + 2, y + 1, col);
  else { s.px(x, y, col).px(x + 1, y + 1, col).px(x + 2, y, col); if (mood === 'happy') s.px(x + 1, y, col); }
}
const feet = (s, x, gap, f, col) => { s.ell(x, 30 - (f % 2), 2.6, 1.8, col); s.ell(x + gap, 30 - ((f + 1) % 2), 2.6, 1.8, col); };

const ART = {
  clodito(s, f, m) {
    const y = 19 + (f % 2) * 0.6;
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; s.cap(17 + Math.cos(a) * 7, y + Math.sin(a) * 6, 17 + Math.cos(a) * 12, y + Math.sin(a) * 11, 2.2, 0.9, '#c4613f'); }
    feet(s, 13, 8, f, '#b3553a'); s.ell(17, y, 9.5, 9, '#d97757').ell(18, y + 4, 6, 4, '#f0eee6', { sep: false });
    eyes(s, 16, y - 2, m); mouth(s, 17, y + 2, m); s.px(13, y + 1, '#f2a88c').px(25, y + 1, '#f2a88c');
    s.poly([[14, y + 6], [18, y + 8], [14, y + 10]], '#3a3632').poly([[22, y + 6], [18, y + 8], [22, y + 10]], '#3a3632').px(18, y + 8, W);
  },
  codexto(s, f, m) {
    const y = f % 2; feet(s, 12, 10, f, '#3941ff');
    s.box(6, 8 + y, 21, 7, '#b1a7ff').box(6, 15 + y, 21, 7, '#7a9dff', { sep: false }).box(6, 22 + y, 21, 7, '#3941ff', { sep: false }).box(8, 10 + y, 18, 17, '#ffffff', { shade: 0.62 }).box(6, 8 + y, 3, 7, '#8a7cf0', { sep: false }).box(6, 15 + y, 3, 7, '#4a6cf0', { sep: false }).box(6, 22 + y, 3, 7, '#2229c8', { sep: false });
    s.box(12, 13 + y, 12, 9, '#141a4a', { flat: 0, sep: false }); const c = '#ffffff';
    if (m === 'happy') s.px(14, 17 + y, c).px(15, 16 + y, c).px(16, 17 + y, c).px(19, 17 + y, c).px(20, 16 + y, c).px(21, 17 + y, c);
    else s.px(14, 15 + y, c).px(15, 16 + y, c).px(16, 17 + y, c).px(15, 18 + y, c).px(14, 19 + y, c).box(18, 19 + y, 4, 1, m === 'sad' ? '#b1a7ff' : c, { flat: 3, sep: false });
    s.box(13, 24 + y, 8, 1, '#7a9dff', { flat: 1, sep: false }); s.poly([[21, 5 + y], [25, 5 + y], [25, 13 + y], [23, 11 + y], [21, 13 + y]], '#7a5cff');
  },
  opencodi(s, f, m) {
    const y = f % 2; feet(s, 12, 11, f, '#626262');
    s.poly([[7, 9 + y], [4, 2 + y], [22, 2 + y], [26, 9 + y]], '#d2d2d2', { shade: 0.7 }).ell(14, 8 + y, 4, 3.4, '#8a8a8a').ell(14, 8 + y, 1.4, 1.2, D, { flat: 0, sep: false });
    s.box(6, 10 + y, 23, 18, '#626262', { bevel: 2 }).box(9, 13 + y, 17, 11, '#1f1f1f', { flat: 0, sep: false }); eyes(s, 15, 17 + y, m, 6, '#ffffff'); if (m !== 'happy') s.px(14, 16 + y, '#1f1f1f').px(20, 16 + y, '#1f1f1f');
    mouth(s, 16, 21 + y, m, '#ffffff'); s.px(9, 26 + y, '#d2d2d2').px(11, 26 + y, '#d2d2d2').px(13, 26 + y, '#ffffff');
  },
  gemelini(s, f, m) {
    // Each twin carries the four product colors, one per point
    const star = (cx, cy, r, cols) => {
      const k = r * 0.42; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => s.poly([[cx + dx * r, cy + dy * r], [cx + dx * k - dy * k, cy + dy * k + dx * k], [cx, cy], [cx + dx * k + dy * k, cy + dy * k - dx * k]], cols[i], { shade: 0.6, sep: false }));
      s.ell(cx, cy, r * 0.6, r * 0.6, '#3186ff', { sep: false });
    };
    const a = Math.sin((f * Math.PI) / 2) * 1.2; star(11, 13 + a, 11, ['#f94543', '#3186ff', '#08b962', '#fabc12']); star(23, 21 - a, 10, ['#fabc12', '#08b962', '#3186ff', '#f94543']);
    eyes(s, 10, 12 + a, m, 4); eyes(s, 22, 20 - a, m === 'idle' ? 'happy' : m, 4); mouth(s, 10, 15 + a, m, D); mouth(s, 22, 23 - a, m, D);
  },
  copilotin(s, f, m) {
    const y = f % 2; feet(s, 14, 7, f, '#ffb152'); s.ell(17, 20 + y, 9, 9, '#0588f7').ell(12, 25 + y, 4, 3.4, '#aad445', { sep: false }).ell(20, 23 + y, 5.6, 5.4, '#ffffff', { sep: false }).cap(9, 19 + y, 6, 25 - (f % 2) * 4, 2.8, 1.6, '#8c48ff');
    s.ell(18, 12 + y, 7.6, 6.4, '#8c48ff').cap(12, 13 + y, 12, 19 + y, 2, 1.6, '#8c48ff', { sep: false }).ell(20, 15 + y, 5.4, 4.6, '#109df2', { sep: false });
    s.ell(17, 9 + y, 3, 2.6, '#3dcbff').ell(23, 9 + y, 2.6, 2.4, '#3dcbff').px(16, 8 + y, W).px(22, 8 + y, W); eyes(s, 19, 14 + y, m, 4); s.poly([[23, 16 + y], [29, 18 + y], [23, 20 + y]], '#ffd400'); s.cap(10, 24 + y, 3, 22 + y, 1.6, 1, '#f2598a').cap(11, 23 + y, 19, 25 + y, 1.6, 1.4, '#f2598a', { sep: false });
  },
  dipsi(s, f, m) {
    const y = Math.sin((f * Math.PI) / 2) * 1.2; s.poly([[7, 18 + y], [0, 11 + y], [1, 26 + y]], '#3450d8').ell(17, 19 + y, 11.5, 9.5, '#4d6bfe').ell(18, 24 + y, 8, 4.4, '#ffffff', { sep: false });
    s.poly([[13, 11 + y], [16, 5 + y], [20, 11 + y]], '#3450d8'); s.cap(20, 10 + y, 25, 4 + y, 0.9, 0.7, '#8a9dff').cap(25, 4 + y, 29, 7 + y, 0.7, 0.7, '#8a9dff', { sep: false }).ell(30, 9 + y, 2.6, 2.6, '#dfe6ff'); s.px(29, 8 + y, W);
    eyes(s, 19, 16 + y, m, 6); s.box(17, 21 + y, 9, 2, '#1a1448', { flat: 0, sep: false }); for (let i = 0; i < 4; i++) s.px(18 + i * 2, 21 + y + (m === 'sad' ? 1 : 0), W); s.cap(12, 21 + y, 9, 25 + y, 2, 1, '#3450d8');
  },
  groki(s, f, m) {
    const y = f % 2; feet(s, 12, 9, f, '#2a2a2e'); s.cap(8, 26 + y, 3, 19 + y, 1.6, 1, '#2a2a2e').poly([[1, 19 + y], [5, 19 + y], [2, 14 + y]], '#ffffff');
    s.ell(17, 24 + y, 7, 6, '#242428').poly([[9, 16 + y], [3, 8 + y], [12, 9 + y]], '#242428').poly([[22, 9 + y], [31, 8 + y], [25, 16 + y]], '#242428').ell(17, 14 + y, 9.4, 7.6, '#2e2e34');
    if (m === 'sad') eyes(s, 16, 13 + y, m, 6, '#ffffff'); else s.box(12, 11 + y, 7, 4, '#ffffff', { flat: 2 }).box(20, 11 + y, 7, 4, '#ffffff', { flat: 2 }).box(11, 11 + y, 16, 1, '#ffffff', { flat: 2, sep: false }).px(13, 12 + y, '#000000').px(21, 12 + y, '#000000');
    if (m === 'sad') mouth(s, 18, 18 + y, m, '#fff'); else s.box(17, 18 + y, 7, 1, W, { flat: 4, sep: false }).px(24, 17 + y, W); s.poly([[13, 9 + y], [12, 2 + y], [16, 7 + y]], '#ffffff').poly([[20, 7 + y], [24, 2 + y], [23, 9 + y]], '#ffffff'); s.box(13, 23 + y, 9, 2, '#ffffff', { sep: false }).px(17, 25 + y, '#c8c8d0');
  },
  llamita(s, f, m) {
    const y = f % 2; for (const [x, k] of [[9, 0], [13, 1], [18, 1], [21, 0]]) s.cap(x, 25, x, 30 - ((f + k) % 2), 1.8, 1.5, '#0668e1');
    for (const [x, yy] of [[8, 21], [12, 19], [17, 19], [20, 22], [14, 23]]) s.ell(x, yy + y, 4.6, 4.2, '#f2f7ff'); s.cap(20, 19 + y, 22, 10 + y, 3.6, 3.2, '#f2f7ff');
    s.poly([[19, 7 + y], [18, 0 + y], [22, 5 + y]], '#7ab8ff').poly([[23, 6 + y], [25, 0 + y], [26, 6 + y]], '#7ab8ff').ell(23, 9 + y, 5, 4.4, '#f2f7ff').ell(27, 11 + y, 3.2, 2.6, '#7ab8ff', { sep: false }).ell(21, 5 + y, 3, 2, '#ffffff'); eyes(s, 23, 8 + y, m, 3); s.px(29, 10 + y, D).px(28, 12 + y, '#7a2a3c');
    s.box(18, 15 + y, 7, 3, '#0668e1').box(9, 15 + y, 9, 5, '#0082fb', { sep: false }).box(9, 17 + y, 9, 1, '#ffffff', { flat: 3, sep: false }); s.ell(4, 20 + y, 2.4, 2.4, '#ffffff');
  },
  mistralito(s, f, m) {
    const y = Math.sin((f * Math.PI) / 2) * 1.2, w = Math.sin((f * Math.PI) / 2) * 1.5; s.cap(15, 25 + y, 8, 28 + w, 4, 2.4, '#e10500').cap(8, 28 + w, 3, 25 + w, 2.4, 0.9, '#e10500', { sep: false });
    s.ell(17, 17 + y, 9.6, 10, '#e10500'); [['#ffd800', 8, 12], ['#ffaf00', 12, 16], ['#ff8205', 16, 20], ['#fa500f', 20, 24]].forEach(([c, a, b]) => s.shape(7, a + y, 27, b + y - 1, c, (x, yy) => { const nx = (x - 17) / 9.6, ny = (yy - 17 - y) / 10; return nx * nx + ny * ny > 1 ? -1 : 0.6 - nx * 0.25; }, { sep: false }));
    eyes(s, 17, 15 + y, m, 6); s.cap(16, 20 + y, 20, 19 + y, 1, 0.7, D).cap(20, 19 + y, 25, 20 + y, 0.7, 1, D); s.ell(16, 8 + y, 9, 3.6, '#2a2a32').cap(16, 5 + y, 17, 3 + y, 0.8, 0.8, '#2a2a32'); s.cap(26, 20 + y, 30, 17 + w, 1.8, 1, '#ff8205');
  },
  cuenco(s, f, m) {
    const y = f % 2; feet(s, 13, 8, f, '#0620b8'); for (const [x, h] of [[11, 5], [17, 3], [22, 5]]) { s.px(x + (f % 2), h, '#cfd6e6').px(x + 1 - (f % 2), h - 2, '#cfd6e6').px(x, h + 2, '#cfd6e6'); }
    s.cap(20, 13 + y, 29, 3 + y, 0.9, 0.7, '#c87a40').cap(22, 14 + y, 32, 6 + y, 0.9, 0.7, '#c87a40'); for (let i = 0; i < 5; i++) s.ell(9 + i * 4, 13 + y - (i % 2), 3, 2.6, '#ffe08a'); s.ell(13, 11 + y, 3, 2.2, W).ell(13, 11 + y, 1.3, 1, '#ffa83a', { sep: false });
    s.shape(4, 14 + y, 30, 29 + y, '#082dff', (x, yy) => { const nx = (x - 17) / 12.5, ny = (yy - 15 - y) / 13; return ny < 0 || nx * nx + ny * ny > 1 ? -1 : 0.72 - nx * 0.25 - ny * 0.35; }); s.box(4, 14 + y, 26, 2, '#6a84ff', { shade: 0.6 }); eyes(s, 15, 20 + y, m, 6, '#ffffff'); mouth(s, 17, 24 + y, m, '#ffffff');
  },
};

const cache = new Map();
/** mood: idle, happy or sad. */
export function mascotSprite(id, f = 0, mood = 'idle') {
  f = ((Math.floor(f) % 4) + 4) % 4; const k = id + f + mood;
  if (!cache.has(k)) cache.set(k, sprite(34, 34, (s) => { ART[id](s, f, mood); if (id === 'groki') s.outline(D).outline('#e8e8f0'); }, id === 'groki' ? null : undefined));
  return cache.get(k);
}
