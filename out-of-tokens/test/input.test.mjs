import test from 'node:test';
import assert from 'node:assert/strict';
import { input } from '../src/core/input.js';

function env() {
  const h = {}, dh = {};
  const pads = [];
  const on = (map) => ({ addEventListener(t, f) { (map[t] ||= []).push(f); }, removeEventListener(t, f) { map[t] = (map[t] || []).filter((g) => g !== f); } });
  const document = { hidden: false, ...on(dh) };
  const win = { ...on(h), navigator: { getGamepads: () => pads }, document };
  const fire = (map, t, e) => (map[t] || []).forEach((f) => f(e));
  const key = (type, code, extra = {}) => {
    const e = { type, code, key: extra.key ?? '', repeat: false, ctrlKey: false, metaKey: false, altKey: false, prevented: false, preventDefault() { this.prevented = true; }, ...extra };
    fire(h, type, e); return e;
  };
  return {
    win, pads,
    down: (c, x) => key('keydown', c, x), up: (c) => key('keyup', c),
    blur: () => fire(h, 'blur', {}),
    hide: () => { document.hidden = true; fire(dh, 'visibilitychange', {}); document.hidden = false; },
  };
}
const pad = (pressed = [], axes = [0, 0, 0, 0]) => ({ connected: true, mapping: 'standard', axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })) });
const setup = (coop = false) => { const e = env(); input.init(null, e.win); input.coop = coop; input.poll(); return e; };

test('press and release between two polls still registers one press', () => {
  const e = setup();
  e.down('KeyX'); e.up('KeyX');
  input.poll();
  assert.equal(input.players[0].jumpP, true);
  assert.equal(input.players[0].jump, true);
  assert.equal(input.any, true);
  input.poll();
  assert.equal(input.players[0].jumpP, false);
  assert.equal(input.players[0].jump, false);
});

test('held keys stay held and give a single edge', () => {
  const e = setup();
  e.down('KeyZ');
  input.poll();
  assert.equal(input.players[0].fireP, true); assert.equal(input.players[0].fire, true);
  input.poll();
  assert.equal(input.players[0].fireP, false); assert.equal(input.players[0].fire, true);
  e.up('KeyZ'); input.poll();
  assert.equal(input.players[0].fire, false);
});

test('solo keyboard: arrows or WASD, Z/J fire, X/K/Space jump, C/L ability, V/Q swap, Shift lock', () => {
  const e = setup();
  const p = input.players[0];
  for (const [code, k] of [['ArrowLeft', 'l'], ['KeyA', 'l'], ['ArrowRight', 'r'], ['KeyD', 'r'], ['ArrowUp', 'u'], ['KeyW', 'u'], ['ArrowDown', 'd'], ['KeyS', 'd'],
    ['KeyJ', 'fire'], ['KeyK', 'jump'], ['Space', 'jump'], ['KeyC', 'abil'], ['KeyL', 'abil'], ['KeyV', 'swap'], ['KeyQ', 'swap'], ['ShiftLeft', 'lock'], ['ShiftRight', 'lock']]) {
    e.down(code); input.poll();
    assert.equal(p[k], true, `${code} -> ${k}`);
    e.up(code); input.poll();
    assert.equal(p[k], false);
  }
  e.down('KeyP'); input.poll();
  assert.equal(p.startP, true); assert.equal(input.menu.start, true);
  e.up('KeyP');
  e.down('Escape'); input.poll();
  assert.equal(p.startP, true); assert.equal(input.menu.back, true);
  assert.equal(input.players[1].fire || input.players[1].l, false);
});

test('co-op keyboard splits WASD+FGHR and arrows+KLIO/numpad', () => {
  const e = setup(true);
  const [p1, p2] = input.players;
  e.down('KeyF'); e.down('KeyA'); e.down('ArrowRight'); e.down('KeyK'); e.down('Numpad2'); e.down('ShiftRight');
  input.poll();
  assert.equal(p1.fire, true); assert.equal(p1.l, true); assert.equal(p1.r, false); assert.equal(p1.jump, false); assert.equal(p1.lock, false);
  assert.equal(p2.fire, true); assert.equal(p2.r, true); assert.equal(p2.jump, true); assert.equal(p2.l, false); assert.equal(p2.lock, true);
  for (const c of ['KeyF', 'KeyA', 'ArrowRight', 'KeyK', 'Numpad2', 'ShiftRight']) e.up(c);
  e.down('KeyG'); e.down('KeyH'); e.down('KeyR'); e.down('ShiftLeft'); e.down('KeyI'); e.down('Numpad0'); e.down('KeyO');
  input.poll();
  assert.equal(p1.jumpP, true); assert.equal(p1.abilP, true); assert.equal(p1.swapP, true); assert.equal(p1.lock, true);
  assert.equal(p2.abilP, true); assert.equal(p2.swapP, true); assert.equal(p2.jump, false);
});

test('blur and visibilitychange clear held keys', () => {
  const e = setup();
  e.down('ArrowRight'); input.poll();
  assert.equal(input.players[0].r, true);
  e.blur(); input.poll();
  assert.equal(input.players[0].r, false);
  e.down('KeyZ'); input.poll();
  e.hide(); input.poll();
  assert.equal(input.players[0].fire, false);
});

test('preventDefault only on game keys, never with ctrl/meta', () => {
  const e = setup();
  assert.equal(e.down('ArrowUp').prevented, true);
  assert.equal(e.down('Space').prevented, true);
  assert.equal(e.down('KeyT').prevented, false);
  assert.equal(e.down('F5').prevented, false);
  assert.equal(e.down('KeyR', { ctrlKey: true }).prevented, false);
});

test('menu edges merge devices, repeat directions after 18 frames then every 6, M mutes', () => {
  const e = setup();
  e.down('ArrowDown');
  const hits = [];
  for (let f = 1; f <= 31; f++) { input.poll(); if (input.menu.down) hits.push(f); }
  assert.deepEqual(hits, [1, 19, 25, 31]);
  e.up('ArrowDown'); input.poll();
  e.down('Enter'); input.poll(); assert.equal(input.menu.ok, true); e.up('Enter');
  e.down('KeyM'); input.poll(); assert.equal(input.menu.mute, true);
  input.poll(); assert.equal(input.menu.mute, false);
  e.up('KeyM');
  e.pads[0] = pad([0]); input.poll(); assert.equal(input.menu.ok, true);
  e.pads[0] = pad([1]); input.poll(); assert.equal(input.menu.back, true);
  e.pads[0] = pad([9]); input.poll(); assert.equal(input.menu.start, true);
  e.pads[0] = pad([], [0, -1]); input.poll(); assert.equal(input.menu.up, true);
});

test('typed characters are exposed per poll for name entry', () => {
  const e = setup();
  e.down('KeyA', { key: 'a' }); e.down('Digit7', { key: '7' }); input.poll();
  assert.equal(input.text, 'a7');
  input.poll(); assert.equal(input.text, '');
});

test('gamepad mapping: buttons, stick 8-way, solo/co-op assignment, null entries and hot-plug', () => {
  const e = setup();
  const [p1, p2] = input.players;
  e.pads.push(null, pad([0]));
  input.poll();
  assert.equal(p1.jumpP, true); assert.equal(input.lastDevice, 'gamepad');
  e.pads[1] = pad([2]); input.poll(); assert.equal(p1.fireP, true); assert.equal(p1.jump, false);
  e.pads[1] = pad([7]); input.poll(); assert.equal(p1.fire, true);
  e.pads[1] = pad([1]); input.poll(); assert.equal(p1.abilP, true);
  e.pads[1] = pad([3]); input.poll(); assert.equal(p1.swapP, true);
  for (const b of [4, 5, 6]) { e.pads[1] = pad([b]); input.poll(); assert.equal(p1.lock, true, `lock ${b}`); }
  e.pads[1] = pad([9]); input.poll(); assert.equal(p1.startP, true);
  e.pads[1] = pad([], [0.8, -0.8]); input.poll();
  assert.deepEqual([p1.l, p1.r, p1.u, p1.d], [false, true, true, false], 'up-right diagonal');
  e.pads[1] = pad([], [0.2, 0.1]); input.poll();
  assert.deepEqual([p1.l, p1.r, p1.u, p1.d], [false, false, false, false], 'deadzone');
  e.pads[1] = pad([14]); input.poll(); assert.equal(p1.l, true);
  e.pads[1] = pad([], [-1, 0.05]); input.poll(); assert.deepEqual([p1.l, p1.u, p1.d], [true, false, false]);

  input.coop = true;
  e.pads[1] = pad([0]); input.poll();
  assert.equal(p2.jump, true, 'one pad in co-op drives P2'); assert.equal(p1.jump, false);
  e.down('KeyG'); input.poll(); assert.equal(p1.jump, true, 'keyboard P1 keeps co-op keys'); e.up('KeyG');
  e.pads[2] = pad([2]); input.poll();
  assert.equal(p1.jump, true, 'pad0 = P1'); assert.equal(p2.fire, true, 'pad1 = P2'); assert.equal(p2.jump, false);
  e.pads[1] = null; e.pads[2] = null; input.poll();
  assert.equal(p1.jump || p2.fire, false, 'unplugged pads release');
});
