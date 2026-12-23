import { rng, bands, pal, C, hash2, vnoise, makeCanvas } from './kit.js';
import { Buf } from './paint.js';

/**
 * City only: world-locked ruined facades behind the walkway, with a window opening
 * behind every sniper spawn so they appear to shoot from inside the buildings.
 */
export function facades(level) {
  const m = level.map, R = rng(1234), list = [], snipers = (level.spawns || []).filter((s) => s.type === 'sniper');
  for (let x = 0; x < m.w;) { const w = (5 + Math.floor(R() * 6)) * 16; list.push({ x0: x, x1: x + w, top: 20 + Math.floor(R() * 5) * 16, k: list.length }); x += w + (1 + Math.floor(R() * 3)) * 16; }
  for (const s of snipers) {
    let b = list.find((q) => s.x - 16 >= q.x0 && s.x + 16 <= q.x1);
    if (!b) { b = { x0: s.x - 40, x1: s.x + 40, top: 8, k: list.length }; list.push(b); }
    b.top = Math.min(b.top, s.y - 72);
  }
  const P = bands(['#0a0812', '#110d1a', '#181324', '#201a2e', '#2a223a'], 6), lit = bands(['#5a2a2a', '#a8603a', '#e8a868'], 4), cool = bands(['#1a2a4a', '#3a6aa0', '#80c0e8'], 4);
  const gl = C('#07050c'), fr = C('#2e2640'), ledge = C('#3a3150');
  const sniperWin = (X, Y) => snipers.find((s) => X >= s.x - 12 && X < s.x + 12 && Y >= s.y - 42 && Y < s.y + 3);

  return (X0, W, H) => {
    const b = new Buf(W, H, X0);
    for (const q of list) {
      if (q.x1 <= X0 || q.x0 >= X0 + W) continue;
      for (let X = Math.max(q.x0, X0); X < Math.min(q.x1, X0 + W); X++) {
        const i = X - q.x0, top = q.top + Math.floor(vnoise(i / 5, q.k, 9) * 14 + (hash2(X >> 2, q.k) > 0.8 ? 4 : 0));
        for (let Y = Math.max(0, top); Y < H; Y++) {
          const j = Y - q.top, fy = ((j - 12) % 32 + 32) % 32, wx = (i - 6) % 16, sw = sniperWin(X, Y);
          let c;
          if (sw) {
            const lx = X - sw.x + 12, ly = Y - sw.y + 42;
            c = ly > 41 ? ledge : ly > 39 ? C('#5a4a70') : lx < 2 || lx > 21 || ly < 2 ? fr : pal(lit, 0.15 + (ly / 42) * 0.35, X, Y);
          } else if (Y === top) c = P[4];
          else if (fy < 2 && j > 12) c = fy === 0 ? P[4] : P[1];
          else if (i >= 6 && wx >= 0 && wx < 10 && i < q.x1 - q.x0 - 6 && fy >= 7 && fy < 25 && j > 16) {
            const wid = (Math.floor((i - 6) / 16) * 31 + Math.floor((j - 12) / 32) * 17 + q.k * 7), h = hash2(wid, 3, q.k), broken = h > 0.9 && (wx + fy) % 5 < 2;
            if (wx === 0 || wx === 9 || fy === 7) c = fr; else if (fy === 24) c = ledge;
            else if (broken) c = P[2];
            else if (h < 0.14) c = pal(h < 0.05 ? cool : lit, 0.75 - (fy - 7) / 30 - (wx === 1 ? 0.2 : 0), X, Y);
            else c = fy < 12 && wx < 4 ? P[1] : gl;
          } else c = pal(P, 0.42 + (i < 2 ? 0.25 : i > q.x1 - q.x0 - 3 ? -0.2 : 0) - j / 900 + (vnoise(X / 4, Y / 3, 4) > 0.75 ? 0.12 : 0), X, Y);
          b.set(X, Y, c);
        }
      }
    }
    const cv = makeCanvas(W, H); cv.getContext('2d').putImageData(new ImageData(b.d, W, H), 0, 0); return cv;
  };
}
