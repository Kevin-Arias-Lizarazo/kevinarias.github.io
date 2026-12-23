import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/sim/levels.js';
import { play } from './bot.mjs';

test('there are ten levels with unique ids', () => { assert.equal(LEVELS.length, 10); assert.equal(new Set(LEVELS.map((l) => l.id)).size, 10); });

for (let i = 0; i < 10; i++) {
  for (const hero of [0, 2]) test(`level ${i + 1} (${LEVELS[i].id}) can be walked to the boss by hero ${hero}`, () => {
    const { w, n } = play({ levelIdx: i, heroes: [hero] }, { until: (w) => w.state === 'warn', max: 60 * 420, setup: (w) => { w.god = true; } });
    assert.equal(w.state, 'warn', `stuck at x=${Math.round(w.players[0].x / 16)} of ${w.level.arena.x / 16} after ${n} frames`);
  });
  test(`boss ${i + 1} can be defeated with the basic weapon and closes the level`, () => {
    const { w, n } = play({ levelIdx: i, heroes: [0] }, { until: (w) => w.state === 'clear', max: 60 * 360, setup: (w) => { w.god = true; w.to('play'); w.players[0].x = w.level.arena.x + 80; w.players[0].y = w.level.arena.gy; w.cam.x = w.level.arena.x; } });
    assert.equal(w.state, 'clear', `boss hp ${w.boss?.hp}/${w.boss?.max} after ${n} frames, phase ${w.boss?.phase}`);
    if (i === 9) assert.equal(w.boss.phase, 3);
    if (process.env.V) console.log(`boss ${i + 1} ${w.boss.name}: ${(n / 60).toFixed(0)}s`);
  });
}
