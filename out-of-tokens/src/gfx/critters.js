import { sprite } from './sculpt.js';

/** Enemies that do not use the humanoid rig, plus items, props and projectiles. */
const D = '#2a2438', cache = new Map();
const memo = (k, fn) => { let v = cache.get(k); if (!v) cache.set(k, (v = fn())); return v; };

const ART = {
  bug: [28, 22, 4, (s, f) => {
    for (let i = 0; i < 3; i++) { const o = Math.sin((f / 4 + i / 3) * 6.28) * 2.4; s.cap(8 + i * 5, 15, 6 + i * 6 + o, 20, 1.2, 1, D); }
    s.ell(14, 12, 9.5, 6.5, '#e0405a').box(13, 6, 1, 11, '#7a1838', { sep: false, flat: 1 }).px(9, 9, '#ffd0c0').px(17, 11, '#7a1838').px(18, 11, '#7a1838').px(10, 13, '#7a1838');
    s.ell(22.5, 13, 4, 4, '#5a2440').px(24, 12, '#fff27d').px(24, 13, '#fff27d').cap(23, 9, 26, 5, 0.8, 0.6, D).cap(21, 9, 22, 4, 0.8, 0.6, D);
  }],
  drone: [34, 24, 4, (s, f) => {
    const w = [15, 9, 3, 9][f]; for (const x of [6, 28]) { s.box(x - w / 2, 3, w, 1, '#cfe4ff', { flat: 3 }); s.box(x - 1, 4, 2, 5, '#4a4458'); }
    s.cap(6, 10, 28, 10, 2, 2, '#66708c').ell(17, 13, 9, 6.6, '#8b93b0').ell(17, 14.5, 4.4, 4, '#1c1830', { flat: 0 }).ell(17, 14.5, 2.6, 2.4, '#ff5050').px(16, 13, '#ffffff').box(15, 20, 4, 2, '#4a4458');
  }],
  diver: [26, 26, 2, (s, f) => {
    s.poly([[5, 3], [22, 13], [14, 15], [10, 23]], '#f2f4ff', { shade: 0.75 }).poly([[5, 3], [14, 15], [10, 23]], '#aab4e0', { sep: false, shade: 0.55 });
    s.ell(12, 12.5, 2, 2, '#20182c', { flat: 0, sep: false }).ell(15.5, 13, 1.6, 1.8, '#20182c', { flat: 0, sep: false }).px(12, 12, '#ff5050').px(15, 12, '#ff5050');
    s.cap(9, 20, 5 - f, 24, 1.8, 0.8, '#ffb03a', { sep: false });
  }],
  bat: [34, 24, 4, (s, f) => {
    const y = [3, 9, 16, 9][f]; for (const d of [-1, 1]) s.poly([[17, 9], [17 + d * 8, y - 1], [17 + d * 15, y + 3], [17 + d * 10, y + 4], [17 + d * 7, y + 8], [17 + d * 3, 15]], '#6a4aa8');
    s.ell(17, 12, 4.6, 5, '#7e58c0').poly([[13, 9], [12, 3], [16, 7]], '#7e58c0').poly([[18, 7], [22, 3], [21, 9]], '#7e58c0').px(15, 11, '#fff27d').px(19, 11, '#fff27d').px(16, 15, '#ffffff').px(18, 15, '#ffffff');
  }],
  batSleep: [34, 24, 1, (s) => { s.box(16, 0, 2, 3, D).ell(17, 9, 5, 7.5, '#5a3f92').cap(17, 4, 17, 14, 1, 0.8, '#7e58c0', { sep: false }).ell(17, 17, 3, 2.6, '#7e58c0'); }],
  frog: [30, 26, 2, (s, f) => {
    const j = f * 5; s.cap(10, 17 - j * 0.4, 5 - f, 23, 3.4, 2, '#3f9a5a').cap(20, 17, 23 + f * 2, 23, 2.4, 1.6, '#3f9a5a').ell(15, 15 - j * 0.5, 9.5, 7, '#58c470').ell(17, 18 - j * 0.5, 6, 3.4, '#d8f0a8', { sep: false });
    for (const x of [13, 21]) s.ell(x, 8 - j * 0.5, 3, 3, '#58c470').ell(x + 0.6, 7.6 - j * 0.5, 1.6, 1.8, '#fff6c0', { sep: false }).px(x + 1, 7 - j * 0.5, '#20182c');
    s.cap(9, 12, 6, 3, 1, 1, '#c0c8dc').cap(6, 3, 3, 1, 0.8, 0.8, '#c0c8dc').cap(6, 3, 9, 1, 0.8, 0.8, '#c0c8dc');
  }],
  mutant: [36, 32, 4, (s, f) => {
    const q = Math.sin((f / 4) * 6.28) * 1.6; s.ell(18, 21 + q * 0.4, 13 + q, 10 - q, '#6fd04a').ell(18, 27, 14 + q, 4, '#4aa83c', { sep: false });
    s.ell(12, 13 - q, 5, 5, '#f4f6d8').ell(13, 13 - q, 2, 2.4, '#20182c', { flat: 0, sep: false }).ell(22, 11 - q, 4, 4, '#f4f6d8').ell(23, 11 - q, 1.6, 2, '#a02050', { sep: false }).ell(27, 17, 2.6, 2.6, '#f4f6d8').px(27, 17, '#20182c');
    s.poly([[11, 21], [25, 21], [22, 26], [14, 26]], '#40142c', { flat: 0, sep: false }); for (let i = 0; i < 4; i++) s.px(13 + i * 3, 21, '#ffffff').px(14 + i * 3, 25, '#ffffff'); s.px(7, 20, '#d0ff9a').px(9, 24, '#d0ff9a').px(28, 23, '#d0ff9a');
  }],
  mini: [22, 20, 4, (s, f) => { const q = Math.sin((f / 4) * 6.28) * 1.2; s.ell(11, 13, 7 + q, 6 - q, '#8ae060').ell(12, 10 - q, 3.4, 3.4, '#f4f6d8').ell(13, 10 - q, 1.4, 1.6, '#a02050', { sep: false }).px(8, 15, '#d8ffb0'); }],
  buggy: [64, 42, 4, (s, f) => {
    s.cap(14, 16, 24, 5, 1.2, 1.2, '#8a7a90').cap(24, 5, 38, 5, 1.2, 1.2, '#8a7a90').cap(38, 5, 48, 18, 1.2, 1.2, '#8a7a90');
    s.ell(29, 12, 4, 4, '#c8743a').box(29, 11, 5, 2, '#ff5050').poly([[6, 18], [20, 15], [46, 17], [60, 24], [58, 30], [8, 30]], '#d8542c').box(20, 21, 20, 5, '#f0a050', { sep: false }).box(52, 22, 6, 4, '#fff2a8', { shade: 0.8 }).poly([[56, 30], [63, 27], [62, 33]], '#c0c8dc').cap(18, 13, 6, 9, 1.8, 1.3, '#4a4458');
    for (const x of [15, 47]) { s.ell(x, 31, 9, 9, '#4a4458').ell(x, 31, 4.6, 4.6, '#c0b8a8'); const a = (f / 4) * 1.57; for (let i = 0; i < 4; i++) s.px(x + Math.cos(a + i * 1.57) * 7, 31 + Math.sin(a + i * 1.57) * 7, '#8b86a3').px(x + Math.cos(a + i * 1.57) * 3, 31 + Math.sin(a + i * 1.57) * 3, '#2a2438'); }
  }],
  tank: [92, 52, 4, (s, f) => {
    s.box(6, 34, 66, 15, '#3c3a4c').box(9, 37, 60, 9, '#23202e', { flat: 1, sep: false }); for (let i = 0; i < 6; i++) { s.ell(14 + i * 10.4, 41.5, 4.4, 4.4, '#8a8a9c').px(14 + i * 10.4 + Math.cos(f * 0.8) * 2, 41.5 + Math.sin(f * 0.8) * 2, D); } for (let i = 0; i < 17; i++) s.px(6 + ((i * 4 + f) % 66), 34, '#8a8a9c').px(6 + ((i * 4 - f + 66) % 66), 48, '#8a8a9c');
    s.poly([[2, 24], [10, 19], [68, 19], [78, 27], [74, 35], [4, 35]], '#a88a4a').box(14, 23, 14, 7, '#8c7038', { sep: false }).box(44, 23, 10, 2, '#e8d48a', { sep: false, flat: 3 }).box(44, 27, 10, 2, '#e8d48a', { sep: false, flat: 3 });
    s.poly([[18, 19], [24, 6], [48, 6], [56, 19]], '#b89a54').ell(35, 12, 4, 4, '#ff5050').px(34, 11, '#ffffff').cap(52, 12, 80, 9, 3, 2.4, '#8c7038').cap(80, 9, 87, 8, 3.6, 3.6, '#5a4a30').cap(22, 7, 15, 0, 0.7, 0.7, D); s.cap(66, 27, 76, 27, 1.6, 1.6, D);
  }],
  turretBase: [32, 24, 1, (s) => { s.box(3, 17, 26, 7, '#565a70').box(6, 13, 20, 5, '#6c7088'); for (let i = 0; i < 6; i++) s.box(4 + i * 4, 21, 2, 2, '#ffb03a', { flat: 2, sep: false }); }],
  turretHead: [44, 44, 1, (s) => { s.cap(24, 19, 38, 19, 2.2, 1.8, '#4a4458').cap(24, 25, 38, 25, 2.2, 1.8, '#4a4458').ell(22, 22, 8.6, 8.6, '#c04848').ell(22, 22, 4, 4, '#ffe08a').px(21, 21, '#ffffff'); }],
  snowball: [30, 30, 1, (s) => { s.ell(15, 15, 13, 13, '#e4f0ff').ell(10, 18, 3, 2, '#b4c8ec', { sep: false }).ell(19, 10, 2.6, 2, '#b4c8ec', { sep: false }).ell(18, 20, 2, 2, '#c8d8f4', { sep: false }).px(15, 14, '#6a5a4a').px(9, 10, '#6a5a4a'); }],
  shieldPlate: [18, 34, 1, (s) => { s.poly([[5, 2], [14, 5], [16, 17], [14, 28], [5, 32]], '#dfe8fa', { shade: 0.7 }).box(7, 11, 6, 6, '#ffffff', { flat: 4 }).line(8, 14, 9, 15, '#2fae62').line(9, 15, 12, 12, '#2fae62').box(7, 20, 6, 1, '#7a88b0', { flat: 1, sep: false }).box(7, 23, 4, 1, '#7a88b0', { flat: 1, sep: false }); }],
  heroDrone: [22, 18, 2, (s, f) => { s.box(f ? 3 : 7, 1, f ? 16 : 8, 1, '#cfe4ff', { flat: 3 }).box(10, 2, 2, 3, D).ell(11, 9, 6.4, 5, '#f08a3c').ell(13, 9, 3, 2.8, '#7df0ff').px(12, 8, '#ffffff').cap(11, 14, 15, 15, 1, 1, D); }],

  // --- Items ---
  coin: [16, 16, 6, (s, f) => { const w = [6, 4.6, 2.6, 1.2, 2.6, 4.6][f]; s.ell(8, 8, w, 6, '#ffc83a'); if (w > 3) { s.ell(8, 8, w - 1.6, 4.4, '#e89a20', { sep: false }); s.box(8 - w * 0.2, 5, Math.max(1, w * 0.4), 6, '#fff0a0', { flat: 4, sep: false }); } }],
  gem: [18, 20, 4, (s, f) => { s.poly([[4, 6], [8, 2], [12, 2], [15, 6], [9, 17]], '#48d8ff', { shade: 0.7 }).poly([[4, 6], [9, 6], [9, 17]], '#2a90e0', { sep: false, shade: 0.5 }).box(7, 3, 4, 2, '#e8ffff', { flat: 4, sep: false }).px(5 + f * 3, 5, '#ffffff'); }],
  heal: [18, 20, 2, (s, f) => { s.box(3, 8, 10, 10, '#f4f0ff').ell(14, 12.5, 2.6, 3, '#f4f0ff').ell(14, 12.5, 1, 1.4, '#5a3a30', { flat: 0, sep: false }).box(4, 9, 8, 2, '#6a3a28', { flat: 1, sep: false }).px(7, 13, '#ff4d6d').px(9, 13, '#ff4d6d').box(6, 14, 5, 1, '#ff4d6d', { flat: 2, sep: false }).box(7, 15, 3, 1, '#ff4d6d', { flat: 2, sep: false }); s.px(5 + f, 5, '#cfd6e6').px(6 - f, 3, '#cfd6e6').px(9 + f, 5, '#cfd6e6').px(10 - f, 3, '#cfd6e6'); }],
  life: [20, 20, 1, (s) => { s.ell(10, 11, 8, 8, '#38c868').box(9, 6, 3, 10, '#ffffff', { flat: 4, sep: false }).box(6, 9, 9, 3, '#ffffff', { flat: 4, sep: false }); }],
  speed: [20, 20, 1, (s) => { s.ell(10, 10, 8.5, 8.5, '#2a7ad8').poly([[11, 2], [5, 11], [9, 11], [8, 18], [15, 8], [11, 8]], '#fff27d', { shade: 0.8 }); }],
  shield: [20, 20, 1, (s) => { s.poly([[10, 1], [18, 4], [17, 12], [10, 19], [3, 12], [2, 4]], '#6a8af0').poly([[10, 4], [15, 6], [14, 11], [10, 15]], '#c8d8ff', { sep: false, shade: 0.7 }); }],

  // --- Props ---
  crate: [20, 20, 1, (s) => { s.box(2, 3, 16, 16, '#b07a44').box(4, 5, 12, 12, '#8a5a34', { sep: false }).line(4, 16, 15, 5, '#d8a060').line(5, 16, 16, 5, '#d8a060').box(2, 3, 3, 3, '#ffd75e').box(15, 3, 3, 3, '#ffd75e').box(2, 16, 3, 3, '#ffd75e').box(15, 16, 3, 3, '#ffd75e'); }],
  barrel: [20, 24, 1, (s) => { s.box(4, 3, 13, 20, '#d83a3a').box(3, 6, 15, 2, '#8a2430').box(3, 17, 15, 2, '#8a2430').poly([[10, 8], [14, 16], [7, 16]], '#ffe04a', { shade: 0.8 }).px(10, 11, D).px(10, 12, D).px(10, 14, D); }],
  pod: [34, 26, 2, (s, f) => { s.cap(6, 8, 2, 4 + f * 5, 2, 1, '#e8eef8').cap(28, 8, 32, 4 + f * 5, 2, 1, '#e8eef8').ell(17, 14, 12, 8.5, '#c84848').box(6, 12, 23, 4, '#f4e8d0', { sep: false }).ell(17, 14, 4.6, 4.6, '#ffd75e'); }],
  mine: [16, 8, 2, (s, f) => { s.box(2, 4, 12, 4, '#565a70').ell(8, 4, 2.6, 2.4, f ? '#ff5050' : '#5a2030'); }],
  flag: [30, 38, 5, (s, f) => { s.box(6, 4, 2, 34, '#c0c8dc').box(3, 35, 8, 3, '#6c7088').ell(7, 4, 2.2, 2.2, '#ffd75e'); if (f) { const w = f - 1; s.poly([[8, 6], [16, 5 + (w % 2) * 2], [27, 7 - (w % 3)], [27, 18 - (w % 2)], [16, 17 + (w % 3)], [8, 19]], '#38c868').line(13, 12, 15, 15, '#ffffff').line(15, 15, 21, 9, '#ffffff').line(13, 13, 15, 16, '#ffffff'); } else s.poly([[8, 24], [15, 25], [14, 34], [8, 33]], '#8a8fa8'); }],
  crusher: [38, 34, 1, (s) => { s.box(2, 2, 34, 22, '#8a8fa8').box(5, 5, 28, 8, '#5c6078', { sep: false }); for (let i = 0; i < 5; i++) s.poly([[4 + i * 7, 15], [8 + i * 7, 15], [5 + i * 7, 20], [1 + i * 7, 20]], '#ffb03a', { sep: false, clip: true }); for (let i = 0; i < 5; i++) s.poly([[3 + i * 7, 24], [9 + i * 7, 24], [6 + i * 7, 32]], '#dfe6f2'); }],
  tube: [34, 50, 2, (s, f) => { s.box(3, 42, 28, 8, '#5c6a80').box(3, 1, 28, 7, '#5c6a80'); if (!f) { s.box(6, 8, 22, 34, '#1f8a78', { shade: 0.45 }).ell(17, 27, 7, 8, '#6fd04a').ell(16, 23, 3, 3, '#f4f6d8').px(17, 23, D); s.box(8, 9, 2, 32, '#a8fff0', { flat: 4, sep: false }); for (const [x, y] of [[22, 13], [12, 38], [24, 34], [20, 17]]) s.px(x, y, '#c8fff0'); } else { s.box(6, 8, 22, 34, '#14283c', { flat: 0 }); for (const [x, h] of [[6, 7], [10, 4], [15, 6], [20, 3], [25, 8]]) s.poly([[x, 42], [x + 4, 42], [x + 2, 42 - h]], '#8af0e0'); } s.px(8, 45, f ? '#ff5050' : '#6dffa0').px(11, 45, '#ffd75e'); }],
  stal: [18, 28, 1, (s) => { s.poly([[1, 0], [17, 0], [13, 9], [11, 17], [9, 27], [6, 15], [4, 8]], '#8c86b8', { shade: 0.6 }); }],

  // --- Projectiles ---
  seed: [12, 12, 2, (s, f) => { s.ell(6, 6, 4.6, 3.6 + f, '#a0e03a').px(4, 4, '#ffffff').px(5, 4, '#f4ffc0'); }],
  rock: [16, 16, 2, (s, f) => { s.ell(8, 8, 6.4, 5.4 + f, '#8a7ab0').px(6, 6, '#e0d8ff').px(10, 9, '#4a3a68').px(9, 10, '#4a3a68'); }],
  bomb: [16, 18, 2, (s, f) => { s.ell(8, 11, 5.4, 5.4, '#4a4860').cap(8, 6, 10, 3, 1.2, 0.8, '#c0a070').px(6, 9, '#c0c8dc').px(10 + f, 1, '#ffd75e').px(11, 2 - f, '#ff8a3a'); }],
  bag: [18, 20, 1, (s) => { s.ell(9, 12, 7, 6.6, '#b89a5a').poly([[6, 7], [12, 7], [14, 1], [4, 1]], '#d8bc78').box(6, 6, 6, 2, '#8a3a3a').box(8, 9, 2, 7, '#2a2438', { flat: 0, sep: false }).box(6, 10, 5, 1, '#2a2438', { flat: 0, sep: false }).box(7, 14, 5, 1, '#2a2438', { flat: 0, sep: false }); }],
  ticket: [16, 14, 2, (s, f) => { s.box(2, 3, 12, 8, '#fff0c0').box(4, 5, 8, 1, '#c84848', { flat: 2, sep: false }).box(4, 8, f ? 5 : 7, 1, '#8a7a60', { flat: 2, sep: false }); }],
  shell: [16, 14, 1, (s) => { s.cap(4, 7, 9, 7, 3.6, 3.4, '#c89a40').cap(9, 7, 13, 7, 3.2, 0.8, '#8a4a30'); }],
  acid: [12, 12, 2, (s, f) => { s.ell(6, 6, 4, 4 + f * 0.8, '#8af04a').px(5, 4, '#ffffff'); }],
  missile: [22, 14, 2, (s, f) => { s.cap(6, 7, 14, 7, 3, 3, '#e4e8f4').cap(14, 7, 18, 7, 2.8, 0.8, '#e0424f').poly([[4, 7], [2, 2], [8, 5]], '#e0424f').poly([[4, 7], [2, 12], [8, 9]], '#e0424f').cap(3, 7, f ? 0 : 2, 7, 1.6, 0.6, '#ffb03a', { sep: false }); }],
  sand: [14, 14, 2, (s, f) => { s.ell(7, 7, 5.4 - f * 0.6, 5, '#e0a850').px(5, 5, '#fff0c0').px(9, 9, '#a06a30'); }],
  icicle: [14, 24, 1, (s) => { s.poly([[2, 1], [12, 1], [9, 12], [7, 23], [4, 11]], '#a8e4ff', { shade: 0.75 }).line(5, 3, 6, 12, '#ffffff'); }],
  gold: [14, 14, 4, (s, f) => { const w = [5.4, 4, 2, 4][f]; s.ell(7, 7, w, 5.4, '#ff3a4a').box(5, 6, 4, 2, '#ffffff', { flat: 1, sep: false }); }],
  invoice: [18, 20, 2, (s, f) => { s.poly([[3, 2 + f], [14, 1], [15, 17 - f], [3, 18]], '#f8f4e8', { shade: 0.8 }).box(5, 5, 7, 1, '#3a4a78', { flat: 1, sep: false }).box(5, 8, 6, 1, '#8a8fa8', { flat: 2, sep: false }).box(5, 13, 7, 2, '#e0304a', { flat: 2, sep: false }); }],
  panic: [18, 18, 2, (s, f) => { s.ell(9, 9, 7, 7, f ? '#ff5098' : '#c03078').box(8, 5, 2, 5, '#ffffff', { flat: 4, sep: false }).box(8, 12, 2, 2, '#ffffff', { flat: 4, sep: false }); }],
};
ART.icicleSmall = ART.icicle;

export function art(name, f = 0) {
  const a = ART[name]; if (!a) return null;
  const k = ((Math.floor(f) % a[2]) + a[2]) % a[2];
  return memo(name + k, () => sprite(a[0], a[1], (s) => a[3](s, k)));
}
export const hasArt = (n) => !!ART[n];
/** Weapon pickup: a token chip with the weapon initial. */
export function chip(letter, col) { return memo(`chip${letter}`, () => sprite(22, 18, (s) => { s.box(2, 2, 18, 14, col).box(4, 4, 14, 10, '#1c1630', { flat: 0, sep: false }); for (let i = 0; i < 4; i++) s.box(4 + i * 4, 1, 2, 1, '#ffe98a', { flat: 3 }).box(4 + i * 4, 16, 2, 1, '#ffe98a', { flat: 3 }); })); }
