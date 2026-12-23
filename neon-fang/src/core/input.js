// NEON FANG - keyboard, gamepads and multi-touch merged into one action map per player
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'punch', 'heavy', 'special', 'block', 'fatality'];
export const KEYS = {
  solo: { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], jump: ['Space'], punch: ['KeyJ', 'KeyZ'], heavy: ['KeyK', 'KeyX'], special: ['KeyL', 'KeyC'], block: ['KeyI', 'ShiftLeft', 'ShiftRight'], fatality: ['KeyU', 'KeyV'] },
  p1: { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space'], punch: ['KeyF'], heavy: ['KeyG'], special: ['KeyH'], block: ['KeyR'], fatality: ['KeyT'] },
  p2: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['Numpad0', 'KeyO'], punch: ['Numpad1', 'KeyJ'], heavy: ['Numpad2', 'KeyK'], special: ['Numpad3', 'KeyL'], block: ['Numpad4', 'KeyI'], fatality: ['Numpad5', 'KeyU'] },
};
// standard gamepad: A jump, X punch, Y heavy, B special, shoulders guard, right trigger fatality
const PAD = { jump: [0], punch: [2], heavy: [3], special: [1], block: [4, 5], fatality: [6, 7], left: [14], right: [15], up: [12], down: [13] };

export class Input {
  constructor(root) {
    this.down = new Set(); this.hit = new Set(); this.touch = {}; this.padPrev = []; this.device = 'keyboard';
    addEventListener('keydown', (e) => {
      if (!e.repeat) this.hit.add(e.code);
      this.down.add(e.code); this.device = 'keyboard'; this.onFirst?.();
      if (/^(Arrow|Space|Tab|Backspace|Numpad)/.test(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); this.touch = {}; this.onBlur?.(); });
    addEventListener('pointerdown', () => this.onFirst?.());
    if (root) this.bindTouch(root);
  }
  // any finger can slide across pad and buttons
  bindTouch(root) {
    const sync = (e) => {
      if (e.cancelable) e.preventDefault(); this.onFirst?.();
      const now = {}; this.device = 'touch';
      for (const t of e.touches) {
        const pad = root.querySelector('#pad').getBoundingClientRect();
        if (t.clientX < pad.right + 30 && t.clientY > pad.top - 40) {
          const x = (t.clientX - pad.left) / pad.width - 0.5, y = (t.clientY - pad.top) / pad.height - 0.5;
          if (x < -0.13) now.left = true; if (x > 0.13) now.right = true; if (y < -0.2) now.up = true; if (y > 0.2) now.down = true;
        } else { const b = document.elementFromPoint(t.clientX, t.clientY)?.closest?.('[data-a]'); if (b) now[b.dataset.a] = true; }
      }
      for (const a in now) if (!this.touch[a]) this.hit.add('touch:' + a);
      this.touch = now; root.querySelectorAll('[data-a]').forEach((b) => b.classList.toggle('on', !!now[b.dataset.a]));
    };
    for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) root.addEventListener(n, sync, { passive: false });
  }
  pads() { return [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected); }
  padAct(p, a) { if (!p) return false; const x = p.axes[0] ?? 0, y = p.axes[1] ?? 0; return PAD[a].some((i) => p.buttons[i]?.pressed) || (a === 'left' && x < -0.45) || (a === 'right' && x > 0.45) || (a === 'up' && y < -0.5) || (a === 'down' && y > 0.5); }

  // one entry per player. With two players and a single pad, the pad belongs to player 2
  players(n) {
    const pads = this.pads(); if (pads.some((p) => p.buttons.some((b) => b.pressed))) this.device = 'pad';
    const maps = n > 1 ? [KEYS.p1, KEYS.p2] : [KEYS.solo];
    return maps.map((m, i) => { const pad = n === 1 ? pads[0] : pads.length > 1 ? pads[i] : i === 1 ? pads[0] : null, o = {}; for (const a of ACTIONS) o[a] = m[a].some((k) => this.down.has(k)) || this.padAct(pad, a) || (i === 0 && !!this.touch[a]); return o; });
  }
  // menu edges for this frame
  menu() {
    const h = (...k) => k.some((c) => this.hit.has(c)), pads = this.pads(), edge = (i, a) => { const now = a === 'start' || a === 'select' ? !!pads[i]?.buttons[a === 'start' ? 9 : 8]?.pressed : this.padAct(pads[i], a), id = i + a, was = this.padPrev[id]; this.padPrev[id] = now; return now && !was; };
    const p = { up: 0, down: 0, left: 0, right: 0, jump: 0, special: 0, start: 0 }; pads.forEach((_, i) => { for (const a in p) if (edge(i, a)) p[a] = 1; });
    return {
      up: h('ArrowUp', 'KeyW', 'touch:up') || p.up, down: h('ArrowDown', 'KeyS', 'touch:down') || p.down, left: h('ArrowLeft', 'KeyA', 'touch:left') || p.left, right: h('ArrowRight', 'KeyD', 'touch:right') || p.right,
      ok: h('Enter', 'NumpadEnter', 'Space', 'KeyJ', 'KeyZ', 'touch:jump', 'touch:punch') || p.jump, back: h('Escape', 'Backspace', 'touch:heavy') || p.special, pause: h('Escape', 'KeyP', 'Enter', 'touch:pause') || p.start, mute: h('KeyM', 'touch:mute'), skip: h('Tab') || edge(0, 'select'), full: h('KeyF'),
    };
  }
  endFrame() { this.hit.clear(); }
}
