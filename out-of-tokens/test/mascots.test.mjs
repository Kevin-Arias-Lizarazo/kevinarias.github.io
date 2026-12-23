import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js';
import { MASCOTS } from '../src/sim/mascots.js';
import { parseSave } from '../src/core/save.js';

const arena = (levelIdx, o = {}) => {
  const freed = [], w = new World({ levelIdx, heroes: [0], onRescue: (id) => freed.push(id), ...o }), p = w.players[0], A = w.level.arena;
  w.god = true; w.to('play'); w.spawns = []; p.x = A.x + 80; p.y = A.gy; w.cam.x = A.x; for (let i = 0; i < 170; i++) w.step([{}]);
  assert.equal(w.state, 'boss'); return { w, p, freed };
};

test('each boss holds a different mascot and frees it once, only when beaten', () => {
  assert.equal(new Set(MASCOTS.map((m) => m.id)).size, 10);
  for (let i = 0; i < 10; i++) {
    const { w, freed } = arena(i); assert.equal(w.boss.captive, MASCOTS[i].id); assert.deepEqual(freed, []);
    w.boss.hp = 0; w.boss.dead = true; for (let n = 0; n < 420 && w.state !== 'clear'; n++) w.step([{}]);
    assert.equal(w.state, 'clear'); assert.deepEqual(freed, [MASCOTS[i].id]); assert.equal(w.rescue.id, MASCOTS[i].id);
  }
});
test('the credit eater steals credits on contact, never below zero', () => {
  const { w, p } = arena(4); w.god = false;
  for (const [had, left] of [[25, 15], [4, 0]]) { p.coins = had; p.hp = 4; p.inv = 0; w.boss.x = p.x; w.boss.y = p.y; w.boss.mode = 'arc'; w.boss.vx = w.boss.vy = 0; w.boss.up = false; w.boss.in = true; w.items = []; w.boss.step(w); assert.equal(p.coins, left); assert.equal(p.hp, 3); }
});
test('the usage eye answers sustained fire with a burst', () => {
  const { w } = arena(8); w.boss.wait = 9999; w.bullets = []; for (let n = 0; n < 200; n++) w.step([{}]); assert.equal(w.bullets.length, 0);
  let max = 0; for (let n = 0; n < 700; n++) { w.boss.wait = 9999; w.step([{ fire: 1 }]); max = Math.max(max, w.bullets.length); } assert.ok(max >= 10);
});
test('saved mascots are validated and older saves keep what they earned', () => {
  const s = parseSave(JSON.stringify({ reached: 5, unlocked: ['groki', 'nope', 'groki', 7], pets: ['groki', 'clodito'] }));
  assert.deepEqual(s.unlocked, ['groki']); assert.deepEqual(s.pets, ['groki', null]);
  const old = parseSave(JSON.stringify({ reached: 2 })); assert.deepEqual(old.unlocked, ['clodito', 'copilotin']); assert.deepEqual(old.pets, [null, null]);
  assert.deepEqual(parseSave(null).unlocked, []);
});
