import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/sim/game.js';
import { LEVELS } from '../src/sim/levels.js';
import { HEROES, WEAPONS, hurtHero, HERO_H } from '../src/sim/hero.js';
import { ENEMIES, makeEnemy } from '../src/sim/enemies.js';
import { BOSSES } from '../src/sim/bosses.js';
import { hazardState } from '../src/sim/world.js';
import { cx } from '../src/sim/constants.js';
import { Save } from '../src/core/save.js';
import { play } from './bot.js';
import { stage } from '../src/sim/fatality.js';
import { LESSONS } from '../src/sim/tutorial.js';

// flat, empty stage with controls enabled
function arena(hero = 'volt', opt = {}) {
  const events = [], g = new Game({ heroes: [].concat(hero), on: (t, d) => events.push([t, d]), ...opt });
  g.pending = []; g.phase = 'play'; g.props = []; g.items = []; g.events = events;
  for (const h of g.heroes) h.inv = 0;
  return g;
}
const run = (g, n, input = {}) => { for (let i = 0; i < n; i++) g.update([input]); };
const tap = (g, input, gap = 3) => { g.update([input]); run(g, gap); };
const foe = (g, kind, dx, o) => { const h = g.heroes[0]; return g.addFoe(kind, cx(h) + dx, h.y + h.h, o); };

test('move, jump, crouch and face both ways', () => {
  const g = arena(), h = g.heroes[0], x0 = h.x, y0 = h.y;
  run(g, 20, { right: true }); assert.ok(h.x > x0 + 20); assert.equal(h.face, 1);
  run(g, 10, { left: true }); assert.equal(h.face, -1);
  run(g, 20); g.update([{ jump: true }]); run(g, 12, { jump: true }); assert.ok(h.y < y0 - 40, 'jump clears 2.5 tiles');
  run(g, 60); assert.equal(h.y, y0);
  run(g, 3, { down: true }); assert.ok(h.h < HERO_H); assert.equal(h.y + h.h, y0 + HERO_H, 'feet stay planted');
  run(g, 3); assert.equal(h.h, HERO_H);
});

test('three-hit chain leaves a humanoid dizzy and the fatality finishes it', () => {
  const g = arena(), h = g.heroes[0], e = foe(g, 'grunt', 24, { hp: 30, maxHp: 30 });
  for (let i = 0; i < 90 && !e.dizzy; i++) g.update([{ punch: i % 6 === 0 }]);
  assert.ok(e.dizzy > 0, 'finisher opens the fatality window'); assert.equal(e.dead, false);
  const s = h.score; run(g, 30); h.energy = 100; g.update([{ fatality: true }]); assert.ok(g.cine, 'cinematic starts');
  run(g, 160); assert.equal(e.dead, true); assert.equal(h.fatalities, 1); assert.ok(h.score >= s + 1000);
});

test('fatality does nothing without a dizzy rival', () => {
  const g = arena(), e = foe(g, 'grunt', 24); g.update([{ fatality: true }]);
  assert.equal(g.cine, null); assert.equal(e.hp, e.maxHp);
});

test('block + forward, forward teleports behind the rival and the next hit is critical', () => {
  const g = arena(), h = g.heroes[0], e = foe(g, 'turret', 70);
  run(g, 14, { block: true }); g.update([{ block: true, right: true }]); run(g, 2, { block: true }); g.update([{ block: true, right: true }]);
  assert.equal(h.st, 'blink'); assert.ok(h.x > e.x + e.w, 'other side'); assert.equal(h.face, -1, 'looks at the rival');
  run(g, 11); const hp = e.hp; g.update([{ punch: true }]); run(g, 12); assert.equal(hp - e.hp, 16, 'double damage');
});

test('running does not teleport and teleport needs energy', () => {
  const g = arena(), h = g.heroes[0]; h.energy = 0;
  run(g, 14, { block: true }); h.energy = 3; g.update([{ block: true, right: true }]); g.update([{ block: true }]); g.update([{ block: true, right: true }]); assert.equal(h.st, 'block');
  run(g, 5); g.update([{ right: true }]); g.update([{}]); g.update([{ right: true }]); assert.equal(h.st, 'free'); assert.equal(h.dash, true, 'double tap is a sprint');
});

for (const d of HEROES) test(`${d.id}: heavy, special and command move all hurt`, () => {
  for (const [name, seq] of [['heavy', [[{ heavy: true }, 1]]], ['special', [[{ special: true }, 1]]], ['cmd', [[{ down: true }, 4], [{ right: true }, 2], [{ punch: true }, 1]]]]) {
    const g = arena(d.id), h = g.heroes[0]; h.energy = 100; const e = foe(g, 'turret', 34, { hp: 500, maxHp: 500, stun: 200 });
    for (const [i, n] of seq) run(g, n, i); if (name === 'cmd') assert.equal(h.st, 'cmd');
    run(g, 80); assert.ok(e.hp < 500, name); if (name !== 'heavy') assert.ok(h.energy < 100, name + ' costs energy');
  }
});

test('guard absorbs, late guard chips, parry reflects the bullet', () => {
  const g = arena(), h = g.heroes[0]; run(g, 20, { block: true }); hurtHero(h, 20, -1, g, { src: { isBoss: true } }); assert.equal(h.hp, 98, 'chip only');
  const g2 = arena(), h2 = g2.heroes[0]; g2.shot({ x: cx(h2) + 26, y: h2.y + 12, vx: -4, vy: 0, kind: 'dagger', dmg: 10, r: 3, life: 60 });
  const s = g2.shots[0]; run(g2, 6, { block: true }); assert.equal(h2.hp, 100); assert.equal(s.friendly, true); assert.ok(s.vx > 0);
  const g3 = arena(), h3 = g3.heroes[0]; run(g3, 20, { block: true }); hurtHero(h3, 20, 1, g3, { src: { isBoss: true } }); assert.equal(h3.hp, 80, 'back is exposed');
});

test('heavy hit knocks down: invulnerable on the floor and right after getting up', () => {
  const g = arena(), h = g.heroes[0]; hurtHero(h, 20, -1, g, { heavy: true }); assert.equal(h.st, 'knock'); assert.equal(h.hp, 80);
  const seen = new Set(); for (let i = 0; i < 120 && h.st !== 'free'; i++) { run(g, 1); seen.add(h.st); if (h.st === 'down' || h.st === 'getup') { hurtHero(h, 50, 1, g); assert.equal(h.hp, 80); } }
  assert.ok(seen.has('down') && seen.has('getup')); hurtHero(h, 50, 1, g); assert.equal(h.hp, 80, 'wake-up protection'); run(g, 70); hurtHero(h, 5, 1, g); assert.equal(h.hp, 75);
});

test('three lives, checkpoint respawn, then game over', () => {
  const g = arena(), h = g.heroes[0]; g.checkpoint = { x: 200, y: 192 };
  for (let left = 2; left >= 0; left--) { h.inv = 0; hurtHero(h, 999, 1, g); assert.equal(h.st, 'dead'); run(g, 130); assert.equal(h.lives, left); if (left) { assert.ok(Math.abs(h.x - 200) < 2); assert.equal(h.hp, h.maxHp); assert.ok(h.inv > 0); } }
  assert.equal(g.over, true); assert.deepEqual(g.events.filter((e) => e[0] === 'gameover').length, 1);
});

test('power-ups: life, speed, armour, energy, health', () => {
  const g = arena(), h = g.heroes[0]; h.hp = 50; h.energy = 0;
  for (const k of ['life', 'speed', 'armor', 'energy', 'heart']) g.pick(h, k);
  assert.equal(h.lives, 4); assert.ok(h.speedT > 0 && h.armorT > 0); assert.equal(h.energy, 100); assert.equal(h.hp, 90);
  hurtHero(h, 10, 1, g); assert.equal(h.hp, 86, 'armour cuts 60%');
});

test('S11: every weapon is melee, hits harder, then breaks', () => {
  const reachOf = (w) => { for (let dx = 70; dx > 10; dx--) { const g = arena(), e = foe(g, 'turret', dx); if (w) g.pick(g.heroes[0], w); g.heroes[0].h; g.update([{ down: true }]); run(g, 2, { down: true }); g.update([{ down: true, punch: true }]); run(g, 14, { down: true }); if (e.hp < e.maxHp) return dx; } return 0; };
  const r = Object.fromEntries(Object.keys(WEAPONS).map((k) => [k, reachOf(k)])), bare = reachOf(null); assert.ok(r.lanza > r.katana && r.katana > r.mazo && r.mazo >= bare, JSON.stringify(r));
  for (const k in WEAPONS) { const g = arena(), h = g.heroes[0], e = foe(g, 'turret', k === 'lanza' ? 44 : 24, { hp: 900, maxHp: 900 }); g.pick(h, k); h.uses = 1; g.update([{ punch: true }]); run(g, 14); assert.ok(900 - e.hp > 8, k); assert.equal(h.weapon, null, k + ' breaks'); }
  for (const d of HEROES) { const g = arena(d.id); for (let i = 0; i < 40; i++) g.update([{ punch: i % 5 === 0, heavy: i % 7 === 0, shoot: true }]); assert.equal(g.shots.length, 0, 'no hero firearm'); }
});

test('S11: holding a direction breaks into a run, and running attacks chain', () => {
  const g = arena(), h = g.heroes[0]; run(g, 12, { right: true }); const walk = h.vx; run(g, 24, { right: true }); assert.equal(h.dash, true); assert.ok(h.vx > walk * 1.35); assert.equal(h.anim, 'sprint');
  g.update([{ right: true, punch: true }]); assert.equal(h.move, 'rush'); for (let i = 0; i < 30; i++) g.update([{ punch: i % 4 === 0 }]); assert.ok(['p2', 'p3'].includes(h.move));
  const g2 = arena(), h2 = g2.heroes[0]; run(g2, 36, { right: true }); g2.update([{ right: true, heavy: true }]); assert.equal(h2.move, 'slide');
});

test('S11: launcher, air chain and dive', () => {
  const g = arena(), h = g.heroes[0], e = foe(g, 'grunt', 22, { hp: 300, maxHp: 300 }); g.update([{ up: true, punch: true }]); run(g, 12); assert.ok(e.vy < 0 || !e.onGround, 'launched');
  g.foes = []; run(g, 50); h.y -= 40; h.onGround = false; g.update([{ heavy: true }]); assert.equal(h.move, 'dive'); run(g, 30); assert.equal(h.onGround, true); assert.ok(['land', 'free'].includes(h.st));
});

test('S12: bosses are fighters of hero size that guard, combo and stagger', () => {
  const looks = new Set(); for (const [k, d] of Object.entries(BOSSES)) { assert.ok(d.h <= HERO_H * 1.25 && d.w <= 20, k); assert.ok(d.moves.length >= 3); for (const m of d.moves) assert.equal(typeof d.states[m], 'function', k + ' ' + m); looks.add(d.moves.join()); } assert.equal(looks.size, 11);
  const g = new Game({ level: 0 }), h = g.heroes[0]; g.phase = 'play'; h.x = g.arena.x0 + 90; run(g, 200); const b = g.boss; b.next(); b.go('guard'); b.face = -1; const hp = b.hp;
  g.hitFoe(b, { dmg: 10, dir: 1, kind: 'melee' }, h); assert.ok(hp - b.hp <= 2, 'guard chips'); g.hitFoe(b, { dmg: 10, dir: -1, kind: 'melee' }, h); assert.ok(hp - b.hp >= 10, 'back is open');
  b.next(); b.poise = 0; for (let i = 0; i < 12 && !b.stun; i++) { b.s = 'idle'; g.hitFoe(b, { dmg: 12, dir: 1, kind: 'melee' }, h); } assert.ok(b.stun > 0, 'poise breaks');
});

test('S12: the scrap king hook drags an open hero but a guard stops it', () => {
  for (const block of [false, true]) { const g = new Game({ level: 1 }), h = g.heroes[0]; g.phase = 'play'; h.x = g.arena.x0 + 90; run(g, 160); const b = g.boss; h.x = b.x - 110; h.inv = 0; h.st = 'free'; h.hp = h.maxHp; h.face = 1; b.go('hook'); const d0 = b.x - h.x; run(g, 40, { block }); assert.equal(b.x - h.x < d0 - 40, !block, block ? 'guarded' : 'dragged'); }
});

test('S14: VOLT earns 10% after five clean seconds or an execution and loses it when hurt', () => {
  const g = arena(), h = g.heroes[0], e = foe(g, 'turret', 60, { hp: 9000, maxHp: 9000 }), dmg = () => { const a = e.hp; g.hitFoe(e, { dmg: 100, dir: 1, kind: 'special' }, h); return a - e.hp; };
  e.def = { ...e.def, ai() {} }; run(g, 290); assert.equal(dmg(), 100); run(g, 20); assert.equal(dmg(), 110); h.inv = 0; hurtHero(h, 5, 1, g); assert.equal(dmg(), 100);
  g.hitstop = 0; run(g, 70); h.energy = 100; const v = foe(g, 'grunt', 24, { hp: 10 }); g.update([{ fatality: true }]); for (let i = 0; i < 200 && g.cine; i++) run(g, 1); assert.equal(v.dead, true); assert.equal(dmg(), 110);
});

test('S14: BRUTA regenerates slowly, the others do not; RIN drains twice the energy', () => {
  for (const d of HEROES) { const g = arena(d.id), h = g.heroes[0]; h.hp = 40; run(g, 450); assert.equal(h.hp, d.id === 'bruta' ? 50 : 40, d.id); h.hp = h.maxHp; run(g, 100); assert.equal(h.hp, h.maxHp);
    h.energy = 10; g.hitFoe(foe(g, 'turret', 60), { dmg: 1, dir: 1, kind: 'melee' }, h); assert.equal(h.energy, d.id === 'rin' ? 26 : 18, d.id); }
});

test('S15: a rival under 20 health can be executed at once, a healthier one cannot', () => {
  for (const [hp, ok] of [[19, true], [20, false]]) for (const d of HEROES) { const g = arena(d.id), e = foe(g, 'brute', 30, { hp }); g.heroes[0].energy = 100; g.update([{ fatality: true }]); assert.equal(!!g.cine, ok, d.id + ' ' + hp); if (ok) { run(g, 160); assert.equal(e.dead, true); assert.equal(g.cine, null); assert.equal(g.heroes[0].fatalities, 1); } else assert.equal(e.hp, 20); }
  const g = arena(), drone = foe(g, 'drone', 24); g.heroes[0].energy = 100; g.update([{ fatality: true }]); assert.equal(g.cine, null, 'small but unhurt'); assert.equal(drone.hp, drone.maxHp);
  const b = new Game({ level: 19 }), h = b.heroes[0]; b.phase = 'play'; h.x = b.arena.x0 + 90; run(b, 140); b.boss.x = h.x + 30; b.boss.hp = 100; assert.equal(b.executable(b.boss), false, 'only in the last phase'); b.boss.phase = 3; b.boss.next(); h.st = 'free'; h.energy = 100; run(b, 1, { fatality: true }); assert.equal(b.cine?.e, b.boss);
});

test('S17: a fatality needs the full bar and spends all of it', () => {
  const g = arena(), h = g.heroes[0], e = foe(g, 'brute', 30, { hp: 5 }); h.energy = 99; g.update([{ fatality: true }]); assert.equal(g.cine, null, 'one point short'); assert.equal(e.hp, 5); assert.ok(h.energy >= 99, 'a failed try is free');
  h.energy = 100; run(g, 1); g.update([{ fatality: true }]); assert.ok(g.cine); assert.equal(h.energy, 0); for (let i = 0; i < 200 && g.cine; i++) run(g, 1); assert.equal(e.dead, true); assert.ok(!g.foes.includes(e), 'the victim does not flash back'); assert.ok(h.energy < 2, 'no refund');
  const b = new Game({ level: 0 }), q = b.heroes[0]; b.phase = 'play'; q.x = b.arena.x0 + 90; run(b, 140); b.finishBoss(b.boss); q.energy = 50; b.hitFoe(b.boss, { dmg: 9, dir: 1, kind: 'melee' }, q); assert.equal(q.energy, 60, 'a dizzy boss can be hit to fill the bar'); assert.equal(b.boss.dead, undefined);
});

test('S15: three different fatality choreographies', () => {
  const sig = HEROES.map((d) => JSON.stringify([30, 60, 88, 110].map((t) => stage(d.id, t, 30)))); assert.equal(new Set(sig).size, 3);
  assert.ok(stage('volt', 125, 30).foe.split > 0); assert.ok(stage('rin', 90, 30).hole > 0 && stage('rin', 90, 30).foe.sx < 0.5); assert.ok(stage('bruta', 60, 30).foe.y < -80 && stage('bruta', 120, 30).crack > 0);
});

test('S16: spear is strong at the tip and weak up close, hammer slow and guard-breaking, katana fast and bleeding', () => {
  const swing = (w, dx, kind = 'turret', o = {}) => { const g = arena(), h = g.heroes[0], e = foe(g, kind, dx, { hp: 900, maxHp: 900, ...o }); e.def = { ...e.def, ai() {} }; if (w) g.pick(h, w); g.update([{ down: true }]); run(g, 2, { down: true }); g.update([{ down: true, punch: true }]); let f = 0; while (h.st === 'atk' && f++ < 99) run(g, 1, { down: true }); return { dmg: 900 - e.hp, f, e, g }; };
  const near = swing('lanza', 24).dmg, far = swing('lanza', 44).dmg, bare = swing(null, 24).dmg; assert.ok(near < bare && far > bare * 1.3, `${near} ${bare} ${far}`);
  const m = swing('mazo', 24), k = swing('katana', 24); assert.ok(m.dmg >= bare * 2 && m.f > swing(null, 24).f * 1.2 && k.f < swing(null, 24).f);
  const s = swing('mazo', 24, 'shield', { face: -1 }), n = swing(null, 24, 'shield', { face: -1 }); assert.ok(s.e.guard < n.e.guard);
  const a = k.e.hp; run(k.g, 200); assert.ok(k.e.hp < a && k.e.hp > a - 20, 'bleeds a little'); k.e.hp = 1; k.e.bleed = 120; run(k.g, 130); assert.equal(k.e.hp, 1, 'bleeding never kills');
});

test('shield trooper stops frontal shots but not attacks from behind', () => {
  const g = arena(), h = g.heroes[0], e = foe(g, 'shield', 40); e.face = -1;
  g.hitFoe(e, { dmg: 5, dir: 1, kind: 'shot' }, h); assert.equal(e.hp, e.maxHp);
  g.hitFoe(e, { dmg: 5, dir: -1, kind: 'shot' }, h); assert.equal(e.hp, e.maxHp - 5);
});

test('twenty zones: unique theme, twist and boss, with checkpoints and the promised mechanic', () => {
  assert.equal(LEVELS.length, 20); for (const k of ['theme', 'twist', 'name', 'hint']) assert.equal(new Set(LEVELS.map((l) => l[k])).size, 20, k);
  for (const l of LEVELS) assert.ok(l.ents.filter((e) => e.k === 'check').length >= 2, l.name);
  const has = (i, k) => LEVELS[i].ents.some((e) => e.k === k), tile = (i, c) => LEVELS[i].map.some((col) => col.includes(c));
  assert.ok(has(1, 'window')); assert.ok(LEVELS[2].movers.length >= 4); assert.ok(has(3, 'turret') && LEVELS[3].hazards.length >= 4); assert.ok(LEVELS[4].ents.filter((e) => e.k === 'buggy').length >= 4);
  assert.ok(LEVELS[5].ice && tile(5, 'I')); assert.ok(tile(6, '>') && tile(6, '<')); assert.ok(has(7, 'mutant')); assert.ok(LEVELS[8].gravity < 0.6); assert.equal(BOSSES[LEVELS[19].boss].phases, 3);
});

test('ice slides, belts drag and low gravity lifts higher', () => {
  const slide = (lv) => { const g = new Game({ level: lv }); g.pending = []; g.phase = 'play'; run(g, 40, { right: true }); const x = g.heroes[0].x; run(g, 30); return g.heroes[0].x - x; };
  assert.ok(slide(5) > slide(0) * 3);
  const b = new Game({ level: 6 }), h = b.heroes[0]; b.pending = []; b.phase = 'play'; b.world.hazards = []; h.x = 13 * 16; run(b, 20); assert.ok(h.x > 13 * 16 + 12);
  const peak = (lv) => { const g = new Game({ level: lv }), q = g.heroes[0]; g.pending = []; g.phase = 'play'; run(g, 3); let m = q.y; const y = q.y; for (let i = 0; i < 60; i++) { run(g, 1, { jump: true }); m = Math.min(m, q.y); } return y - m; };
  assert.ok(peak(8) > peak(0) * 1.3);
});

test('timed hazards only hurt while active', () => {
  for (const k of ['flame', 'laser', 'crusher']) { const z = { k, x: 0, y: 192, h: 80, cycle: 150, duty: 60 }, on = Array.from({ length: 150 }, (_, t) => hazardState(z, t).on).filter(Boolean).length; assert.ok(on > 5 && on < 90, k); }
});

test('eight or more enemies covering ground, flying and ranged, each with its own brain', () => {
  const d = Object.values(ENEMIES); assert.ok(new Set(d.map((e) => e.ai)).size >= 8); for (const t of ['ground', 'flying', 'ranged', 'vehicle']) assert.ok(d.some((e) => e.type === t), t);
  assert.equal(makeEnemy('grunt', 100, 192).y + 30, 192);
});

test('every boss runs every one of its attacks and can hurt an idle hero', () => {
  Object.keys(BOSSES).forEach((name) => {
    const g = new Game({ level: 0, lives: 99, seed: 5 }), h = g.heroes[0], seen = new Set(); g.level = { ...g.level, boss: name }; g.phase = 'play'; h.x = g.arena.x0 + 90; g.cam.x = g.arena.x0; let hits = 0;
    for (let f = 0; f < 60 * 60; f++) { g.update([{}]); if (g.boss) seen.add(g.boss.s); if (h.hp < h.maxHp) { hits++; h.hp = h.maxHp; } }
    for (const m of [...BOSSES[name].moves, 'combo', 'guard']) assert.ok(seen.has(m), `${name}: ${m}`); assert.ok(hits > 3, name + ' is a threat');
  });
});

test('final boss: three phases, dizzy finish, fatality, victory', () => {
  const g = new Game({ level: 19, on: () => {} }), h = g.heroes[0]; g.phase = 'play'; h.x = g.arena.x0 + 90; g.cam.x = g.arena.x0; const seen = new Set();
  for (let i = 0; i < 60 * 120 && !g.won; i++) {
    h.hp = h.maxHp; h.energy = 100; const b = g.boss; if (b && !b.dead) { seen.add(b.phase); if (!b.dizzy) g.hitFoe(b, { dmg: 12, dir: 1, kind: 'special' }, h); else { h.x = b.x - 24; h.st = h.st === 'fatal' ? 'fatal' : 'free'; } }
    g.update([{ fatality: i % 2 === 0 }]);
  }
  assert.deepEqual([...seen], [1, 2, 3]); assert.equal(h.fatalities, 1); assert.equal(g.won, true);
});

test('co-op: independent players, partner revives next to the survivor, no early game over', () => {
  const g = arena(['volt', 'bruta']), [a, b] = g.heroes, x = [a.x, b.x]; for (let i = 0; i < 20; i++) g.update([{ right: true }, { left: true }]); assert.ok(a.x > x[0] && b.x < x[1]);
  a.lives = 1; a.inv = 0; hurtHero(a, 999, 1, g); run(g, 130); assert.equal(a.out, true); assert.ok(!g.over);
});

test('falling into a pit costs health and returns to safe ground', () => {
  const g = arena(), h = g.heroes[0]; run(g, 12); const safe = h.safe.x; h.x = 29 * 16; h.y = 260; run(g, 1); assert.equal(h.hp, 75); assert.equal(h.x, safe);
});

test('ranking keeps the eight best and survives without localStorage', () => {
  for (let i = 1; i <= 10; i++) Save.add({ name: 'T' + i, score: i * 100 }); assert.deepEqual(Save.ranking().map((e) => e.score), [1000, 900, 800, 700, 600, 500, 400, 300]); assert.equal(Save.qualifies(300), false); assert.equal(Save.qualifies(301), true);
});

test('every level can be cleared by every hero using only the controls', () => {
  for (const d of HEROES) for (let level = 0; level < 20; level++) { const r = [1, 2, 3, 4].some((seed) => play({ hero: d.id, level, seed, lives: 60, only: true, maxFrames: 60 * 300 }).log.length); assert.ok(r, `${d.id} level ${level + 1}`); }
});

test('the whole game can be won from the first level with three lives', () => {
  const r = HEROES.flatMap((d) => [1, 2].map((seed) => play({ hero: d.id, seed }))); assert.ok(r.some((x) => x.won), JSON.stringify(r.map((x) => x.level)));
  console.log('levels reached by the bot:', r.map((x) => (x.won ? 'WON' : x.level)).join(' '));
});

// scripted player that follows the lesson cards exactly as written
const near = (h, d, act) => { const dx = d.x - h.x; return Math.abs(dx) > 26 || Math.sign(dx) !== h.face ? { [dx > 0 ? 'right' : 'left']: true } : act; };
const SCRIPT = {
  walk: (t) => ({ right: t % 60 < 30, left: t % 60 >= 30 }), run: (t) => ({ right: t % 160 < 80, left: t % 160 >= 80 }), jump: (t) => ({ jump: t % 30 < 10 }), crouch: () => ({ down: true }),
  combo: (t, h, d) => near(h, d, { punch: t % 6 === 0 }), heavy: (t, h, d) => near(h, d, { heavy: t % 40 === 0 }), upper: (t, h, d) => near(h, d, { up: true, punch: t % 40 === 0 }),
  block: (t, h, d) => (Math.sign(d.x - h.x) !== h.face ? { [d.x > h.x ? 'right' : 'left']: true } : { block: true }),
  blink: (t, h) => ({ block: true, [h.face > 0 ? 'right' : 'left']: t % 40 === 20 || t % 40 === 24 }), special: (t) => ({ special: t % 20 === 5 }),
  cmd: (t) => ({ down: t % 40 < 4, right: t % 40 >= 4 && t % 40 < 7, punch: t % 40 === 7 }), fatality: (t, h, d) => near(h, d, { fatality: t % 10 === 0 }),
};

for (const d of HEROES) test(`guided level 1: ${d.id} completes the twelve lessons in order and the gate opens`, () => {
  const g = new Game({ heroes: [d.id], tutorial: true }), h = g.heroes[0], seen = []; run(g, 112);
  for (let i = 0; i < 60 * 120 && g.tut; i++) { const L = g.tut.lesson.id; if (seen.at(-1) !== L) seen.push(L); assert.ok(h.x + h.w <= g.tut.gate, 'the gate holds'); g.update([g.tut.okT ? {} : SCRIPT[L](g.tut.t, h, g.tut.d ?? h)]); }
  assert.deepEqual(seen, LESSONS.map((l) => l.id)); assert.equal(g.tut, null); assert.equal(g.world.lock, null); assert.equal(h.score, 0, 'practice does not score'); assert.equal(h.fatalities, 0); assert.equal(h.lives, 3);
  run(g, 200, { right: true }); assert.ok(h.x > 22 * 16, 'can leave the room');
});

test('guided level 1: a lesson waits for its own move, can be skipped, and only exists in level 1', () => {
  const g = new Game({ tutorial: true }); run(g, 112); for (let i = 0; i < 300; i++) g.update([{ punch: i % 8 === 0 }]); assert.equal(g.tut.lesson.id, 'walk');
  g.tut.finish(false); assert.equal(g.tut, null); assert.equal(g.world.lock, null); assert.equal(new Game({ tutorial: true, level: 1 }).tut, null);
});

const duel = (level, o = {}) => { const g = new Game({ level, ...o }), h = g.heroes[0]; g.phase = 'play'; h.x = g.arena.x0 + 90; g.cam.x = g.arena.x0; run(g, 140); return [g, h]; };

test('S18: from level 11 on rivals come in pairs, with shields or in relay; the Devourer closes level 20', () => {
  assert.equal(LEVELS[19].boss, 'devorador'); assert.ok(LEVELS.slice(0, 10).every((l) => typeof l.boss === 'string')); for (const l of LEVELS.slice(10, 19)) assert.ok(Array.isArray(l.boss) || l.ward, l.name); assert.ok(LEVELS.filter((l) => l.boss.length === 2).length >= 6);
});

test('S18: beating one of a pair enrages the other and does not end the level', () => {
  const [g, h] = duel(10); assert.equal(g.bosses.length, 2); const [a, b] = g.bosses; h.inv = 1e9; a.hp = 1; g.hitFoe(a, { dmg: 9, dir: 1, kind: 'special' }, h); assert.ok(a.dizzy > 0); assert.equal(b.dead, undefined); for (let i = 0; i < 400 && !a.dead; i++) run(g, 1);
  assert.equal(a.dead, true); assert.equal(g.phase, 'play'); assert.ok(b.rage && b.boost > 1); assert.equal(g.boss, b); assert.ok(g.world.lock);
  b.ghost = false; b.next(); b.hp = 1; g.hitFoe(b, { dmg: 9, dir: 1, kind: 'special' }, h); for (let i = 0; i < 500 && g.phase === 'play'; i++) run(g, 1); assert.equal(g.phase, 'clear');
});

test('S18: relay brings three rivals one after another', () => {
  const [g, h] = duel(18), seen = []; for (let i = 0; i < 6000 && g.phase === 'play'; i++) { h.hp = h.maxHp; h.inv = 9; const b = g.boss; assert.ok(g.bosses.filter((q) => !q.dead).length <= 1); if (!b.dead && !(b.intro > 0)) { if (seen.at(-1) !== b.kind) seen.push(b.kind); if (!b.dizzy) { b.ghost = false; b.hp = 1; g.hitFoe(b, { dmg: 9, dir: 1, kind: 'special' }, h); } } run(g, 1); }
  assert.deepEqual(seen, ['serpiente', 'centinela', 'oxido']); assert.equal(g.phase, 'clear');
});

test('S18: an energy shield takes the damage, heavy hits crack it faster, and it comes back', () => {
  const [g, h] = duel(12), b = g.boss, hp = b.hp; h.inv = 1e9; b.next(); g.hitFoe(b, { dmg: 10, dir: 1, kind: 'melee' }, h); assert.equal(b.ward, 100); g.hitFoe(b, { dmg: 10, dir: 1, kind: 'melee', heavy: true }, h); assert.equal(b.ward, 80); assert.equal(b.hp, hp); b.hp = 1; assert.equal(g.executable(b), false, 'no execution through a shield'); b.hp = hp;
  g.hitFoe(b, { dmg: 60, dir: 1, kind: 'melee', heavy: true }, h); assert.equal(b.ward, 0); assert.ok(b.stun > 0); b.ghost = false; g.hitFoe(b, { dmg: 10, dir: 1, kind: 'special' }, h); assert.ok(b.hp < hp); run(g, 1100); assert.equal(b.ward, 110);
});

test('S18: ambush rooms close, spawn every wave and open again', () => {
  const g = new Game({ level: 11 }), h = g.heroes[0]; g.phase = 'play'; g.pending = []; const q = g.hordes[0], waves = q.waves.length; h.x = q.x + 4; h.y = 150; let n = 0; run(g, 2); assert.ok(g.world.lock);
  for (let i = 0; i < 3000 && g.world.lock; i++) { h.inv = 9; for (const e of g.foes) { assert.ok(e.x >= g.world.lock.x0 && e.x + e.w <= g.world.lock.x1, 'nobody leaves the room'); if (i % 60 === 0) { n++; g.killFoe(e, h); } } run(g, 1); }
  assert.equal(g.world.lock, null); assert.ok(n >= waves * 3 - 1);
});

test('S18: stage hazards: meteors, avalanche, wind and faster belts', () => {
  const kinds = (lv, n = 500) => { const g = new Game({ level: lv }), s = new Set(); g.phase = 'play'; g.pending = []; for (let i = 0; i < n; i++) { g.heroes[0].inv = 9; run(g, 1); for (const q of g.shots) s.add(q.kind); } return s; };
  assert.ok(kinds(10).has('meteor')); assert.ok(kinds(15).has('snowball')); assert.ok(!kinds(0).size);
  const drift = (input) => { const g = new Game({ level: 14 }); g.phase = 'play'; g.pending = []; const h = g.heroes[0]; h.x = 60; let d = 0; for (let i = 0; i < 160; i++) { const x = h.x; run(g, 1, input); d += Math.abs(h.x - x); } return d; }; assert.ok(drift({}) > 40); assert.ok(drift({ down: true }) < 5, 'crouching resists');
  assert.ok(LEVELS[16].belt > 1.5 && LEVELS[9].dark && LEVELS[17].spores);
});
