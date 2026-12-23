// Unified input: keyboard (solo / shared co-op), standard gamepads, touch overlay and pointer taps.
// poll() runs once per fixed 60 Hz step; presses that start and end between two polls still count.
import { W, H } from './util.js';
import { createTouch } from './touch.js';

const ACTIONS = ['l', 'r', 'u', 'd', 'jump', 'fire', 'abil', 'swap', 'lock', 'start'];
const EDGE = { jump: 'jumpP', fire: 'fireP', abil: 'abilP', swap: 'swapP', start: 'startP' };
const DEAD = 0.4, REPEAT_DELAY = 18, REPEAT_EVERY = 6;

/** Key codes (KeyboardEvent.code) and standard-gamepad button indices per action. */
export const bindings = {
  solo: {
    l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'],
    fire: ['KeyZ', 'KeyJ'], jump: ['KeyX', 'KeyK', 'Space'], abil: ['KeyC', 'KeyL'], swap: ['KeyV', 'KeyQ'],
    lock: ['ShiftLeft', 'ShiftRight'], start: ['Escape', 'KeyP'],
  },
  coop: [
    { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], fire: ['KeyF'], jump: ['KeyG'], abil: ['KeyH'], swap: ['KeyR'], lock: ['ShiftLeft'], start: ['Escape', 'KeyP'] },
    { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], fire: ['KeyK', 'Numpad1'], jump: ['KeyL', 'Numpad2'],
      abil: ['KeyI', 'Numpad3'], swap: ['KeyO', 'Numpad0'], lock: ['ShiftRight', 'Numpad5'], start: [] },
  ],
  menu: {
    up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
    ok: ['Enter', 'NumpadEnter', 'Space', 'KeyZ', 'KeyJ'], back: ['Escape', 'Backspace', 'KeyX'], start: ['Escape', 'KeyP'], mute: ['KeyM'],
  },
  // A jump, B ability, X/RT fire, Y swap, LB/RB/LT lock, Start pause, dpad 12-15.
  pad: { jump: [0], abil: [1], fire: [2, 7], swap: [3], lock: [4, 5, 6], start: [9], u: [12], d: [13], l: [14], r: [15] },
};
const GAME_KEYS = new Set([bindings.solo, ...bindings.coop, bindings.menu].flatMap((m) => Object.values(m).flat()));

const blankPlayer = () => ({ l: false, r: false, u: false, d: false, jump: false, fire: false, abil: false, swap: false, lock: false,
  jumpP: false, fireP: false, abilP: false, swapP: false, startP: false, firP: false });
const blankMenu = () => ({ up: false, down: false, left: false, right: false, ok: false, back: false, start: false, mute: false });

const held = new Set(), hit = new Set();
let text = '', pendingTap = null, wantTouch = false, touchUsed = false;
let env = null, canvas = null, touch = null, detach = [];
const prev = [{}, {}];
let padPrev = {};
const rep = { up: 0, down: 0, left: 0, right: 0 };

const keyHeld = (codes) => codes.some((c) => held.has(c) || hit.has(c));
const keyHit = (codes) => codes.some((c) => hit.has(c));

function readPads() {
  let list = [];
  try { list = Array.from(env?.navigator?.getGamepads?.() || []); } catch { /* blocked by permissions policy */ }
  return list.filter((p) => p && p.connected !== false);
}

function padState(p) {
  const btn = (i) => { const b = p.buttons?.[i]; return !!b && (typeof b === 'object' ? b.pressed || b.value > 0.5 : b > 0.5); };
  const s = {};
  for (const [a, idx] of Object.entries(bindings.pad)) s[a] = idx.some(btn);
  const ax = p.axes?.[0] || 0, ay = p.axes?.[1] || 0;
  if (Math.hypot(ax, ay) > DEAD) {
    const sec = Math.round(Math.atan2(ay, ax) / (Math.PI / 4)); // 0 right, 2 down, +-4 left, -2 up
    s.r ||= sec >= -1 && sec <= 1; s.l ||= Math.abs(sec) >= 3;
    s.d ||= sec >= 1 && sec <= 3; s.u ||= sec <= -1 && sec >= -3;
  }
  s.ok = btn(0); s.back = btn(1);
  s.any = (p.buttons || []).some((_, i) => btn(i));
  return s;
}
const mergePads = (list) => {
  const m = {};
  for (const s of list) for (const k in s) m[k] = m[k] || s[k];
  return m;
};

function updatePlayer(i, keys, pad, tch) {
  const p = input.players[i], was = prev[i];
  for (const a of ACTIONS) {
    const h = (keys ? keyHeld(keys[a]) : false) || !!pad?.[a] || !!tch?.[a];
    if (a in EDGE) p[EDGE[a]] = (h && !was[a]) || (keys ? keyHit(keys[a]) : false) || !!tch?.hits.has(a);
    if (a !== 'start') p[a] = h;
    was[a] = h;
  }
  p.firP = p.fireP;
}

function toCanvas(e) {
  if (!canvas?.getBoundingClientRect) return null;
  const r = canvas.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H) || 1;
  const x = (e.clientX - r.left - (r.width - W * s) / 2) / s, y = (e.clientY - r.top - (r.height - H * s) / 2) / s;
  return x >= 0 && y >= 0 && x <= W && y <= H ? { x: Math.round(x), y: Math.round(y) } : null;
}

function clearHeld() {
  held.clear(); hit.clear(); text = '';
  touch?.release();
}
const refreshTouch = () => touch?.show(wantTouch && touchUsed);
const isField = (t) => !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || t.isContentEditable);

export const input = {
  players: [blankPlayer(), blankPlayer()],
  menu: blankMenu(),
  any: false,
  coop: false,
  /** 'keyboard' | 'gamepad' | 'touch' | 'mouse' */
  lastDevice: 'keyboard',
  /** Characters typed since the last poll (name entry). */
  text: '',
  /** Tap/click edge in canvas coordinates (W x H) or null; also raises menu.ok when tapOk. */
  tap: null,
  tapOk: true,
  /** Last pointer position over the canvas. */
  pointer: { x: -1, y: -1 },
  bindings,

  /** Attaches listeners. env defaults to the browser global (window); tests pass a fake. */
  init(cv, e = globalThis) {
    for (const off of detach) off();
    detach = [];
    touch?.destroy();
    touch = null;
    clearHeld();
    canvas = cv; env = e;
    const doc = e.document;
    const on = (target, type, fn, opts) => { if (!target?.addEventListener) return; target.addEventListener(type, fn, opts); detach.push(() => target.removeEventListener(type, fn, opts)); };
    on(e, 'keydown', (ev) => {
      if (!ev.repeat) hit.add(ev.code);
      held.add(ev.code);
      input.lastDevice = 'keyboard';
      if (ev.key && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) text += ev.key;
      if (GAME_KEYS.has(ev.code) && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !isField(ev.target)) ev.preventDefault();
    });
    on(e, 'keyup', (ev) => held.delete(ev.code));
    on(e, 'blur', clearHeld);
    on(doc, 'visibilitychange', () => { if (doc.hidden) clearHeld(); });
    on(e, 'gamepadconnected', () => { input.lastDevice = 'gamepad'; });
    on(e, 'pointerdown', (ev) => {
      if (ev.pointerType === 'touch') { input.lastDevice = 'touch'; if (!touchUsed) { touchUsed = true; refreshTouch(); } }
      else input.lastDevice = 'mouse';
    }, { capture: true, passive: true });
    on(cv, 'pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      const pt = toCanvas(ev);
      if (pt) pendingTap = pt;
    });
    on(cv, 'pointermove', (ev) => { const pt = toCanvas(ev); if (pt) input.pointer = pt; });
    if (doc?.createElement && doc.body) { touch = createTouch(doc, e); refreshTouch(); }
  },

  /** Shows the on-screen controls in gameplay (only once a touch pointer was used). */
  setTouchVisible(b) { wantTouch = !!b; refreshTouch(); },

  poll() {
    const pads = readPads().map(padState);
    const all = mergePads(pads);
    if (all.any || all.l || all.r || all.u || all.d) input.lastDevice = 'gamepad';
    const tch = touch?.read() || null;
    const keys = input.coop ? bindings.coop : [bindings.solo, null];
    const padFor = input.coop ? (pads.length >= 2 ? [pads[0], pads[1]] : [null, pads[0] || null]) : [all, null];
    updatePlayer(0, keys[0], padFor[0], tch);
    updatePlayer(1, keys[1], padFor[1], null);

    const m = input.menu, mk = bindings.menu;
    const padEdge = (k) => !!all[k] && !padPrev[k];
    for (const [dir, pk] of [['up', 'u'], ['down', 'd'], ['left', 'l'], ['right', 'r']]) {
      const h = keyHeld(mk[dir]) || !!all[pk];
      if (keyHit(mk[dir])) rep[dir] = 0;
      rep[dir] = h ? rep[dir] + 1 : 0;
      const n = rep[dir];
      m[dir] = n === 1 || (n > REPEAT_DELAY && (n - REPEAT_DELAY - 1) % REPEAT_EVERY === 0);
    }
    input.tap = pendingTap; pendingTap = null;
    m.ok = keyHit(mk.ok) || padEdge('ok') || (input.tapOk && !!input.tap);
    m.back = keyHit(mk.back) || padEdge('back');
    m.start = keyHit(mk.start) || padEdge('start') || !!tch?.hits.has('start');
    m.mute = keyHit(mk.mute);
    input.any = hit.size > 0 || padEdge('any') || !!input.tap || (tch?.hits.size ?? 0) > 0;
    input.text = text;
    padPrev = all; hit.clear(); text = '';
  },
};
