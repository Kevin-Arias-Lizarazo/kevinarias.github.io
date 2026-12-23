import { clamp, rand } from '../core/util.js';
import { target, aimAt, lob, cycle } from './boss-util.js';
import { LATE_BOSSES } from './bosses-late.js';
import { FINAL_BOSS } from './boss-final.js';
import { MASCOTS } from './mascots.js';

/**
 * Bosses. Each definition has init/upd and optionally parts. `parts` returns hittable boxes
 * ({x: center, y: feet, w, h}); `armor` parts deflect shots, `mul` scales damage and
 * `safe` parts do not hurt on contact.
 */
const hydra = {
  name: 'HIDRA DE SUSCRIPCIONES', sub: 'Cancelás una y la otra te cobra el doble.', hp: 90, w: 90, h: 120,
  init(b, A) { b.x = A.x + 420; b.y = A.gy; b.heads = [0, 1].map((n) => ({ n, hp: b.max / 2, x: b.x - 60, y: A.gy - 60 - n * 60, lx: 0, ly: 0, flash: 0, open: 0 })); },
  upd(w, b) {
    const alive = b.heads.filter((h) => h.hp > 0), p = target(w, b), mad = alive.length === 1; b.phase = mad ? 1 : 0;
    for (const h of b.heads) {
      if (h.flash) h.flash--; if (h.open) h.open--;
      if (h.hp <= 0) { h.y += (b.gy - 6 - h.y) * 0.08; h.x += (b.x - 74 - h.n * 16 - h.x) * 0.05; continue; }
      const sway = b.t / 40 + h.n * 2.4;
      let gx = b.x - 78 + Math.sin(sway) * 18 - h.n * 6, gy = b.gy - (h.n ? 112 : 46) + Math.cos(sway * 1.3) * 14;
      if (h.lunge) { h.lunge--; if (h.lunge > 46) { gx += 26; if (h.lunge % 4 === 0) w.fx('spark', h.x - 14, h.y, { life: 10, col: '#ff5d73' }); } else if (h.lunge > 16) { gx = h.lx; gy = h.ly; } h.open = 4; }
      const v = h.lunge && h.lunge <= 46 && h.lunge > 16 ? 0.16 : 0.07; h.x += (gx - h.x) * v; h.y += (gy - h.y) * v;
    }
    const spit = (h, n, spread) => { h.open = 14; const a = aimAt(p, h.x - 16, h.y); for (let i = 0; i < n; i++) w.shootFoe(h.x - 16, h.y, a + (i - (n - 1) / 2) * spread, 2.5, 'gold', { r: 4 }); };
    cycle(w, b, [
      (s) => { if (s % 34 === 20) spit(alive[(s / 34 | 0) % alive.length], mad ? 5 : 3, 0.22); return s > (mad ? 150 : 115); },
      (s) => { if (s === 1) { const h = alive[b.i % alive.length]; h.lunge = 80; h.lx = clamp(p.x, b.A.x + 60, b.x - 60); h.ly = p.cy; w.sfx('bossroar'); } return s > 92; },
      (s) => { if (s % 26 === 1 && s < (mad ? 130 : 80)) w.hazard({ x: p.x - 13, y: b.gy - 46, w: 26, h: 46, warn: 42, life: 34, k: 'root', snd: 'slam', quake: 3 }); return s > 150; },
    ], mad ? 18 : 40);
  },
  parts: (b) => b.heads.filter((h) => h.hp > 0).map((h) => ({ x: h.x, y: h.y + 17, w: 38, h: 34, ref: h })),
  hit(w, b, dmg, part) { const h = part.ref; h.hp -= dmg; h.flash ||= 8; b.hp = Math.max(0, b.heads.reduce((s, k) => s + Math.max(0, k.hp), 0)); if (h.hp <= 0 && b.hp > 0) { w.boom(h.x, h.y, 2); w.freeze(8); w.text(h.x, h.y - 26, 'SUSCRIPCIÓN CANCELADA', '#7dff9a'); w.drop(h.x, h.y, 'heal'); } },
};

const copter = {
  name: 'COBRO-COPTER', sub: 'Cobro a domicilio. Siempre toca dos veces.', hp: 105, w: 110, h: 46,
  init(b, A) { b.x = A.x + 560; b.y = A.gy - 110; b.dir = -1; b.gx = A.x + 370; b.gyy = A.gy - 120; },
  upd(w, b) {
    const p = target(w, b), low = b.hp < b.max / 2, A = b.A; b.phase = low ? 1 : 0;
    b.vx = (b.vx || 0) * 0.93 + (b.gx - b.x) * 0.0045; b.x += b.vx; b.y += (b.gyy + Math.sin(b.t / 22) * 7 - b.y) * 0.05; b.tilt = clamp(b.vx * 0.07, -0.3, 0.3);
    if (Math.abs(b.vx) < 0.8) b.dir = p.x < b.x ? -1 : 1;
    const gun = (o = 0) => { const x = b.x + b.dir * 44, y = b.y - 8; w.shootFoe(x, y, aimAt(p, x, y) + o, 3.1, 'tracer'); };
    cycle(w, b, [
      (s) => { if (s === 1) { b.gx = p.x < A.x + 240 ? A.x + 380 : A.x + 100; b.gyy = b.gy - 105; } if (s > 60 && s < 125 && s % (low ? 6 : 8) === 0) gun(rand(-0.1, 0.1)); return s > 140; },
      (s) => { if (s === 1) { b.gyy = b.gy - 155; b.gx = b.x < A.x + 240 ? A.x + 430 : A.x + 50; } if (s > 14 && s % (low ? 11 : 15) === 0 && s < 110) { w.sfx('drop'); w.bullets.push({ x: b.x, y: b.y + 4, vx: b.vx * 0.35, vy: 0.5, g: 0.1, r: 6, k: 'bag', bomb: 26, life: 200 }); } return s > 130; },
      (s) => { if (s === 1) { b.gx = A.x + 240; b.gyy = b.gy - 165; } if ((s === 50 || (low && s === 80)) && w.foesList.length < 3) { w.addFoe('trooper', b.x - 24, b.y + 26, {}); w.addFoe('trooper', b.x + 24, b.y + 26, {}); } return s > 120; },
      (s) => { if (s === 1) b.gx = p.x < A.x + 240 ? A.x + 410 : A.x + 70; if (s > 50 && s % 22 === 0 && s < (low ? 160 : 120)) { w.sfx('rocket'); w.bullets.push({ x: b.x + b.dir * 26, y: b.y, vx: b.dir * 1.9, vy: -0.8, home: 0.09, homeUntil: 170, life: 260, r: 5, k: 'missile', hp: 1.5, bomb: 22 }); } return s > 170; },
    ], low ? 16 : 34);
    if (low && w.t % 5 === 0) w.fx('smoke', b.x - b.dir * 26, b.y - 28, { vy: -0.8, life: 40, r: 4, col: '#3a3548' });
  },
  parts: (b) => [{ x: b.x, y: b.y + 8, w: 92, h: 42 }],
};

const totem = {
  name: 'TORRE DE RECARGOS', sub: '+IVA +envío +tasa +servicio +porque sí', hp: 125, w: 56, h: 180,
  init(b, A) { b.x = A.x + 390; b.y = A.gy; b.n = 5; b.sq = 0; },
  upd(w, b) {
    const p = target(w, b); b.phase = 5 - b.n; if (b.sq > 0) b.sq--;
    if (b.air) {
      b.vy += 0.34; b.x = clamp(b.x + b.vx, b.A.x + 40, b.A.x + 440); b.y += b.vy;
      if (b.y >= b.gy) { b.y = b.gy; b.air = false; b.sq = 14; w.shake(7); w.sfx('slam'); w.puff(b.x - 20, b.y, 6); w.puff(b.x + 20, b.y, 6); for (const d of [-1, 1]) w.hazard({ x: b.x + d * 30 - 8, y: b.gy - 17, w: 16, h: 17, vx: d * 2.7, warn: 1, life: 130, k: 'wave', wave: true, snd: 'rocket' }); }
      return;
    }
    const fire = (i) => { const y = b.y - 18 - i * 34, d = p.x < b.x ? -1 : 1; w.shootFoe(b.x + d * 30, y, d > 0 ? 0 : Math.PI, 2.7, 'orb', { r: 4 }); b.eye = i; b.eyeT = 12; };
    if (b.eyeT) b.eyeT--;
    const hop = (s, time) => { if (s === 26) { b.air = true; b.vy = -0.34 * time / 2; b.vx = clamp((p.x - b.x) / time, -3.4, 3.4); w.sfx('jump2'); } if (s < 26) b.sq = 5; return s > 30; };
    cycle(w, b, [
      (s) => hop(s, 40),
      (s) => { if (s % 13 === 0) fire((b.i + s / 13) % 2 ? 0 : Math.min(1, b.n - 1)); return s > 26 + b.n * 13; },
      (s) => hop(s, 32),
      (s) => { if (s % 16 === 0) { w.shake(2); lob(w, b.x, b.y - b.n * 34, p.x + rand(-46, 46), 64, 0.13, { k: 'rock', r: 6, bomb: 20 }); w.sfx('throw'); } return s > 66; },
    ], 6 + b.n * 7);
  },
  parts: (b) => [{ x: b.x, y: b.y, w: 52, h: b.n * 34 }],
  after(w, b) { const n = Math.max(1, Math.ceil((b.hp / b.max) * 5)); if (n < b.n && b.hp > 0) { b.n = n; w.boom(b.x, b.y - n * 34 - 17, 1.8); w.freeze(6); w.text(b.x, b.y - n * 34 - 30, '-1 RECARGO', '#7df9ff'); b.h = n * 34; if (n === 3) w.drop(b.x, b.y - 100, 'heal'); } },
};

const firewall = {
  name: 'MURO DE PAGO', sub: 'Contenido exclusivo para suscriptores.', hp: 135, w: 90, h: 200,
  init(b, A) { b.x = A.x + 432; b.y = A.gy; b.guns = [30, 78, 150].map((o, n) => ({ n, hp: 16 * b.k, oy: o, a: Math.PI, flash: 0 })); b.open = 0; },
  upd(w, b) {
    const p = target(w, b), A = b.A, left = b.guns.filter((g) => g.hp > 0).length, low = b.hp < b.max * 0.5; b.phase = low ? 1 : 0;
    b.open = clamp(b.open + (b.want ? 0.05 : -0.05), 0, 1);
    for (const g of b.guns) {
      if (g.flash) g.flash--; if (g.hp <= 0) { if (++g.dead > 900) g.hp = 12 * b.k; continue; } g.dead = 0;
      const gx = b.x - 44, gy = b.gy - g.oy; g.a = aimAt(p, gx, gy);
      if ((b.t + g.n * 55) % Math.round(165 * w.diff.rate) === 0) w.shootFoe(gx - 14, gy, g.a, 2.4);
    }
    const beam = (dy, h, warn) => w.hazard({ x: A.x, y: b.gy - dy, w: 390, h, warn, life: 34, k: 'beam', dir: 'h', snd: 'laser' });
    cycle(w, b, [
      (s) => { b.want = true; if (s === 30 || (low && s === 78)) { b.high = !b.high; if (b.high) beam(34, 15, 48); else beam(13, 12, 48); } return s > 170; },
      (s) => { b.want = false; const n = low ? 6 : 5; if (s === 1) b.skip = 1 + (rand(n - 1) | 0); if (s === 10) for (let i = 0; i < n; i++) if (i !== b.skip) w.hazard({ x: A.x + 12 + i * (370 / n), y: b.gy - 92, w: 370 / n - 18, h: 92, warn: 62, life: 48, k: 'fire', snd: 'jet' }); return s > 130; },
      (s) => { b.want = true; if (s > 40 && s % (low ? 14 : 20) === 0 && s < 170) for (const o of low ? [-0.2, 0.2] : [0]) w.shootFoe(b.x - 34, b.gy - 112, aimAt(p, b.x - 34, b.gy - 112) + o, 2.7, 'fireball', { r: 5 }); return s > 190; },
    ], left ? 30 : 12);
  },
  parts: (b) => [...b.guns.filter((g) => g.hp > 0).map((g) => ({ x: b.x - 44, y: b.gy - g.oy + 12, w: 24, h: 24, ref: g })), b.open > 0.5 ? { x: b.x - 26, y: b.gy - 92, w: 34, h: 40 } : { x: b.x - 26, y: b.gy - 92, w: 34, h: 40, armor: true }, { x: b.x + 14, y: b.gy, w: 70, h: 210, armor: true }],
  hit(w, b, dmg, part) { if (part.ref) { part.ref.hp -= dmg; part.ref.flash ||= 8; b.hp = Math.max(1, b.hp - dmg * 0.25); if (part.ref.hp <= 0) w.boom(part.x, part.y - 12, 1.3); } else b.hp -= dmg; },
};

const worm = {
  name: 'TRAGATOKENS', sub: 'Si te toca, se come 10 de tus créditos.', steal: 10, hp: 130, w: 44, h: 44,
  init(b, A) { b.x = A.x + 380; b.y = A.gy + 90; b.trail = Array.from({ length: 90 }, () => [b.x, b.y]); b.under = true; b.vx = b.vy = 0; b.wait = 0; },
  upd(w, b) {
    const p = target(w, b), A = b.A, low = b.hp < b.max * 0.45; b.phase = low ? 1 : 0;
    b.trail.unshift([b.x, b.y]); b.trail.length = 90;
    const rumble = (x) => { if (w.t % 3 === 0) { w.puff(x + rand(-14, 14), b.gy, 2); w.shake(1.5); } };
    if (b.mode === 'arc') {
      b.vy += 0.105; b.x += b.vx; b.y += b.vy; const out = b.y > b.gy; if (b.up && !out) { b.up = false; w.shake(6); w.sfx('bossroar'); burst(w, b); } else if (!b.up && !b.in && out) { b.in = true; burst(w, b); w.shake(6); }
      if (!b.in && !out && b.s++ % (low ? 20 : 30) === 10) for (const o of [-0.3, 0.3]) w.shootFoe(b.x, b.y, aimAt(p, b.x, b.y) + o, 2.2, 'sand', { r: 4 });
      if (b.y > b.gy + 130) { b.mode = null; b.wait = low ? 14 : 34; }
      return;
    }
    if (b.mode === 'peek') {
      b.s++; const up = b.s < 40 ? b.s / 40 : b.s > 190 ? Math.max(0, 1 - (b.s - 190) / 30) : 1; b.x = b.px + Math.sin(b.s / 18) * 6 * up; b.y = b.gy + 60 - up * 125; b.dirv = p.x < b.x ? Math.PI : 0;
      if (b.s < 40) rumble(b.px); if (b.s > 50 && b.s < 185 && b.s % (low ? 15 : 22) === 0) lob(w, b.x, b.y, p.x + rand(-40, 40), 60, 0.13, { k: 'sand', r: 6 }); if (b.s === 1) w.sfx('crumble');
      if (b.s > 220) { b.mode = null; b.wait = 30; b.y = b.gy + 130; } return;
    }
    if (b.wait > 0) { b.wait--; return; }
    b.s++;
    if (b.s === 1) { b.kind = b.i++ % 3; if (b.kind === 2) { b.px = p.x < A.x + 240 ? A.x + 370 : A.x + 110; b.mode = 'peek'; b.s = 0; return; } const from = p.x < A.x + 240 ? 1 : -1; b.sx = clamp(p.x + from * rand(90, 170), A.x + 40, A.x + 440); b.ex = clamp(p.x - from * 60, A.x + 30, A.x + 450); }
    rumble(b.sx);
    if (b.s > (low ? 40 : 56)) { b.x = b.sx; b.y = b.gy + 60; b.vy = -6.7; b.vx = (b.ex - b.sx) / 112; b.mode = 'arc'; b.up = true; b.in = false; b.s = 0; for (const t of b.trail) { t[0] = b.x; t[1] = b.y + 60; } }
  },
  parts(b) { const o = b.y < b.gy + 10 ? [{ x: b.x, y: b.y + 20, w: 42, h: 40 }] : []; for (let i = 9; i < 60; i += 9) { const [x, y] = b.trail[i]; if (y < b.gy) o.push({ x, y: y + 14, w: 28, h: 28, mul: 0.5 }); } return o; },
};
const burst = (w, b) => { for (let i = 0; i < 14; i++) w.fx('debris', b.x + rand(-16, 16), b.gy - 4, { vx: rand(-2.6, 2.6), vy: rand(-5, -2), g: 0.2, life: 50, a: rand(6), col: '#d9a35c' }); w.puff(b.x, b.gy, 10); };

function steal(w, p, n) {
  const lost = Math.min(n, p.coins); if (!lost) return;
  p.coins -= lost; w.text(p.x, p.y - 54, `-${lost} CRÉDITOS`, '#ff8fa0'); w.sfx('fail');
}

const DEFS = [hydra, copter, totem, firewall, worm, ...LATE_BOSSES, FINAL_BOSS];
export const BOSS_NAMES = DEFS.map((d) => d.name);

export function makeBoss(w, i, A) {
  const def = DEFS[i], k = w.diff.foe * (w.players.filter((p) => p.lives > 0).length > 1 ? 1.5 : 1), max = def.hp * k;
  const b = { id: i, def, name: def.name, sub: def.sub, k, hp: max, max, w: def.w, h: def.h, A, gy: A.gy, x: 0, y: A.gy, t: 0, i: 0, s: 0, wait: 30, flash: 0, captive: MASCOTS[i].id, phase: 0, active: false, dead: false };
  def.init(b, A, w);
  b.targets = () => (b.dead || !b.active ? [] : (def.parts ? def.parts(b) : [{ x: b.x, y: b.y, w: b.w, h: b.h }]).map((p, n) => {
    // Pierce sets need a stable identity per part.
    const key = p.ref || n; b.keys ??= new Map(); let o = b.keys.get(key); if (!o) b.keys.set(key, (o = { bossPart: b, get cx() { return this.x; }, get cy() { return this.y - this.h / 2; } })); o.armor = o.safe = false; o.mul = 1; return Object.assign(o, p);
  }));
  b.hit = (world, dmg, s, part) => {
    if (b.dead || !b.active) return;
    dmg *= part.mul ?? 1; b.flash ||= 8; if (s?.k !== 'flame') world.sfx('hit'); if (s?.own) s.own.score += Math.ceil(dmg * 5);
    if (def.hit) def.hit(world, b, dmg, part); else b.hp -= dmg;
    def.after?.(world, b);
    if (b.hp <= 0) { b.hp = 0; b.dead = true; world.freeze(14); if (s?.own) s.own.score += 5000 + i * 1000; world.text(b.x, b.y - b.h - 8, String(5000 + i * 1000), '#ffe98a'); }
  };
  b.step = (world) => {
    if (b.flash) b.flash--; if (b.dead) return; b.t++;
    if (!b.active) { def.idle?.(world, b); return; }
    def.upd(world, b);
    for (const z of b.targets()) if (!z.safe) for (const p of world.players) if (p.touches(z.x - z.w / 2 + 4, z.y - z.h + 4, z.w - 8, z.h - 6)) { if (p.hurt(world, 1, z.x) && def.steal) steal(world, p, def.steal); }
  };
  return b;
}
