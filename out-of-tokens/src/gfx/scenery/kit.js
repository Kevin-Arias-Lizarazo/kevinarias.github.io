import { Sculpt, bayer, hex, mix, makeCanvas, ramp, sprite, glow } from '../sculpt.js';
import { hash2, vnoise, rng } from '../../core/util.js';
export { Sculpt, bayer, hex, mix, makeCanvas, ramp, sprite, glow, hash2, vnoise, rng };

export const SW = 480, SH = 270;
export const C = (c) => (typeof c === 'string' ? hex(c) : c);
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** n colours evenly interpolated through the stops. */
export function bands(stops, n) {
  stops = stops.map(C); const out = [];
  for (let i = 0; i < n; i++) { const p = (i / (n - 1)) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(p)); out.push(mix(stops[k], stops[k + 1], p - k).map(Math.round)); }
  return out;
}
/** Palette lookup with ordered dithering between neighbouring entries; v in [0,1]. */
export function pal(p, v, x, y) {
  const f = clamp01(v) * (p.length - 1 - 1e-6), i = Math.floor(f);
  return p[f - i > bayer(x, y) ? i + 1 : i];
}
/** Dithered on/off for a coverage k in [0,1]. */
export const dith = (x, y, k) => bayer(x, y) < k;

/** Periodic value noise: per cells across one period, so strips tile seamlessly. */
export function pn(x, per, seed) {
  const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t), m = (k) => ((k % per) + per) % per;
  return hash2(m(i), 7, seed) * (1 - u) + hash2(m(i + 1), 7, seed) * u;
}
export function pfbm(x, per, seed, oct = 4, rough = 0.5) {
  let v = 0, a = 1, s = 0, f = 1;
  for (let o = 0; o < oct; o++) { v += a * pn(x * f, per * f, seed + o * 31); s += a; a *= rough; f *= 2; }
  return v / s;
}
export function fbm2(x, y, seed, oct = 3) {
  let v = 0, a = 1, s = 0, f = 1;
  for (let o = 0; o < oct; o++) { v += a * vnoise(x * f, y * f, seed + o * 13); s += a; a *= 0.5; f *= 2; }
  return v / s;
}

/** Pixel buffer that wraps horizontally, for tileable parallax strips. */
export class Pix extends Sculpt {
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (y < 0 || y >= this.h) return; x = ((x % this.w) + this.w) % this.w; const k = (y * this.w + x) * 4, d = this.d; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; }
  get(x, y) { x = ((Math.floor(x) % this.w) + this.w) % this.w; if (y < 0 || y >= this.h) return null; const k = (Math.floor(y) * this.w + x) * 4, d = this.d; return d[k + 3] ? [d[k], d[k + 1], d[k + 2]] : null; }
  /** Dithered blend toward c by k (0..1), only over existing pixels unless force. */
  tint(x, y, c, k, force) { const o = this.get(x, y); if (!o && !force) return; if (dith(x, y, k)) this.set(x, y, o ? mix(o, c, 0.5).map(Math.round) : c); }
  rect(x, y, w, h, c) { c = C(c); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  /** Calls fn at x and at its wrapped twins so shapes crossing the seam stay whole. */
  wrap(x, r, fn) { fn(x); if (x - r < 0) fn(x + this.w); if (x + r >= this.w) fn(x - this.w); }
  /** Column fill from y0 down to y1 with a palette driven by vfn(x,y). */
  column(x, y0, y1, p, vfn) { for (let y = Math.max(0, Math.floor(y0)); y < Math.min(this.h, y1); y++) this.set(x, y, pal(p, vfn(y), x, y)); }
}

/**
 * Silhouette ridge across the whole strip. top(x) gives the surface; the body is shaded
 * from a rim near the top to dark at depth, with slope lighting from the left.
 */
export function ridge(s, top, p, o = {}) {
  const fade = o.fade ?? 60, rim = o.rim, lit = o.lit ?? 0.35, base = o.base ?? 0.75, tex = o.tex;
  for (let x = 0; x < s.w; x++) {
    const y0 = Math.round(top(x)), slope = top(x + 2) - top(x - 2);
    const sl = clamp01(0.5 - slope * lit * 0.25);
    for (let y = Math.max(0, y0); y < s.h; y++) {
      const dd = y - y0;
      if (rim && dd < (o.rimW ?? 1) && sl > 0.45) { s.set(x, y, C(rim)); continue; }
      let v = base * (1 - Math.min(1, dd / fade)) * (0.55 + sl * 0.9);
      if (tex) v += tex(x, y, dd);
      s.set(x, y, pal(p, v, x, y));
    }
  }
}

/** Lit ellipse for backgrounds: value range [lo,hi] keeps distant volumes low contrast. */
export function ball(s, cx, cy, rx, ry, p, lo = 0.1, hi = 0.9, L = [-0.45, -0.75]) {
  s.wrap(cx, rx + 1, (X) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(X - rx); x <= X + rx; x++) {
      const nx = (x + 0.5 - X) / rx, ny = (y + 0.5 - cy) / ry, q = nx * nx + ny * ny; if (q > 1) continue;
      const lam = clamp01(0.5 + (nx * L[0] + ny * L[1]) * 0.6 + Math.sqrt(1 - q) * 0.25);
      s.set(x, y, pal(p, lo + (hi - lo) * lam, x, y));
    }
  });
}
/** Tapered capsule with the same flat lighting. */
export function limb(s, x1, y1, x2, y2, r1, r2, p, lo = 0.1, hi = 0.8) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1e-6, m = Math.max(r1, r2);
  for (let y = Math.floor(Math.min(y1, y2) - m); y <= Math.max(y1, y2) + m; y++) for (let x = Math.floor(Math.min(x1, x2) - m); x <= Math.max(x1, x2) + m; x++) {
    const t = clamp01(((x + 0.5 - x1) * dx + (y + 0.5 - y1) * dy) / l2), r = r1 + (r2 - r1) * t, nx = (x + 0.5 - x1 - dx * t) / r, ny = (y + 0.5 - y1 - dy * t) / r, q = nx * nx + ny * ny;
    if (q > 1) continue;
    s.set(x, y, pal(p, lo + (hi - lo) * clamp01(0.5 - nx * 0.45 - ny * 0.3 + Math.sqrt(1 - q) * 0.15), x, y));
  }
}
/** Faceted crystal prism from a base point along angle a; P is a palette dark..light. */
export function prism(s, x, y, len, a, w, P, k = 1) {
  const ca = Math.cos(a), sa = Math.sin(a), tip = w * 1.6, m = len + w + 1;
  for (let py = Math.floor(y - m); py <= y + m; py++) for (let px = Math.floor(x - m); px <= x + m; px++) {
    const dx = px + 0.5 - x, dy = py + 0.5 - y, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    if (u < 0 || u > len) continue;
    const hw = u > len - tip ? (w * (len - u)) / tip : w; if (Math.abs(v) > hw) continue;
    const f = v / w, edge = Math.abs(v) > hw - 0.7;
    const val = (f < -0.33 ? 0.85 : f > 0.33 ? 0.3 : 0.58) * k + (edge ? -0.25 : 0) + (Math.abs(f + 0.33) < 0.12 ? 0.3 : 0) + (u > len - tip ? 0.15 : 0);
    s.set(px, py, pal(P, val, px, py));
  }
}
/** Scanline polygon fill; cfn(x,y) returns a colour or null. */
export function fillPoly(s, pts, cfn) {
  const ys = pts.map((q) => q[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y <= y1; y++) {
    const xs = [], cy = y + 0.5;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > cy !== by > cy) xs.push(ax + ((bx - ax) * (cy - ay)) / (by - ay)); }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) { const c = cfn(x, y); if (c) s.set(x, y, c); }
  }
}
/** Rectangle shaded by a value function v(i,j) through a palette. */
export function prect(s, x, y, w, h, p, v) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.set(x + i, y + j, pal(p, typeof v === 'number' ? v : v(i, j), x + i, y + j));
}

/** Draws a strip repeatedly so it covers the screen. */
export function drawWrap(ctx, img, ox, y) {
  const w = img.width; let x = -(((Math.round(ox) % w) + w) % w);
  for (; x < SW; x += w) ctx.drawImage(img, x, y);
}
/** Screen x of a strip-space point, or null when off screen. */
export function wx(x, ox, lw, r = 0) {
  let sx = (((x - ox) % lw) + lw) % lw;
  if (sx - r > SW) sx -= lw;
  return sx + r < 0 || sx - r > SW ? null : sx;
}
export const css = (c, a = 1) => { c = C(c); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

/**
 * Lit planet with banded texture, optional rings and atmosphere rim. Draws on a Pix.
 * o: { p (palette dark..light), bands, seed, ring: {rx, ry, p}, atmo, craters, L:[lx,ly] }
 */
export function planet(s, cx, cy, r, o) {
  const [lx, ly] = o.L ?? [-0.6, -0.45], lz = 0.62, ln = Math.hypot(lx, ly, lz), p = o.p.map(C);
  const ring = o.ring, rp = ring && ring.p.map(C);
  const ringPx = (front) => {
    if (!ring) return;
    const tilt = ring.tilt ?? 0;
    for (let y = Math.floor(cy - ring.ry - 2); y <= cy + ring.ry + 2; y++) for (let x = Math.floor(cx - ring.rx - 1); x <= cx + ring.rx + 1; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy - dx * tilt, e = Math.hypot(dx / ring.rx, dy / ring.ry);
      if (e > 1 || e < (ring.inner ?? 0.62)) continue;
      if ((dy < 0) === front) continue;
      const inP = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r;
      if (!front && inP) continue;
      const band = Math.sin(e * 38) * 0.5 + 0.5, gap = e > 0.8 && e < 0.84;
      if (gap) continue;
      let v = 0.35 + band * 0.4 + (dx / ring.rx) * -0.2;
      if (!front && dy < 0) v *= 0.9;
      s.set(x, y, pal(rp, v, x, y));
    }
  };
  ringPx(false);
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const nx = (x + 0.5 - cx) / r, ny = (y + 0.5 - cy) / r, q = nx * nx + ny * ny;
    if (q > 1) continue;
    const nz = Math.sqrt(1 - q), lam = Math.max(0, (nx * lx + ny * ly + nz * lz) / ln);
    let tex = 0.5;
    if (o.bands) tex = 0.5 + 0.5 * Math.sin((ny + (fbm2(nx * 2 + 3, ny * 6, o.seed ?? 1) - 0.5) * 0.35) * o.bands);
    if (o.craters) { const c = fbm2(nx * 4 / (nz + 0.4), ny * 4 / (nz + 0.4), (o.seed ?? 1) + 5); tex = c > 0.62 ? 0.15 : c > 0.56 ? 0.8 : 0.5 + (c - 0.5) * 0.6; }
    let v = lam * 0.92 + (tex - 0.5) * (o.texK ?? 0.3) + 0.04;
    if (o.atmo && q > 0.8 && lam > 0.15) { s.set(x, y, C(o.atmo)); if (q > 0.9) continue; }
    s.set(x, y, pal(p, v, x, y));
  }
  ringPx(true);
}

/** Dithered radial halo blended into existing pixels (suns, glows). */
export function halo(s, cx, cy, r, c, k = 0.6) {
  c = C(c);
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const q = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r; if (q >= 1) continue;
    const a = (1 - q) ** 1.6 * k, o = s.get(x, y); if (!o) continue;
    const lv = Math.floor(a * 6 + bayer(x, y)) / 6;
    if (lv > 0) s.set(x, y, mix(o, c, Math.min(1, lv)).map(Math.round));
  }
}

/** Small stars, a few with crosses. Returns positions of the brightest for twinkling. */
export function stars(s, n, seed, y1, cols, mask) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * s.w), y = Math.floor(Math.pow(r(), 1.4) * y1), b = r();
    if (mask && !mask(x, y)) continue;
    const c = C(cols[Math.floor(r() * cols.length)]);
    if (b > 0.93) { s.set(x, y, [255, 255, 255]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.set(x + dx, y + dy, c); out.push({ x, y, c }); }
    else if (b > 0.75) { s.set(x, y, c); out.push({ x, y, c }); }
    else { const o = s.get(x, y); if (o) s.set(x, y, mix(o, c, 0.55).map(Math.round)); }
  }
  return out;
}
