// NEON FANG - shared constants and tiny helpers (DOM free)
export const VIEW_W = 384;
export const VIEW_H = 216;
export const TILE = 16;
export const ROWS = 15;
export const LEVEL_H = ROWS * TILE;
export const GRAV = 0.38;
export const MAXFALL = 7;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const sign = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0);
export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const cx = (e) => e.x + e.w / 2;
export const cy = (e) => e.y + e.h / 2;

// deterministic mulberry32 so tests replay identical runs
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
