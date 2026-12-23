import { clamp, rand, TAU } from '../core/util.js';
import { target, aimAt, lob, cycle } from './boss-util.js';

/**
 * Four forms, each with its own health share and moveset:
 * 0 executive on a hovering throne, 1 mech, 2 living vault with hands, 3 exposed core.
 */
const SHARE = [0.74, 0.44, 0.14, 0];
const NAMES = ['EL FACTURADOR', 'MECHA-FACTURADOR 9000', 'LA BÓVEDA VIVIENTE', 'RATE LIMIT 429'];

function transform(w, b, phase) {
  b.phase = phase; b.name = NAMES[phase]; b.morph = 110; b.i = 0; b.s = 0; b.wait = 20; b.morphX = b.x; b.morphY = b.y;
  w.bullets = []; w.hazards = []; w.freeze(14); w.shake(12); w.sfx('bossroar'); w.text(b.A.x + 240, b.gy - 150, NAMES[phase], '#ffd75e');
  if (phase === 2) b.hands = [-1, 1].map((d) => ({ d, x: b.A.x + 240 + d * 140, y: b.gy - 110, st: 0 }));
  if (phase !== 3) w.drop(b.A.x + 240, b.gy - 160, phase === 1 ? 'heal' : 'rocket');
}

const throne = (w, b, p) => {
  const A = b.A; b.x += (b.gx - b.x) * 0.04; b.y += (b.gyy + Math.sin(b.t / 24) * 8 - b.y) * 0.05; b.dir = p.x < b.x ? -1 : 1;
  cycle(w, b, [
    (s) => { if (s === 1) { b.gx = p.x < A.x + 240 ? A.x + 380 : A.x + 100; b.gyy = b.gy - 78; } if (s > 30 && s % 16 === 0 && s < 130) w.bullets.push({ x: b.x + b.dir * 22, y: b.y - 28, vx: b.dir * 2, vy: rand(-1.2, 0.6), home: 0.045, homeUntil: 190, life: 270, r: 6, k: 'invoice', hp: 1 }); return s > 150; },
    (s) => { if (s === 1) { b.gyy = b.gy - 130; b.gx = b.x < A.x + 240 ? A.x + 420 : A.x + 60; } if (s > 10 && s % 9 === 0 && s < 110) { w.bullets.push({ x: b.x, y: b.y, vx: rand(-1, 1), vy: 0, g: 0.09, r: 5, k: 'gold', bounce: 1, life: 170 }); w.sfx('coin'); } return s > 130; },
    (s) => { if (s === 1) { b.gx = A.x + 240; b.gyy = b.gy - 120; } if (s === 40) for (let i = 0; i < 4; i++) { const x = A.x + 40 + i * 120 + (b.i % 2) * 40; w.hazard({ x, y: b.gy - 210, w: 26, h: 210, warn: 50, life: 28, k: 'beam', dir: 'v', snd: 'laser' }); } return s > 130; },
  ], 22);
};

const mech = (w, b, p) => {
  const A = b.A; if (b.sq > 0) b.sq--;
  if (b.air) {
    b.vy += 0.34; b.x = clamp(b.x + b.vx, A.x + 56, A.x + 424); b.y += b.vy;
    if (b.y >= b.gy) { b.y = b.gy; b.air = false; b.sq = 14; w.shake(10); w.sfx('slam'); w.puff(b.x, b.y, 14); for (const d of [-1, 1]) w.hazard({ x: b.x + d * 40 - 9, y: b.gy - 19, w: 18, h: 19, vx: d * 3, warn: 1, life: 130, k: 'wave', wave: true, snd: 'rocket' }); }
    return;
  }
  b.y += (b.gy - b.y) * 0.2; if (b.gy - b.y < 1) b.y = b.gy; b.dir = p.x < b.x ? -1 : 1;
  cycle(w, b, [
    (s) => { const dx = p.x - b.x; if (Math.abs(dx) > 90) { b.x += Math.sign(dx) * 0.9; b.anim = (b.anim || 0) + 0.09; } if (s > 26 && s % 7 === 0 && s < 130) { const x = b.x + b.dir * 46, y = b.y - 44; w.shootFoe(x, y, (b.dir > 0 ? 0 : Math.PI) + Math.sin(s / 13) * 0.35, 3.2, 'tracer'); } return s > 150; },
    (s) => { if (s < 26) b.sq = 5; if (s === 26) { b.air = true; b.vy = -7.6; b.vx = clamp((p.x - b.x) / 45, -4.4, 4.4); w.sfx('jump2'); } return s > 30; },
    (s) => { if (s % 13 === 0 && s < 80) { w.sfx('rocket'); w.bullets.push({ x: b.x - b.dir * 14, y: b.y - 84, vx: rand(-0.8, 0.8), vy: -3.2, home: 0.13, homeUntil: 130, life: 250, r: 5, k: 'missile', hp: 1.5, bomb: 22 }); } return s > 130; },
    (s) => { if (s === 10) w.hazard({ x: b.dir > 0 ? b.x + 36 : A.x, y: b.gy - 40, w: b.dir > 0 ? A.x + 480 - b.x - 36 : b.x - 36 - A.x, h: 17, warn: 52, life: 40, k: 'beam', dir: 'h', snd: 'laser' }); return s > 110; },
  ], 18);
};

const vault = (w, b, p) => {
  const A = b.A; b.x += (A.x + 240 + Math.sin(b.t / 80) * 40 - b.x) * 0.05; b.y += (b.gy - 92 + Math.sin(b.t / 30) * 6 - b.y) * 0.05;
  for (const h of b.hands) {
    if (!h.st) { h.x += (b.x + h.d * 130 - h.x) * 0.05; h.y += (b.gy - 104 + Math.sin(b.t / 26 + h.d) * 12 - h.y) * 0.05; continue; }
    h.st++;
    if (h.kind === 'slam') { if (h.st < 34) { h.x += (clamp(p.x, A.x + 26, A.x + 454) - h.x) * 0.14; h.y += (b.gy - 150 - h.y) * 0.14; } else if (h.st >= 44) { h.y = Math.min(b.gy, h.y + 13); if (h.y >= b.gy && !h.hit) { h.hit = 1; w.shake(8); w.sfx('slam'); w.puff(h.x, b.gy, 9); for (const d of [-1, 1]) w.shootFoe(h.x + d * 18, b.gy - 9, d > 0 ? 0 : Math.PI, 2.6, 'spark'); } } if (h.st > 84) { h.st = 0; h.hit = 0; } }
    if (h.kind === 'sweep') { const sx = h.d > 0 ? A.x + 440 : A.x + 40, ex = h.d > 0 ? A.x + 40 : A.x + 440; if (h.st < 44) { h.x += (sx - h.x) * 0.12; h.y += (b.gy - h.y) * 0.12; } else { h.x += (ex > sx ? 1 : -1) * 4; if (w.t % 4 === 0) w.puff(h.x, b.gy, 1); if (Math.abs(h.x - ex) < 6) h.st = 0; } }
    if (h.st && h.st > 34) for (const q of w.players) if (q.touches(h.x - 18, h.y - 32, 36, 32)) q.hurt(w, 1, h.x);
  }
  const go = (h, kind) => { if (!h.st) { h.kind = kind; h.st = 1; h.hit = 0; w.sfx('charge'); } };
  cycle(w, b, [
    (s) => { if (s === 1) go(b.hands[0], 'slam'); if (s === 48) go(b.hands[1], 'slam'); if (s === 96) go(b.hands[0], 'slam'); return s > 180; },
    (s) => { if (s > 20 && s % 11 === 0 && s < 130) { const n = 3; for (let i = 0; i < n; i++) w.shootFoe(b.x, b.y - 24, aimAt(p, b.x, b.y - 24) + (i - 1) * 0.5 + Math.sin(s) * 0.2, 2.2, 'gold', { r: 5 }); } return s > 150; },
    (s) => { if (s === 1) go(b.hands[b.i % 2], 'sweep'); return s > 190; },
    (s) => { if (s === 1 || s === 80) { const o = s === 1 ? 0 : 48; for (let x = o; x < 480; x += 96) w.hazard({ x: A.x + x + 6, y: b.gy - 120, w: 36, h: 120, warn: 54, life: 30, k: 'fire', snd: 'jet' }); } return s > 170; },
  ], 16);
};

const core = (w, b, p) => {
  const A = b.A; b.x += (A.x + 240 + Math.sin(b.t / 55) * 130 - b.x) * 0.05; b.y += (b.gy - 96 + Math.sin(b.t / 37) * 34 - b.y) * 0.05; const cy = b.y - 22;
  cycle(w, b, [
    (s) => { if (s % 6 === 0 && s < 170) { const a = Math.sin(s / 40) * 4; for (let i = 0; i < 4; i++) w.shootFoe(b.x, cy, a + (i * TAU) / 4, 1.8, 'plasma', { r: 4 }); } return s > 185; },
    (s) => { if (s % 36 === 6 && s < 120) { const n = 16, gap = rand(n) | 0; for (let i = 0; i < n; i++) if (i !== gap && i !== (gap + 1) % n) w.shootFoe(b.x, cy, (i / n) * TAU, 1.9, 'gold', { r: 5 }); } return s > 130; },
    (s) => { if (s % 24 === 1 && s < 100) w.hazard({ x: clamp(p.x, A.x + 12, A.x + 468) - 10, y: b.gy - 210, w: 20, h: 210, warn: 44, life: 22, k: 'beam', dir: 'v', snd: 'laser' }); return s > 150; },
    (s) => { if (s % 18 === 0 && s < 80) lob(w, b.x, cy, p.x + rand(-50, 50), 56, 0.14, { k: 'bomb', bomb: 26 }); return s > 100; },
  ], 8);
};

const FORMS = [throne, mech, vault, core];

export const FINAL_BOSS = {
  name: NAMES[0], sub: 'Su plan gratuito ha finalizado.', hp: 330, w: 80, h: 90,
  init(b, A) { b.x = b.gx = A.x + 370; b.y = b.gyy = A.gy - 80; b.dir = -1; b.morph = 0; },
  idle(w, b) { b.y = b.gyy + Math.sin(b.t / 24) * 8; },
  upd(w, b) {
    if (b.morph > 0) {
      b.morph--; if (b.morph % 10 === 0) w.boom(b.x + rand(-40, 40), b.y - rand(70), 0.8);
      if (b.phase === 1) b.y += (b.gy - b.y) * 0.05; else b.y += (b.gy - 92 - b.y) * 0.05; b.x += (b.A.x + 240 - b.x) * 0.04; return;
    }
    FORMS[b.phase](w, b, target(w, b));
  },
  parts(b) {
    if (b.morph > 0) return [];
    if (b.phase === 0) return [{ x: b.x, y: b.y, w: 44, h: 54 }];
    if (b.phase === 1) return [{ x: b.x, y: b.y - 30, w: 58, h: 56 }, { x: b.x, y: b.y, w: 48, h: 30, mul: 0.6 }];
    if (b.phase === 2) return [{ x: b.x, y: b.y + 8, w: 70, h: 66 }, ...b.hands.map((h) => ({ x: h.x, y: h.y, w: 36, h: 32, mul: 0.35, safe: true }))];
    return [{ x: b.x, y: b.y, w: 40, h: 44 }];
  },
  hit(w, b, dmg) {
    const floor = b.max * SHARE[b.phase]; b.hp = Math.max(floor, b.hp - dmg);
    if (b.hp <= floor && b.phase < 3) transform(w, b, b.phase + 1);
  },
};
