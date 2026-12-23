// On-screen controls for touch devices: floating 8-way stick on the left half, action buttons on the right.
// Only built in the browser (input.init passes the real document).

const CSS = `
.oot-touch{position:fixed;inset:0;z-index:50;display:none;pointer-events:none;touch-action:none;user-select:none;
  -webkit-user-select:none;-webkit-touch-callout:none;font-family:"Courier New",monospace;-webkit-tap-highlight-color:transparent}
.oot-zone{position:absolute;top:0;bottom:0;width:50%;pointer-events:auto;touch-action:none}
.oot-left{left:0}.oot-right{right:0}
.oot-stick{position:absolute;width:124px;height:124px;margin:-62px 0 0 -62px;border-radius:50%;
  left:calc(96px + env(safe-area-inset-left));top:calc(100% - 104px - env(safe-area-inset-bottom));
  border:3px dashed rgba(255,255,255,.4);background:radial-gradient(rgba(120,200,255,.2),rgba(16,22,52,.3));opacity:.4;transition:opacity .12s}
.oot-stick.on{opacity:1}
.oot-knob{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;
  background:rgba(150,215,255,.55);border:3px solid rgba(255,255,255,.75);box-shadow:0 0 0 3px rgba(0,0,0,.4)}
.oot-btn{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:50%;
  color:#fff;background:rgba(18,22,48,.45);border:4px solid rgba(255,255,255,.6);text-shadow:2px 2px 0 #000;letter-spacing:1px;
  box-shadow:inset -5px -5px 0 rgba(0,0,0,.35),inset 4px 4px 0 rgba(255,255,255,.14),0 0 0 3px rgba(0,0,0,.45)}
.oot-btn b{font-size:24px;line-height:1}
.oot-btn span{font-size:10px;font-weight:bold;margin-top:3px}
.oot-btn.on{background:rgba(255,206,84,.55);transform:scale(.93)}
.oot-fire{border-color:#ff6b5a}.oot-jump{border-color:#7dff9a}.oot-abil{border-color:#c48bff}.oot-swap{border-color:#5ad1ff}
.oot-pause{pointer-events:auto;touch-action:none;width:56px;height:56px;left:50%;margin-left:-28px;border-radius:14px;
  top:calc(6px + env(safe-area-inset-top))}
`;

// size and offsets (px) from the bottom-right corner, before safe-area insets.
const BTNS = [
  { id: 'fire', icon: '✸', label: 'FUEGO', size: 84, right: 110, bottom: 24 },
  { id: 'jump', icon: '▲', label: 'SALTO', size: 84, right: 16, bottom: 72 },
  { id: 'abil', icon: '★', label: 'HABILIDAD', size: 70, right: 40, bottom: 172 },
  { id: 'swap', icon: '⇄', label: 'CAMBIO', size: 58, right: 136, bottom: 132 },
];
const RADIUS = 50, DEAD = 14;

export function createTouch(doc, win) {
  const mk = (cls, parent) => { const e = doc.createElement('div'); e.className = cls; parent.appendChild(e); return e; };
  const style = doc.createElement('style');
  style.textContent = CSS;
  (doc.head || doc.body).appendChild(style);
  const root = mk('oot-touch', doc.body);
  const left = mk('oot-zone oot-left', root), right = mk('oot-zone oot-right', root);
  const base = mk('oot-stick', left), knob = mk('oot-knob', base);
  const btns = BTNS.map((b) => {
    const e = mk(`oot-btn oot-${b.id}`, right);
    e.innerHTML = `<b>${b.icon}</b><span>${b.label}</span>`;
    Object.assign(e.style, { width: `${b.size}px`, height: `${b.size}px`, right: `calc(${b.right}px + env(safe-area-inset-right))`, bottom: `calc(${b.bottom}px + env(safe-area-inset-bottom))` });
    if (b.size < 70) e.querySelector('span').style.fontSize = '8px';
    return { ...b, e };
  });
  const pause = mk('oot-btn oot-pause', root);
  pause.innerHTML = '<b>II</b><span>PAUSA</span>';
  pause.querySelector('span').style.fontSize = '8px';

  const state = { l: false, r: false, u: false, d: false, fire: false, jump: false, abil: false, swap: false, start: false };
  const hits = new Set();
  const owners = new Map();
  let stick = null;
  const buzz = () => { try { win.navigator?.vibrate?.(8); } catch { /* unsupported */ } };

  const setDirs = (dx, dy) => {
    const dist = Math.hypot(dx, dy);
    state.l = state.r = state.u = state.d = false;
    if (dist > DEAD) {
      const sec = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
      state.r = sec >= -1 && sec <= 1; state.l = Math.abs(sec) >= 3;
      state.d = sec >= 1 && sec <= 3; state.u = sec <= -1 && sec >= -3;
    }
  };
  const moveStick = (e) => {
    let dx = e.clientX - stick.x, dy = e.clientY - stick.y;
    const dist = Math.hypot(dx, dy);
    if (dist > RADIUS) { // floating: drag the origin along so reversing direction is instant
      stick.x += dx * (1 - RADIUS / dist); stick.y += dy * (1 - RADIUS / dist);
      dx = e.clientX - stick.x; dy = e.clientY - stick.y;
      base.style.left = `${stick.x}px`; base.style.top = `${stick.y}px`;
    }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    setDirs(dx, dy);
  };
  const endStick = () => {
    stick = null; setDirs(0, 0);
    base.classList.remove('on'); base.style.left = base.style.top = ''; knob.style.transform = '';
  };
  const grab = (zone, e) => { e.preventDefault(); try { zone.setPointerCapture(e.pointerId); } catch { /* synthetic */ } };

  left.addEventListener('pointerdown', (e) => {
    grab(left, e);
    if (stick) return;
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
    base.classList.add('on'); base.style.left = `${e.clientX}px`; base.style.top = `${e.clientY}px`;
    moveStick(e);
  });
  left.addEventListener('pointermove', (e) => { if (stick && e.pointerId === stick.id) moveStick(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) left.addEventListener(t, (e) => { if (stick && e.pointerId === stick.id) endStick(); });

  const which = (x, y) => {
    let best = null, bd = Infinity;
    for (const b of btns) {
      const r = b.e.getBoundingClientRect(), d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < r.width / 2 + 16 && d < bd) { best = b.id; bd = d; }
    }
    return best;
  };
  const sync = () => {
    const on = new Set(owners.values());
    for (const b of btns) {
      const now = on.has(b.id);
      if (now && !state[b.id]) { hits.add(b.id); buzz(); }
      state[b.id] = now; b.e.classList.toggle('on', now);
    }
  };
  right.addEventListener('pointerdown', (e) => { grab(right, e); owners.set(e.pointerId, which(e.clientX, e.clientY)); sync(); });
  right.addEventListener('pointermove', (e) => { if (owners.has(e.pointerId)) { owners.set(e.pointerId, which(e.clientX, e.clientY)); sync(); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) right.addEventListener(t, (e) => { owners.delete(e.pointerId); sync(); });

  pause.addEventListener('pointerdown', (e) => { e.preventDefault(); hits.add('start'); pause.classList.add('on'); buzz(); });
  for (const t of ['pointerup', 'pointercancel']) pause.addEventListener(t, () => pause.classList.remove('on'));
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  const release = () => { owners.clear(); sync(); endStick(); hits.clear(); };
  return {
    show(b) { root.style.display = b ? 'block' : 'none'; if (!b) release(); },
    /** Current held state plus actions pressed since the previous read. */
    read() { const out = { ...state, hits: new Set(hits) }; hits.clear(); return out; },
    release,
    destroy() { release(); root.remove(); style.remove(); },
  };
}
