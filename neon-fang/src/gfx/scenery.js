// NEON FANG - parallax backdrops and tilesets, painted once per level from code
import { VIEW_W, VIEW_H, TILE, ROWS, makeRng } from '../sim/constants.js';
import { mix } from './pix.js';

const LW = 768; // layer width (tiles horizontally)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };

// style: organic | plate | brick. t: tile base, top: surface trim, liq: liquid colour
export const THEMES = {
  jungle: { sky: ['#0a2a3c', '#12606a', '#5cc48a', '#e6f29a'], t: '#4a3a34', top: '#4fc24a', liq: '#28c8d8', style: 'organic', w: 'fireflies', name: 'SELVA' },
  city: { sky: ['#140a34', '#48206e', '#c03a78', '#ff9a5a'], t: '#4a4458', top: '#8a8298', liq: '#ff5a3a', style: 'brick', w: 'ash' },
  cave: { sky: ['#0a0618', '#1c1038', '#4a1c4a', '#c8402a'], t: '#4a3458', top: '#7a58a0', liq: '#ff6a1a', style: 'organic', w: 'embers' },
  base: { sky: ['#0a1424', '#16304a', '#2a5a72', '#58a0a8'], t: '#46566a', top: '#ffc83a', liq: '#58ff9a', style: 'plate', w: null },
  desert: { sky: ['#3a1a5a', '#c04a4a', '#ff9a3a', '#ffe48a'], t: '#c07a3a', top: '#ffd27a', liq: '#ffb03a', style: 'organic', w: 'sand' },
  snow: { sky: ['#0c1a4a', '#2a4a92', '#7aa8dc', '#e4f4ff'], t: '#5a7ab0', top: '#f4fbff', liq: '#58b8ff', style: 'organic', w: 'snow' },
  factory: { sky: ['#140c14', '#3a1c1c', '#8a3a1c', '#ff9a2a'], t: '#5c4c48', top: '#d8a03a', liq: '#ffa01a', style: 'plate', w: 'embers' },
  lab: { sky: ['#04140e', '#0a2c22', '#125a3c', '#3aa85a'], t: '#4a6a6e', top: '#bff4e0', liq: '#9dff3a', style: 'plate', w: 'bubbles' },
  space: { sky: ['#04030e', '#0a0824', '#1c1450', '#4a2a80'], t: '#54548a', top: '#8ae0ff', liq: '#c05aff', style: 'plate', w: 'stars' },
  // second half: the same places, hours later. tint recolours the painted layers
  mirror: { base: 'fortress', tint: ['#2a1a7a', 0.72], sky: ['#04020e', '#120a34', '#3a1a7a', '#a05aff'], t: '#3c3468', top: '#c08aff', liq: '#8a3aff', style: 'brick', w: 'fireflies' },
  jungle2: { base: 'jungle', tint: ['#2c060c', 0.8], sky: ['#1a0408', '#5a1010', '#d8481a', '#ffd05a'], t: '#4a2a28', top: '#ff7a2a', liq: '#ff6a1a', style: 'organic', w: 'embers' },
  city2: { base: 'city', tint: ['#4a0818', 0.5], sky: ['#080208', '#3a0614', '#a0142a', '#ff6a4a'], t: '#443440', top: '#c86a6a', liq: '#ff3a3a', style: 'brick', w: 'ash' },
  cave2: { base: 'cave', tint: ['#0a4a6a', 0.55], sky: ['#02060e', '#06243c', '#0c5a78', '#5af0e8'], t: '#2c4a68', top: '#7af0ff', liq: '#3ac8ff', style: 'organic', w: 'fireflies' },
  base2: { base: 'base', tint: ['#5a1a10', 0.5], sky: ['#0c0408', '#34101a', '#7a2a2a', '#d88a5a'], t: '#54444c', top: '#ff5a4a', liq: '#ff9a3a', style: 'plate', w: 'embers' },
  desert2: { base: 'desert', tint: ['#1c1a4a', 0.6], sky: ['#060414', '#1c1444', '#5a3a7a', '#e8a07a'], t: '#6a5478', top: '#e8c8a0', liq: '#c08aff', style: 'organic', w: 'sand' },
  snow2: { base: 'snow', tint: ['#0a0a34', 0.6], sky: ['#02020c', '#0a0c34', '#1c2a6a', '#5a8ac8'], t: '#34487a', top: '#c8e4ff', liq: '#3a8aff', style: 'organic', w: 'snow' },
  factory2: { base: 'factory', tint: ['#6a0a2a', 0.4], sky: ['#0c0208', '#3a0818', '#a81a2a', '#ffb03a'], t: '#4c3c48', top: '#ff5a5a', liq: '#ffe03a', style: 'plate', w: 'embers' },
  lab2: { base: 'lab', tint: ['#4a0a5a', 0.6], sky: ['#0c0414', '#2a0a3a', '#6a1a7a', '#ff7ad8'], t: '#5a4a6e', top: '#ff9ae8', liq: '#ff4ad8', style: 'plate', w: 'bubbles' },
  space2: { base: 'space', tint: ['#5a0a1c', 0.45], sky: ['#060004', '#1c040c', '#4a0c1c', '#a83a3a'], t: '#5c4454', top: '#ff8a7a', liq: '#ff3a5a', style: 'plate', w: 'stars' },
  fortress: { sky: ['#0c0410', '#30081c', '#7a1428', '#ff6a2a'], t: '#4c2c3c', top: '#ffc83a', liq: '#ff3a2a', style: 'brick', w: 'embers' },
};

function sky(stops) {
  const [c, g] = canvas(VIEW_W, VIEW_H), im = g.createImageData(VIEW_W, VIEW_H), N = 22, pal = [];
  for (let i = 0; i <= N; i++) { const t = (i / N) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(t)), h = mix(stops[k], stops[k + 1], t - k); pal.push([1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16))); }
  for (let y = 0; y < VIEW_H; y++) for (let x = 0; x < VIEW_W; x++) {
    const v = pal[Math.min(N, Math.floor((y / VIEW_H) * N + BAYER[(y & 3) * 4 + (x & 3)] / 16))], i = (y * VIEW_W + x) * 4;
    im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return [c, g];
}
// periodic ridge line built from a few harmonics
const ridge = (r, amp) => { const h = [1, 2, 3, 5, 8, 13].map((k) => [k, r() * 6.28, amp / Math.sqrt(k) * (0.4 + r() * 0.5)]); return (x) => h.reduce((a, [k, p, m]) => a + Math.sin((x / LW) * 6.2832 * k + p) * m, 0); };

function painter(seed) {
  const r = makeRng(seed), [c, g] = canvas(LW, VIEW_H);
  const R = (x, y, w, h, col) => { g.fillStyle = col; x = Math.round(x); g.fillRect(x, Math.round(y), Math.round(w), Math.round(h)); if (x + w > LW) g.fillRect(x - LW, Math.round(y), Math.round(w), Math.round(h)); };
  const each = (n, fn) => { for (let i = 0; i < n; i++) fn((i + 0.2 + r() * 0.6) * (LW / n), i); };
  const hills = (y, amp, col, lit, step = 1) => { const f = ridge(r, amp); for (let x = 0; x < LW; x += step) { const t = Math.round(y + f(x)); R(x, t, step, VIEW_H - t, col); if (lit) R(x, t, step, 2, lit); } return f; };
  const disc = (x, y, rad, col) => { for (let j = -rad; j <= rad; j++) { const w = Math.floor(Math.sqrt(rad * rad - j * j)); R(x - w, y + j, w * 2, 1, col); } };
  const tri = (x, y, w, h, col, lit) => { for (let j = 0; j < h; j++) { const k = (j / h) * w; R(x - k, y + j, k * 2 + 1, 1, col); if (lit) R(x - k, y + j, k * 0.6 + 1, 1, lit); } };
  return { r, c, g, R, each, hills, disc, tri };
}

const LAYERS = {
  jungle(p, k, T) {
    const { r, R, each, hills, disc } = p, col = ['#1c7a70', '#0f4c50', '#0a2e36'][k], lit = ['#3aa07c', '#1c7058', '#124a44'][k];
    if (k === 0) { hills(120, 26, col, lit); each(9, (x) => { const y = 70 + r() * 40; R(x, y, 5, 150, col); disc(x + 2, y, 16 + r() * 12 | 0, col); disc(x - 4, y - 6, 9, lit); }); }
    if (k === 1) each(8, (x) => { const w = 10 + r() * 10; R(x, 0, w, 216, col); R(x, 0, 2, 216, lit); for (let i = 0; i < 5; i++) { const y = r() * 90; disc(x + (r() - 0.5) * 60, y - 30, 20 + r() * 14 | 0, col); } R(x - 8, 190, w + 16, 40, col); });
    if (k === 1) each(10, (x) => { const h = 50 + r() * 70; for (let y = 0; y < h; y++) R(x + Math.sin(y * 0.08) * 4, y, 1, 1, y % 14 < 3 ? '#25e0ff' : lit); }); // glowing cables
    if (k === 2) { hills(196, 9, col); each(34, (x) => { const h = 14 + r() * 26; for (let i = -3; i <= 3; i++) for (let j = 0; j < h; j++) R(x + i * j * 0.24, 206 - j + Math.abs(i) * j * 0.12, 2, 1, i % 2 ? lit : col); }); }
  },
  city(p, k) {
    const { r, R, each } = p, col = ['#5c2c70', '#34184e', '#1a0e30'][k], lit = ['#8a3c80', '#4c2464', '#2c1844'][k];
    each([15, 11, 7][k], (x) => {
      const w = [34, 46, 60][k] + r() * 22, h = [90, 110, 86][k] + r() * [60, 50, 34][k], y = 216 - h;
      R(x, y, w, h, col); R(x, y, 2, h, lit); for (let i = 0; i < w; i += 5) R(x + i, y - r() * 12, 5, 13, col); // broken top
      if (r() < 0.4) R(x + w / 2, y - 26, 1, 26, col);
      for (let wy = y + 8; wy < 210; wy += [7, 10, 15][k]) for (let wx = x + 5; wx < x + w - 6; wx += [6, 9, 14][k]) { const q = r(); if (q < 0.62) R(wx, wy, [2, 4, 7][k], [3, 5, 8][k], q < 0.13 ? ['#ffc870', '#ffb050', '#ff8a5a'][k] : q < 0.17 ? '#5ae0ff' : lit); }
    });
    if (k === 1) each(4, (x) => { R(x, 88, 34, 11, '#0c0620'); R(x + 2, 90, 30, 7, r() < 0.5 ? '#ff2a7a' : '#25e0ff'); for (let i = 0; i < 5; i++) R(x + 5 + i * 5, 92, 3, 3, '#ffffff'); });
  },
  cave(p, k) {
    const { r, R, each, tri, hills } = p, col = ['#3a1c4c', '#26123a', '#140a26'][k], lit = ['#6a2c5c', '#3c1c50', '#241440'][k];
    hills([150, 176, 200][k], [16, 12, 7][k], col, lit);
    each([16, 12, 9][k], (x) => { const h = [40, 62, 46][k] + r() * 44, w = 6 + r() * 12; for (let j = 0; j < h; j++) { const q = (1 - j / h) * w; R(x - q, j, q * 2, 1, col); R(x - q, j, Math.max(1, q * 0.5), 1, lit); } });
    each([12, 9, 6][k], (x) => tri(x, 216 - 50 - r() * 34, 9 + r() * 9, 90, col, lit));
    if (k < 2) each(9, (x) => { const y = 120 + r() * 60, c = r() < 0.5 ? '#5ae0ff' : '#ff5ad0'; for (const [a, h] of [[-5, 10], [0, 17], [5, 12]]) { R(x + a, y - h, 4, h, mix(c, col, 0.45)); R(x + a, y - h, 1, h, c); R(x + a + 1, y - h - 2, 2, 2, c); } });
  },
  base(p, k) {
    const { r, R, each } = p, col = ['#2c5064', '#1e384c', '#122434'][k], lit = ['#3c6c80', '#2c5068', '#1e3a50'][k];
    if (k === 0) { R(0, 96, LW, 130, col); each(8, (x) => { R(x, 60, 60, 40, col); R(x, 60, 60, 2, lit); R(x + 26, 20, 4, 40, col); R(x + 27, 18, 2, 2, '#ff3a4a'); for (let i = 0; i < 5; i++) R(x + 5 + i * 11, 74, 6, 4, i % 2 ? '#8af0e0' : lit); }); for (let x = 0; x < LW; x += 24) R(x, 98, 1, 120, lit); }
    if (k === 1) each(6, (x) => { R(x, 40, 84, 180, col); R(x, 40, 84, 3, lit); for (let i = 0; i < 4; i++) { R(x + 6 + i * 20, 56, 14, 60, '#0e2030'); R(x + 6 + i * 20, 56, 14, 2, lit); R(x + 9 + i * 20, 62 + r() * 40, 8, 3, r() < 0.4 ? '#ffc83a' : '#4ad0ff'); } R(x + 20, 130, 44, 90, '#0e2030'); for (let i = 0; i < 9; i++) R(x + 20 + i * 5, 130, 3, 5, '#ffc83a'); });
    if (k === 2) { each(7, (x) => { R(x, 0, 12, 216, col); R(x, 0, 3, 216, lit); for (let y = 10; y < 216; y += 26) R(x - 2, y, 16, 5, lit); }); R(0, 12, LW, 8, col); R(0, 12, LW, 2, lit); R(0, 26, LW, 4, col); }
  },
  desert(p, k) {
    const { r, R, each, hills, disc } = p, col = ['#b8564a', '#8c3c44', '#5a2438'][k], lit = ['#e07a50', '#b8564a', '#7c3440'][k];
    if (k === 0) each(7, (x) => { const w = 50 + r() * 60, y = 88 + r() * 40; for (let j = 0; j < 130; j++) R(x - j * 0.12, y + j, w + j * 0.24, 1, j % 17 < 3 ? lit : col); });
    if (k === 1) { hills(158, 15, col, lit); each(5, (x) => { const rad = 18 + r() * 14 | 0; for (let a = 0; a < 3.14; a += 0.03) R(x + Math.cos(a) * rad, 164 - Math.sin(a) * rad * 1.2, 4, 4, col); R(x + rad + 8, 134, 4, 40, col); }); } // bleached ribs
    if (k === 2) { hills(188, 11, col, lit); each(8, (x) => { const h = 22 + r() * 20; R(x, 194 - h, 5, h + 20, col); R(x - 8, 194 - h * 0.7, 8, 4, col); R(x - 8, 194 - h, 4, h * 0.35, col); R(x + 5, 194 - h * 0.5, 8, 4, col); R(x + 10, 194 - h * 0.85, 4, h * 0.4, col); }); each(3, (x) => { R(x, 178, 40, 14, '#3a1830'); disc(x + 8, 194, 7, '#2a1024'); disc(x + 32, 194, 7, '#2a1024'); R(x + 10, 168, 18, 10, '#3a1830'); }); }
  },
  snow(p, k) {
    const { r, R, each, hills, tri } = p, col = ['#6a92cc', '#44689f', '#24406f'][k], lit = '#eaf6ff';
    if (k === 0) each(7, (x) => { const h = 90 + r() * 60, w = 60 + r() * 40, y = 216 - h - 20; for (let j = 0; j < h + 20; j++) { const q = (j / h) * w; R(x - q, y + j, q * 2, 1, col); if (j < h * 0.34 + Math.sin(j) * 3) R(x - q, y + j, q * 2, 1, lit); else R(x - q, y + j, q * 0.7, 1, '#88b0e0'); } });
    if (k === 1) { hills(166, 14, col, lit); each(20, (x) => { const y = 120 + r() * 34; for (let i = 0; i < 4; i++) { tri(x, y + i * 11, 6 + i * 4, 15, col); tri(x, y + i * 11, 2 + i * 1.6, 6, lit); } R(x - 2, y + 48, 4, 30, col); }); }
    if (k === 2) { hills(196, 8, col, lit); each(9, (x) => { const y = 78 + r() * 40; for (let i = 0; i < 6; i++) { tri(x, y + i * 17, 9 + i * 6, 25, col); tri(x - 2, y + i * 17, 3 + i * 2.4, 9, '#a8c8e8'); } }); }
  },
  factory(p, k) {
    const { r, R, each, disc } = p, col = ['#5c2820', '#3c1c1a', '#220f12'][k], lit = ['#843820', '#5c2c22', '#3a1c1c'][k];
    if (k === 0) { each(9, (x) => { const y = 40 + r() * 60; R(x, y, 16, 180, col); R(x, y, 16, 4, lit); R(x + 3, y + 8, 10, 3, '#ff8a2a'); for (let i = 0; i < 6; i++) disc(x + 8 + i * 5 * r(), y - 8 - i * 8, 6 + i * 2, 'rgba(60,30,30,.45)'); }); R(0, 150, LW, 70, col); for (let x = 0; x < LW; x += 40) for (let i = 0; i < 40; i++) R(x + i, 150 - (i % 40) * 0.4, 1, 20, col); }
    if (k === 1) each(6, (x) => { // gears
      const y = 60 + r() * 90, rad = 24 + r() * 16 | 0; for (let a = 0; a < 6.28; a += 0.524) disc(x + Math.cos(a) * rad, y + Math.sin(a) * rad, 5, col); disc(x, y, rad, col); disc(x, y, rad - 5, lit); disc(x, y, rad - 8, col); disc(x, y, 6, '#ff8a2a'); disc(x, y, 3, '#ffe08a'); R(x + 60, 0, 12, 216, col); R(x + 60, 0, 3, 216, lit); R(x + 56, 100, 20, 8, lit); });
    if (k === 2) { R(0, 0, LW, 16, col); each(9, (x) => { R(x, 16, 2, 30 + r() * 60, lit); }); each(4, (x) => { R(x, 120, 56, 100, col); R(x, 120, 56, 3, lit); R(x + 10, 146, 36, 26, '#ff7a1a'); R(x + 13, 150, 30, 22, '#ffd25a'); for (let i = 0; i < 6; i++) R(x + 12 + i * 6, 146, 2, 26, col); }); }
  },
  lab(p, k) {
    const { r, R, each, disc } = p, col = ['#144a3a', '#0c3028', '#071c1a'][k], lit = ['#1f6a50', '#164a3c', '#0f322c'][k];
    if (k === 0) { R(0, 0, LW, 216, col); for (let x = 0; x < LW; x += 32) R(x, 0, 1, 216, lit); for (let y = 0; y < 216; y += 32) R(0, y, LW, 1, lit); each(9, (x) => { const y = 40 + r() * 80; R(x, y, 44, 28, '#04120e'); for (let i = 0; i < 40; i++) R(x + 2 + i, y + 14 + Math.sin(i * 0.5 + x) * 8 * r(), 1, 1, '#5aff9a'); }); }
    if (k === 1) each(7, (x) => { // specimen tubes
      R(x, 60, 40, 130, '#1c7a54'); R(x + 3, 60, 4, 130, '#6affb0'); R(x + 34, 60, 3, 130, '#135a40'); disc(x + 20, 108, 10, '#0a3026'); R(x + 13, 114, 14, 34, '#0a3026'); R(x + 8, 118, 6, 20, '#0a3026'); R(x + 26, 118, 6, 24, '#0a3026'); R(x + 23, 105, 3, 2, '#ff5ad0'); for (let i = 0; i < 6; i++) R(x + 8 + r() * 24, 66 + r() * 110, 2, 2, '#aaffd0'); R(x - 5, 46, 50, 16, col); R(x - 5, 46, 50, 2, lit); R(x - 5, 188, 50, 40, col); R(x - 5, 188, 50, 2, lit); });
    if (k === 2) { each(6, (x) => { R(x, 0, 8, 216, col); R(x, 0, 2, 216, lit); }); for (const y of [10, 22]) { R(0, y, LW, 6, col); R(0, y, LW, 1, '#5aff9a'); } }
  },
  space(p, k) {
    const { r, R, each, disc, g } = p;
    if (k === 0) { for (let i = 0; i < 260; i++) R(r() * LW, r() * 216, 1, 1, r() < 0.2 ? '#ffffff' : r() < 0.5 ? '#8a9aff' : '#5a4a90'); disc(560, 86, 46, '#3a2a7a'); g.save(); g.beginPath(); g.arc(560, 86, 46, 0, 7); g.clip(); for (let y = 40; y < 134; y += 1) { const v = Math.sin(y * 0.3) + Math.sin(y * 0.13) * 1.4; R(514, y, 92, 1, v > 1 ? '#c86ac8' : v > 0 ? '#8a4ab8' : v > -1 ? '#5c3a9c' : '#3a2a7a'); } g.globalAlpha = 0.6; disc(585, 104, 46, '#0c0824'); g.restore(); for (let a = 0; a < 6.28; a += 0.004) { const x = 560 + Math.cos(a) * 76, y = 86 + Math.sin(a) * 13; if (!(Math.sin(a) < 0 && Math.abs(x - 560) < 46)) R(x, y, 2, 1, '#ffb8e8'); } }
    if (k === 1) each(6, (x) => { const y = 30 + r() * 120; R(x, y, 70, 10, '#241f52'); R(x, y, 70, 1, '#5a5aa8'); for (let i = 0; i < 7; i++) R(x + 3 + i * 10, y + 4, 4, 2, i % 3 ? '#8ae0ff' : '#ffc83a'); R(x + 28, y - 30, 12, 70, '#241f52'); R(x + 28, y - 30, 1, 70, '#5a5aa8'); R(x + 4, y - 22, 20, 16, '#2c4a92'); R(x + 44, y - 22, 20, 16, '#2c4a92'); for (let i = 0; i < 4; i++) { R(x + 4 + i * 5, y - 22, 1, 16, '#5a8ae0'); R(x + 44 + i * 5, y - 22, 1, 16, '#5a8ae0'); } });
    if (k === 2) each(4, (x) => { R(x, 0, 10, 216, '#100c2c'); R(x, 0, 2, 216, '#3a3474'); for (let y = 0; y < 216; y += 20) for (let i = 0; i < 20; i++) R(x + 10 + i, y + (i % 20), 2, 1, '#1c1844'); R(x + 30, 0, 6, 216, '#100c2c'); });
  },
  fortress(p, k) {
    const { r, R, each, disc, tri } = p, col = ['#5a1428', '#3a0c20', '#1c0614'][k], lit = ['#8a2430', '#5c1828', '#3a0f22'][k];
    if (k === 0) { R(0, 130, LW, 90, col); each(9, (x) => { const h = 70 + r() * 70; R(x, 216 - h - 40, 26, h + 40, col); tri(x + 13, 216 - h - 74, 15, 34, col, lit); R(x + 11, 196 - h, 4, 8, '#ffb03a'); R(x, 216 - h - 40, 2, h, lit); }); }
    if (k === 1) each(5, (x) => { // golden idols of the Devourer
      R(x, 0, 24, 216, col); R(x, 0, 4, 216, lit); R(x - 5, 28, 34, 7, lit); R(x - 5, 180, 34, 40, col); const m = x + 78; disc(m, 100, 26, '#7a4a1a'); disc(m - 3, 97, 23, '#a8702a'); R(m - 14, 92, 9, 5, '#ff3a2a'); R(m + 4, 92, 9, 5, '#ff3a2a'); R(m - 13, 108, 26, 9, '#2a0a10'); for (let i = 0; i < 6; i++) R(m - 12 + i * 4, 108, 2, 4, '#ffe08a'); for (let i = -2; i <= 2; i++) tri(m + i * 9, 62 + Math.abs(i) * 3, 4, 14, '#c8902a'); R(m - 18, 126, 36, 94, '#7a4a1a'); });
    if (k === 2) each(6, (x) => { R(x, 0, 30, 76, '#a01838'); R(x + 2, 0, 3, 76, '#d83a50'); R(x + 9, 24, 12, 12, '#ffc83a'); R(x + 12, 27, 6, 6, '#a01838'); for (let i = 0; i < 15; i++) { R(x + i, 76 + i, 1, 1, col); R(x + i, 76, 1, i * 0.8, '#a01838'); R(x + 29 - i, 76, 1, i * 0.8, '#a01838'); } });
  },
};
const PAR = [0.12, 0.3, 0.55];

export function makeBackdrop(theme) {
  const T = THEMES[theme], [sc, sg] = sky(T.sky); theme = T.base ?? theme;
  const orb = (x, y, r, a, b) => { for (let i = 5; i >= 0; i--) { sg.globalAlpha = i ? 0.09 : 1; sg.fillStyle = i ? a : b; for (let j = -(r + i * 7); j <= r + i * 7; j++) { const q = r + i * 7, w = Math.floor(Math.sqrt(q * q - j * j)); sg.fillRect(x - w, y + j, w * 2, 1); } } sg.globalAlpha = 1; };
  if (theme === 'desert') orb(262, 96, 34, '#ffe08a', '#fff4c0');
  if (theme === 'city') orb(290, 60, 24, '#ffb0d0', '#ffe4ec');
  if (theme === 'jungle') orb(110, 92, 22, '#f4ffb0', '#fbffe0');
  if (theme === 'fortress') orb(196, 74, 32, '#ff5a2a', '#ffb05a');
  if (theme === 'snow') for (let x = 0; x < VIEW_W; x++) for (const [o, c] of [[34, '#5affc8'], [52, '#8a7aff']]) { const y = o + Math.sin(x * 0.024 + o) * 12 + Math.sin(x * 0.06) * 4; for (let j = 0; j < 26; j++) if ((x + j) % 2) { sg.globalAlpha = 0.36 * (1 - j / 26); sg.fillStyle = c; sg.fillRect(x, y - j, 1, 1); } } sg.globalAlpha = 1;
  const layers = [0, 1, 2].map((k) => { const p = painter(theme.length * 91 + theme.charCodeAt(1) * 7 + k * 131); LAYERS[theme](p, k, T);
    if (T.tint) { p.g.globalCompositeOperation = 'source-atop'; p.g.globalAlpha = T.tint[1] * (1 - k * 0.12); p.g.fillStyle = T.tint[0]; p.g.fillRect(0, 0, LW, VIEW_H); p.g.globalAlpha = 1; }
    return p.c; });
  return (ctx, camX, camY, dim = 0) => {
    ctx.drawImage(sc, 0, 0);
    layers.forEach((l, k) => { const o = -Math.round((camX * PAR[k]) % LW), y = Math.round((24 - camY) * PAR[k] * 0.5); for (let x = o; x < VIEW_W; x += LW) ctx.drawImage(l, x, y); });
    if (dim) { ctx.fillStyle = `rgba(6,3,18,${dim})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  };
}

// ------------------------------------------------------------------ tiles
const isGround = (t) => t === '#' || t === 'I' || t === '>' || t === '<';
export function paintLevel(world, theme) {
  const T = THEMES[theme]; theme = T.base ?? theme;
  const W = world.cols.length, [c, g] = canvas(W * TILE, ROWS * TILE), r = makeRng(77);
  const base = T.t, dk = mix(base, '#0a0420', 0.45), dk2 = mix(base, '#0a0420', 0.68), lt = mix(base, '#ffffff', 0.18), ol = '#0a0618';
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let i = 0; i < W; i++) for (let j = 0; j < ROWS; j++) {
    const t = world.cols[i][j], x = i * TILE, y = j * TILE, s = (a, b) => isGround(world.tile(i + a, j + b));
    if (isGround(t)) {
      let depth = 0; while (depth < 3 && isGround(world.tile(i, j - depth - 1)) && j - depth > 0) depth++;
      const body = depth > 1 ? dk : base; R(x, y, 16, 16, body);
      if (T.style === 'organic') { for (let k = 0; k < 7; k++) { const a = r() * 13 | 0, b = r() * 13 | 0, q = r(); R(x + a, y + b, 2 + q * 3 | 0, 2, q < 0.55 ? (depth > 1 ? dk2 : dk) : depth > 1 ? base : lt); } }
      else if (T.style === 'plate') { R(x, y, 16, 1, depth > 1 ? base : lt); R(x, y + 15, 16, 1, dk2); if (i % 2) R(x + 15, y, 1, 16, dk2); else R(x, y, 1, 16, depth > 1 ? base : lt); R(x + (i % 2 ? 12 : 3), y + 3, 1, 1, lt); R(x + (i % 2 ? 12 : 3), y + 12, 1, 1, dk2); if (r() < 0.16) { R(x + 4, y + 6, 8, 1, dk2); R(x + 4, y + 8, 8, 1, dk2); R(x + 4, y + 10, 8, 1, dk2); } }
      else { for (let b = 0; b < 2; b++) { R(x, y + b * 8 + 7, 16, 1, dk2); R(x + ((b + j) % 2 ? 4 : 12), y + b * 8, 1, 8, dk2); R(x, y + b * 8, 16, 1, depth > 1 ? base : lt); } if (r() < 0.2) R(x + r() * 10, y + r() * 10, 4, 3, dk2); }
      if (!s(-1, 0)) { R(x, y, 1, 16, ol); R(x + 1, y, 1, 16, lt); }
      if (!s(1, 0)) { R(x + 15, y, 1, 16, ol); R(x + 14, y, 1, 16, dk2); }
      if (!s(0, 1) && j < ROWS - 1) R(x, y + 15, 16, 1, ol);
      if (!s(0, -1)) {
        const tp = T.top, td = mix(tp, '#0a0420', 0.4), tl = mix(tp, '#ffffff', 0.45);
        if (t === '>' || t === '<') { R(x, y, 16, 6, '#1c1824'); R(x, y, 16, 1, '#6a6478'); R(x, y + 6, 16, 1, ol); }
        else if (t === 'I') { R(x, y, 16, 5, '#bfeaff'); R(x, y, 16, 2, '#ffffff'); R(x, y + 5, 16, 1, '#6ab0e8'); if (r() < 0.6) R(x + r() * 10, y + 2, 4, 1, '#ffffff'); if (r() < 0.7) { const a = r() * 12 | 0; R(x + a, y + 6, 2, 3 + r() * 5, '#dff6ff'); } }
        else if (theme === 'jungle') { R(x, y, 16, 4, tp); R(x, y, 16, 1, tl); for (let k = 0; k < 16; k += 2) { const h = 2 + r() * 5; R(x + k, y + 3, 2, h, k % 4 ? tp : td); if (r() < 0.5) R(x + k, y - 1 - r() * 3, 1, 4, k % 4 ? tl : tp); } }
        else if (theme === 'desert') { R(x, y, 16, 4, tp); R(x, y, 16, 1, tl); for (let k = 0; k < 16; k += 4) R(x + k, y + 4, 2 + r() * 3, 1 + r() * 2, tp); }
        else if (T.style === 'organic') { R(x, y, 16, 3, tp); R(x, y, 16, 1, tl); for (let k = 0; k < 16; k += 3) R(x + k, y + 3, 2, r() * 3, td); }
        else if (T.style === 'plate') { R(x, y, 16, 4, dk2); R(x, y, 16, 1, tl); if (theme === 'space') R(x, y + 2, 16, 1, tp); else for (let k = 0; k < 16; k += 8) for (let q = 0; q < 3; q++) R(x + k + q, y + 1 + q, 4, 1, tp); }
        else { R(x - (s(-1, 0) ? 0 : 1), y, 17, 4, mix(tp, base, 0.35)); R(x, y, 16, 1, tl); R(x, y + 4, 16, 1, ol); }
        R(x, y - 1, 16, 1, ol); if (theme === 'jungle' || t === 'I') { g.clearRect(x, y - 1, 16, 1); }
      }
    } else if (t === '=') {
      const a = world.tile(i - 1, j) !== '=', b = world.tile(i + 1, j) !== '=', m = T.style === 'organic' ? mix(base, '#c88a4a', 0.4) : mix(base, '#ffffff', 0.12);
      R(x, y, 16, 7, ol); R(x + (a ? 1 : 0), y + 1, 16 - (a ? 1 : 0) - (b ? 1 : 0), 5, m); R(x + (a ? 1 : 0), y + 1, 16 - (a ? 1 : 0) - (b ? 1 : 0), 1, mix(m, '#ffffff', 0.5)); R(x, y + 5, 16, 1, mix(m, '#0a0420', 0.5)); R(x + 7, y + 2, 1, 3, mix(m, '#0a0420', 0.4));
      if (theme === 'jungle' || theme === 'snow') { R(x, y, 16, 2, T.top); R(x, y - 1, 16, 1, ol); } if (a || b) R(x + (a ? 3 : 10), y + 7, 3, 4, ol);
    } else if (t === '^') for (let k = 0; k < 3; k++) for (let q = 0; q < 10; q++) { const w = Math.ceil(q / 2.2); R(x + 2 + k * 5 + 1 - w / 2, y + 6 + q, w + 1, 1, q < 2 ? '#ffffff' : k % 2 ? '#b8c4d4' : '#94a0b4'); }
  }
  return c;
}

// animated surfaces drawn on top of the static level
export function drawLive(ctx, world, theme, camX, camY, time) {
  const T = THEMES[theme], c0 = Math.max(0, Math.floor(camX / TILE)), c1 = Math.min(world.cols.length - 1, c0 + VIEW_W / TILE + 1);
  const hi = mix(T.liq, '#ffffff', 0.5), lo = mix(T.liq, '#100420', 0.4);
  for (let i = c0; i <= c1; i++) {
    const x = i * TILE - camX;
    if (world.cols[i][13] === '~') {
      const y = 13 * TILE - camY;
      for (let k = 0; k < 16; k += 2) { const h = Math.round(Math.sin((i * 16 + k) * 0.09 + time * 0.07) * 2 + Math.sin((i * 16 + k) * 0.21 - time * 0.05)); ctx.fillStyle = T.liq; ctx.fillRect(x + k, y + h, 2, 40); ctx.fillStyle = hi; ctx.fillRect(x + k, y + h, 2, 2); ctx.fillStyle = lo; ctx.fillRect(x + k, y + h + 13, 2, 30); }
    }
    for (let j = 6; j < ROWS; j++) { const t = world.cols[i][j]; if (t === '>' || t === '<') { const y = j * TILE - camY, o = ((t === '>' ? time : -time) * 0.85) % 8; ctx.save(); ctx.beginPath(); ctx.rect(x, y + 1, 16, 5); ctx.clip(); ctx.fillStyle = '#ffc83a'; for (let k = -8; k < 24; k += 8) for (let q = 0; q < 5; q++) ctx.fillRect(Math.round(x + k + o + (t === '>' ? 2 - Math.abs(q - 2) : Math.abs(q - 2))), y + 1 + q, 2, 1); ctx.restore(); break; } }
  }
}

export function drawWeather(ctx, theme, time, camX) {
  const w = THEMES[theme].w; if (!w) return;
  const n = w === 'snow' ? 70 : w === 'sand' ? 46 : 34;
  for (let i = 0; i < n; i++) {
    const a = (i * 73.7) % VIEW_W, b = (i * 131.3) % VIEW_H, z = 0.5 + (i % 5) * 0.2, wrap = (v, m) => ((v % m) + m) % m;
    if (w === 'snow') { ctx.fillStyle = z > 1 ? '#ffffff' : '#c8e0f8'; ctx.fillRect(wrap(a + Math.sin(time * 0.02 + i) * 9 - camX * z - time * 0.4, VIEW_W), wrap(b + time * z * 0.9, VIEW_H), z > 1 ? 2 : 1, z > 1 ? 2 : 1); }
    else if (w === 'sand') { ctx.fillStyle = i % 3 ? 'rgba(255,214,130,.5)' : 'rgba(255,240,190,.75)'; ctx.fillRect(wrap(a - camX * z - time * z * 4, VIEW_W + 20) - 10, wrap(b + Math.sin(time * 0.03 + i) * 6, VIEW_H), 7 * z, 1); }
    else if (w === 'embers' || w === 'ash') { const f = wrap(b - time * z * 0.5, VIEW_H); ctx.fillStyle = w === 'ash' ? 'rgba(200,170,190,.6)' : i % 3 ? '#ff8a3a' : '#ffd25a'; ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(time * 0.06 + i)); ctx.fillRect(wrap(a + Math.sin(time * 0.03 + i) * 8 - camX * z, VIEW_W), w === 'ash' ? VIEW_H - f : f, 1 + (i % 4 === 0 ? 1 : 0), 1 + (i % 4 === 0 ? 1 : 0)); ctx.globalAlpha = 1; }
    else if (w === 'fireflies') { const s = Math.sin(time * 0.05 + i * 1.7); if (s > 0) { ctx.globalAlpha = s; ctx.fillStyle = i % 4 ? '#e8ff7a' : '#5affe0'; ctx.fillRect(wrap(a + Math.sin(time * 0.011 + i) * 26 - camX * z, VIEW_W), wrap(b * 0.8 + 30 + Math.cos(time * 0.014 + i) * 14, VIEW_H), 2, 2); ctx.globalAlpha = 1; } }
    else if (w === 'bubbles') { ctx.fillStyle = 'rgba(150,255,190,.35)'; ctx.fillRect(wrap(a + Math.sin(time * 0.04 + i) * 3 - camX * z, VIEW_W), wrap(b - time * z * 0.6, VIEW_H), 2, 2); }
    else if (w === 'stars' && i < 20) { ctx.fillStyle = 'rgba(190,210,255,.6)'; ctx.fillRect(wrap(a - camX * z * 1.6 - time * z * 0.3, VIEW_W), b, 3 * z, 1); }
  }
}
