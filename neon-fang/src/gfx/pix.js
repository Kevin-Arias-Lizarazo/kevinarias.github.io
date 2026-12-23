// NEON FANG - tiny software rasteriser: shaded pixel-art primitives
const cache32 = new Map();
export function c32(hex) {
  let v = cache32.get(hex);
  if (v === undefined) { const n = parseInt(hex.slice(1), 16); v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; cache32.set(hex, v); }
  return v;
}
export const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
// material: 5 tones with hue-shifted shadows (cool) and lights (warm)
const mats = new Map();
export function mat(hex) {
  let m = mats.get(hex);
  if (!m) { m = [mix(hex, '#0a0524', 0.66), mix(hex, '#140a38', 0.38), hex, mix(hex, '#fff2c8', 0.36), mix(hex, '#ffffff', 0.74)].map(c32); mats.set(hex, m); }
  return m;
}
const tone = (l) => (l > 0.86 ? 4 : l > 0.42 ? 3 : l > -0.28 ? 2 : l > -0.72 ? 1 : 0);

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  dot(x, y, hex) { this.set(Math.floor(x), Math.floor(y), c32(hex)); }
  flat(x, y, w, h, hex) { const c = c32(hex); x = Math.floor(x); y = Math.floor(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  ball(x, y, rx, ry, hex) {
    const m = mat(hex);
    for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - rx); i <= x + rx; i++) {
      const u = (i + 0.5 - x) / rx, v = (j + 0.5 - y) / ry;
      if (u * u + v * v <= 1) this.set(i, j, m[tone(-(u * 0.55 + v * 0.95))]);
    }
  }
  // capsule with independent end radii
  limb(x0, y0, x1, y1, r0, r1, hex) {
    const m = mat(hex), R = Math.max(r0, r1), dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6;
    for (let j = Math.floor(Math.min(y0, y1) - R); j <= Math.max(y0, y1) + R; j++) for (let i = Math.floor(Math.min(x0, x1) - R); i <= Math.max(x0, x1) + R; i++) {
      const px = i + 0.5, py = j + 0.5, t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L));
      const r = r0 + (r1 - r0) * t, ux = (px - x0 - dx * t) / r, uy = (py - y0 - dy * t) / r;
      if (ux * ux + uy * uy <= 1) this.set(i, j, m[Math.min(3, tone(-(ux * 0.6 + uy * 0.9)))]);
    }
  }
  box(x, y, w, h, hex) {
    const m = mat(hex); x = Math.floor(x); y = Math.floor(y); w = Math.round(w); h = Math.round(h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, m[j === 0 ? 4 : i === 0 || j === 1 ? 3 : j === h - 1 ? 0 : i === w - 1 || j === h - 2 ? 1 : 2]);
  }
  poly(pts, hex, t = 2) {
    const c = mat(hex)[t]; let y0 = 1e9, y1 = -1e9;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let j = Math.floor(y0); j <= y1; j++) {
      const xs = [], y = j + 0.5;
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.set(x, j, c);
    }
  }
  line(x0, y0, x1, y1, hex, w = 1) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1, c = c32(hex);
    for (let i = 0; i <= n; i++) for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) this.set(Math.floor(x0 + ((x1 - x0) * i) / n) + a, Math.floor(y0 + ((y1 - y0) * i) / n) + b, c);
  }
  outline(hex = '#0a0618') {
    const c = c32(hex), s = this.d.slice(), { w, h } = this;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (s[i]) continue;
      if ((x && s[i - 1]) || (x < w - 1 && s[i + 1]) || (y && s[i - w]) || (y < h - 1 && s[i + w])) this.d[i] = c;
    }
    return this;
  }
  canvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    const g = c.getContext('2d'), im = g.createImageData(this.w, this.h);
    new Uint32Array(im.data.buffer).set(this.d); g.putImageData(im, 0, 0);
    return c;
  }
}

// solid-colour silhouette of a sprite (hit flash, after-images)
const sil = new WeakMap();
export function silhouette(c, color) {
  let m = sil.get(c); if (!m) sil.set(c, (m = new Map()));
  let s = m.get(color);
  if (!s) {
    s = document.createElement('canvas'); s.width = c.width; s.height = c.height;
    const g = s.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, s.width, s.height); m.set(color, s);
  }
  return s;
}
// bounded sprite cache
const store = new Map();
export function cached(id, make) {
  let c = store.get(id);
  if (!c) { if (store.size > 2600) store.clear(); c = make(); store.set(id, c); }
  return c;
}
