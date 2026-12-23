import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js';
import { FOES } from '../src/sim/enemies.js';
import { HEROES, WEAPONS, WEAPON_ITEMS } from '../src/sim/data.js';

const ready = (o = {}) => { const w = new World({ levelIdx: 0, heroes: [0], ...o }); w.to('play'); w.spawns = []; const p = w.players[0]; p.inv = 0; return { w, p }; };
const run = (w, n, i = {}) => { for (let k = 0; k < n; k++) w.step([i]); };

test('heroes and foes meet the jam minimums and differ', () => {
  assert.ok(HEROES.length >= 3); assert.equal(new Set(HEROES.map((h) => h.abil)).size, HEROES.length);
  assert.ok(Object.keys(FOES).length >= 8); assert.ok(Object.values(FOES).some((f) => f.fly));
  for (const k of ['std', 'spread', 'laser', 'flame', 'rocket']) assert.ok(WEAPONS[k]);
});
test('a hit takes one health, grants temporary invulnerability and then wears off', () => {
  const { w, p } = ready(); const hp = p.hp;
  assert.equal(p.hurt(w, 1, 0), true); assert.equal(p.hp, hp - 1);
  assert.equal(p.hurt(w, 1, 0), false); assert.equal(p.hp, hp - 1);
  run(w, 140); assert.equal(p.inv, 0); assert.equal(p.hurt(w, 1, 0), true);
});
test('a game starts with three lives and ends after losing them', () => {
  const { w, p } = ready(); assert.equal(p.lives, 3);
  for (let n = 2; n >= 0; n--) { p.inv = 0; p.dash = 0; p.hurt(w, 99, 0); assert.equal(p.lives, n); run(w, 130); }
  assert.equal(w.state, 'over');
});
test('dying returns the hero to the last checkpoint', () => {
  const { w, p } = ready(); const cp = w.props.find((q) => q.t === 'cp');
  p.x = cp.x + 12; p.y = cp.y + cp.h; w.cam.x = cp.x - 200; run(w, 3); assert.equal(cp.on, 1);
  p.x += 60; p.inv = 0; p.hurt(w, 99, 0); run(w, 130);
  assert.ok(p.alive); assert.ok(Math.abs(p.x - (cp.x + 8)) < 6);
});
test('aiming covers eight directions and crouching lowers the hitbox', () => {
  const { w, p } = ready(); run(w, 5); const seen = new Set();
  for (const i of [{ r: 1 }, { l: 1 }, { u: 1 }, { u: 1, r: 1 }, { u: 1, l: 1 }, { d: 1, r: 1 }, { d: 1, l: 1 }]) { w.step([i]); seen.add(`${Math.sign(p.ax)},${Math.sign(p.ay)}`); }
  w.step([{ jump: 1, jumpP: 1 }]); run(w, 4, { jump: 1, d: 1 }); seen.add(`${Math.sign(p.ax)},${Math.sign(p.ay)}`);
  assert.equal(seen.size, 8);
  run(w, 90); run(w, 10, { d: 1 }); assert.ok(p.crouch); assert.ok(p.h < 28);
});
for (const k of ['std', ...WEAPON_ITEMS]) test(`weapon ${k} kills a foe`, () => {
  const { w, p } = ready(); run(w, 5); if (k !== 'std') p.give(w, k);
  const e = w.addFoe('turret', p.x + 50, p.y, {}); e.hp = 4; for (let n = 0; n < 200 && !e.gone; n++) { p.inv = 9; w.step([{ fire: 1 }]); }
  assert.ok(e.gone); assert.ok(p.score > 0); if (k !== 'std') assert.ok(p.ammo < WEAPONS[k].ammo);
});
test('power-ups: speed, protection, extra life and 100 credits', () => {
  const { w, p } = ready(); p.give(w, 'speed'); assert.ok(p.speedT > 0);
  p.give(w, 'shield'); const hp = p.hp; p.inv = 0; p.hurt(w, 1, 0); assert.equal(p.hp, hp);
  p.give(w, 'life'); assert.equal(p.lives, 4); for (let i = 0; i < 10; i++) p.give(w, 'gem'); assert.equal(p.lives, 5); assert.equal(p.coins, 0);
});
test('co-op: a fallen partner returns while the other survives', () => {
  const w = new World({ levelIdx: 0, heroes: [0, 1] }); w.to('play'); w.spawns = []; const [a, b] = w.players;
  b.inv = 0; b.hurt(w, 99, 0); assert.equal(b.alive, false); for (let i = 0; i < 120; i++) w.step([{}, {}]);
  assert.ok(a.alive && b.alive); assert.equal(b.lives, 2);
});
test('level mechanics: ice slides, belts push, low gravity floats', () => {
  const slide = (i) => { const { w, p } = ready({ levelIdx: i }); run(w, 60, { r: 1 }); const x = p.x; run(w, 40); return p.x - x; };
  assert.ok(slide(5) > slide(0) + 10);
  const air = (i) => { const { w, p } = ready({ levelIdx: i }); run(w, 5); w.step([{ jump: 1, jumpP: 1 }]); let n = 0; while (!p.ground && n < 300) { w.step([{ jump: 1 }]); n++; } return n; };
  assert.ok(air(8) > air(0) * 1.4);
  const { w, p } = ready({ levelIdx: 6 }); p.x = 12 * 16; const x = p.x; run(w, 30); assert.ok(p.x < x - 10);
});
