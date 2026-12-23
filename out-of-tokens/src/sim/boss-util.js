import { clamp } from '../core/util.js';

export const target = (w, b) => w.nearest(b.x, b.y) || { x: b.x - 100, y: b.gy, cy: b.gy - 14, vx: 0 };
export const aimAt = (p, x, y) => Math.atan2(p.cy - y, p.x - x);
/** Ballistic throw that lands near tx after `time` frames. */
export const lob = (w, x, y, tx, time, g, o) => w.bullets.push({ x, y, vx: clamp((tx - x) / time, -4.5, 4.5), vy: -(g * time) / 2, g, r: 5, life: 300, k: 'bomb', ...o });
/** Runs the attack list in order; an attack ends when it returns true. */
export function cycle(w, b, attacks, rest = 40) {
  if (b.wait > 0) { b.wait--; return; }
  b.s++;
  if (attacks[b.i % attacks.length](b.s)) { b.i++; b.s = 0; b.wait = Math.round(rest * w.diff.rate); }
}
