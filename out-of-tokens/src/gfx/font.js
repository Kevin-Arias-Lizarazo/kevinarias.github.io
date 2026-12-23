import { makeCanvas } from './sculpt.js';

/** 5x7 column font: five bytes per glyph, least significant bit on top. ASCII 32-126. */
const DATA = '0000000000 00005f0000 0007000700 147f147f14 242a7f2a12 2313086462 3649562050 0008070300 001c224100 0041221c00 2a1c7f1c2a 08083e0808 0080703000 0808080808 0000606000 2010080402 '
  + '3e5149453e 00427f4000 7249494946 2141494d33 1814127f10 2745454539 3c4a494931 4121110907 3649494936 464949291e 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 '
  + '3e415d594e 7c1211127c 7f49494936 3e41414122 7f4141413e 7f49494941 7f09090901 3e41415173 7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f021c027f 7f0408107f 3e4141413e '
  + '7f09090906 3e4151215e 7f09192946 2649494932 03017f0103 3f4040403f 1f2040201f 3f4038403f 6314081463 0304780403 6159494d43 007f414141 0204081020 004141417f 0402010204 4040404040 '
  + '0003070800 2054547840 7f28444438 3844444428 384444287f 3854545418 00087e0902 18a4a49c78 7f08040478 00447d4000 2040403d00 7f10284400 00417f4000 7c04780478 7c08040478 3844444438 '
  + 'fc18242418 18242418fc 7c08040408 4854545424 04043f4424 3c4040207c 1c2040201c 3c4030403c 4428102844 4c9090907c 4464544c44 0008364100 0000770000 0041360800 0201020402';
const GLYPH = DATA.split(' ').map((g) => { const c = g.match(/../g).map((b) => parseInt(b, 16)); while (c.length > 2 && !c[0]) c.shift(); while (c.length > 2 && !c[c.length - 1]) c.pop(); return c; });
const ACCENT = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', ñ: 'n', Ñ: 'N', ü: 'u' };
const EXTRA = { '¡': [0x7a, 0], '¿': [0x30, 0x48, 0x4d, 0x40, 0x20], '♥': [0x0e, 0x1f, 0x3e, 0x1f, 0x0e], '►': [0x7f, 0x3e, 0x1c, 0x08], '◄': [0x08, 0x1c, 0x3e, 0x7f], '▲': [0x20, 0x38, 0x3e, 0x38, 0x20], '▼': [0x04, 0x1c, 0x7c, 0x1c, 0x04], '★': [0x14, 0x1c, 0x0f, 0x1c, 0x14], '×': [0x44, 0x28, 0x10, 0x28, 0x44], '·': [0x08, 0], '●': [0x1c, 0x3e, 0x3e, 0x3e, 0x1c] };

function columns(ch) {
  if (EXTRA[ch]) return EXTRA[ch];
  const g = GLYPH[(ACCENT[ch] || ch).charCodeAt(0) - 32] || GLYPH[31];
  return ch === 'í' ? [0x44, 0x7c, 0x40] : g;
}
function marks(ch, w) {
  if (!ACCENT[ch]) return []; const up = ch === ch.toUpperCase(), y = up ? -3 : 0, m = Math.floor(w / 2);
  if (ch === 'ñ' || ch === 'Ñ') return [[m - 2, y + 1], [m - 1, y], [m, y + 1], [m + 1, y]];
  if (ch === 'ü') return [[m - 1, y], [m + 1, y]];
  return [[m + 1, y], [m, y + 1]];
}
export function textWidth(str, s = 1) { let w = 0; for (const ch of str) w += ch === ' ' ? 4 : columns(ch).length + 1; return Math.max(0, w - 1) * s; }

const cache = new Map();
/** Cached text bitmap. `grad` paints rows with two or more colors for headings. */
function raster(str, col, s, outline, grad) {
  const k = `${str}|${col}|${s}|${outline || ''}|${grad || ''}`; let c = cache.get(k); if (c) return c;
  if (cache.size > 900) cache.clear();
  const w = textWidth(str) + 4, h = 15, base = makeCanvas(w * s, h * s), g = base.getContext('2d'); let x = 2; const dots = [];
  for (const ch of str) { if (ch === ' ') { x += 4; continue; } const cs = columns(ch); cs.forEach((b, i) => { for (let y = 0; y < 8; y++) if (b & (1 << y)) dots.push([x + i, y + 4]); }); for (const [mx, my] of marks(ch, cs.length)) dots.push([x + mx, my + 4]); x += cs.length + 1; }
  if (outline) { g.fillStyle = outline; for (const [px, py] of dots) g.fillRect((px - 1) * s, (py - 1) * s, 3 * s, 3 * s); if (s > 1) for (const [px, py] of dots) g.fillRect((px - 1) * s, py * s, 3 * s, 3 * s); }
  for (const [px, py] of dots) for (let j = 0; j < s; j++) { g.fillStyle = grad ? grad[Math.min(grad.length - 1, Math.floor((((py - 4) * s + j) / (7 * s)) * grad.length))] || col : col; g.fillRect(px * s, py * s + j, s, 1); }
  cache.set(k, base); return base;
}
/** align: 0 left, 0.5 center, 1 right. y is the top of capital letters. */
export function text(ctx, str, x, y, col = '#fff', { s = 1, align = 0, outline = '#120c1e', grad, alpha } = {}) {
  str = String(str); const im = raster(str, col, s, outline, grad), w = textWidth(str, s);
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.drawImage(im, Math.round(x - w * align) - 2 * s, Math.round(y) - 4 * s);
  if (alpha !== undefined) ctx.globalAlpha = 1;
  return w;
}
export function wrap(str, max) { const out = []; for (const para of str.split('\n')) { let line = ''; for (const word of para.split(' ')) { const t = line ? `${line} ${word}` : word; if (textWidth(t) > max && line) { out.push(line); line = word; } else line = t; } out.push(line); } return out; }

/** Beveled window used by every menu, dialog and HUD box. */
export function panel(ctx, x, y, w, h, { fill = '#1a1430', edge = '#6d5cae', alpha = 0.94 } = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  ctx.globalAlpha = alpha; ctx.fillStyle = '#0a0716'; ctx.fillRect(x + 1, y - 1, w - 2, h + 2); ctx.fillRect(x - 1, y + 1, w + 2, h - 2); ctx.fillRect(x, y, w, h); ctx.fillStyle = fill; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.globalAlpha = 1; ctx.fillStyle = edge; ctx.fillRect(x + 2, y, w - 4, 1); ctx.fillRect(x + 2, y + h - 1, w - 4, 1); ctx.fillRect(x, y + 2, 1, h - 4); ctx.fillRect(x + w - 1, y + 2, 1, h - 4); ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x + w - 2, y + 1, 1, 1); ctx.fillRect(x + 1, y + h - 2, 1, 1); ctx.fillRect(x + w - 2, y + h - 2, 1, 1);
}
