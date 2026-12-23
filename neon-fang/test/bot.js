// Headless player: only reads public game state and only acts through the input map.
import { Game } from '../src/sim/game.js';
import { hazardState } from '../src/sim/world.js';
import { cx, cy, TILE } from '../src/sim/constants.js';

export function makeBot() {
  let last = {}, stuck = 0, lastX = 0;
  return (g, i = 0) => {
    const h = g.heroes[i], w = g.world, k = {};
    const tap = (n) => { k[n] = !last[n]; };
    if (h.out || h.st === 'dead') return (last = k);
    const foot = h.y + h.h, dir = 1;
    const foe = g.nearestFoe(h, 230);
    const dizzy = h.energy >= 100 && g.foes.find((e) => g.executable(e) && (e.dizzy || Math.abs(cx(e) - cx(h)) - e.w / 2 < 56) && Math.abs(cy(e) - cy(h)) < 58 && Math.abs(cx(e) - cx(h)) < (e.isBoss ? 400 : 90));
    const boss = g.boss && !g.boss.dead;
    if (dizzy) {
      const dx = cx(dizzy) - cx(h);
      if (Math.abs(dx) - dizzy.w / 2 > 40) k[dx > 0 ? 'right' : 'left'] = true; else { tap('fatality'); }
      return (last = k);
    }
    // dodge bullets with the guard, hazards with patience
    const bullet = g.shots.find((s) => !s.friendly && Math.abs(s.x + s.vx * 8 - cx(h)) < 16 && Math.abs(s.y + s.vy * 8 - cy(h)) < 26);
    const melee = g.foes.find((e) => !e.dead && !e.isBoss && Math.abs(cx(e) - cx(h)) < 40 && ['swing', 'bash', 'slash', 'smash', 'stab', 'leap', 'charge', 'dive'].includes(e.s));
    if ((bullet || melee) && h.onGround) { k.block = g.time % 24 > 1; const s = bullet ? -Math.sign(bullet.vx) : Math.sign(cx(melee) - cx(h)); if (s && s !== h.face && h.st === 'free') { k.block = false; k[s > 0 ? 'right' : 'left'] = true; } if (k.block) return (last = k); }
    const fight = (e) => { // walk in, chain light hits, close with heavy
      const dx = cx(e) - cx(h), s = Math.sign(dx) || 1, near = Math.abs(dx) - e.w / 2 < 26, high = cy(e) < h.y - 4;
      if (!near) { k[s > 0 ? 'right' : 'left'] = true; if (high && Math.abs(dx) < 60 && h.onGround) k.jump = !last.jump; else if (!h.onGround) k.jump = h.vy < 0; return; }
      if (s !== h.face && h.st === 'free') { k[s > 0 ? 'right' : 'left'] = true; return; }
      if (high) { k.up = true; if (h.onGround && cy(e) < h.y - 26) k.jump = !last.jump; else { k.jump = h.vy < 0; tap('punch'); } return; }
      if (h.energy > 60 && g.time % 7 === 0) k.special = true; else if (h.move === 'p2' && h.st === 'atk') tap('heavy'); else tap('punch');
    };
    if (boss) {
      const b = g.boss, dx = cx(b) - cx(h);
      if (g.spikes.some((q) => Math.abs(q.x - cx(h)) < 20)) { k[cx(h) < g.arena.x0 + 190 ? 'right' : 'left'] = true; return (last = k); }
      const threat = !b.stun && !['idle', 'approach', 'hop', 'guard'].includes(b.s) && Math.abs(dx) < 110 && b.anim !== 'dazed' && b.anim !== 'land';
      if (threat && h.onGround && g.time % 40 > 3) { if (Math.sign(dx) !== h.face && h.st === 'free') k[dx > 0 ? 'right' : 'left'] = true; else { k.block = true; return (last = k); } }
      if (!b.ghost) fight(b);
      return (last = k);
    }
    if (foe && Math.abs(cy(foe) - cy(h)) < 58 && Math.abs(cx(foe) - cx(h)) < 100 && g.time % 500 < 440) {
      const dx = cx(foe) - cx(h), f = w.floorBelow(cx(h) + Math.sign(dx) * 22, foot - 6), safe = f !== null && !w.hazards.some((z) => z.k !== 'icicle' && Math.abs(z.x - cx(h) - Math.sign(dx) * 20) < 26);
      if (safe || Math.abs(dx) < 34) { fight(foe); if (Object.keys(k).length) return (last = k); }
    }
    // ---- traversal
    k.right = true;
    const ahead = (d) => w.floorBelow(cx(h) + d, foot - 6);
    const wall = [18, 30].some((d) => w.solidAt(cx(h) + d, foot - 6));
    const pit = ahead(9) === null || w.hazardTile({ x: cx(h) + 2, y: foot - 14, w: 14, h: 34 });
    const hz = w.hazards.find((z) => z.x > cx(h) - 12 && z.x < cx(h) + 60 && z.k !== 'icicle');
    if (hz && h.onGround) {
      const s = hazardState(hz, w.time), soon = hazardState(hz, w.time + 26), mid = hazardState(hz, w.time + 13);
      if ((s.on || soon.on || mid.on) && hz.x > cx(h) + 14) { k.right = false; if (w.at(cx(h), foot + 2) === '>') k.left = g.time % 2 === 0; return (last = k); }
    }
    if (wall && h.onGround) tap('jump');
    else if (wall) k.jump = h.vy < 0;
    if (pit && h.onGround) {
      // find the next landing spot: ground or a platform that will be in reach
      let gapEnd = null; for (let d = 16; d < 420; d += 8) { const f = ahead(d); if (f !== null && !w.hazardTile({ x: cx(h) + d - 4, y: f - 12, w: 8, h: 14 })) { gapEnd = d; break; } }
      const T = w.def.gravity < 1 ? 64 : 37, reach = h.def.speed * T * 1.0;
      const m = w.movers.find((m) => m !== h.ride && m.x + m.w > cx(h) + 8 && !(m.fallT > 26));
      const mx = m ? m.x + m.dx * T : 0;
      const ok = (gapEnd !== null && gapEnd < reach) || (m && m.y > foot - 46 && mx - cx(h) < reach - 4 && mx + m.w - cx(h) > 10 && (mx + m.w - cx(h) > h.def.speed * T * 0.6 || true));
      if (ok) { k.jump = !last.jump; k.right = true; } else { k.right = false; }
    } else if (!h.onGround) {
      k.jump = h.vy < 0; // full height, and steer onto movers
      if (h.def.jumps > 1 && h.jumps > 0 && h.vy > 2.4 && ahead(4) === null) k.jump = !last.jump;
      const under = w.movers.find((m) => cx(h) > m.x + 6 && cx(h) < m.x + m.w - 4 && m.y > foot - 4 && m.y < foot + 90);
      if (under && h.vy > 0 && ahead(6) === null) { k.right = under.dx > 0.3; k.left = false; }
    }
    if (Math.abs(h.x - lastX) < 0.3) stuck++; else stuck = 0; lastX = h.x;
    if (stuck > 150 && h.onGround) { tap('jump'); k.right = true; if (stuck > 260) stuck = 0; }
    return (last = k);
  };
}

export function play({ hero = 'volt', level = 0, lives = 3, difficulty = 'normal', seed = 1, only = false, maxFrames = 60 * 300 } = {}) {
  const log = [], g = new Game({ heroes: [hero], level, difficulty, seed, lives });
  const bot = makeBot(); let f = 0, cur = level, start = 0;
  while (!g.over && !g.won && f - start < maxFrames) {
    g.update([bot(g)]); f++;
    if (g.levelIndex !== cur || g.won) { log.push({ level: cur + 1, secs: Math.round((f - start) / 60), lives: g.heroes[0].lives }); cur = g.levelIndex; start = f; if (only) break; }
  }
  return { won: g.won, over: g.over, level: cur + 1, x: Math.round(g.heroes[0].x / TILE), lives: g.heroes[0].lives, score: g.score(), log, g };
}
