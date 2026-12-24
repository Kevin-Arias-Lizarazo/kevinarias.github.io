// NEON FANG - regular enemies: eleven behaviours (ground, flying, ranged, vehicles)
import { sign, clamp, cx, cy } from './constants.js';
import { moveBody } from './world.js';
import { dummyAI } from './tutorial.js';

// human: uses the articulated rig and can be finished with a fatality
export const ENEMIES = {
  grunt: { name: 'RECLUTA HUECO', type: 'ground', hp: 26, w: 14, h: 30, score: 100, human: true, ai: grunt },
  ninja: { name: 'SOMBRA', type: 'ground', hp: 28, w: 14, h: 30, score: 200, human: true, ai: ninja },
  brute: { name: 'MOLE', type: 'ground', hp: 74, w: 20, h: 36, score: 350, human: true, heavy: true, ai: brute },
  thrower: { name: 'LANZACUCHILLOS', type: 'ranged', hp: 24, w: 14, h: 30, score: 150, human: true, ai: thrower },
  shield: { name: 'GUARDIAN', type: 'ground', hp: 40, w: 16, h: 30, score: 250, human: true, ai: shield },
  lobber: { name: 'BARRILERO', type: 'ranged', hp: 30, w: 16, h: 28, score: 200, human: true, ai: lobber },
  hopper: { name: 'SALTABYTE', type: 'ground', hp: 20, w: 18, h: 16, score: 120, ai: hopper },
  drone: { name: 'DRON BUITRE', type: 'flying', hp: 16, w: 18, h: 12, score: 150, fly: true, ai: drone },
  wasp: { name: 'AVISPA TRIPLE', type: 'flying', hp: 22, w: 18, h: 16, score: 200, fly: true, ai: wasp },
  turret: { name: 'TORRETA', type: 'ranged', hp: 34, w: 18, h: 16, score: 180, fixed: true, ai: turret },
  buggy: { name: 'BUGGY CARRONERO', type: 'vehicle', hp: 44, w: 38, h: 22, score: 300, heavy: true, ai: buggy },
  dummy: { name: 'MUÑECO', type: 'training', hp: 9999, w: 14, h: 30, score: 0, human: true, ai: dummyAI },
  mutant: { name: 'ESPECIMEN', type: 'ground', hp: 42, w: 18, h: 28, score: 280, human: true, ai: mutant },
};

let uid = 0;
export function makeEnemy(kind, x, y, scale = 1, o = {}) {
  const d = ENEMIES[kind];
  const hp = Math.round(d.hp * scale);
  return {
    id: ++uid, kind, def: d, x: x - d.w / 2, y: y - d.h, w: d.w, h: d.h, vx: 0, vy: 0, face: -1, hp, maxHp: hp, bounded: false,
    s: 'idle', t: 0, clock: (uid * 37) % 100, stun: 0, dizzy: 0, flash: 0, guard: 30, ward: 0, home: { x: x - d.w / 2, y: y - d.h }, dead: false, ...o,
  };
}

const go = (e, s) => { e.s = s; e.t = 0; };

export function updateEnemy(e, g) {
  e.t++; e.clock++;
  if (e.flash > 0) e.flash--;
  const d = e.def;
  if (e.dizzy > 0) {
    e.dizzy--; e.vx *= 0.8;
    if (!d.fly) moveBody(e, g.world);
    if (e.dizzy === 0) go(e, 'idle');
    return;
  }
  if (e.stun > 0) {
    e.stun--; e.vx *= e.onGround ? 0.85 : 0.98;
    if (d.fly) { e.x += e.vx; e.y += e.vy; e.vy *= 0.9; } else if (!d.fixed) moveBody(e, g.world);
    if (e.stun === 0) go(e, 'idle');
    return;
  }
  const hero = g.nearestHero(e);
  if (!hero) { if (!d.fly && !d.fixed) moveBody(e, g.world); return; }
  const dx = cx(hero) - cx(e), adx = Math.abs(dx), dy = cy(hero) - cy(e);
  d.ai(e, g, hero, dx, adx, dy);
  if (!d.fly && !d.fixed) moveBody(e, g.world);
}

// do not walk off ledges or into spikes
function ledge(e, g, dir) {
  const x = dir > 0 ? e.x + e.w + 4 : e.x - 4;
  const f = g.world.floorBelow(x, e.y + e.h - 6);
  return f === null || f > e.y + e.h + 40 || !!g.world.hazardTile({ x: x - 8, y: e.y, w: 16, h: e.h + 12 });
}
function walk(e, g, v) {
  const dir = sign(v);
  if (e.onGround && ledge(e, g, dir)) { e.vx = 0; return false; }
  e.vx = v;
  if (e.wall && e.onGround) e.vy = -6;
  return true;
}
const hitbox = (e, r, h = 22) => ({ x: e.face > 0 ? e.x + e.w - 4 : e.x - r + 4, y: e.y + 4, w: r, h });

// at most two foes attack in melee at once, the rest wait their turn
const ATTACKS = new Set(['swing', 'bash', 'slash', 'smash', 'stab', 'crouch', 'leap']);
const turn = (e, g) => g.foes.filter((f) => f !== e && !f.dead && ATTACKS.has(f.s) && !f.stun).length < 2;

function grunt(e, g, hero, dx, adx, dy) {
  if (e.s === 'swing') { // telegraphed bash
    e.vx *= 0.8;
    if (e.t === 20) { e.vx = e.face * 2.6; g.sfx('swing'); }
    if (e.t >= 20 && e.t < 27) g.enemyMelee(e, hitbox(e, 20), 12);
    if (e.t > 46) go(e, 'idle');
    return;
  }
  e.face = sign(dx) || e.face;
  if (adx < 30 && Math.abs(dy) < 26 && e.clock % 70 > 24 && turn(e, g)) { go(e, 'swing'); return; }
  if (adx > 24) walk(e, g, e.face * 1.35); else e.vx *= 0.7;
}

// keeps its distance, then crosses the screen in one cut and rolls away
function ninja(e, g, hero, dx, adx, dy) {
  if (e.s === 'slash') {
    if (e.t < 20) e.vx = -e.face * 0.5;
    else if (e.t < 34) { if (e.t === 20) g.sfx('dash'); e.vx = ledge(e, g, e.face) ? 0 : e.face * 6; g.enemyMelee(e, hitbox(e, 24), 13); } else e.vx *= 0.75;
    if (e.t > 58) go(e, 'idle');
    return;
  }
  if (e.s === 'back') { if (e.onGround && e.t > 4) go(e, 'idle'); return; }
  e.face = sign(dx) || e.face;
  if (adx < 34 && e.onGround && e.clock % 50 === 0 && !ledge(e, g, -e.face)) { go(e, 'back'); e.vx = -e.face * 3.2; e.vy = -4; return; }
  if (adx < 110 && Math.abs(dy) < 30 && e.t > 46 && turn(e, g)) { go(e, 'slash'); return; }
  if (adx > 74) walk(e, g, e.face * 2.1); else e.vx *= 0.8;
}

// slow hammer: cannot be flinched by light hits
function brute(e, g, hero, dx, adx, dy) {
  if (e.s === 'smash') {
    e.vx *= 0.8;
    if (e.t === 32) { g.enemyMelee(e, hitbox(e, 34, 34), 20, true); g.shake(7); g.sfx('boom'); g.dust(cx(e) + e.face * 24, e.y + e.h, 10); g.shot({ x: cx(e) + e.face * 26, y: e.y + e.h - 9, vx: e.face * 2.8, vy: 0, kind: 'equake', dmg: 12, r: 9, life: 30 }); }
    if (e.t > 78) go(e, 'idle');
    return;
  }
  e.face = sign(dx) || e.face;
  if (adx < 46 && Math.abs(dy) < 34 && e.t > 34 && turn(e, g)) { go(e, 'smash'); return; }
  if (adx > 34) walk(e, g, e.face * 0.75); else e.vx *= 0.7;
}

// throws knives from afar, stabs up close
function thrower(e, g, hero, dx, adx, dy) {
  if (e.s === 'aim') {
    e.vx *= 0.7;
    if (e.t === 26) { const a = clamp(Math.atan2(dy, adx), -0.6, 0.6); g.shot({ x: cx(e) + e.face * 12, y: e.y + 10, vx: Math.cos(a) * 3.3 * e.face, vy: Math.sin(a) * 3.3, kind: 'dagger', dmg: 9, r: 3, life: 110 }); g.sfx('swing'); }
    if (e.t > 62) go(e, 'idle');
    return;
  }
  if (e.s === 'stab') { if (e.t === 16) { e.vx = e.face * 3; g.sfx('swing'); } else e.vx *= 0.85; if (e.t >= 16 && e.t < 22) g.enemyMelee(e, hitbox(e, 16), 10); if (e.t > 44) go(e, 'idle'); return; }
  e.face = sign(dx) || e.face;
  if (adx < 32 && Math.abs(dy) < 26 && e.t > 14) { go(e, 'stab'); return; }
  if (adx < 200 && adx > 50 && e.t > 50) { go(e, 'aim'); return; }
  if (adx > 130) walk(e, g, e.face * 1.2); else e.vx *= 0.7;
}

// frontal guard: flank it (teleport), break it with heavy hits, or strike while it attacks
function shield(e, g, hero, dx, adx, dy) {
  if (e.s === 'bash') {
    e.vx *= 0.9;
    if (e.t === 22) { e.vx = e.face * 4; g.sfx('swing2'); }
    if (e.t >= 22 && e.t < 32) g.enemyMelee(e, hitbox(e, 18, 26), 16, true);
    if (e.t > 64) go(e, 'idle');
    return;
  }
  if (e.t % 26 === 0) e.face = sign(dx) || e.face; // slow to turn around
  if (adx < 42 && Math.abs(dy) < 28 && e.t > 40 && sign(dx) === e.face) { go(e, 'bash'); return; }
  if (adx > 28) walk(e, g, (sign(dx) || 1) * 0.7); else e.vx *= 0.6;
}
export const shieldUp = (e) => e.kind === 'shield' && e.guard > 0 && !(e.s === 'bash' && e.t > 14) && !e.stun && !e.dizzy;

function lobber(e, g, hero, dx, adx) {
  e.face = sign(dx) || e.face; e.vx *= 0.8;
  if (e.s === 'load') {
    if (e.t === 24) {
      const T = 52, vy = -5.2;
      g.shot({ x: cx(e), y: e.y - 2, vx: clamp(dx / T, -4, 4), vy, grav: 0.2, kind: 'keg', dmg: 14, r: 5, life: 160, blast: 26 });
      g.sfx('shoot2');
    }
    if (e.t > 50) go(e, 'idle');
  } else if (adx < 230 && e.t > 58) go(e, 'load');
}

function hopper(e, g, hero, dx, adx) {
  if (e.onGround) {
    e.vx = 0; e.face = sign(dx) || e.face;
    if (e.t > 44 && adx < 200) {
      const f = g.world.floorBelow(cx(e) + e.face * 56, e.y - 30);
      e.vy = -6; e.vx = f === null ? 0 : e.face * clamp(adx / 32, 0.8, 2.4); e.t = 0; e.air = e.vx;
      g.sfx('hop');
    }
  } else { e.vx = e.air ?? 0; g.enemyMelee(e, e, 10); }
}

function drone(e, g, hero, dx, adx) {
  if (e.s === 'dive') { // swoops through the hero height and climbs back
    e.x += e.vx; e.y += e.vy; e.vy -= 0.09;
    g.enemyMelee(e, e, 11);
    if ((e.vy < 0 && e.y < hero.y - 36) || e.t > 110) { e.home.x = e.x; go(e, 'idle'); }
    return;
  }
  e.face = sign(dx) || e.face;
  e.x += clamp(dx, -1, 1) * (adx > 60 ? 0.9 : 0.2);
  e.y += (Math.max(e.home.y, hero.y - 44) + Math.sin(e.clock * 0.07) * 8 - e.y) * 0.08;
  if (e.t > 80 && adx < 110) {
    if (e.clock % 3 === 0) { g.shot({ x: cx(e), y: e.y + e.h, vx: 0, vy: 1, grav: 0.13, kind: 'bomb', dmg: 12, r: 4, life: 120, blast: 24 }); go(e, 'idle'); g.sfx('eshoot'); }
    else { go(e, 'dive'); e.vx = clamp(dx / 30, -2.6, 2.6); e.vy = clamp(Math.sqrt(2 * 0.09 * Math.max(10, hero.y + 8 - e.y)), 1, 5); g.sfx('dash'); }
  }
}

function wasp(e, g, hero, dx, adx, dy) {
  e.face = sign(dx) || e.face;
  const tx = cx(hero) - e.face * 96;
  e.x += clamp((tx - cx(e)) * 0.03, -1.3, 1.3);
  e.y += (clamp(hero.y - 34, 24, 170) + Math.sin(e.clock * 0.09) * 14 - e.y) * 0.03;
  if (e.t > 105) {
    const a = Math.atan2(dy, dx);
    for (const s of [-0.28, 0, 0.28]) g.shot({ x: cx(e), y: cy(e) + 4, vx: Math.cos(a + s) * 2.3, vy: Math.sin(a + s) * 2.3, kind: 'sting', dmg: 8, r: 3, life: 140 });
    g.sfx('eshoot'); e.t = 0;
  }
}

function turret(e, g, hero, dx, adx, dy) {
  e.face = sign(dx) || e.face;
  e.angle = Math.atan2(dy, dx);
  if (adx > 220) { e.t = Math.min(e.t, 40); return; }
  if (e.t === 80 || e.t === 90 || e.t === 100) {
    g.shot({ x: cx(e) + Math.cos(e.angle) * 12, y: cy(e) + Math.sin(e.angle) * 12, vx: Math.cos(e.angle) * 2.7, vy: Math.sin(e.angle) * 2.7, kind: 'bullet', dmg: 8, r: 3, life: 140 });
    g.sfx('eshoot');
  }
  if (e.t > 140) e.t = 0;
}

function buggy(e, g, hero, dx, adx) {
  if (e.s === 'charge') {
    e.vx = clamp(e.vx + e.face * 0.14, -4, 4);
    if (e.t % 5 === 0) g.dust(e.face > 0 ? e.x : e.x + e.w, e.y + e.h, 2);
    g.enemyMelee(e, { x: e.x + 2, y: e.y + 4, w: e.w - 4, h: e.h - 4 }, 16, true);
    if (e.wall || ledge(e, g, e.face) || (sign(dx) === -e.face && adx > 130)) { e.vx = 0; go(e, 'idle'); }
    return;
  }
  e.vx *= 0.85; e.face = sign(dx) || e.face;
  if (e.t === 1 && adx < 260) g.sfx('rev');
  if (e.t > 48 && adx < 260 && Math.abs(hero.y - e.y) < 80) go(e, 'charge');
}

function mutant(e, g, hero, dx, adx, dy) {
  if (e.clock % 30 === 0 && e.hp < e.maxHp) { e.hp = Math.min(e.maxHp, e.hp + 1); g.fx({ k: 'heal', x: cx(e), y: e.y, color: '#8dff4a', life: 24 }); }
  if (e.s === 'crouch') { e.vx = 0; if (e.t > 18) { go(e, 'leap'); e.vy = -4.6; e.vx = e.face * 3.3; e.air = e.vx; g.sfx('roar'); } return; }
  if (e.s === 'leap') { if (!e.onGround || e.t < 4) { e.vx = e.air; g.enemyMelee(e, e, 14); } else { e.vx = 0; if (e.t > 40) go(e, 'idle'); } return; }
  e.face = sign(dx) || e.face;
  if (adx < 30 && Math.abs(dy) < 24) { if (e.t % 40 === 20) { g.sfx('swing'); e.claw = 10; } }
  if (e.claw > 0) { e.claw--; e.vx = 0; if (e.claw < 6) g.enemyMelee(e, hitbox(e, 18), 11); return; }
  if (e.t > 50 && adx > 40 && adx < 110) {
    const f = g.world.floorBelow(cx(e) + e.face * 74, e.y - 20);
    if (f !== null) { go(e, 'crouch'); return; }
  }
  if (adx > 22) walk(e, g, e.face * 1.5); else e.vx = 0;
}
