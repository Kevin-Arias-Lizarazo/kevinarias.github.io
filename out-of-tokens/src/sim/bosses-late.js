import { clamp, rand, TAU } from '../core/util.js';
import { target, aimAt, lob, cycle } from './boss-util.js';

const yeti = {
  name: 'CUENTA CONGELADA', sub: 'Fondos retenidos hasta nuevo aviso.', hp: 150, w: 64, h: 70,
  init(b, A) { b.x = A.x + 390; b.dir = -1; b.pose = 'idle'; },
  upd(w, b) {
    const p = target(w, b), A = b.A, low = b.hp < b.max / 2; b.phase = low ? 1 : 0;
    if (b.sq > 0) b.sq--;
    const icicles = (n) => { w.sfx('crumble'); for (let i = 0; i < n; i++) { const x = i ? rand(A.x + 24, A.x + 456) : p.x; w.bullets.push({ x, y: w.cam.y - 10 - i * 26, vx: 0, vy: 0.4, g: 0.09, r: 5, k: 'icicle', life: 240 }); } };
    cycle(w, b, [
      (s) => { // Leap onto the hero; landing shakes icicles loose
        if (s === 1) { b.pose = 'ready'; b.dir = p.x < b.x ? -1 : 1; }
        if (s === 26) { b.pose = 'jump'; b.vy = -7; b.vx = clamp((p.x - b.x) / 44, -4.4, 4.4); w.sfx('jump2'); }
        if (s > 26 && b.pose === 'jump') { b.vy += 0.32; b.x = clamp(b.x + b.vx, A.x + 36, A.x + 444); b.y += b.vy; if (b.y >= b.gy) { b.y = b.gy; b.pose = 'idle'; b.sq = 12; w.shake(9); w.sfx('slam'); w.puff(b.x, b.y, 10); icicles(low ? 5 : 3); b.landed = s; } }
        return b.pose === 'idle' && s > (b.landed || 0) + 34;
      },
      (s) => { // Belly slide across the ice: jump over it
        if (s === 1) { b.pose = 'ready'; b.dir = p.x < b.x ? -1 : 1; b.vx = 0; w.sfx('charge'); }
        if (s < 40) { b.x -= b.dir * 0.4; return false; }
        b.pose = 'slide'; b.vx = clamp(b.vx + b.dir * 0.22, -5, 5); b.x += b.vx; if (w.t % 3 === 0) w.puff(b.x - b.dir * 26, b.y, 2);
        if (b.x < A.x + 38 || b.x > A.x + 442) { b.x = clamp(b.x, A.x + 38, A.x + 442); w.shake(7); w.sfx('slam'); b.dir *= -1; b.vx = 0; b.n = (b.n || 0) + 1; if (!low || b.n % 2 === 0) { b.pose = 'idle'; icicles(2); return true; } }
        return false;
      },
      (s) => { // Boulders
        b.dir = p.x < b.x ? -1 : 1; b.pose = s % 30 < 16 ? 'ready' : 'throw';
        if (s % 30 === 16) { w.sfx('throw'); lob(w, b.x + b.dir * 20, b.y - 62, p.x + (p.vx || 0) * 30, 58, 0.15, { k: 'snowball', r: 8, bomb: 24, hp: 4 }); }
        if (s > (low ? 118 : 88)) { b.pose = 'idle'; return true; } return false;
      },
      (s) => { // Freezing breath: get behind or up on a platform
        b.dir = s < 30 ? (p.x < b.x ? -1 : 1) : b.dir; b.pose = 'breath'; if (s === 30) w.sfx('wind');
        if (s > 34 && s % 4 === 0 && s < 110) w.bullets.push({ x: b.x + b.dir * 28, y: b.y - 44, vx: b.dir * rand(2.4, 3.4), vy: rand(-0.2, 0.9), g: 0.01, r: 4, k: 'frost', life: 60 });
        if (s > 120) { b.pose = 'idle'; return true; } return false;
      },
    ], low ? 12 : 30);
  },
  parts: (b) => [b.pose === 'slide' ? { x: b.x, y: b.y, w: 70, h: 34 } : { x: b.x, y: b.y, w: 54, h: 66 }],
};

const pipeline = {
  name: 'LA FACTURADORA', sub: 'Imprime más rápido de lo que pagás.', hp: 155, w: 120, h: 70,
  init(b, A) { b.x = A.x + 240; b.y = A.gy - 120; b.arms = [-1, 1].map((d) => ({ d, x: b.x + d * 150, k: 0, st: 0 })); },
  idle(w, b) { w.convDir = 1; },
  upd(w, b) {
    const p = target(w, b), A = b.A, low = b.hp < b.max / 2; b.phase = low ? 1 : 0;
    b.x += (A.x + 240 + Math.sin(b.t / 90) * 120 - b.x) * 0.03; b.y = b.gy - 112 + Math.sin(b.t / 40) * 6;
    // The arena floor is itself a belt that changes direction
    const dir = Math.sin(b.t / 170) > 0 ? 1 : -1; if (dir !== b.belt) { b.belt = dir; w.sfx('move'); }
    w.belt = dir * (low ? 0.9 : 0.6); for (const q of w.players) if (q.alive && q.ground && q.y >= b.gy - 1) q.x = clamp(q.x + w.belt, A.x + 8, A.x + 472);
    for (const a of b.arms) {
      if (!a.st) { a.x += (p.x + a.d * 52 - a.x) * 0.03; a.k *= 0.9; continue; }
      a.st++; if (a.st < 34) { a.x += (a.tx - a.x) * 0.2; a.shake = true; } else if (a.st < 44) { a.shake = false; a.k = (a.st - 34) / 10; } else if (a.st === 44) { a.k = 1; w.shake(7); w.sfx('slam'); w.puff(a.x, b.gy, 8); for (const d of [-1, 1]) w.shootFoe(a.x + d * 16, b.gy - 8, d > 0 ? 0 : Math.PI, 2.4, 'spark'); } else if (a.st > 76) { a.k *= 0.9; if (a.st > 100) a.st = 0; }
      if (a.st > 36 && a.st < 76) for (const q of w.players) if (q.touches(a.x - 17, b.gy - 190 * a.k - 4, 34, 190 * a.k)) q.hurt(w, 1, a.x);
    }
    const slam = (a) => { a.st = 1; a.tx = clamp(p.x + (p.vx || 0) * 20, A.x + 24, A.x + 456); };
    cycle(w, b, [
      (s) => { if (s === 1) slam(b.arms[0]); if (s === (low ? 26 : 50)) slam(b.arms[1]); return s > (low ? 100 : 140); },
      (s) => { if (s % (low ? 20 : 28) === 10 && s < 130) { w.sfx('drop'); w.bullets.push({ x: b.x + rand(-40, 40), y: b.y + 8, vx: rand(-1.2, 1.2), vy: 0, g: 0.1, r: 7, k: 'invoice', bomb: 24, hp: 2, life: 200 }); } return s > 140; },
      (s) => { if (s > 20 && s % (low ? 9 : 13) === 0 && s < 130) { const a = Math.PI / 2 + Math.sin(s / 20) * 1.1; w.shootFoe(b.x + Math.cos(a) * 20, b.y + 6 + Math.sin(a) * 12, a, 2.4, 'fireball', { r: 4 }); } return s > 140; },
    ], low ? 10 : 26);
  },
  parts: (b) => [{ x: b.x, y: b.y + 10, w: 60, h: 50 }, ...b.arms.filter((a) => a.k > 0.5).map((a) => ({ x: a.x, y: b.gy, w: 34, h: 40, mul: 0.6, safe: true }))],
};

const regex = {
  name: 'LA DEUDA', sub: 'Se divide en cuotas. Nunca desaparece.', hp: 170, w: 80, h: 70,
  init(b, A) { b.x = A.x + 380; b.blobs = [{ x: b.x, y: A.gy, r: 38, hp: b.max * 0.4, tier: 0, vx: 0, vy: 0, dir: -1, st: 0, flash: 0, id: 1 }]; b.nid = 2; },
  upd(w, b) {
    const A = b.A;
    for (const o of b.blobs) {
      if (o.flash) o.flash--; o.vy += 0.26; o.x += o.vx; o.y += o.vy; if (o.x < A.x + o.r || o.x > A.x + 480 - o.r) { o.x = clamp(o.x, A.x + o.r, A.x + 480 - o.r); o.vx *= -1; }
      const p = w.nearest(o.x, o.y) || target(w, b); o.dir = p.x < o.x ? -1 : 1; if (o.sq > 0) o.sq--;
      if (o.y < b.gy) continue;
      if (o.vy > 3) { o.sq = 12; w.sfx('splash'); if (o.tier < 2) w.shake(5 - o.tier * 2); for (let i = 0; i < 6 - o.tier * 2; i++) w.fx('ember', o.x + rand(-o.r, o.r), b.gy - 4, { vx: rand(-1.4, 1.4), vy: rand(-2.6, -1), g: 0.12, life: 26, col: '#9dff6b' }); if (o.tier === 0) for (const d of [-1, 1]) w.hazard({ x: o.x + d * 30 - 8, y: b.gy - 15, w: 16, h: 15, vx: d * 2.4, warn: 1, life: 90, k: 'acidwave', wave: true, snd: 'splash' }); }
      o.y = b.gy; o.vy = 0; o.vx = 0; o.st++;
      const wait = Math.round([52, 44, 34][o.tier] * w.diff.rate);
      if (o.st === wait - 18 && o.id % 2 !== (o.n || 0) % 2 && o.tier < 2) { const n = o.tier ? 3 : 5; for (let i = 0; i < n; i++) lob(w, o.x, o.y - o.r * 1.4, p.x + (i - (n - 1) / 2) * 46, 62, 0.13, { k: 'acid', r: 5 }); w.sfx('throw'); }
      if (o.st > wait) { o.st = 0; o.n = (o.n || 0) + 1; o.vy = -rand(5.2, 7); o.vx = o.dir * rand(1.4, 2.6); w.sfx('jump2'); }
    }
    b.phase = Math.max(...b.blobs.map((o) => o.tier), 0); const big = b.blobs[0]; if (big) { b.x = big.x; b.y = big.y; }
  },
  parts: (b) => b.blobs.map((o) => ({ x: o.x, y: o.y, w: o.r * 1.9, h: o.r * 1.7, ref: o })),
  hit(w, b, dmg, part) {
    const o = part.ref; o.hp -= dmg; o.flash ||= 8;
    if (o.hp <= 0) {
      w.boom(o.x, o.y - o.r, 1 + o.r / 26); w.freeze(4); b.blobs = b.blobs.filter((q) => q !== o);
      if (o.tier < 2) { for (const d of [-1, 1]) b.blobs.push({ x: o.x + d * 12, y: o.y - 10, r: o.tier ? 15 : 25, hp: b.max * (o.tier ? 0.0625 : 0.175), tier: o.tier + 1, vx: d * 2.4, vy: -5, dir: d, st: rand(20) | 0, flash: 0, id: b.nid++ }); if (!o.tier) w.drop(o.x, o.y - 30, 'heal'); }
    }
    // Remaining pool = what is alive plus what each blob will still split into
    const pool = (q) => Math.max(0, q.hp) + (q.tier === 0 ? b.max * 0.6 : q.tier === 1 ? b.max * 0.125 : 0); b.hp = b.blobs.reduce((s, q) => s + pool(q), 0);
  },
};

const kernel = {
  name: 'EL OJO DEL CONSUMO', sub: 'Mide cada disparo. Si te pasás, te lo cobra.', hp: 175, w: 60, h: 60,
  init(b, A) { b.x = A.x + 360; b.y = A.gy - 100; b.gx = b.x; b.gyy = b.y; b.ang = 0; b.shields = 4; b.eye = 0; },
  upd(w, b) {
    const p = target(w, b), A = b.A, low = b.hp < b.max * 0.5; b.phase = low ? 1 : 0; b.ang += low ? 0.034 : 0.022; b.eye = aimAt(p, b.x, b.y - 30);
    b.shields = low ? 3 : 4; b.x += (b.gx - b.x) * 0.045; b.y += (b.gyy + Math.sin(b.t / 26) * 8 - b.y) * 0.045; const cy = b.y - 30;
    if (b.blink) b.blink--;
    // The usage meter fills with every shot and drains slowly; when full it bills everybody
    const shots = w.fired - (b.seen ?? w.fired); b.seen = w.fired; if (b.bill) b.bill--; else b.meter = clamp((b.meter || 0) + shots / 34 - 0.0012, 0, 1);
    if (b.meter >= 1 && !b.bill) { b.bill = 70; w.text(b.x, cy - 44, '¡CONSUMO EXCEDIDO!', '#ff8fa0'); w.sfx('charge'); }
    if (b.bill === 30) { b.meter = 0; w.shake(4); for (let i = 0; i < 16; i++) w.shootFoe(b.x, cy, (i / 16) * TAU, 1.7, 'gold', { r: 5 }); }
    cycle(w, b, [
      (s) => { if (s > 16 && s % (low ? 5 : 7) === 0 && s < 150) { const a = s * 0.13; for (let i = 0; i < 3; i++) w.shootFoe(b.x, cy, a + (i * TAU) / 3, 1.7, 'plasma', { r: 4 }); } return s > 170; },
      (s) => { if (s === 1) { b.blink = 24; w.sfx('dash'); } if (s === 12) { b.x = b.gx = clamp(p.x + (p.x < A.x + 240 ? 1 : -1) * rand(120, 190), A.x + 50, A.x + 430); b.gyy = b.gy - rand(50, 130); b.y = b.gyy; w.fx('ring', b.x, b.y - 30, { col: '#ff6bd6', life: 20, r: 50 }); } return s > 34; },
      (s) => { if (s === 1) { b.beams = [p.x, p.x - 90, p.x + 90].map((x) => clamp(x, A.x + 14, A.x + 466)); for (const x of b.beams) w.hazard({ x: x - 9, y: w.cam.y, w: 18, h: b.gy - w.cam.y, warn: 56, life: 32, k: 'beam', dir: 'v', snd: 'laser' }); } if (low && s === 50) w.hazard({ x: A.x, y: b.gy - 40, w: 480, h: 14, warn: 54, life: 28, k: 'beam', dir: 'h', snd: 'laser' }); return s > (low ? 150 : 110); },
      (s) => { if (s % 40 === 10 && s < 130) { const n = low ? 14 : 10; for (let i = 0; i < n; i++) w.shootFoe(b.x, cy, (i / n) * TAU + s, 1.9, 'plasma', { r: 4 }); } if (s === 1) { b.gx = A.x + rand(90, 390); b.gyy = b.gy - rand(60, 140); } return s > 140; },
      (s) => { if (s % 30 === 5 && s < 100) w.bullets.push({ x: b.x, y: cy, vx: Math.cos(b.eye) * 1.6, vy: Math.sin(b.eye) * 1.6, home: 0.06, homeUntil: 160, life: 280, r: 6, k: 'panic', hp: 2 }); return s > 110; },
    ], low ? 8 : 24);
  },
  parts(b) {
    if (b.blink) return [];
    const o = [{ x: b.x, y: b.y - 6, w: 44, h: 46 }];
    for (let i = 0; i < b.shields; i++) { const a = b.ang + (i * TAU) / b.shields; o.push({ x: b.x + Math.cos(a) * 52, y: b.y - 30 + Math.sin(a) * 52 + 10, w: 22, h: 22, armor: true }); }
    return o;
  },
};

export const LATE_BOSSES = [yeti, pipeline, regex, kernel];
