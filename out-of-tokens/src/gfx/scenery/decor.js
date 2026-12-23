import { rng, hash2 } from './kit.js';
import { PA } from './props-a.js';
import { PB } from './props-b.js';
import { PC } from './props-c.js';
import { isG } from './paint.js';

const PROPS = { ...PA, ...PB, ...PC };
const seedOf = (id) => [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;

/**
 * Seeded scatter of non-interactive props on flat ground tops. Avoids gameplay props,
 * conveyors, hazards and ceilings; only low props near the boss arena centre.
 */
export function scatter(level, M) {
  const kinds = PROPS[level.id]; if (!kinds) return [];
  const m = level.map, names = Object.keys(kinds), R = rng(seedOf(level.id)), cache = new Map(), out = [];
  const busy = (level.props || []).map((p) => [p.x - 20, p.x + (p.w || 16) + 20]);
  const ax = level.arena ? level.arena.x : 1e9, cx0 = ax + 90, cx1 = ax + 390;
  const floor = (tx) => { let y = m.rows; while (y > 0 && isG(m.at(tx, y - 1))) y--; return y; };
  const variant = (name) => { const v = Math.floor(R() * 3), k = name + v; if (!cache.has(k)) { const r = rng(seedOf(level.id + k)); cache.set(k, kinds[name].make(r)); } return cache.get(k); };
  let x = 24 + Math.floor(R() * 40), last = '';
  while (x < m.w - 48) {
    let name = names[Math.floor(R() * names.length)]; if (name === last) name = names[Math.floor(R() * names.length)];
    const spec = kinds[name], w = spec.w, h = spec.h, t0 = Math.floor(x / 16), t1 = Math.floor((x + w - 1) / 16), f = floor(t0);
    let ok = f < m.rows && f > 0;
    for (let tx = t0; ok && tx <= t1; tx++) {
      if (floor(tx) !== f || m.at(tx, f) !== 1 && !(m.at(tx, f) === 5 && M.kind === 'tech')) ok = false;
      for (let ty = f - 1; ok && ty >= Math.max(0, f - Math.ceil((h + 6) / 16)); ty--) if (m.at(tx, ty) !== 0) ok = false;
      if (ok && (m.at(tx - 1, f - 1) === 3 || m.at(tx + 1, f - 1) === 3)) ok = false;
    }
    if (ok && busy.some(([a, b]) => x + w > a && x < b)) ok = false;
    if (ok && !spec.low && x + w > cx0 && x < cx1) ok = false;
    if (!ok) { x += 12; continue; }
    const v = variant(name);
    out.push({ x: Math.round(x), y: f * 16, img: v.img, lights: v.lights, sink: 2 });
    last = name;
    x += w + 8 + Math.floor(R() * 56 * (hash2(x, 1, 3) < 0.25 ? 2.5 : 1));
  }
  return out;
}
