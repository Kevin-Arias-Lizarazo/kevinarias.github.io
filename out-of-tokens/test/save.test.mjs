import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSave, topTen, qualifies } from '../src/core/save.js';

test('a damaged or missing save falls back to defaults', () => {
  for (const raw of [null, '', '{', '[]', '5', '{"ranking":7,"diff":99,"music":"x"}']) { const s = parseSave(raw); assert.deepEqual(s.ranking, []); assert.equal(s.diff, 1); assert.equal(s.music, 0.7); }
});
test('valid scores survive and broken rows are dropped', () => {
  const s = parseSave(JSON.stringify({ ranking: [{ name: 'ANA', score: 900, level: 3, hero: 1 }, { name: 3, score: 1 }, null], reached: 4, muted: true }));
  assert.deepEqual(s.ranking, [{ name: 'ANA', score: 900, level: 3, hero: 1 }]); assert.equal(s.reached, 4); assert.equal(s.muted, true);
});
test('the ranking is sorted, limited to ten and ignores zero', () => {
  const list = Array.from({ length: 12 }, (_, i) => ({ name: `N${i}`, score: 1000 * i, level: 1, hero: 0 })), top = topTen(list);
  assert.equal(top.length, 10); for (let i = 1; i < 10; i++) assert.ok(top[i - 1].score >= top[i].score); assert.equal(qualifies(0), false);
});
