/**
 * Pixel sculptor. Shapes are lit like little volumes, quantized to a 5-tone ramp and
 * outlined, which yields hand-pixelled looking sprites without any image asset.
 */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

export const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const css = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Dark-to-light ramp from one base color: shadows drift to violet, lights to warm. */
const cache = new Map();
export function ramp(base) {
  if (Array.isArray(base)) return base.map((c) => (typeof c === 'string' ? hex(c) : c));
  if (!cache.has(base)) { const c = hex(base), sh = [24, 14, 48], hi = [255, 246, 214]; cache.set(base, [mix(c, sh, 0.66), mix(c, sh, 0.34), c, mix(c, hi, 0.24), mix(c, hi, 0.55)]); }
  return cache.get(base);
}
const LX = -0.48, LY = -0.66, LZ = 0.58;

export class Sculpt {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  /** Generic shape: fn(x,y) returns a shade 0..1, or -1 outside. */
  shape(x0, y0, x1, y1, col, fn, o = {}) {
    const r = ramp(col), { w, h, d } = this, on = [], dith = o.dither ?? 0.5;
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w - 1, Math.ceil(x1)); y1 = Math.min(h - 1, Math.ceil(y1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const s = fn(x + 0.5, y + 0.5); if (s < 0) continue;
      if (o.clip && !d[(y * w + x) * 4 + 3]) continue;
      const v = o.flat !== undefined ? o.flat : Math.max(0, Math.min(4, Math.floor(s * 4.6 - 0.25 + (bayer(x, y) - 0.5) * dith)));
      on.push(x, y, v);
    }
    if (o.sep !== false && !o.clip) {
      const inside = new Set(); for (let i = 0; i < on.length; i += 3) inside.add(on[i + 1] * w + on[i]);
      const done = new Set();
      for (const k of inside) for (const n of [k - 1, k + 1, k - w, k + w]) if (n >= 0 && n < w * h && !inside.has(n) && !done.has(n) && d[n * 4 + 3]) { done.add(n); for (let c = 0; c < 3; c++) d[n * 4 + c] *= 0.55; }
    }
    for (let i = 0; i < on.length; i += 3) this.put(on[i], on[i + 1], r[on[i + 2]], o.alpha);
    return this;
  }
  put(x, y, c, a = 255) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const k = (y * this.w + x) * 4; this.d[k] = c[0]; this.d[k + 1] = c[1]; this.d[k + 2] = c[2]; this.d[k + 3] = a; }
  px(x, y, c) { this.put(Math.floor(x), Math.floor(y), typeof c === 'string' ? hex(c) : c); return this; }
  erase(x, y, w = 1, h = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(Math.floor(x + i), Math.floor(y + j), [0, 0, 0], 0); return this; }

  ell(cx, cy, rx, ry, col, o) {
    return this.shape(cx - rx, cy - ry, cx + rx, cy + ry, col, (x, y) => { const nx = (x - cx) / rx, ny = (y - cy) / ry, q = nx * nx + ny * ny; return q > 1 ? -1 : 0.5 + 0.5 * (nx * LX + ny * LY + Math.sqrt(1 - q) * LZ); }, o);
  }
  /** Tapered capsule: limbs, barrels, necks. */
  cap(x1, y1, x2, y2, r1, r2, col, o) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1e-6, m = Math.max(r1, r2);
    return this.shape(Math.min(x1, x2) - m, Math.min(y1, y2) - m, Math.max(x1, x2) + m, Math.max(y1, y2) + m, col, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2)), r = r1 + (r2 - r1) * t, nx = (x - x1 - dx * t) / r, ny = (y - y1 - dy * t) / r, q = nx * nx + ny * ny;
      return q > 1 ? -1 : 0.5 + 0.5 * (nx * LX + ny * LY + Math.sqrt(1 - q) * LZ);
    }, o);
  }
  /** Plate with beveled edges. */
  box(x, y, w, h, col, o = {}) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const b = o.bevel ?? 1, base = o.shade ?? 0.5;
    return this.shape(x, y, x + w - 1, y + h - 1, col, (px, py) => {
      const i = px - x, j = py - y; if (i < 0 || j < 0 || i > w || j > h) return -1;
      if (j < b) return Math.min(0.95, base + 0.32); if (i < b) return base + 0.18; if (j > h - b) return Math.max(0, base - 0.34); if (i > w - b) return base - 0.2;
      return base + 0.08 - 0.16 * (j / h);
    }, o);
  }
  poly(pts, col, o = {}) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), base = o.shade ?? 0.55;
    return this.shape(Math.min(...xs), y0, Math.max(...xs), y1, col, (x, y) => {
      let inn = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inn = !inn; }
      return inn ? base + 0.2 - 0.4 * ((y - y0) / (y1 - y0 || 1)) : -1;
    }, o);
  }
  line(x1, y1, x2, y2, col) { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1), c = typeof col === 'string' ? hex(col) : col; for (let i = 0; i <= n; i++) this.put(Math.floor(x1 + ((x2 - x1) * i) / n), Math.floor(y1 + ((y2 - y1) * i) / n), c); return this; }
  /** Little text-free pixel stamps: rows of chars mapped to colors. */
  stamp(x, y, rows, pal) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) this.px(x + i, y + j, pal[ch]); })); return this; }
  outline(col = '#120c1e') {
    const { w, h, d } = this, c = hex(col), hit = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (d[k * 4 + 3]) continue; if ((x > 0 && d[k * 4 - 1]) || (x < w - 1 && d[k * 4 + 7]) || (y > 0 && d[(k - w) * 4 + 3]) || (y < h - 1 && d[(k + w) * 4 + 3])) hit.push(x, y); }
    for (let i = 0; i < hit.length; i += 2) this.put(hit[i], hit[i + 1], c);
    return this;
  }
  canvas() { const c = makeCanvas(this.w, this.h); c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c; }
}
export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/** Sculpts, outlines and returns a canvas in one go. */
export function sprite(w, h, fn, outline = '#120c1e') { const s = new Sculpt(w, h); fn(s); if (outline) s.outline(outline); return s.canvas(); }

const whites = new WeakMap();
export function tinted(img, col = '#ffffff') {
  let m = whites.get(img); if (!m) whites.set(img, (m = {}));
  if (!m[col]) { const c = makeCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); m[col] = c; }
  return m[col];
}
/** Round light used to cut holes in the darkness: flat core, dithered steps at the rim. */
const lamps = new Map();
export function lamp(r) {
  if (lamps.has(r)) return lamps.get(r);
  const c = makeCanvas(r * 2, r * 2), g = c.getContext('2d'), im = g.createImageData(r * 2, r * 2);
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const q = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r; if (q < 1) im.data[(y * r * 2 + x) * 4 + 3] = Math.min(1, Math.floor((1 - q) * 1.5 * 6 + bayer(x, y)) / 6) * 255; }
  g.putImageData(im, 0, 0); lamps.set(r, c); return c;
}
/** Stepped radial glow for additive lights. */
const glows = new Map();
export function glow(r, col) {
  const k = r + col; if (glows.has(k)) return glows.get(k);
  const c = makeCanvas(r * 2, r * 2), g = c.getContext('2d'), im = g.createImageData(r * 2, r * 2), [R, G, B] = hex(col);
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const q = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r; if (q >= 1) continue; const v = (1 - q) ** 2, a = Math.floor(v * 8 + bayer(x, y) * 0.9) / 8, i = (y * r * 2 + x) * 4; im.data[i] = R; im.data[i + 1] = G; im.data[i + 2] = B; im.data[i + 3] = a * 200; }
  g.putImageData(im, 0, 0); glows.set(k, c); return c;
}
