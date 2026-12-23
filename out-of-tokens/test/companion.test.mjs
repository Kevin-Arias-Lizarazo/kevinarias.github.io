import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js';
import { Companion } from '../src/gfx/companion.js';
import { makeBot } from './bot.mjs';

test('the companion trails the hero at a readable distance and rests on solid ground', () => {
  const w = new World({ levelIdx: 0, heroes: [0] }), p = w.players[0]; w.god = true; w.to('play'); p.pet = 'clodito';
  const c = new Companion(p), bot = makeBot(), gaps = [];
  for (let i = 0; i < 900; i++) { w.step([bot(w, p)]); c.update(w); if (Math.abs(p.vx) > 1.8) gaps.push(Math.abs(p.x - c.x)); }
  gaps.sort((a, b) => a - b); const mid = gaps[gaps.length >> 1]; assert.ok(mid >= 28 && mid <= 46, `median gap ${mid}`);
  for (let i = 0; i < 90; i++) { w.step([{}]); c.update(w); }
  assert.ok(w.map.solidPx(c.x, c.y + 2) || w.map.atPx(c.x, c.y + 2) === 2, 'standing on something');
});
test('the companion never changes the simulation', () => {
  const w = new World({ levelIdx: 0, heroes: [0] }), p = w.players[0]; w.to('play'); p.pet = 'dipsi'; const c = new Companion(p);
  for (let i = 0; i < 30; i++) { w.step([{ r: 1 }]); const was = JSON.stringify([p.x, p.y, p.hp, p.score, w.foesList.length]); c.update(w); assert.equal(JSON.stringify([p.x, p.y, p.hp, p.score, w.foesList.length]), was); }
});
