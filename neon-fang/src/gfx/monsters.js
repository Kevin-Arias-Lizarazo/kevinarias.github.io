// NEON FANG - non-humanoid enemies and helpers, drawn as shaded pixel sprites
import { Pix, cached } from './pix.js';

// every painter faces right; result: {c, ox, oy} with (ox,oy) on the body's bottom centre
const spr = (id, w, h, ox, oy, fn) => ({ c: cached(id, () => { const p = new Pix(w, h); fn(p); p.outline(); return p.canvas(); }), ox, oy });

export function minion(e) {
  const t = e.clock >> 2, k = e.kind;
  if (k === 'hopper') {
    const air = !e.onGround, sq = e.onGround && e.t > 30 ? 2 : 0, col = '#e86a2a', s = 1;
    return spr(`${k}${air}${sq}`, 40, 36, 20, 30, (p) => {
      const y = 22 + sq * s - (1 - s) * -4;
      for (const d of [-1, 1]) { if (air) p.limb(20 + d * 6 * s, y, 20 + d * 9 * s - 3, y + 8 * s, 2 * s, 1.4 * s, '#4a3a5a'); else { p.limb(20 + d * 7 * s, y + 1, 20 + d * 11 * s, y - 4 * s, 2 * s, 1.6 * s, '#4a3a5a'); p.limb(20 + d * 11 * s, y - 4 * s, 20 + d * 9 * s, 29, 1.6 * s, 1.3 * s, '#4a3a5a'); } }
      p.ball(20, y, 9 * s, (7 - sq * 0.7) * s, col); p.ball(24 * s + 20 * (1 - s), y - 3 * s, 3.6 * s, 3.4 * s, '#f4fbff'); p.flat(21 + 4 * s, y - 3 * s - 1, 2, 2, '#200818'); p.flat(17, y + 3 * s, 6 * s, 1, '#3a1018');
    });
  }
  if (k === 'drone') {
    const f = t % 2, d = e.s === 'dive';
    return spr(`dr${f}${d}`, 44, 30, 22, 20, (p) => { p.flat(f ? 3 : 7, 4, f ? 14 : 6, 1, '#d8e4f4'); p.flat(f ? 27 : 31, 4, f ? 14 : 6, 1, '#d8e4f4'); p.box(9, 5, 3, 6, '#5a5478'); p.box(33, 5, 3, 6, '#5a5478'); p.limb(10, 11, 34, 11, 2.4, 2.4, '#6a5aa0'); p.ball(22, 13, 9, 6, '#8a6ad8'); p.ball(26, 14, 3.6, 3.4, d ? '#ff3a4a' : '#ffd23a'); p.flat(26, 13, 2, 1, '#ffffff'); p.poly([[16, 18], [28, 18], [22, 22]], '#4a3a78', 1); });
  }
  if (k === 'wasp') {
    const f = t % 2;
    return spr(`wa${f}`, 44, 34, 22, 25, (p) => { p.poly(f ? [[18, 12], [6, 2], [10, 13]] : [[18, 13], [4, 14], [9, 20]], '#bff4ff', 3); p.poly(f ? [[24, 12], [18, 0], [15, 8]] : [[22, 13], [12, 18], [18, 20]], '#eafcff', 3); p.ball(14, 18, 7, 5, '#ffc82a'); p.flat(11, 14, 2, 9, '#2a1420'); p.flat(15, 13, 2, 11, '#2a1420'); p.limb(8, 19, 3, 23, 1.6, 0.5, '#e8f0ff'); p.ball(24, 15, 5, 5, '#ffc82a'); p.ball(31, 15, 4.6, 4.4, '#3a2030'); p.ball(33, 14, 2.6, 2.6, '#ff3a5a'); p.limb(31, 11, 36, 6, 0.8, 0.6, '#3a2030'); });
  }
  if (k === 'turret') {
    const a = Math.round((e.angle ?? 0) * 4) / 4, up = !!e.up, hot = e.t > 70 && e.t < 104;
    return spr(`tu${a}${up}${hot}`, 48, 60, 24, 38, (p) => {
      if (up) { p.box(22, 0, 4, 24, '#4a5468'); p.box(17, 20, 14, 5, '#6a7488'); } else { p.poly([[14, 38], [34, 38], [30, 30], [18, 30]], '#5a6478', 2); p.box(13, 35, 22, 3, '#7a869c'); }
      p.limb(24, 30, 24 + Math.cos(a) * 16, 30 + Math.sin(a) * 16, 2.6, 2.2, '#9aa8c0'); p.ball(24, 29, 8, 7.4, '#c0405a'); p.ball(24, 28, 3, 3, hot ? '#ffffff' : '#ffd23a'); });
  }
  if (k === 'buggy') {
    const f = Math.floor(e.x / 5) % 3, c = e.s === 'charge';
    return spr(`bu${f}${c}`, 64, 46, 32, 40, (p) => {
      p.poly([[8, 30], [10, 20], [26, 20], [32, 11], [44, 12], [48, 21], [59, 24], [60, 31]], '#d8582a', 2); p.poly([[10, 20], [26, 20], [25, 23], [9, 24]], '#d8582a', 3); p.poly([[34, 14], [42, 14], [45, 21], [33, 21]], '#8af0ff', 2); p.limb(24, 19, 31, 10, 1.2, 1.2, '#4a3a4a'); p.limb(31, 9, 44, 10, 1.2, 1.2, '#4a3a4a'); p.flat(14, 27, 40, 2, '#ffd23a');
      p.poly([[57, 22], [64, 27], [57, 32]], '#e8e0d0', 3); p.box(4, 18, 7, 5, '#6a6478'); if (c) { p.ball(2, 20, 3, 2, '#ffd23a'); p.ball(0, 21, 2, 2, '#ff6a2a'); } p.ball(38, 13, 3, 3, '#3a2a3a'); p.dot(40, 12, '#ff3a4a');
      for (const x of [17, 49]) { p.ball(x, 33, 7, 7, '#3a3444'); p.ball(x, 33, 3.4, 3.4, '#b8c0d0'); const a = f * 2.1; p.line(x - Math.cos(a) * 5, 33 - Math.sin(a) * 5, x + Math.cos(a) * 5, 33 + Math.sin(a) * 5, '#8a92a4'); } });
  }
  return null;
}

export const hand = () => spr('hand', 40, 44, 20, 22, (p) => { p.ball(18, 26, 12, 12, '#e8a82a'); for (let i = 0; i < 4; i++) p.limb(12 + i * 5, 20, 15 + i * 5, 7 + Math.abs(i - 1.5) * 2, 3, 2.4, '#ffc83a'); p.limb(26, 30, 34, 22, 3.4, 2.4, '#ffc83a'); p.ball(18, 27, 5, 5, '#a01838'); p.ball(18, 27, 2, 2, '#ff5a3a'); });
