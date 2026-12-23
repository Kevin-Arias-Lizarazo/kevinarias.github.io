import { sprite } from './sculpt.js';

const D = '#2a2438', cache = new Map();
const def = {
  // 1. Hydra
  hydraBase: [130, 74, (s) => {
    for (const [x1, x2, y] of [[60, 6, 70], [70, 126, 70], [58, 26, 72], [74, 104, 72]]) s.cap(x1, 52, x2, y, 8, 2.5, '#3f7a42');
    s.ell(66, 46, 34, 27, '#5a9a48').ell(66, 54, 26, 14, '#3f7a42', { sep: false });
    for (const [x, y] of [[48, 36], [80, 32], [66, 42], [90, 48], [44, 52], [74, 56]]) s.ell(x, y, 4.4, 4.4, '#ffc83a').box(x - 1, y - 2, 2, 5, '#c87a18', { flat: 1, sep: false });
    for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) s.poly([[66 + a * 16 - 7, 24], [66 + a * 34, 6 + Math.abs(a) * 9], [66 + a * 16 + 7, 24]], '#e05a9c');
  }],
  neck0: [22, 22, (s) => { s.ell(11, 11, 9, 9, '#5a9a48').ell(9, 14, 4, 2.4, '#a8d070', { sep: false }); }],
  neck1: [22, 22, (s) => { s.ell(11, 11, 9, 9, '#a0488c').ell(9, 14, 4, 2.4, '#e8a0cc', { sep: false }); }],
  ...head('head0', '#6cb850', '#e8f0a0', '#ffb03a'), ...head('head1', '#c0509c', '#ffd0e4', '#5af0e0'),
  // 2. Copter (faces right)
  copter: [140, 72, (s) => {
    s.cap(52, 34, 10, 26, 7, 3, '#7a8468').poly([[4, 6], [14, 8], [16, 28], [6, 28]], '#c85a3a').ell(12, 20, 7, 7, '#4a4458').ell(12, 20, 2, 2, '#c0c8dc');
    s.ell(80, 38, 36, 21, '#8c9674').poly([[92, 22], [114, 32], [118, 42], [94, 42]], '#5ac0d8', { shade: 0.65 }).line(98, 26, 108, 33, '#e8ffff').box(62, 40, 22, 12, '#5e6850', { sep: false }).box(60, 26, 20, 8, '#f0e0a0', { sep: false });
    for (const [x, r] of [[63, 'C'], [69, 'O'], [75, 'B']]) { s.box(x, 28, 2, 4, D, { flat: 0, sep: false }); if (r !== 'B') s.px(x + 2, 28, D).px(x + 2, 31, D); else s.box(x + 2, 28, 1, 4, D, { flat: 0, sep: false }); }
    s.box(70, 8, 14, 10, '#5e6850').cap(77, 4, 77, 12, 2, 2, '#4a4458'); s.cap(56, 58, 60, 66, 1.4, 1.4, D).cap(98, 58, 102, 66, 1.4, 1.4, D).cap(46, 66, 116, 66, 1.8, 1.8, '#4a4458'); s.box(64, 53, 26, 8, '#6a6478').cap(88, 57, 124, 52, 3, 2.4, '#4a4458').cap(66, 57, 80, 57, 3.6, 3.6, '#c84848');
  }],
  // 3. Totem blocks
  ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`block${i}`, [66, 40, (s) => {
    const c = ['#8a78c8', '#5aa0c0', '#c07a58', '#7aa860', '#c85a8a'][i];
    s.box(3, 3, 60, 34, c, { bevel: 3 }).box(8, 8, 50, 24, c, { shade: 0.3, sep: false });
    for (const x of [18, 48]) { if (i % 2) s.box(x - 7, 12, 13, 9, '#180e28', { flat: 0 }); else s.poly([[x - 8, i === 4 ? 10 : 12], [x + 7, i === 4 ? 15 : 12], [x + 5, 22], [x - 6, 22]], '#180e28', { flat: 0 }); s.ell(x, 17, 3, 3, i === 4 ? '#ff5050' : '#7df9ff', { flat: 3, sep: false }).px(x, 16, '#ffffff'); }
    s.box(22, 25, 22, 6, '#180e28', { flat: 0 }); for (let t = 0; t < 4; t++) s.box(23 + t * 5, 25 + (t % 2) * 3, 4, 3, '#f4f0ff', { flat: 4, sep: false });
    for (const [x, y] of [[5, 5], [58, 5], [5, 32], [58, 32]]) s.box(x, y, 2, 2, '#ffd75e', { flat: 3, sep: false }); s.box(14, 5, 38, 7, '#f4ecd4', { flat: 2, sep: false }); if (i === 4) s.poly([[8, 4], [14, 0], [20, 4]], '#ffd75e').poly([[28, 4], [33, 0], [38, 4]], '#ffd75e').poly([[46, 4], [52, 0], [58, 4]], '#ffd75e');
  }]])),
  // 4. Firewall
  wall: [122, 230, (s) => {
    s.box(24, 0, 98, 230, '#5a4a5c', { shade: 0.4 }); for (let r = 0; r < 23; r++) for (let c = 0; c < 7; c++) { const x = 24 + c * 16 - (r % 2) * 8; if (x < 22) continue; s.box(x, r * 10, 15, 9, (r * 7 + c * 5) % 6 ? '#a8483c' : '#d8703c', { shade: 0.45, sep: false }); }
    s.box(18, 0, 10, 230, '#6c7088').box(16, 92, 62, 58, '#565a70', { bevel: 3 }).box(22, 98, 48, 46, '#241a38', { flat: 0, sep: false }); for (let i = 0; i < 12; i++) s.box(20, 6 + i * 19, 5, 5, '#ffb03a', { sep: false }); s.box(34, 52, 62, 20, '#241a38', { flat: 0 });
  }],
  core: [40, 40, (s) => { s.ell(20, 20, 17, 17, '#ff8a2a').ell(20, 20, 11, 11, '#ffd75e', { sep: false }).ell(20, 20, 5, 6, '#7a1830', { flat: 0 }).px(18, 17, '#ffffff'); }],
  shutter: [48, 24, (s) => { s.box(0, 0, 48, 24, '#8a8fa8', { bevel: 2 }); for (let i = 0; i < 3; i++) s.box(3, 4 + i * 6, 42, 2, '#565a70', { sep: false }); }, null],
  gun: [44, 30, (s) => { s.cap(16, 15, 38, 15, 4, 3, '#4a4458').ell(16, 15, 12, 12, '#8a8fa8').ell(16, 15, 6, 6, '#ff6a3a').px(14, 13, '#ffffff'); }],
  // 5. Worm (faces right)
  wormHead: [72, 64, (s) => {
    s.ell(30, 32, 26, 24, '#d08a48').ell(26, 44, 18, 9, '#f0c888', { sep: false }); s.ell(50, 32, 15, 19, '#7a2a3c').ell(52, 32, 10, 14, '#2a0c1c', { flat: 0 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + 0.2, x = 51 + Math.cos(a) * 13, y = 32 + Math.sin(a) * 17; s.cap(x, y, 51 + Math.cos(a) * 5, 32 + Math.sin(a) * 8, 2.6, 0.7, '#fff4dc'); }
    for (const [x, y] of [[28, 16], [36, 14], [20, 20]]) s.ell(x, y, 3.4, 3.4, '#ffe04a').px(x + 1, y, '#a01830').px(x + 1, y + 1, '#a01830'); for (const [x, y] of [[10, 14], [16, 8]]) s.poly([[x, y + 6], [x - 4, y - 6], [x + 7, y + 3]], '#8a4a2c');
  }],
  wormSeg: [46, 46, (s) => { s.ell(23, 23, 18, 18, '#c07a3c').ell(22, 32, 13, 7, '#f0c888', { sep: false }).poly([[18, 8], [22, -1], [28, 8]], '#8a4a2c').ell(23, 21, 7, 7, '#ffc83a').box(22, 17, 2, 9, '#c87a18', { flat: 1, sep: false }); }],
  wormTail: [34, 34, (s) => { s.ell(17, 17, 12, 12, '#a8642c').poly([[8, 12], [0, 17], [8, 22]], '#8a4a2c'); }],
  // 6. Yeti
  ...Object.fromEntries(['idle', 'ready', 'jump', 'throw', 'breath'].map((p) => [`yeti_${p}`, [100, 100, (s) => yeti(s, p)]])),
  yeti_slide: [104, 60, (s) => { s.ell(46, 38, 34, 17, '#cfe2f8').ell(40, 46, 22, 7, '#8fb4e0', { sep: false }).cap(20, 40, 4, 34, 7, 5, '#a8c4ec').cap(66, 46, 92, 50, 7, 6, '#cfe2f8'); face(s, 76, 30, true); }],
  // 7. Pipeline
  machine: [150, 100, (s) => {
    s.cap(40, 0, 40, 26, 5, 5, '#5c5468').cap(110, 0, 110, 26, 5, 5, '#5c5468').box(10, 20, 130, 52, '#b0643c', { bevel: 3 }).box(18, 28, 114, 36, '#8a4a30', { sep: false }); for (let i = 0; i < 8; i++) s.poly([[12 + i * 17, 64], [22 + i * 17, 64], [16 + i * 17, 72], [6 + i * 17, 72]], '#ffb03a', { clip: true });
    s.ell(75, 48, 27, 25, '#565a70').ell(75, 48, 20, 19, '#1c1428', { flat: 0 }); for (const x of [26, 118]) { s.ell(x, 42, 9, 9, '#8a8fa8').ell(x, 42, 5, 5, '#e8eef8'); s.line(x, 42, x + 3, 38, '#e0304a'); } for (let i = 0; i < 6; i++) s.ell(20 + i * 22, 25, 1.6, 1.6, '#ffd75e', { sep: false }); s.box(50, 78, 50, 12, '#565a70').box(54, 86, 42, 3, '#1c1428', { flat: 0 }).box(58, 88, 34, 11, '#f8f4e8').box(62, 91, 20, 1, '#3a4a78', { flat: 1, sep: false }).box(62, 94, 26, 2, '#e0304a', { flat: 2, sep: false }); s.cap(10, 40, 0, 40, 4, 4, '#8a8fa8').cap(140, 40, 150, 40, 4, 4, '#8a8fa8');
  }],
  lens: [30, 30, (s) => { s.ell(15, 15, 12, 12, '#ff5a2a').ell(15, 15, 7, 7, '#ffd75e', { sep: false }).ell(15, 15, 3, 3, '#ffffff', { flat: 4, sep: false }); }],
  press: [44, 44, (s) => { s.box(4, 2, 36, 28, '#8a8fa8', { bevel: 3 }).box(9, 8, 26, 10, '#5c6078', { sep: false }); for (let i = 0; i < 4; i++) s.poly([[6 + i * 9, 21], [11 + i * 9, 21], [7 + i * 9, 27], [2 + i * 9, 27]], '#ffb03a', { clip: true }); for (let i = 0; i < 4; i++) s.poly([[4 + i * 9, 30], [13 + i * 9, 30], [8 + i * 9, 42]], '#e8eef8'); }],
  rod: [16, 16, (s) => { s.box(2, 0, 12, 16, '#a8b0c8', { bevel: 2 }); }, null],
  // 8. Blob
  blob: [104, 90, (s) => {
    s.ell(52, 50, 44, 36, '#5fc046').ell(52, 74, 48, 13, '#3f9a3a', { sep: false }).ell(34, 30, 12, 6, '#c8ff9a', { sep: false });
    s.ell(36, 42, 13, 13, '#f4f6d8').ell(39, 43, 5.4, 6.4, '#a02050', { sep: false }).ell(40, 43, 2.4, 3.4, D, { flat: 0, sep: false }).ell(64, 34, 10, 10, '#f4f6d8').ell(66, 35, 4, 5, '#3060c0', { sep: false }).ell(67, 35, 2, 2.6, D, { flat: 0, sep: false }).ell(80, 52, 6, 6, '#f4f6d8').ell(81, 52, 2.4, 3, D, { flat: 0, sep: false }).ell(20, 56, 5, 5, '#f4f6d8').px(21, 56, D);
    s.poly([[30, 60], [74, 58], [68, 74], [38, 75]], '#40142c', { flat: 0 }); for (let i = 0; i < 6; i++) s.poly([[32 + i * 7, 59], [38 + i * 7, 59], [35 + i * 7, 66]], '#fff4dc', { sep: false }); for (let i = 0; i < 4; i++) s.poly([[40 + i * 7, 75], [46 + i * 7, 75], [43 + i * 7, 69]], '#fff4dc', { sep: false });
    for (const [x, y] of [[14, 68], [88, 70], [50, 20], [76, 72]]) s.ell(x, y, 3, 3, '#a8f078', { sep: false }); s.box(46, 13, 4, 10, '#8a8fa8').box(60, 14, 3, 8, '#8a8fa8');
  }],
  // 9. Kernel panic
  kernel: [84, 84, (s) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; s.cap(42 + Math.cos(a) * 26, 42 + Math.sin(a) * 26, 42 + Math.cos(a) * 38, 42 + Math.sin(a) * 38, 5, 1.6, '#5a4a9a'); } s.ell(42, 42, 30, 30, '#6a5ac0').ell(42, 42, 22, 22, '#dfe8ff'); for (const a of [0.4, 1.5, 2.8, 4.2, 5.4]) s.line(42 + Math.cos(a) * 21, 42 + Math.sin(a) * 21, 42 + Math.cos(a + 0.2) * 14, 42 + Math.sin(a + 0.2) * 14, '#e05a8a'); }],
  iris: [28, 28, (s) => { s.ell(14, 14, 11, 11, '#2a6af0').ell(14, 14, 5.4, 5.4, '#0c0818', { flat: 0 }).ell(10, 10, 2.2, 2.2, '#ffffff', { flat: 4, sep: false }); }],
  plate: [28, 28, (s) => { s.poly([[14, 1], [26, 8], [26, 20], [14, 27], [2, 20], [2, 8]], '#8a9ad8').poly([[14, 7], [20, 11], [20, 17], [14, 21], [8, 17], [8, 11]], '#ff6bd6', { shade: 0.6 }); }],
  // 10. Final boss
  throne: [84, 92, (s) => {
    s.box(18, 14, 44, 56, '#a83048', { bevel: 3 }).ell(40, 16, 24, 11, '#e0a030').ell(40, 16, 5, 5, '#5af0e0').poly([[8, 66], [74, 66], [64, 82], [18, 82]], '#e0a030').box(14, 60, 54, 8, '#f0c050');
    s.cap(40, 60, 40, 42, 10, 11, '#3a3f58').poly([[36, 36], [48, 36], [42, 52]], '#f4f0ff', { sep: false }).poly([[41, 38], [45, 38], [44, 52], [41, 52]], '#38c868', { sep: false }); s.cap(38, 60, 56, 62, 5, 4.4, '#3a3f58').cap(56, 62, 60, 72, 4, 3.4, '#3a3f58').ell(63, 74, 5.4, 3, D);
    s.cap(48, 44, 60, 50, 4, 3.4, '#3a3f58').ell(62, 50, 3.6, 3.6, '#e8b088').box(60, 38, 9, 13, '#f8f4e8').box(62, 41, 5, 1, '#e0304a', { flat: 2, sep: false }).box(62, 44, 5, 1, '#8a8fa8', { flat: 2, sep: false });
    s.ell(43, 26, 11, 11.5, '#e8b088').ell(40, 18, 10, 4.6, '#8a8f9c').ell(33, 26, 3, 5, '#8a8f9c', { sep: false }).box(44, 23, 5, 5, '#1c1830', { flat: 0 }).box(50, 23, 5, 5, '#1c1830', { flat: 0 }).px(45, 24, '#6dffa0').px(51, 24, '#6dffa0').cap(45, 33, 52, 32, 1.2, 1, '#7a2030').px(50, 32, '#ffe04a').cap(51, 29, 55, 30, 2, 1.4, '#e8b088', { sep: false });
  }],
  mech: [130, 116, (s) => {
    s.box(42, 82, 14, 24, '#6a7090').box(76, 82, 14, 24, '#6a7090').box(34, 102, 26, 12, '#e0a030').box(72, 102, 26, 12, '#e0a030').box(44, 72, 44, 14, '#565a70');
    s.poly([[30, 34], [100, 34], [94, 76], [38, 76]], '#4f5f9c', { shade: 0.55 }).box(36, 38, 58, 6, '#e0a030').ell(66, 58, 15, 14, '#241a38', { flat: 0 }).ell(66, 58, 11, 10, '#38c868').box(64, 50, 4, 16, '#e8ffe0', { flat: 4, sep: false }).box(60, 53, 11, 3, '#e8ffe0', { flat: 4, sep: false }).box(60, 60, 11, 3, '#e8ffe0', { flat: 4, sep: false });
    s.box(48, 10, 38, 26, '#6a7090', { bevel: 3 }).box(56, 17, 28, 9, '#241a38', { flat: 0 }).box(68, 18, 6, 6, '#ff5050', { flat: 3 }).box(78, 18, 4, 6, '#ff5050', { flat: 3 }).poly([[52, 10], [46, -2], [60, 10]], '#e0a030').poly([[76, 10], [90, -2], [84, 10]], '#e0a030');
    s.ell(28, 44, 14, 14, '#e0a030').cap(28, 50, 32, 68, 7, 7, '#565a70').ell(98, 44, 14, 14, '#e0a030').cap(100, 54, 106, 70, 7, 6, '#565a70').cap(98, 72, 126, 72, 6, 5, '#3a3548').cap(100, 68, 128, 68, 2, 2, '#8a8fa8').cap(100, 76, 128, 76, 2, 2, '#8a8fa8'); s.box(18, 18, 20, 16, '#6a7090'); for (const [x, y] of [[23, 22], [31, 22], [23, 29], [31, 29]]) s.ell(x, y, 2.6, 2.6, '#e0424f');
  }],
  vault: [116, 110, (s) => {
    s.ell(58, 56, 50, 50, '#c89430').ell(58, 56, 42, 42, '#6c7088').ell(58, 56, 36, 36, '#8a8fa8', { sep: false }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; s.ell(58 + Math.cos(a) * 46, 56 + Math.sin(a) * 46, 2.6, 2.6, '#fff0a0', { sep: false }); }
    for (const x of [40, 76]) s.poly([[x - 12, x < 50 ? 36 : 44], [x + 12, x < 50 ? 44 : 36], [x + 9, 56], [x - 9, 56]], '#1c0c1c', { flat: 0 }).ell(x, 49, 5, 5, '#ff3a3a').px(x, 48, '#ffffff');
    s.box(34, 66, 48, 20, '#1c0c1c', { flat: 0 }); for (let i = 0; i < 6; i++) s.box(35 + i * 8, 66, 7, 8, '#ffd75e').box(35 + i * 8, 79, 7, 7, '#ffd75e'); s.ell(58, 26, 9, 9, '#e0a030').ell(58, 26, 4, 4, D); for (const a of [0.5, 2.6, 4.7]) s.cap(58, 26, 58 + Math.cos(a) * 13, 26 + Math.sin(a) * 13, 1.6, 2, '#e0a030');
  }],
  hand: [50, 44, (s) => { s.box(14, 0, 22, 12, '#c89430'); s.ell(25, 24, 17, 14, '#8a8fa8'); for (let i = 0; i < 4; i++) s.cap(12 + i * 9, 26, 11 + i * 9.4, 38, 4.4, 3.8, '#a8b0c8'); s.ell(25, 19, 5, 5, '#e0a030').px(24, 18, '#ffffff'); }],
  rate: [70, 70, (s) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + 0.3; s.poly([[35 + Math.cos(a - 0.3) * 20, 35 + Math.sin(a - 0.3) * 20], [35 + Math.cos(a) * 34, 35 + Math.sin(a) * 34], [35 + Math.cos(a + 0.3) * 20, 35 + Math.sin(a + 0.3) * 20]], '#e0a030'); } s.ell(35, 35, 22, 22, '#e0304a').ell(35, 35, 15, 15, '#240818', { flat: 0 }); s.stamp(23, 30, ['#.#.###.###', '#.#...#.#.#', '###.###.###', '..#.#.....#', '..#.###.###'], { '#': '#ffe04a' }); }],
};

function head(name, col, belly, eye) {
  const make = (open) => [64, 56, (s) => {
    s.ell(38, 22, 20, 16, col).cap(30, 20, 10, 20 - open * 5, 10, 6, col, { sep: false }); s.cap(34, 34, 14, 33 + open * 8, 7, 4, belly);
    if (open) s.poly([[8, 22], [32, 26], [32, 32], [12, 36]], '#40142c', { flat: 0 }); for (let i = 0; i < 4; i++) s.poly([[8 + i * 6, 23 - open * 3 + i * 0.6], [13 + i * 6, 23 - open * 3 + i * 0.6], [10 + i * 6, 30 - open * 2]], '#fff4dc', { sep: false });
    s.ell(32, 14, 5, 5, eye).box(31, 11, 2, 6, D, { flat: 0, sep: false }).px(30, 12, '#ffffff'); for (const [x, y] of [[44, 6], [54, 12], [58, 22]]) s.poly([[x - 4, y + 6], [x + 6, y - 6], [x + 4, y + 8]], '#e05a9c'); s.px(8, 15 - open * 5, D).px(11, 14 - open * 5, D);
  }];
  return { [name]: make(0), [`${name}o`]: make(1) };
}
function face(s, x, y, side) {
  s.ell(x, y, 15, 14, '#dcebfc').ell(x + 3, y + 2, 11, 10, '#5a7ab8').ell(x + 1, y - 2, 2.6, 3, '#ffe04a').ell(x + 8, y - 2, 2.4, 3, '#ffe04a').px(x + 2, y - 2, D).px(x + 9, y - 2, D).cap(x - 2, y - 7, x + 4, y - 5, 1.4, 1.2, '#dcebfc').cap(x + 6, y - 5, x + 12, y - 7, 1.2, 1.4, '#dcebfc');
  s.box(x - 1, y + 5, 11, 5, D, { flat: 0, sep: false }).px(x, y + 9, '#ffffff').px(x, y + 8, '#ffffff').px(x + 8, y + 9, '#ffffff').px(x + 8, y + 8, '#ffffff'); if (!side) s.cap(x - 9, y - 9, x - 15, y - 17, 3, 1, '#8ae0ff').cap(x + 8, y - 11, x + 14, y - 19, 3, 1, '#8ae0ff');
}
function yeti(s, p) {
  const c = '#cfe2f8', sh = '#a8c4ec', low = p === 'ready' ? 5 : 0, y = low;
  const arms = { idle: [[22, 74], [80, 74]], ready: [[18, 80], [84, 80]], jump: [[16, 22], [86, 18]], throw: [[20, 66], [90, 46]], breath: [[24, 70], [78, 72]] }[p];
  s.cap(40, 76, p === 'jump' ? 34 : 36, 90, 10, 8, sh).cap(62, 76, p === 'jump' ? 70 : 66, 90, 10, 8, c).ell(37, 94, 11, 4.6, '#6a8ac8').ell(68, 94, 11, 4.6, '#6a8ac8');
  s.cap(28, 44 + y, (28 + arms[0][0]) / 2 - 4, (44 + arms[0][1]) / 2, 9, 8, sh).cap((28 + arms[0][0]) / 2 - 4, (44 + arms[0][1]) / 2, ...arms[0], 8, 8, sh, { sep: false });
  s.ell(50, 56 + y, 28, 27, c).ell(54, 64 + y, 17, 15, '#f4faff', { sep: false }); for (const [a, b] of [[36, 48], [44, 72], [62, 76], [32, 62]]) s.line(a, b + y, a + 2, b + 4 + y, '#8fb4e0'); 
  face(s, 56, 28 + y); s.cap(72, 44 + y, (72 + arms[1][0]) / 2 + 5, (44 + arms[1][1]) / 2, 9, 8, c).cap((72 + arms[1][0]) / 2 + 5, (44 + arms[1][1]) / 2, ...arms[1], 8, 8.6, c, { sep: false }).ell(...arms[1], 7, 7, '#6a8ac8');
}

export function bossSprite(n) { let v = cache.get(n); if (!v) { const [w, h, fn, line] = def[n]; cache.set(n, (v = sprite(w, h, fn, line === null ? null : undefined))); } return v; }
export const BOSS_SPRITES = Object.keys(def);
