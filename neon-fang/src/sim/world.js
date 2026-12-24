// NEON FANG - tile world: collisions, moving platforms, timed hazards
import { TILE, ROWS, GRAV, MAXFALL, clamp, overlap } from './constants.js';

// '#' solid  'I' ice  '>' '<' conveyors  '=' one-way  '^' spikes  '~' deadly liquid
const SOLID = new Set(['#', 'I', '>', '<']);

export class World {
  constructor(def) {
    this.def = def;
    this.cols = def.map;
    this.width = def.map.length * TILE;
    this.lock = null; // boss arena bounds {x0,x1}
    this.time = 0;
    this.movers = def.movers.map((m) => ({ ...m, x0: m.x, y0: m.y, dx: 0, dy: 0, py: m.y, fallT: 0, vy: 0 }));
    this.hazards = def.hazards.map((h) => ({ ...h, t: 0, x0: h.x }));
  }

  tile(c, r) {
    if (c < 0 || c >= this.cols.length) return '#';
    if (r < 0 || r >= ROWS) return '.';
    return this.cols[c][r];
  }
  at(x, y) { return this.tile(Math.floor(x / TILE), Math.floor(y / TILE)); }
  solidAt(x, y) { return SOLID.has(this.at(x, y)); }
  boxSolid(b) {
    for (let c = Math.floor(b.x / TILE); c <= Math.floor((b.x + b.w - 0.01) / TILE); c++)
      for (let r = Math.floor(b.y / TILE); r <= Math.floor((b.y + b.h - 0.01) / TILE); r++)
        if (SOLID.has(this.tile(c, r))) return true;
    return false;
  }
  // touches a hazard tile? returns its char
  hazardTile(b) {
    for (let c = Math.floor((b.x + 3) / TILE); c <= Math.floor((b.x + b.w - 3) / TILE); c++)
      for (let r = Math.floor(b.y / TILE); r <= Math.floor((b.y + b.h - 1) / TILE); r++) {
        const t = this.tile(c, r);
        if (t === '~') return t;
        if (t === '^' && b.y + b.h > r * TILE + 7) return t;
      }
    return null;
  }
  // first walkable surface below (x,y), or null over a pit
  floorBelow(x, y) {
    for (let r = Math.max(0, Math.floor(y / TILE)); r < ROWS; r++) {
      const t = this.at(x, r * TILE);
      if (SOLID.has(t) || t === '=') return r * TILE;
    }
    return null;
  }

  update() {
    this.time++;
    for (const m of this.movers) {
      m.py = m.y;
      const ox = m.x;
      if (m.kind === 'fall') {
        if (m.fallT > 0) {
          m.fallT++;
          if (m.fallT > 28) { m.vy = Math.min(m.vy + 0.25, 6); m.y += m.vy; }
          if (m.fallT > 170) { m.fallT = 0; m.vy = 0; m.y = m.y0; m.py = m.y; }
        }
      } else {
        const a = Math.sin(this.time * m.speed + (m.phase ?? 0)) * m.range;
        if (m.axis === 'x') m.x = m.x0 + a; else m.y = m.y0 + a;
      }
      m.dx = m.x - ox; m.dy = m.y - m.py;
    }
    for (const z of this.hazards) { z.t++; if (z.sway) z.x = z.x0 + Math.sin(this.time * 0.018 + (z.phase ?? 0)) * z.sway; }
  }
}

export function moveBody(e, w, opt = {}) {
  e.vy = Math.min(e.vy + GRAV * w.def.gravity * (e.gravMul ?? 1), MAXFALL);
  if (e.ride) { shiftX(e, w, e.ride.dx); e.y = e.ride.y - e.h; }
  if (e.onGround && (e.ground === '>' || e.ground === '<')) shiftX(e, w, (e.ground === '>' ? 0.85 : -0.85) * (w.def.belt ?? 1));
  e.wall = shiftX(e, w, e.vx);
  // vertical
  const prev = e.y + e.h;
  e.y += e.vy;
  e.onGround = false; e.ride = null;
  const c0 = Math.floor(e.x / TILE), c1 = Math.floor((e.x + e.w - 0.01) / TILE);
  if (e.vy < 0) {
    const r = Math.floor(e.y / TILE);
    for (let c = c0; c <= c1; c++) if (SOLID.has(w.tile(c, r))) { e.y = (r + 1) * TILE; e.vy = 0; break; }
    return;
  }
  const r = Math.floor((e.y + e.h - 0.001) / TILE), top = r * TILE;
  for (let c = c0; c <= c1; c++) {
    const t = w.tile(c, r);
    if ((SOLID.has(t) && prev <= top + 8) || (t === '=' && !opt.drop && prev <= top + 0.01)) {
      e.y = top - e.h; e.vy = 0; e.onGround = true; e.ground = t;
      if (t !== '=') break;
    }
  }
  if (!opt.drop) for (const m of w.movers) {
    if (e.x + e.w > m.x && e.x < m.x + m.w && prev <= Math.max(m.py, m.y) + 1.5 && e.y + e.h >= m.y - 0.5 && e.vy >= m.dy - 0.5) {
      e.y = m.y - e.h; e.vy = 0; e.onGround = true; e.ride = m; e.ground = 'm';
      if (m.kind === 'fall' && !m.fallT && e.isHero) m.fallT = 1;
    }
  }
}

function shiftX(e, w, dx) {
  if (!dx) return 0;
  e.x += dx;
  const lo = e.bounded && w.lock ? w.lock.x0 : 0, hi = e.bounded && w.lock ? w.lock.x1 : w.width;
  let hit = 0;
  if (e.x < lo) { e.x = lo; hit = -1; }
  if (e.x + e.w > hi) { e.x = hi - e.w; hit = 1; }
  const c = Math.floor((dx > 0 ? e.x + e.w - 0.01 : e.x) / TILE);
  for (let r = Math.floor(e.y / TILE); r <= Math.floor((e.y + e.h - 0.01) / TILE); r++)
    if (SOLID.has(w.tile(c, r))) { e.x = dx > 0 ? c * TILE - e.w : (c + 1) * TILE; hit = dx > 0 ? 1 : -1; break; }
  if (hit) e.vx = 0;
  return hit;
}

// Timed hazards. Returns {on, warn, box}: shared by the sim and the renderer.
export function hazardState(z, time) {
  const p = (time + (z.phase ?? 0)) % z.cycle;
  if (z.k === 'flame' || z.k === 'geyser') {
    const on = p < z.duty, h = 46 * clamp(Math.min(p, z.duty - p) / 8, 0, 1);
    return { on: on && h > 12, warn: p > z.cycle - 34, box: { x: z.x - 6, y: z.y - h, w: 12, h } };
  }
  if (z.k === 'laser') return { on: p < z.duty, warn: p > z.cycle - 34, box: { x: z.x - 2, y: z.y - z.h, w: 4, h: z.h } };
  if (z.k === 'crusher') { // rests up, slams, rises back
    const up = z.y - z.h, travel = z.h - 20;
    let k = 0;
    if (p < 8) k = p / 8; else if (p < 30) k = 1; else if (p < 90) k = 1 - (p - 30) / 60;
    return { on: p < 14, warn: p > z.cycle - 30, box: { x: z.x - 14, y: up + travel * k, w: 28, h: 20 } };
  }
  if (z.k === 'icicle') { // triggered: drops when a hero walks under
    const y = z.y + (z.drop ? Math.min(400, z.drop * z.drop * 0.16) : 0);
    return { on: !!z.drop && !z.broken, warn: !!z.shake, box: { x: z.x - 4, y, w: 8, h: 18 } };
  }
  return { on: false, box: { x: 0, y: 0, w: 0, h: 0 } };
}
export const touches = overlap;
