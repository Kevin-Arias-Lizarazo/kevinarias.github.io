// NEON FANG - ten rival fighters, the size of the heroes. All share a fighting brain (approach,
// combo, guard, back-step, jump-in) and each adds its own special abilities.
import { sign, clamp, cx, cy } from './constants.js';
import { moveBody } from './world.js';

const act = (b, anim, at = b.t) => { b.anim = anim; b.at = at; };
const swing = (b, g, r, dmg, heavy = false, h = 26) => g.enemyMelee(b, { x: b.face > 0 ? cx(b) - 2 : cx(b) - r + 2, y: b.y + 3, w: r, h }, dmg, heavy);
const aim = (b) => { b.face = sign(cx(b.hero()) - cx(b)) || b.face; };
const inArena = (g, b, x) => clamp(x, g.arena.x0 + 4, g.arena.x1 - b.w - 4);
const leapTo = (b, vy, T) => { b.vy = vy; b.air = clamp((cx(b.hero()) - cx(b)) / T, -5, 5); };
// appears behind the hero, facing them
function behind(b, g, d = 30) { const h = b.hero(), s = -(h.face || 1); g.fx({ k: 'blink', x: cx(b), y: cy(b), x2: cx(h) + s * d, color: b.def.color, life: 14 }); b.x = inArena(g, b, cx(h) + s * d - b.w / 2); b.y = Math.min(h.y + h.h, g.arena.floor) - b.h; aim(b); g.sfx('blink'); }

// ------------------------------------------------------------------ shared fighting moves
const FIGHT = {
  approach(b, g) {
    const h = b.hero(), dx = cx(h) - cx(b); aim(b); act(b, 'run', b.clock); b.vx = b.face * b.def.speed;
    if (h.y + h.h < b.y - 8 && Math.abs(dx) < 70 && b.onGround) { b.go('jumpin'); return; }
    if (Math.abs(dx) < b.def.reach - 6) b.go('combo'); else if (b.t > 70) b.go(b.pick(g));
  },
  combo(b, g) { // three readable swings, the last one knocks down
    const p = b.t - 6, i = Math.floor(p / 19), q = p - i * 19;
    if (p < 0) { act(b, 'idle'); return; }
    if (i > 2) { act(b, 'idle'); b.vx *= 0.8; if (b.t > 92) b.next(); return; }
    if (q === 0) aim(b);
    act(b, ['p1', 'p2', b.def.finish ?? 'p3'][i], Math.max(0, q - 7) * 1.2);
    if (q === 8) { g.sfx(i > 1 ? 'swing2' : 'swing'); b.vx = b.face * 2.6; } else b.vx *= 0.84;
    if (q >= 9 && q < 14) swing(b, g, b.def.reach, i > 1 ? b.def.dmg * 1.5 : b.def.dmg, i > 1);
  },
  guard(b) { act(b, 'block'); aim(b); b.vx *= 0.8; if (b.t > 46 || (b.blocked > 1 && b.t > 16)) { b.blocked = 0; b.go(b.t > 46 ? 'approach' : 'combo'); } },
  hop(b) { if (b.t === 1) { aim(b); b.vy = -4.4; b.vx = -b.face * 3.6; } act(b, 'jump'); if (b.t > 6 && b.onGround) b.next(); },
  jumpin(b, g) { // flying kick, also reaches heroes standing on platforms
    if (b.t < 12) { act(b, 'crouch'); b.vx = 0; if (b.t === 11) { leapTo(b, b.hero().y < b.y - 20 ? -8.4 : -6.6, 32); aim(b); g.sfx('jump'); } return; }
    if (!b.onGround || b.t < 16) { b.vx = b.air; act(b, 'air', b.t - 12); if (b.vy > -3) swing(b, g, 26, b.def.dmg * 1.2, true, 30); } else { act(b, 'land'); b.vx = 0; if (b.t > 62) b.next(); }
  },
};

const F = (o) => ({ w: 16, h: 32, speed: 2, reach: 36, dmg: 13, idle: 18, poise: 130, score: 3000, ...o });
export const BOSSES = {
  tallo: F({ name: 'ESPINA', title: 'CAZADORA DE LA SELVA', hp: 540, color: '#7be04a', moves: ['vines', 'whip', 'pollen'], speed: 1.8, states: {
    vines(b, g) { act(b, 'cast'); b.vx = 0; if (b.t % 24 === 12 && b.t < 90) g.spike(cx(b.hero()), g.arena.floor, 'vine', 26); if (b.t > 118) b.next(); },
    whip(b, g) { // long lash at chest height: crouch or jump
      b.vx *= 0.8; if (b.t < 26) { act(b, 'wind'); return; } act(b, 'p1', Math.min(8, b.t - 24)); if (b.t === 26) g.sfx('swing2');
      b.lash = { kind: 'vine', len: b.t < 34 ? (b.t - 25) * 15 : Math.max(0, 128 - (b.t - 40) * 12) }; if (b.t < 44) g.enemyMelee(b, { x: b.face > 0 ? cx(b) : cx(b) - b.lash.len, y: b.y + 3, w: b.lash.len, h: 13 }, 13, true); if (b.t > 70) b.next(); },
    pollen(b, g) { if (b.t === 14) { leapTo(b, -7, 40); g.sfx('jump'); } act(b, b.t < 14 ? 'crouch' : b.onGround ? 'land' : 'flip'); if (!b.onGround && b.t > 14) { b.vx = b.air; if (b.t % 9 === 0) g.shot({ x: cx(b), y: cy(b), vx: (b.t % 27 / 9 - 1) * 1.3, vy: -0.6, grav: 0.1, kind: 'seed', dmg: 9, r: 5, life: 110 }); } if (b.t > 90) b.next(); },
  } }),
  oxido: F({ name: 'REY OXIDO', title: 'GLADIADOR DE CHATARRA', hp: 620, color: '#ff7a3a', moves: ['quake', 'hook', 'spin'], speed: 1.7, reach: 40, dmg: 13, finish: 'hv', states: {
    quake(b, g) { if (b.t === 18) { leapTo(b, -8, 42); g.sfx('jump'); } act(b, b.t < 18 ? 'crouch' : b.did ? 'slam' : 'raise'); if (b.t > 20 && !b.onGround) b.vx = b.air; if (b.t > 22 && b.onGround && !b.did) { b.did = true; b.vx = 0; g.quake(b, 13); swing(b, g, 40, 16, true); } if (b.t > 96) b.next(); },
    hook(b, g) { // chain drags the hero into a finisher
      b.vx *= 0.8; if (b.t < 24) { act(b, 'wind'); return; } if (b.t === 24) g.sfx('swing2');
      if (!b.caught) { act(b, 'p1', 5); b.lash = { kind: 'chain', len: b.t < 38 ? (b.t - 23) * 12 : Math.max(0, 170 - (b.t - 38) * 14) }; const h = b.hero(), d = (cx(h) - cx(b)) * b.face; if (b.t < 40 && d > 0 && Math.abs(d - b.lash.len) < 14 && Math.abs(cy(h) - cy(b)) < 26 && h.inv <= 0 && h.st !== 'dead') { if (h.st === 'block' && h.face === -b.face) { g.sfx('block'); b.t = 40; } else { b.caught = b.t; g.sfx('hit2'); } } if (b.t > 74) b.next(); return; }
      const h = b.hero(), p = b.t - b.caught; if (p < 14) { const x = cx(b) + b.face * 26 - h.w / 2; h.x += (x - h.x) * 0.3; h.vx = 0; b.lash = { kind: 'chain', len: Math.abs(cx(h) - cx(b)) }; act(b, 'wind'); } else { b.lash = null; act(b, 'hv', p - 8); if (p >= 18 && p < 25) swing(b, g, 42, 16, true); if (p > 62) b.next(); } },
    spin(b, g) { if (b.t < 24) { act(b, 'wind'); b.vx = 0; return; } if (b.t < 86) { act(b, 'spin', b.t); b.vx = b.dir * 2.7; if (b.wall) b.dir *= -1; if (b.t % 12 === 0) g.sfx('swing2'); g.enemyMelee(b, { x: b.x - 16, y: b.y + 4, w: b.w + 32, h: 24 }, 12, true); } else { act(b, 'dazed'); b.vx *= 0.8; } if (b.t > 136) b.next(); },
  } }),
  excavador: F({ name: 'TOPO', title: 'MINERO DEL TALADRO', hp: 640, color: '#ffb03a', moves: ['burrow', 'drill', 'rocks'], speed: 1.8, dmg: 12, states: {
    burrow(b, g) { // digs, chases underground, bursts out with an uppercut
      if (b.t < 22) { b.sink = b.t / 22; act(b, 'crouch'); if (b.t % 4 === 0) g.dust(cx(b), g.arena.floor, 4); }
      else if (b.t < 86) { b.ghost = true; b.sink = 1; if (b.t < 68) b.x = inArena(g, b, b.x + clamp(cx(b.hero()) - cx(b), -3, 3)); if (b.t % 5 === 0) { g.dust(cx(b), g.arena.floor, 3); g.shake(1); } }
      else if (b.t === 86) { b.ghost = false; b.sink = 0; b.vy = -7.4; g.sfx('boom'); g.shake(8); g.dust(cx(b), g.arena.floor, 16); }
      if (b.t > 86) act(b, b.onGround && b.t > 92 ? 'land' : 'up', 7); if (b.t > 86 && b.t < 104) g.enemyMelee(b, { x: b.x - 5, y: b.y - 6, w: b.w + 10, h: b.h + 6 }, 16, true); if (b.t > 146) b.next(); },
    drill(b, g) { if (b.t < 28) { act(b, 'wind'); b.vx = 0; if (b.t === 6) g.sfx('rev'); } else if (b.t < 84) { act(b, 'rush', 6); b.vx = b.dir * 5; swing(b, g, 32, 15, true); if (b.t % 4 === 0) g.dust(cx(b), b.y + b.h, 2); if (b.wall) { b.t = 84; g.shake(7); g.sfx('boom'); b.vx = -b.dir * 2; } } else act(b, 'dazed'); if (b.t > 130) b.next(); },
    rocks(b, g) { act(b, b.t < 20 ? 'raise' : 'slam'); b.vx = 0; if (b.t === 20) { g.sfx('boom'); g.shake(12); } if (b.t > 24 && b.t < 100 && b.t % 15 === 0) g.shot({ x: clamp(cx(b.hero()) + g.rand(-50, 50), g.arena.x0 + 12, g.arena.x1 - 12), y: g.cam.y - 6, vx: 0, vy: 1, grav: 0.09, kind: 'rock', dmg: 11, r: 7, life: 150 }); if (b.t > 112) b.next(); },
  } }),
  centinela: F({ name: 'CENTINELA-9', title: 'ANDROIDE DE COMBATE', hp: 640, color: '#4ad0ff', moves: ['shift', 'clones', 'pulse'], speed: 2.3, reach: 40, dmg: 12, finish: 'hv', states: {
    shift(b, g) { b.vx *= 0.7; if (b.t < 16) act(b, 'block'); else if (b.t === 16) behind(b, g, 34); else if (b.t < 34) act(b, 'wind'); else { act(b, 'hv', b.t - 26); if (b.t === 36) g.sfx('swing2'); if (b.t >= 36 && b.t < 43) swing(b, g, 44, 16, true); } if (b.t > 78) b.next(); },
    clones(b, g) { b.vx = 0; act(b, 'cast'); if (b.t === 28 || b.t === 62) { const s = b.t === 28 ? 1 : -1; g.shot({ x: s > 0 ? g.arena.x0 + 6 : g.arena.x1 - 6, y: g.arena.floor - 14, vx: s * 4.4, vy: 0, kind: 'clone', look: 'centinela', dmg: 13, r: 12, life: 86, ghost: true, heavy: true }); g.sfx('dash'); } if (b.t > 104) b.next(); },
    pulse(b, g) { b.vx = 0; if (b.t === 10) { b.vy = -6; g.sfx('jump'); } act(b, b.t < 10 ? 'crouch' : b.t < 66 ? 'cast' : 'land'); if (b.t > 24 && b.t < 66) b.vy = 0; if (b.t === 34 || b.t === 56) g.ring(b, 10, 1.7, b.t * 0.05, 'plasma', 9); if (b.t > 100) b.next(); },
  } }),
  caravana: F({ name: 'CHACAL', title: 'REY DE LAS DUNAS', hp: 700, color: '#ffcf4a', moves: ['cross', 'tornado', 'boomerang'], speed: 2.5, dmg: 11, states: {
    cross(b, g) { // three slashing runs from side to side
      const p = b.t % 42; if (b.t > 126) { act(b, 'dazed'); b.vx = 0; if (b.t > 168) b.next(); return; } if (p === 1) { aim(b); b.dir = b.face; } if (p < 20) { act(b, 'wind'); b.vx = 0; } else { act(b, 'rush', 6); b.vx = b.dir * 6.4; if (p === 20) g.sfx('dash'); swing(b, g, 30, 12, true); } },
    tornado(b, g) { b.vx = 0; act(b, b.t < 24 ? 'wind' : b.t < 50 ? 'spin' : 'idle'); if (b.t === 26 || b.t === 44) { g.shot({ x: cx(b) + b.dir * 16, y: g.arena.floor - 17, vx: b.dir * (b.t === 26 ? 2.4 : 3.6), vy: 0, kind: 'tornado', dmg: 12, r: 14, life: 130, ghost: true, heavy: true }); g.sfx('swing2'); } if (b.t > 92) b.next(); },
    boomerang(b, g) { b.vx = 0; act(b, b.t < 20 ? 'wind' : 'p1', b.t < 30 ? 5 : 14); if (b.t === 20 || b.t === 34) { g.shot({ x: cx(b) + b.face * 14, y: b.y + (b.t === 20 ? 8 : 24), vx: b.face * 5.4, vy: 0, ax: -b.face * 0.1, kind: 'boomerang', dmg: 11, r: 6, life: 112, ghost: true }); g.sfx('swing'); } if (b.t > 100) b.next(); },
  } }),
  yeti: F({ name: 'NEVASCA', title: 'PUÑO DEL GLACIAR', hp: 760, color: '#a8ecff', moves: ['icewalk', 'crash', 'breath'], speed: 1.8, dmg: 14, reach: 34, poise: 165, states: {
    icewalk(b, g) { // ground punch: a row of ice races toward the hero
      b.vx = 0; act(b, b.t < 24 ? 'raise' : 'slam'); if (b.t === 24) { g.sfx('boom'); g.shake(8); } if (b.t >= 24 && b.t < 88 && b.t % 7 === 0) g.spike(cx(b) + b.dir * (30 + ((b.t - 28) / 7) * 30), g.arena.floor, 'ice', 14); if (b.t > 116) b.next(); },
    crash(b, g) { const p = b.t % 66; if (p === 20) { leapTo(b, -8.4, 44); b.did = false; g.sfx('roar'); } act(b, p < 20 ? 'crouch' : b.did ? 'slam' : 'raise'); if (p > 22 && !b.onGround) b.vx = b.air; if (p > 24 && b.onGround && !b.did) { b.did = true; b.vx = 0; g.quake(b, 13); for (let i = 0; i < 2; i++) g.shot({ x: g.rand(g.arena.x0 + 20, g.arena.x1 - 20), y: g.cam.y - 10 - i * 26, vx: 0, vy: 1.4, grav: 0.07, kind: 'icicle', dmg: 10, r: 5, life: 140 }); } if (b.t > 144) b.next(); },
    breath(b, g) { b.vx = 0; act(b, b.t < 26 ? 'wind' : 'cast'); if (b.t === 26) g.sfx('beam'); if (b.t > 28 && b.t < 80 && b.t % 4 === 0) g.shot({ x: cx(b) + b.dir * 12, y: b.y + 8, vx: b.dir * g.rand(2.4, 3.2), vy: g.rand(-0.1, 0.9), kind: 'ice', dmg: 9, r: 4, life: 40 }); if (b.t > 108) b.next(); },
  } }),
  prensa: F({ name: 'FORJA', title: 'MAESTRA DEL MARTILLO', hp: 780, color: '#ffd23a', moves: ['hammer', 'molten', 'charge'], speed: 1.7, reach: 42, dmg: 14, finish: 'hv', poise: 165, states: {
    hammer(b, g) { const p = b.t % 50; b.vx *= 0.8; if (p === 1) aim(b); act(b, p < 24 ? 'raise' : 'slam'); if (p === 24) { g.shake(9); g.sfx('boom'); swing(b, g, 44, 18, true, 32); g.dust(cx(b) + b.face * 26, g.arena.floor, 12); g.shot({ x: cx(b) + b.face * 28, y: g.arena.floor - 9, vx: b.face * (b.t < 50 ? 3 : 4.6), vy: 0, kind: 'equake', dmg: 12, r: 9, life: 90 }); } if (b.t > 100) b.next(); },
    molten(b, g) { b.vx = 0; act(b, b.t < 22 ? 'raise' : 'slam'); if (b.t === 22) { g.sfx('boom'); g.shake(6); for (let i = 0; i < 5; i++) g.shot({ x: cx(b) + b.face * 24, y: b.y + 14, vx: b.face * (0.5 + i * 0.75), vy: -4.8 - (i % 2) * 0.8, grav: 0.18, kind: 'molten', dmg: 11, r: 5, life: 150, puddle: true }); } if (b.t > 92) b.next(); },
    charge(b, g) { if (b.t < 24) { act(b, 'wind'); b.vx = 0; } else if (b.t < 60) { act(b, 'sprint', b.clock); b.vx = b.dir * 4.6; const d = (cx(b.hero()) - cx(b)) * b.dir; if (d < 46 || b.wall) b.t = 60; } else { act(b, 'up', b.t - 60); b.vx *= 0.8; if (b.t === 62) g.sfx('swing2'); if (b.t > 62 && b.t < 72) g.enemyMelee(b, { x: b.face > 0 ? b.x : b.x - 26, y: b.y - 14, w: 42, h: 44 }, 17, true); } if (b.t > 104) b.next(); },
  } }),
  especimen: F({ name: 'ESPECIMEN X', title: 'ERROR DE LABORATORIO', hp: 800, color: '#9dff3a', moves: ['stretch', 'melt', 'acid'], speed: 2.2, dmg: 12, states: {
    stretch(b, g) { // rubber arm, twice: high, then low
      const p = b.t % 46, low = b.t >= 46; b.vx *= 0.8; if (p === 1) aim(b); if (p < 20) { act(b, 'wind'); b.lash = null; } else { act(b, low ? 'low' : 'p1', 5); if (p === 20) g.sfx('swing2'); const len = p < 28 ? (p - 19) * 14 : Math.max(0, 126 - (p - 30) * 14); b.lash = { kind: 'arm', len, low }; if (p < 34) g.enemyMelee(b, { x: b.face > 0 ? cx(b) : cx(b) - len, y: b.y + (low ? 18 : 3), w: len, h: 12 }, 12, true); } if (b.t > 90) b.next(); },
    melt(b, g) { b.melt = b.t < 18 ? b.t / 18 : b.t < 60 ? 1 : Math.max(0, 1 - (b.t - 60) / 10); b.ghost = b.t > 14 && b.t < 60; act(b, 'crouch'); b.vx = 0; if (b.t > 18 && b.t < 54) { b.x = inArena(g, b, b.x + clamp(cx(b.hero()) - cx(b), -3.4, 3.4)); if (b.t % 6 === 0) g.burst(cx(b), g.arena.floor - 3, '#9dff3a', 2, 1.4); } if (b.t > 60) { act(b, 'up', b.t - 60); if (b.t === 62) g.sfx('swing2'); if (b.t < 74) g.enemyMelee(b, { x: b.x - 8, y: b.y - 14, w: b.w + 16, h: 46 }, 15, true); } if (b.t > 104) b.next(); },
    acid(b, g) { b.vx = 0; act(b, b.t < 20 ? 'wind' : 'cast'); if (b.t > 20 && b.t < 76 && b.t % 11 === 0) { g.shot({ x: cx(b), y: b.y + 4, vx: b.face * g.rand(0.6, 3.4), vy: g.rand(-5.4, -4), grav: 0.2, kind: 'acid', dmg: 9, r: 5, life: 160, puddle: true }); g.sfx('eshoot'); } if (b.t > 104) b.next(); },
  } }),
  serpiente: F({ name: 'VIBORA', title: 'ASESINA ORBITAL', hp: 780, color: '#a88aff', moves: ['flurry', 'talon', 'orbs'], speed: 2.7, dmg: 11, poise: 115, states: {
    flurry(b, g) { // three teleport strikes from the hero's back
      const p = b.t % 36; b.vx *= 0.8; if (b.t > 108) { act(b, 'dazed'); if (b.t > 146) b.next(); return; } if (p === 4) behind(b, g, 28); if (p > 4 && p < 20) act(b, 'wind'); if (p >= 20) { act(b, b.t > 72 ? 'p3' : 'p2', p - 18); if (p === 20) g.sfx('swing'); if (p > 20 && p < 27) swing(b, g, 34, 11, b.t > 72); } if (p < 4) act(b, 'block'); },
    talon(b, g) { const p = b.t % 60; if (p === 12) { b.vy = -5.4; g.sfx('jump'); aim(b); } if (p < 12) act(b, 'crouch'); else if (p < 34) { act(b, 'flip'); b.vx = 0; } else if (p === 34) { aim(b); b.vx = b.face * 5; b.air = b.vx; b.vy = 5; g.sfx('dash'); } if (p >= 34) { if (!b.onGround) { b.vx = b.air; b.vy = 5; act(b, 'air', 6); g.enemyMelee(b, { x: b.x - 6, y: b.y + 6, w: b.w + 12, h: b.h - 4 }, 13, true); } else { b.vx = 0; act(b, 'land'); } } if (b.t > 116) b.next(); },
    orbs(b, g) { b.vx = 0; act(b, 'cast'); if (b.t === 24 || b.t === 48) { g.shot({ x: cx(b) + b.face * 12, y: b.y + 6, vx: b.face * 1.4, vy: -1.4, kind: 'plasma', dmg: 10, r: 6, life: 170, homing: 0.05, max: 2, hp: 1 }); g.sfx('eshoot'); } if (b.t > 84) b.next(); },
  } }),
  // the hero's own shadow, met halfway
  eco: F({ name: 'TU REFLEJO', title: 'LA SOMBRA DEL ESPEJO', hp: 860, color: '#b85aff', moves: ['shift', 'mirrorcut', 'flurry'], speed: 2.5, reach: 38, dmg: 12, h: 30, idle: 14, states: {
    shift(b, g) { BOSSES.centinela.states.shift(b, g); },
    flurry(b, g) { BOSSES.serpiente.states.flurry(b, g); },
    mirrorcut(b, g) { if (b.t === 1) g.fx({ k: 'nova', x: cx(b), y: cy(b), color: '#b85aff', life: 20, r: 40 }); BOSSES.devorador.states.dashcut(b, g); },
  } }),
  devorador: F({ name: 'EL DEVORADOR', title: 'EL REY SIN FONDO', hp: 1500, h: 36, color: '#ff3a5a', phases: 3, moves: ['cards', 'dashcut', 'shift'], speed: 2.2, reach: 42, dmg: 13, idle: 20, score: 15000, states: {
    // ---- phase 1: duelist
    cards(b, g) { if (b.t === 14) { b.vy = -6.6; g.sfx('jump'); } act(b, b.t < 14 ? 'crouch' : b.t < 66 ? 'cast' : 'land'); b.vx = 0; if (b.t > 28 && b.t < 64) { b.vy = 0; if (b.t % 9 === 0) { const a = Math.atan2(cy(b.hero()) - cy(b), cx(b.hero()) - cx(b)); for (const s of [-0.2, 0.2]) g.shot({ x: cx(b), y: cy(b), vx: Math.cos(a + s) * 3, vy: Math.sin(a + s) * 3, kind: 'coin', dmg: 9, r: 4, life: 130 }); g.sfx('swing'); } } if (b.t > 104) b.next(); },
    dashcut(b, g) { if (b.t < 24) { act(b, 'wind'); b.vx = -b.dir * 0.6; } else if (b.t < 42) { act(b, 'rush', 6); b.vx = b.dir * 8.5; if (b.t === 24) g.sfx('dash'); swing(b, g, 36, 16, true); } else { act(b, 'land'); b.vx *= 0.7; } if (b.t > 80) b.next(); },
    shift(b, g) { BOSSES.centinela.states.shift(b, g); },
    // ---- phase 2: golden armour, fists out of portals
    hands(b, g) { const h = b.hero(), p = b.t; b.vx = 0; act(b, 'cast');
      if (p < 34) b.hands = [-80, 80].map((o, i) => ({ x: clamp(cx(h) + o, g.arena.x0 + 14, g.arena.x1 - 14), y: Math.min(h.y + 10, g.arena.floor - 14), i }));
      else if (p > 46 && p < 64) { b.hands[0].x += 5; b.hands[1].x -= 5; if (b.hands[0].x > b.hands[1].x - 20) { const m = (b.hands[0].x + b.hands[1].x) / 2; b.hands[0].x = m - 10; b.hands[1].x = m + 10; if (!b.did) { b.did = true; g.shake(8); g.sfx('boom'); } } for (const q of b.hands) g.enemyMelee(b, { x: q.x - 11, y: q.y - 12, w: 22, h: 24 }, 16, true); }
      if (p > 92) b.next(); },
    army(b, g) { b.vx = 0; act(b, 'raise'); if (b.t === 26 || b.t === 52 || b.t === 78) { const s = (b.t - 26) % 52 ? -1 : 1; g.shot({ x: s > 0 ? g.arena.x0 + 6 : g.arena.x1 - 6, y: g.arena.floor - 14, vx: s * 4.6, vy: 0, kind: 'clone', look: 'boss10', dmg: 13, r: 12, life: 84, ghost: true, heavy: true }); g.sfx('dash'); } if (b.t > 116) b.next(); },
    crown(b, g) { BOSSES.oxido.states.quake(b, g); if (b.did && !b.ring2) { b.ring2 = true; g.ring(b, 9, 1.8, 0.2, 'coin', 9); } },
    // ---- phase 3: hunger unleashed
    suction(b, g) { b.vx = 0; act(b, 'cast'); b.aura = Math.min(1, b.t / 30); if (b.t === 14) g.sfx('beam'); if (b.t > 26 && b.t < 110) { for (const h of g.living()) if (h.st !== 'dead') h.x = clamp(h.x + clamp((cx(b) - cx(h)) * 0.02, -1.3, 1.3), g.arena.x0, g.arena.x1 - h.w); if (b.t % 14 === 0) { const s = g.rand(0, 1) < 0.5 ? g.arena.x0 + 4 : g.arena.x1 - 4, y = g.rand(100, g.arena.floor - 10), a = Math.atan2(cy(b) - y, cx(b) - s); g.shot({ x: s, y, vx: Math.cos(a) * 2.8, vy: Math.sin(a) * 2.8, kind: 'rock', dmg: 10, r: 6, life: 80, ghost: true }); } } if (b.t > 116) { g.enemyMelee(b, { x: b.x - 26, y: b.y - 10, w: b.w + 52, h: b.h + 10 }, 18, true); if (b.t === 117) { g.fx({ k: 'nova', x: cx(b), y: cy(b), color: '#ff3a5a', life: 24, r: 60 }); g.sfx('boom'); g.shake(8); } } if (b.t > 122) act(b, 'dazed'); if (b.t > 168) b.next(); },
    flurry(b, g) { BOSSES.serpiente.states.flurry(b, g); },
    abyss(b, g) { b.vx = 0; act(b, 'slam'); if (b.t === 6) { g.sfx('roar'); g.shake(10); } if (b.t > 10 && b.t < 100 && b.t % 13 === 0) g.spike(b.t % 26 ? cx(b.hero()) : g.rand(g.arena.x0 + 20, g.arena.x1 - 20), g.arena.floor, 'void', 24); if (b.t > 130) b.next(); },
  } }),
};
const PHASES = { 2: { moves: ['hands', 'army', 'crown'], boost: 1.1 }, 3: { moves: ['suction', 'flurry', 'abyss', 'dashcut'], boost: 1.3 } };

// o: x offset from the default spot, hp multiplier, ward (energy shield)
export function makeBoss(kind, g, o = {}) {
  const d = BOSSES[kind], a = g.arena;
  const b = {
    kind, def: d, isBoss: true, bounded: true, w: d.w, h: d.h, x: a.x1 - d.w - 60 + (o.dx ?? 0), y: a.floor - d.h, vx: 0, vy: 0, face: -1, dir: -1, onGround: true,
    hp: Math.round(d.hp * (o.hp ?? 1)), maxHp: Math.round(d.hp * (o.hp ?? 1)), ward: o.ward ?? 0, maxWard: o.ward ?? 0, wardT: 0, mirror: kind === 'eco' ? g.heroes[0].def.id : null, phase: 1, s: 'idle', t: 0, clock: 0, stun: 0, dizzy: 0, flash: 0, intro: 130, moves: d.moves, last: '', poise: 0, taken: 0, anim: 'idle', at: 0, boost: 1, hist: [],
  };
  b.hero = () => g.nearestHero(b) ?? g.heroes[0];
  const clear = () => Object.assign(b, { t: 0, did: false, ghost: false, sink: 0, melt: 0, lash: null, hands: null, caught: 0, aura: 0, ring2: false, air: 0 });
  b.next = () => { clear(); b.s = 'idle'; };
  b.go = (s) => { clear(); b.s = s; aim(b); b.dir = b.face; };
  b.pick = () => { const o = b.moves.filter((m) => m !== b.last); return (b.last = o[Math.floor(g.rng() * o.length)]); };
  return b;
}

export function updateBoss(b, g) {
  b.clock++;
  if (b.flash > 0) b.flash--;
  b.hist.unshift({ x: b.x, y: b.y, on: Math.abs(b.vx) > 4 }); b.hist.length = Math.min(b.hist.length, 8);
  const body = () => moveBody(b, g.world, { drop: b.hero().y > b.y + 12 });
  if (b.intro > 0) { b.intro--; act(b, b.intro > 45 ? 'idle' : 'win', b.clock); aim(b); body(); return; }
  if (b.dizzy > 0) { b.dizzy--; act(b, 'dazed', b.clock); b.vx *= 0.8; body(); if (b.dizzy === 0) g.killFoe(b); return; }
  if (b.morph > 0) { act(b, 'cast', b.clock); b.vx = 0; body(); if (--b.morph === 0) b.next(); return; }
  if (b.stun > 0) { b.stun--; act(b, b.onGround ? (b.stun > 30 ? 'dazed' : 'hurt') : 'knock', b.onGround ? b.clock : 8); b.vx *= b.onGround ? 0.85 : 0.98; body(); if (b.stun === 0) { b.taken = 0; b.poise = 0; b.go('hop'); } return; }
  b.t++;
  if (b.maxWard && b.ward <= 0 && ++b.wardT > 780) { b.ward = b.maxWard; b.wardT = 0; g.sfx('power'); g.popup(cx(b), b.y - 8, 'ESCUDO RESTAURADO', '#7fe8ff', true); }
  if (b.s === 'idle') {
    aim(b); act(b, 'idle', b.clock); b.vx *= 0.7;
    const rage = b.hp < b.maxHp * 0.35 ? 0.6 : 1;
    if (b.t > (b.def.idle * rage) / (g.bossPace * b.boost)) {
      const far = Math.abs(cx(b.hero()) - cx(b)) > 96, r = g.rng(); b.taken = 0;
      // in a pair only one rival presses at a time, the other circles
      const busy = g.bosses.some((o) => o !== b && !o.dead && !o.dizzy && !o.stun && !['idle', 'approach', 'guard', 'hop'].includes(o.s));
      b.go(busy && r < 0.72 ? (far ? 'guard' : r < 0.36 ? 'hop' : 'guard') : far ? (r < 0.55 ? b.pick() : r < 0.8 ? 'approach' : 'jumpin') : r < 0.42 ? 'approach' : r < 0.72 ? b.pick() : r < 0.88 ? 'guard' : 'hop');
    }
  } else (b.def.states[b.s] ?? FIGHT[b.s])(b, g);
  body();
}

// reaction to a clean hit: small flinch, an escape if it keeps getting hit, a stagger when poise breaks
export function bossHurt(b, o, dmg, g) {
  b.poise += o.kind === 'melee' ? dmg : dmg * 0.6; b.taken++;
  if (b.poise >= b.def.poise) {
    b.next(); b.poise = 0; b.stun = o.heavy ? 54 : 40; b.vx = (o.dir ?? 1) * 2.6; if (o.up) { b.vy = o.up * 0.7; b.onGround = false; }
    g.popup(cx(b), b.y - 8, 'ATURDIDO', '#ffe14d', true); g.sfx('dizzy'); return;
  }
  const loose = ['idle', 'approach', 'guard'].includes(b.s);
  if (loose && b.taken >= 3) { b.taken = 0; b.go(g.rng() < 0.5 ? 'guard' : 'hop'); } else if (loose) { b.next(); b.t = -6; b.vx = (o.dir ?? 1) * 1.2; }
}

// final boss: new skin and move set at two thirds and one third of its health
export function bossPhase(b, g) {
  const n = b.def.phases ?? 1; if (n === 1) return;
  const ph = Math.min(n, n - Math.ceil((b.hp / b.maxHp) * n) + 1);
  if (ph <= b.phase) return;
  b.phase++; b.next(); Object.assign(b, PHASES[b.phase], { morph: 100, vx: 0, stun: 0, last: '' });
  for (const s of g.shots) if (!s.friendly) s.life = 0;
  g.sfx('phase'); g.flash('#ffffff', 16); g.shake(20); g.stop(18); g.fx({ k: 'nova', x: cx(b), y: cy(b), color: b.def.color, life: 40, r: 170 });
  g.banner('FASE ' + b.phase, b.phase === 2 ? 'ARMADURA DE LOS CREDITOS ROBADOS' : 'EL HAMBRE DESATADA');
}
export const bossLook = (b) => (b.mirror ? b.mirror : b.kind === 'devorador' ? ['boss10', 'boss10b', 'boss10c'][b.phase - 1] : b.kind);
