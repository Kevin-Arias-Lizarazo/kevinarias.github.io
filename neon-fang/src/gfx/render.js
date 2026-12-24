// NEON FANG - draws a Game state: world, actors, effects and HUD. Reads the sim, never writes it.
import { VIEW_W as W, VIEW_H as H, TILE, clamp, cx, cy } from '../sim/constants.js';
import { hazardState } from '../sim/world.js';
import { WEAPONS, MOVES, FURY, furious, armOf } from '../sim/hero.js';
import { LEVELS } from '../sim/levels.js';
import { bossLook } from '../sim/bosses.js';
import { stage } from '../sim/fatality.js';
import { tipFor } from '../sim/tutorial.js';
import { shieldUp } from '../sim/enemies.js';
import { Pix, cached, silhouette, mix } from './pix.js';
import { figure, heroPose, enemyPose, namedPose, OX, OY } from './rig.js';
import { minion, hand } from './monsters.js';
import { makeBackdrop, paintLevel, drawLive, drawWeather, THEMES } from './scenery.js';
import { text } from './font.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function glowSprite(color) {
  return cached('glow' + color, () => { const [c, g] = canvas(64, 64), n = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${n},.75)`); gr.addColorStop(0.35, `rgba(${n},.28)`); gr.addColorStop(1, `rgba(${n},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; });
}
let vig = null;
function vignette() {
  if (vig) return vig;
  const [c, g] = canvas(W, H), gr = g.createRadialGradient(W / 2, H / 2, 90, W / 2, H / 2, 240); gr.addColorStop(0, 'rgba(6,2,20,0)'); gr.addColorStop(1, 'rgba(6,2,20,.62)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); return (vig = c);
}
const ICON = {
  heart: ['#ff4a6a', '♥'], energy: ['#5ad0ff', 'E'], speed: ['#ffe14d', '>'], armor: ['#7fffd0', '#'], life: ['#5aff7a', '+'], katana: ['#dfe8f8', 'K'], lanza: ['#ffb03a', 'L'], mazo: ['#ff7a4a', 'M'],
};

const DIRS = { left: '←', right: '→', up: '↑', down: '↓' };
const LABELS = {
  keyboard: { ...DIRS, jump: 'ESPACIO', punch: 'J', heavy: 'K', special: 'L', block: 'I', fatality: 'U' },
  coop: { ...DIRS, left: 'A', right: 'D', up: 'W', down: 'S', jump: 'ESPACIO', punch: 'F', heavy: 'G', special: 'H', block: 'R', fatality: 'T' },
  pad: { ...DIRS, jump: 'A', punch: 'X', heavy: 'Y', special: 'B', block: 'LB', fatality: 'LT' },
  touch: { ...DIRS, jump: 'SALTO', punch: 'GOLPE', heavy: 'FUERTE', special: 'ESP', block: 'BLOQ', fatality: 'FAT' },
};
const wrap = (s, n) => s.split(' ').reduce((l, w) => { if ((l[l.length - 1] + ' ' + w).length > n) l.push(w); else l[l.length - 1] += (l[l.length - 1] ? ' ' : '') + w; return l; }, ['']);
const hh2 = (g, b) => g.nearestHero(b) ?? g.heroes[0];

export class Renderer {
  constructor(ctx) { this.ctx = ctx; this.level = -1; this.ghost = {}; }

  prepare(g) {
    if (this.world === g.world) return;
    this.world = g.world; this.theme = g.level.theme; this.back = makeBackdrop(this.theme); this.map = paintLevel(g.world, this.theme); this.ghost = {};
  }
  glow(x, y, r, color, a = 1) { const c = this.ctx; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  sprite(img, x, y, ox, oy, face = 1, alpha = 1) {
    const c = this.ctx; c.globalAlpha = alpha; c.save(); c.translate(Math.round(x), Math.round(y)); if (face < 0) c.scale(-1, 1); c.drawImage(img, -ox, -oy); c.restore(); c.globalAlpha = 1;
  }
  rect(x, y, w, h, col) { this.ctx.fillStyle = col; this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  ring(x, y, r, w, col, a = 1) { const c = this.ctx; c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.stroke(); c.globalAlpha = 1; }
  // crescent-shaped blade trail
  swoosh(x, y, face, r, a0, a1, thick, col, alpha) {
    const c = this.ctx, n = Math.ceil(r * Math.abs(a1 - a0) * 0.8) + 2; c.globalAlpha = alpha;
    for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + (a1 - a0) * k, w = Math.sin(k * Math.PI * 0.85 + 0.25) * thick * k + 1; for (let q = 0; q < w; q++) { c.fillStyle = q > w * 0.6 ? col : q > w * 0.25 ? mix(col, '#ffffff', 0.55) : '#ffffff'; c.fillRect(Math.round(x + face * Math.cos(a) * (r - q)), Math.round(y + Math.sin(a) * (r - q) * 0.86), 2, 2); } }
    c.globalAlpha = 1;
  }

  draw(g, frame) {
    this.prepare(g);
    const c = this.ctx, sh = g.shakeT > 0 ? Math.min(6, g.shakeT * 0.55) : 0;
    const X = Math.round(g.cam.x + (Math.random() - 0.5) * sh * 2), Y = Math.round(clamp(g.cam.y + (Math.random() - 0.5) * sh, 0, 24));
    this.X = X; this.Y = Y; this.f = frame;
    const cine = (this.cine = g.cine);
    this.back(c, X, Y, cine ? Math.min(0.82, cine.t / 24) : 0);
    c.save(); c.translate(-X, -Y);
    this.propsBack(g);
    c.restore();
    if (cine) c.globalAlpha = Math.max(0.12, 1 - cine.t / 24);
    c.drawImage(this.map, X, Y, W, H, 0, 0, W, H);
    drawLive(c, g.world, this.theme, X, Y, g.world.time);
    c.globalAlpha = 1;
    c.save(); c.translate(-X, -Y);
    if (!cine) { this.hazards(g); this.movers(g); this.props(g); this.items(g); }
    if (g.tut && !cine) this.gate(g);
    if (!cine) for (const s of g.spikes) this.spike(s);
    for (const f of g.fxs) if (f.k === 'corpse') this.corpse(f);
    if (cine) this.fatality(g); else {
      for (const e of g.foes) { e.isBoss ? this.boss(e, g) : this.foe(e); if (g.executable(e)) this.prompt(e, g); }
      for (const h of g.heroes) if (!h.out) this.hero(h, g);
    }
    if (!cine) for (const s of g.shots) this.shot(s);
    this.effects(g);
    for (const p of g.parts) this.rect(p.x, p.y, p.s, p.s, p.color === 'dust' ? (p.life > 10 ? '#fff4e0' : '#b8a8a0') : p.color);
    for (const p of g.pops) { c.globalAlpha = clamp((p.big ? 54 - p.t : 34 - p.t) / 10, 0, 1); text(c, p.s, clamp(p.x, X + 20, X + W - 20), Math.max(Y + 38, p.y - (p.big ? Math.min(12, p.t) : p.t * 0.6)), { al: 'c', c: p.color }); c.globalAlpha = 1; }
    c.restore();
    if (!cine) { drawWeather(c, this.theme, frame, X); if (g.level.wind) this.windLines(g); if (g.level.dark) this.darkness(g); }
    c.drawImage(vignette(), 0, 0);
    if (g.flashT > 0) { c.globalAlpha = Math.min(0.75, g.flashT / 14); this.rect(0, 0, W, H, g.flashC); c.globalAlpha = 1; }
    if (cine) this.fatalityOverlay(g); else this.hud(g, frame);
  }

  // ------------------------------------------------------------------ scenery entities
  propsBack(g) {
    const c = this.ctx, T = THEMES[this.theme];
    for (const p of g.props) {
      if (p.x < this.X - 60 || p.x > this.X + W + 60) continue;
      if (p.k === 'window') { this.rect(p.x - 3, p.y - 3, 32, 36, '#0a0618'); this.rect(p.x - 2, p.y - 2, 30, 34, mix(T.t, '#ffffff', 0.12)); this.rect(p.x + 1, p.y + 1, 24, 28, '#120a24'); if (!p.used) { this.rect(p.x + 2, p.y + 2, 22, 26, '#ffb85a'); this.rect(p.x + 12, p.y + 2, 2, 26, '#6a4438'); this.rect(p.x + 2, p.y + 13, 22, 2, '#6a4438'); if (this.f % 90 < 46) { this.rect(p.x + 7, p.y + 10, 11, 18, '#3a2040'); this.rect(p.x + 9, p.y + 13, 6, 2, '#ff3a4a'); } } else { this.rect(p.x + 2, p.y + 2, 5, 4, '#9ad8ff'); this.rect(p.x + 18, p.y + 22, 6, 5, '#9ad8ff'); } this.rect(p.x - 4, p.y + 30, 34, 4, mix(T.t, '#ffffff', 0.3)); }
      if (p.k === 'tank') { this.rect(p.x - 1, p.y - 1, 28, 47, '#0a0618'); this.rect(p.x, p.y, 26, 46, '#1c8a5c'); this.rect(p.x + 2, p.y + 6, 3, 34, '#a0ffd0'); this.rect(p.x + 8, p.y + 14 + Math.sin(this.f * 0.04 + p.x) * 2, 11, 9, '#0c3a28'); this.rect(p.x + 10, p.y + 22 + Math.sin(this.f * 0.04 + p.x) * 2, 7, 14, '#0c3a28'); this.rect(p.x + 14, p.y + 17 + Math.sin(this.f * 0.04 + p.x) * 2, 3, 2, '#ff5ad0'); for (let i = 0; i < 4; i++) this.rect(p.x + 6 + i * 5, p.y + 38 - ((this.f * 0.5 + i * 11) % 32), 2, 2, '#d0ffe8'); this.rect(p.x - 3, p.y - 1, 32, 6, '#7a94a0'); this.rect(p.x - 3, p.y + 40, 32, 6, '#7a94a0'); this.glow(p.x + 13, p.y + 23, 34, '#3aff9a', 0.4); }
      if (p.k === 'check') { const y = p.y, on = p.on; this.rect(p.x + 4, y - 1, 5, 36, '#0a0618'); this.rect(p.x + 5, y, 3, 34, '#b8c4d8'); this.rect(p.x + 1, y + 31, 11, 4, '#5a6478'); const col = on ? '#5affb0' : '#7a6a90'; for (let i = 0; i < 16; i++) { const o = on ? Math.sin(i * 0.5 - this.f * 0.16) * 1.6 : i * 0.25; this.rect(p.x + 8 + i, y + 2 + o, 1, 11 - i * 0.2, i % 5 === 0 ? mix(col, '#ffffff', 0.4) : col); } if (on) { this.glow(p.x + 12, y + 8, 26, '#5affb0', 0.6); } }
    }
    c.globalAlpha = 1;
  }
  props(g) {
    for (const p of g.props) {
      if (p.k !== 'crate' && p.k !== 'barrel') continue;
      if (p.flash > 0) p.flash--;
      const img = cached('prop' + p.k + !!p.drop, () => { const q = new Pix(20, 20); if (p.k === 'crate') { q.box(2, 2, 16, 16, '#b8783a'); q.box(4, 4, 12, 12, '#8a5228'); q.line(4, 4, 15, 15, '#d89a54', 2); q.line(4, 14, 14, 4, '#d89a54', 2); if (p.drop) { q.ball(10, 10, 4, 4, '#ffd23a'); } } else { q.limb(10, 5, 10, 15, 6, 6, '#d8382a'); q.flat(4, 7, 12, 1, '#7a1c1c'); q.flat(4, 13, 12, 1, '#7a1c1c'); q.poly([[10, 6], [14, 13], [6, 13]], '#ffd23a', 3); q.flat(10, 8, 1, 3, '#2a0a10'); } q.outline(); return q.canvas(); });
      this.sprite(p.flash ? silhouette(img, '#ffffff') : img, p.x + 8, p.y + 16, 10, 18);
    }
  }
  movers(g) {
    for (const m of g.world.movers) {
      const T = THEMES[this.theme], sh = m.fallT > 0 && m.fallT < 29 ? (Math.random() - 0.5) * 2 : 0, x = m.x + sh, col = m.kind === 'fall' ? '#a8643a' : mix(T.t, '#c8d8f8', 0.35);
      if (m.kind !== 'fall') { this.glow(x + m.w / 2, m.y + 12, 26, '#5ad0ff', 0.5); this.rect(x + 6, m.y + 9, 6, 4, '#3a4460'); this.rect(x + m.w - 12, m.y + 9, 6, 4, '#3a4460'); this.rect(x + 7, m.y + 12, 4, 2 + this.f % 4, '#8af0ff'); this.rect(x + m.w - 11, m.y + 12, 4, 2 + this.f % 4, '#8af0ff'); }
      this.rect(x - 1, m.y - 1, m.w + 2, 11, '#0a0618'); this.rect(x, m.y, m.w, 9, col); this.rect(x, m.y, m.w, 2, mix(col, '#ffffff', 0.55)); this.rect(x, m.y + 7, m.w, 2, mix(col, '#0a0420', 0.45));
      if (m.kind === 'fall') for (let i = 5; i < m.w; i += 9) this.rect(x + i, m.y + 3, 1, 5, '#5a2c1c'); else for (let i = 3; i < m.w - 4; i += 8) this.rect(x + i, m.y + 4, 4, 2, '#ffc83a');
    }
  }
  hazards(g) {
    const t = g.world.time;
    for (const z of g.world.hazards) {
      if (z.x < this.X - 40 || z.x > this.X + W + 40) continue;
      const s = hazardState(z, t), b = s.box;
      if (z.k === 'flame' || z.k === 'geyser') {
        const ge = z.k === 'geyser', a = ge ? '#7aff3a' : '#ff7a1a', hi = ge ? '#eaffb0' : '#fff0a0';
        this.rect(z.x - 9, z.y - 4, 18, 5, '#0a0618'); this.rect(z.x - 8, z.y - 3, 16, 3, '#6a7084'); if (s.warn && t % 8 < 4) { this.rect(z.x - 6, z.y - 4, 12, 1, hi); this.glow(z.x, z.y - 4, 16, a, 0.8); }
        if (b.h > 3) { for (let i = 0; i < b.h; i += 2) { const k = i / b.h, w = (ge ? 4 : 6) * (1 - k * 0.55) + Math.sin(t * 0.7 + i * 0.6) * 1.8; this.rect(z.x - w, z.y - i - 3, w * 2, 2, a); this.rect(z.x - w * 0.5, z.y - i - 3, w, 2, k < 0.7 ? hi : a); } this.glow(z.x, z.y - b.h / 2, b.h * 0.8, a, 0.7); }
      } else if (z.k === 'laser') {
        const top = z.y - z.h; for (const y of [top - 4, z.y - 5]) { this.rect(z.x - 6, y, 12, 6, '#0a0618'); this.rect(z.x - 5, y + 1, 10, 4, '#8a94ac'); this.rect(z.x - 2, y + 2, 4, 2, s.on || s.warn && t % 8 < 4 ? '#ff3a5a' : '#4a1424'); }
        if (s.on) { this.glow(z.x, z.y - z.h / 2, 20, '#ff2a4a', 0.6); this.ctx.globalAlpha = 0.5; this.rect(z.x - 3, top, 6, z.h - 4, '#ff2a4a'); this.ctx.globalAlpha = 1; this.rect(z.x - 1 - (t % 3 === 0), top, 2 + (t % 3 === 0 ? 1 : 0), z.h - 4, '#ffd8e0'); } else if (s.warn && t % 6 < 3) this.rect(z.x, top, 1, z.h, 'rgba(255,60,90,.6)');
      } else if (z.k === 'crusher') {
        this.rect(z.x - 4, 0, 8, b.y + 2, '#0a0618'); this.rect(z.x - 3, 0, 6, b.y + 2, '#8a94ac'); this.rect(z.x - 3, 0, 2, b.y + 2, '#c8d0e0'); const wx = s.warn ? (t % 4 < 2 ? 1 : -1) : 0;
        this.rect(b.x - 1 + wx, b.y - 1, b.w + 2, b.h + 2, '#0a0618'); this.rect(b.x + wx, b.y, b.w, b.h, '#6a6478'); this.rect(b.x + wx, b.y, b.w, 2, '#b8b0c8'); this.rect(b.x + wx, b.y + b.h - 6, b.w, 6, '#ffc82a'); for (let i = 0; i < b.w; i += 8) this.rect(b.x + i + wx, b.y + b.h - 6, 4, 6, '#2a1c28'); this.rect(b.x + b.w / 2 - 3 + wx, b.y + 5, 6, 5, s.warn || s.on ? '#ff3a3a' : '#5a2a34');
        this.ctx.globalAlpha = 0.25; this.rect(b.x, z.y - 1, b.w, 1, '#000000'); this.ctx.globalAlpha = 1;
      } else if (z.k === 'icicle') { // hanging rock that holds the spike
        const rk = mix(THEMES[this.theme].t, '#0a0420', 0.25); this.rect(z.x - 13, 0, 26, z.y, '#0a0618'); this.rect(z.x - 12, 0, 24, z.y - 1, rk); this.rect(z.x - 12, 0, 3, z.y - 1, mix(rk, '#ffffff', 0.25)); for (let i = 6; i < z.y; i += 13) this.rect(z.x - 6 + (i * 7) % 12, i, 5, 2, mix(rk, '#0a0420', 0.4));
        if (z.broken) continue; const x = z.x + (z.shake && !z.drop ? (t % 4 < 2 ? 1 : -1) : 0), y = b.y; this.rect(x - 6, y - 1, 12, 3, '#0a0618'); for (let i = 0; i < 18; i++) { const w = 5 * (1 - i / 18); const cave = this.theme.startsWith('cave'); this.rect(x - w - 1, y + i, w * 2 + 2, 1, '#0a0618'); this.rect(x - w, y + i, w * 2, 1, cave ? '#8a6aa8' : '#9adcff'); this.rect(x - w, y + i, Math.max(1, w * 0.7), 1, cave ? '#c8a8e0' : '#ffffff'); } }
    }
  }
  items(g) {
    for (const it of g.items) {
      const [col, ch] = ICON[it.kind], y = it.y - 9 + Math.sin((it.t + it.x) * 0.08) * 2; this.glow(it.x, y, 18, col, 0.65);
      this.rect(it.x - 7, y - 6, 14, 13, '#0a0618'); this.rect(it.x - 6, y - 7, 12, 15, '#0a0618'); this.rect(it.x - 6, y - 6, 12, 13, col); this.rect(it.x - 6, y - 6, 12, 2, mix(col, '#ffffff', 0.6)); this.rect(it.x - 4, y - 3, 8, 8, '#1a1030'); text(this.ctx, ch, it.x - 2, y - 2, { c: '#ffffff', o: null });
    }
  }
  spike(s) {
    if (s.t < s.warn) { const c = s.t % 6 < 3 ? '#ffe14d' : '#ff5a3a'; this.rect(s.x - 10, s.y - 2, 20, 2, c); for (let i = 0; i < 3; i++) this.rect(s.x - 7 + i * 6, s.y - 4 - Math.random() * 6, 2, 2, '#8a6a3a'); return; }
    if (s.kind !== 'vine') { const vo = s.kind === 'void', q = 56 * s.k, a = vo ? '#ff3a5a' : '#7ad0ff'; this.glow(s.x, s.y - q / 2, 26, a, 0.6 * s.k); for (const [o, m] of [[-7, 0.55], [6, 0.7], [0, 1]]) for (let i = 0; i < q * m; i++) { const w = 5 * (1 - i / (q * m)) + 0.6; this.rect(s.x + o - w - 1, s.y - i - 1, w * 2 + 2, 1, '#0a0618'); this.rect(s.x + o - w, s.y - i - 1, w * 2, 1, vo ? '#5a0c2c' : '#8adcff'); this.rect(s.x + o - w, s.y - i - 1, Math.max(1, w * 0.7), 1, vo ? a : '#ffffff'); } return; }
    const h = 60 * s.k; for (let i = 0; i < h; i++) { const w = 7 * (1 - i / 62) + 1, o = Math.sin((h - i) * 0.12) * 3; this.rect(s.x + o - w - 1, s.y - h + (h - i) - 0, w * 2 + 2, 1, '#0a0618'); this.rect(s.x + o - w, s.y - i, w * 2, 1, i % 9 < 2 ? '#c8f07a' : '#4a9a3a'); this.rect(s.x + o - w, s.y - i, Math.max(1, w * 0.6), 1, '#8ad85a'); }
  }

  // ------------------------------------------------------------------ actors
  // key cap over a rival that can be executed right now
  prompt(e, g) {
    const x = cx(e), y = e.y - (e.dizzy > 0 ? 40 : 26) - (this.f % 20 < 10 ? 1 : 0), k = (LABELS[this.device] ?? LABELS.keyboard).fatality, w = k.length * 6 + 7;
    const near = g.living().filter((h) => Math.abs(cx(h) - x) < 90); if (!near.length) return;
    if (!near.some((h) => h.energy >= 100)) { const q = Math.max(...near.map((h) => h.energy)) / 100; this.rect(x - 11, y + 5, 22, 5, '#05020e'); this.rect(x - 10, y + 6, 20, 3, '#3a2c5c'); this.rect(x - 10, y + 6, 20 * q, 3, '#8a94a8'); return; } // bar still charging
    this.rect(x - w / 2 - 1, y - 1, w + 2, 14, '#05020e'); this.rect(x - w / 2, y, w, 12, '#ff2a4a'); this.rect(x - w / 2, y, w, 1, '#ffb0b8'); text(this.ctx, k, x + 0.5, y + 4, { al: 'c', c: '#ffffff', o: null }); this.rect(x - 1, y + 13, 3, 2, '#ff2a4a');
  }
  // energy shield: hexagon shell that thins out as it cracks
  shell(e, r) {
    const c = this.ctx, x = cx(e), y = cy(e), k = clamp(e.ward / (e.maxWard || 18), 0, 1); this.glow(x, y, r * 1.5, '#5ae0ff', 0.25 + k * 0.35);
    c.globalAlpha = 0.45 + k * 0.5; c.strokeStyle = this.f % 14 < 7 ? '#7fe8ff' : '#c8f8ff'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * 1.0472 + 0.52; c.lineTo(Math.round(x + Math.cos(a) * r) + 0.5, Math.round(y + Math.sin(a) * r * 1.15) + 0.5); } c.stroke();
    for (let i = 0; i < 6 * k; i++) { const a = i * 1.0472 + this.f * 0.04; this.rect(x + Math.cos(a) * r - 1, y + Math.sin(a) * r * 1.15 - 1, 3, 3, '#ffffff'); } c.globalAlpha = 1;
  }
  windLines(g) { const w = g.gust ?? 0; if (Math.abs(w) < 0.2) return; for (let i = 0; i < 22; i++) { const s = 5 + (i % 4), l = Math.abs(w) * (16 + (i % 5) * 7), x = (((i * 97 + this.f * s * Math.sign(w)) % 460) + 460) % 460 - 40; this.ctx.globalAlpha = 0.2 + Math.abs(w) * 0.35; this.rect(x, (i * 53) % H, l, 1, '#ffe8d0'); } this.ctx.globalAlpha = 1; }
  // only what gives light can be seen
  darkness(g) {
    if (!this.veil) this.veil = canvas(W, H); const [vc, v] = this.veil, boss = g.bosses.length > 0;
    v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, W, H); v.fillStyle = boss ? 'rgba(4,2,16,.72)' : 'rgba(4,2,16,.93)'; v.fillRect(0, 0, W, H); v.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { const q = v.createRadialGradient(x, y, r * 0.25, x, y, r); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); v.fillStyle = q; v.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const h of g.living()) hole(cx(h) - this.X, cy(h) - this.Y, (boss ? 120 : 84) + Math.sin(this.f * 0.07) * 4); for (const s of g.shots) hole(s.x - this.X, s.y - this.Y, 34); for (const i of g.items) hole(i.x - this.X, i.y - 9 - this.Y, 26); for (const f of g.fxs) if (f.k !== 'corpse') hole(f.x - this.X, f.y - this.Y, 40); for (const p of g.props) if (p.k === 'check') hole(p.x + 10 - this.X, p.y + 12 - this.Y, p.on ? 60 : 26); for (const b of g.bosses) if (!b.dead) hole(cx(b) - this.X, cy(b) - this.Y, 80);
    this.ctx.drawImage(vc, 0, 0); if (!boss) for (const e of g.foes) { const x = cx(e) - this.X + e.face * 3, y = e.y + 7 - this.Y; this.rect(x, y, 2, 1, '#ff3a4a'); }
  }
  // the three executions, see sim/fatality.js
  fatality(g) {
    const c = this.ctx, { h, e, t, near, foot } = g.cine, id = h.def.id, s = stage(id, t, near), X = cx(e), H = s.hero, F = s.foe, col = h.def.color;
    const spr = e.isBoss ? { c: figure(bossLook(e), namedPose(t < 90 ? 'hurt' : 'dazed', t), t), ox: OX, oy: OY } : e.def.human ? { c: figure(e.kind, namedPose('hurt', 0), 0, e.kind === 'shield' ? 'none' : ''), ox: OX, oy: OY } : minion(e), v = e.flash > 0 ? silhouette(spr.c, '#ffffff') : spr.c;
    if (s.crack) { for (let i = 0; i < 9; i++) { const d = i % 2 ? 1 : -1, l = (18 + i * 7) * s.crack; for (let q = 0; q < l; q += 2) this.rect(X + d * q, foot + 1 + Math.abs(Math.sin(q * 0.4 + i)) * 3 + i * 0.7, 2, 2, q % 6 ? '#0a0618' : '#ffb03a'); } this.glow(X, foot, 60, '#ff8a2a', 0.8); }
    if (s.hole > 0) { const r = 24 * s.hole, y = foot - 60; this.glow(X, y, r * 3.4, col, 0.9); for (let i = 0; i < 26; i++) { const a = i * 0.242 + t * 0.16, q = r * (1.15 + (i % 3) * 0.25); this.rect(X + Math.cos(a) * q * 1.5, y + Math.sin(a) * q * 0.55, 3, 1, i % 2 ? col : '#ffffff'); } c.fillStyle = '#05000c'; c.beginPath(); c.arc(X, y, r * 0.8, 0, 7); c.fill(); this.ring(X, y, r * 0.82, 1.5, '#ffffff', 0.9); }
    if (F.alpha > 0) {
      const mid = e.h / 2; c.save(); c.globalAlpha = F.alpha; c.translate(Math.round(X + F.x), Math.round(foot + F.y - mid * (F.sy < 0.5 && id === 'bruta' ? 0.24 : 1))); c.rotate(F.rot); c.scale(F.sx * (e.def.fixed ? 1 : e.face), F.sy);
      if (F.split) { const cutY = spr.oy - mid, w = v.width; c.drawImage(v, 0, 0, w, cutY, -spr.ox + F.split * 0.8, -spr.oy + mid + F.split * 0.25, w, cutY); c.drawImage(v, 0, cutY, w, v.height - cutY, -spr.ox - F.split * 0.3, -spr.oy + mid + cutY, w, v.height - cutY); } else c.drawImage(v, -spr.ox, -spr.oy + mid);
      c.restore(); if (F.split) this.rect(X - 14, foot - mid, 28, 1, '#ffffff');
    }
    const face = h.face * H.face, hx = X + h.face * H.x, hy = (H.streak ? foot : h.y + h.h) + H.y, img = figure(id, namedPose(H.anim, H.at, h), t, h.weapon ?? '');
    this.glow(hx, hy - 16, 46, col, 0.7);
    if (H.streak) for (let i = 5; i > 0; i--) this.sprite(silhouette(img, col), hx - face * i * 11, hy, OX, OY, face, 0.55 - i * 0.09);
    if (id === 'bruta' && t > 82 && t < 97) for (let i = 0; i < 8; i++) this.rect(X - 26 + i * 7, hy - 66 - (i * 17 + t * 9) % 40, 2, 34, i % 2 ? '#ffffff' : col);
    this.sprite(img, hx, hy, OX, OY, face);
  }
  shadow(e) { const f = this.world.floorBelow(cx(e), e.y + e.h - 4); if (f === null) return; const k = clamp(1 - (f - e.y - e.h) / 90, 0.2, 1), w = (e.w / 2 + 4) * k; this.ctx.globalAlpha = 0.3 * k; this.rect(cx(e) - w, f - 1, w * 2, 2, '#000010'); this.rect(cx(e) - w * 0.7, f + 1, w * 1.4, 1, '#000010'); this.ctx.globalAlpha = 1; }
  hero(h, g) {
    const c = this.ctx, col = h.def.color, x = cx(h), y = h.y + h.h, img = figure(h.def.id, heroPose(h), h.clock, h.weapon ?? '');
    if (h.st === 'dead' && h.t > 50 && h.t % 6 < 3) return;
    this.shadow(h);
    if (h.st !== 'blink') for (let i = 8; i > 0; i -= 2) { const t = h.trail[i]; if (t?.on || (h.speedT > 0 && t && Math.abs(t.x - h.x) > 3)) this.sprite(silhouette(img, col), t.x + h.w / 2, t.y + h.h, OX, OY, h.face, 0.42 - i * 0.04); }
    if (h.st === 'special' || h.st === 'cmd' || h.st === 'fatal') this.glow(x, y - 16, 44, col, 0.7);
    if (h.crit > 0) this.glow(x, y - 16, 30, '#ffe14d', 0.6);
    if (h.st === 'blink') { const k = h.t / 9; c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(h.face * (0.15 + k * 0.85), 1.35 - k * 0.35); c.drawImage(silhouette(img, k < 0.6 ? '#ffffff' : col), -OX, -OY); c.restore(); }
    else {
      const blinkInv = h.inv > 0 && h.st === 'free' && !g.cine && h.inv % 6 < 3;
      this.sprite(img, x, y, OX, OY, h.face, blinkInv ? 0.35 : 1);
      if (h.st === 'hurt' && h.t < 5) this.sprite(silhouette(img, '#ffffff'), x, y, OX, OY, h.face);
    }
    if (h.player === 2 || g.heroes.length > 1) text(c, 'P' + h.player, x, y - 47, { al: 'c', c: h.player === 1 ? '#5ae0ff' : '#ffb03a' });
    if (h.armorT > 0 && (h.armorT > 120 || h.armorT % 10 < 6)) { this.ring(x, y - 15, 22 + Math.sin(this.f * 0.2), 1, '#7fffd0', 0.9); this.glow(x, y - 15, 28, '#7fffd0', 0.35); }
    if (h.st === 'block') { const p = h.guardT < 10; c.globalAlpha = p ? 0.95 : 0.6; for (let i = -14; i <= 14; i += 1) { const w = 13 + Math.sqrt(1 - (i / 15) ** 2) * 9; this.rect(x + h.face * w - (h.face < 0 ? 2 : 0), y - 16 + i, 2, 1, p ? '#ffffff' : col); } c.globalAlpha = 1; this.glow(x + h.face * 18, y - 16, 22, col, p ? 0.9 : 0.4); }
    this.trail(h, x, y, col);
  }
  trail(h, x, y, col) {
    const c = this.ctx, arm = armOf(h);
    const atk = h.st === 'atk' ? h.move : null;
    if (atk) {
      const m = MOVES[atk], t = h.t * h.def.atkSpeed * arm.spd, k = (t - m.on + 1) / (m.off - m.on + 3);
      if (k > 0 && k <= 1.2) { const cc = h.crit > 0 ? '#ffe14d' : col, a = clamp(1.3 - k, 0, 0.95), r = m.r * h.def.reach * arm.reach, e = clamp(k * 1.7, 0.1, 1), my = y - h.h / 2;
        if (atk === 'dive') { if (h.t > 6) { this.glow(x, y, 26, cc, 0.8); for (let i = 0; i < 4; i++) this.rect(x - 9 + i * 6, y - 52 + (h.t * 7 + i * 13) % 22, 1, 20, i % 2 ? '#ffffff' : cc); } } else if (atk === 'slide') { for (let i = 0; i < 5; i++) this.rect(x - h.face * (14 + i * 7), y - 3 - i * 3, 12, 1, i % 2 ? '#ffffff' : cc); this.swoosh(x, y - 9, h.face, r + 2, 1, 1 - e * 1.8, 6, cc, a); } else if (atk === 'hv') this.swoosh(x, my, h.face, r + 8, -2.2, -2.2 + e * 3.3, 14, cc, a); else if (atk === 'up') this.swoosh(x - h.face * 2, my, h.face, r + 8, 1.2, 1.2 - e * 3, 8, cc, a); else if (atk === 'low') this.swoosh(x, my + 5, h.face, r, 2, 2 - e * 2.1, 6, cc, a); else if (atk === 'air') this.swoosh(x, my, h.face, r + 4, -1.6, -1.6 + e * 2.9, 9, cc, a); else if (atk === 'p2') this.swoosh(x, my - 1, h.face, r + 2, 1.1, 1.1 - e * 2.1, 6, cc, a); else if (atk === 'p1') this.swoosh(x, my - 2, h.face, r + 1, -1, -1 + e * 1.7, 5, cc, a); else this.swoosh(x, my, h.face, r + 6, -1.9, -1.9 + e * 3, 10, cc, a); }
    }
  }
  foe(e) {
    const x = cx(e), y = e.y + e.h, d = e.def; if (x < this.X - 60 || x > this.X + W + 60) return;
    if (!d.fixed) this.shadow(e);
    let s; if (d.human) s = { c: figure(e.kind, enemyPose(e), e.clock, e.kind === 'shield' && e.guard <= 0 ? 'none' : ''), ox: OX, oy: OY }; else s = minion(e);
    let ox = 0; if (e.stun > 0) ox = e.stun % 4 < 2 ? 1 : -1;
    this.sprite(e.flash > 0 ? silhouette(s.c, '#ffffff') : s.c, x + ox, y, s.ox, s.oy, d.fixed ? 1 : e.face);
    if (e.kind === 'shield' && shieldUp(e)) this.glow(x + e.face * 12, y - 16, 18, '#7fe8ff', 0.35);
    if ((e.s === 'slash' && e.t >= 20 && e.t < 34) || (e.s === 'swing' && e.t >= 20 && e.t < 30) || (e.s === 'smash' && e.t >= 30 && e.t < 40)) { const k = e.s === 'slash' ? (e.t - 19) / 14 : (e.t - (e.s === 'smash' ? 29 : 19)) / 10; this.swoosh(x, y - 16, e.face, e.s === 'smash' ? 36 : 26, -1.7, -1.7 + Math.min(1, k * 1.5) * 2.8, 6, '#ff8a7a', 1.1 - k); }
    if (e.ward > 0) this.shell(e, 20);
    // telegraphs
    const tel = (e.s === 'swing' && e.t < 20) || (e.s === 'bash' && e.t < 22) || (e.s === 'slash' && e.t < 20) || (e.s === 'smash' && e.t < 32) || (e.s === 'stab' && e.t < 16) || (e.s === 'aim' && e.t < 26) || (e.s === 'crouch') || (e.kind === 'buggy' && e.s === 'idle' && e.t > 24);
    if (tel) text(this.ctx, '!', x - 2, y - e.h - 16 - (e.t % 8 < 4 ? 1 : 0), { c: '#ff4a4a' });
    
    if (e.dizzy > 0) this.dizzy(x, y - e.h - 8);
    else if (e.hp < e.maxHp) { this.rect(x - 9, y - e.h - 9, 18, 3, '#0a0618'); this.rect(x - 8, y - e.h - 8, 16 * clamp(e.hp / e.maxHp, 0, 1), 1, e.hp < 20 && this.f % 8 < 4 ? '#ffffff' : '#ff5a5a'); }
  }
  dizzy(x, y) { for (let i = 0; i < 3; i++) { const a = this.f * 0.12 + i * 2.1; this.rect(x + Math.cos(a) * 11 - 1, y + Math.sin(a) * 3 - 1, 3, 1, '#ffe14d'); this.rect(x + Math.cos(a) * 11, y + Math.sin(a) * 3 - 2, 1, 3, '#ffe14d'); } if (this.f % 24 < 16 && !this.cine) text(this.ctx, '¡REMATALO!', x, y - 13, { al: 'c', c: '#ff4a6a' }); }
  boss(b, g) {
    const c = this.ctx, x = cx(b), y = b.y + b.h, A = g.arena, col = b.def.color;
    if (b.sink >= 1) { for (let i = 0; i < 4; i++) this.rect(x - 11 + i * 6, A.floor - 3 - Math.random() * 6, 5, 5, i % 2 ? '#7a5a78' : '#c8963a'); return; }
    if (b.melt >= 1) { for (let i = 0; i < 9; i++) this.rect(x - 14 + i * 3 + Math.sin(this.f * 0.3 + i), A.floor - 4 - Math.sin(i / 8 * 3.14) * 3, 4, 5, i % 3 ? '#6ac83a' : '#c8ff8a'); this.glow(x, A.floor - 3, 22, col, 0.6); return; }
    this.shadow(b);
    const img = figure(bossLook(b), namedPose(b.anim, b.at, { def: {}, flip: 22 - (b.at % 22) }), b.clock), jx = b.morph > 0 || b.stun > 30 ? (this.f % 4 < 2 ? 1 : -1) : 0;
    const face = b.anim === 'spin' && b.at % 8 < 4 ? -b.face : b.face;
    if (b.phase > 1 || b.aura || b.morph) this.glow(x, y - 18, 40 + (b.aura ?? 0) * 24 + Math.sin(this.f * 0.2) * 4, b.phase === 2 ? '#ffc83a' : '#ff3a5a', 0.6);
    if (b.aura) for (let i = 0; i < 12; i++) { const k = 1 - ((this.f * 0.03 + i / 12) % 1), a = i * 2.4 + this.f * 0.05; this.rect(x + Math.cos(a) * 90 * k, y - 18 + Math.sin(a) * 60 * k, 3, 2, i % 2 ? '#ff5a6a' : '#ffe08a'); }
    for (let i = 6; i > 0; i -= 2) { const t = b.hist[i]; if (t?.on) this.sprite(silhouette(img, col), t.x + b.w / 2, t.y + b.h, OX, OY, face, 0.4 - i * 0.05); }
    if (b.lash?.len > 6) this.lash(b, x + b.face * 9, b.y + (b.lash.low ? 24 : 10));
    c.save(); if (b.sink) { c.beginPath(); c.rect(x - 60, 0, 120, A.floor); c.clip(); }
    this.sprite((b.flash > 0 && this.f % 2) || (b.morph > 0 && this.f % 8 < 4) ? silhouette(img, '#ffffff') : img, x + jx, y + (b.sink ?? 0) * 40, OX, OY, face, b.ghost ? 0.5 : 1); c.restore();
    if (b.mirror) { this.sprite(silhouette(img, '#3a0a6a'), x + jx, y, OX, OY, face, 0.62); this.glow(x, y - 16, 34, '#b85aff', 0.5); for (let i = 0; i < 4; i++) this.rect(x - 10 + ((i * 7 + this.f) % 21), y - 4 - ((this.f * 0.8 + i * 13) % 34), 2, 2, '#c88aff'); }
    if (b.ward > 0) this.shell(b, 26);
    if (b.rage && this.f % 6 < 3) this.glow(x, y - 16, 38, '#ff3a2a', 0.7);
    if (b.s === 'guard' && !b.stun) { this.glow(x + b.face * 14, y - 18, 24, col, 0.6); for (let i = -14; i <= 14; i++) this.rect(x + b.face * (12 + Math.sqrt(1 - (i / 15) ** 2) * 8), y - 17 + i, 2, 1, col); }
    // attack trails mirror the hero ones
    const arc = { p1: [3, -1, 0.7], p2: [3, 1.1, -1], p3: [6, -1.9, 1.1], hv: [10, -2.2, 1.1], up: [4, 1.2, -1.8], air: [3, -1.6, 1.3], rush: [2, -0.9, 0.6] }[b.anim], q = arc ? (b.at - arc[0] + 1) / 8 : -1;
    if (arc && !b.lash && (b.anim === 'rush' || (q > 0 && q < 1.2))) this.swoosh(x, y - 17, b.face, b.def.reach + 2, arc[1], arc[1] + (arc[2] - arc[1]) * (b.anim === 'rush' ? 1 : Math.min(1, q * 1.7)), b.anim === 'hv' ? 12 : 8, col, b.anim === 'rush' ? 0.8 : clamp(1.3 - q, 0, 0.95));
    if (b.anim === 'spin') this.ring(x, y - 18, 28, 3, col, 0.7);
    if (b.anim === 'wind' && this.f % 8 < 4) text(c, '!', x - 2, b.y - 18, { c: '#ff4a4a' });
    if (b.hands) for (const p of b.hands) { const s2 = hand(); this.glow(p.x, p.y, 28, '#ffc83a', 0.5); this.fxPortal(p.x + (p.i ? 16 : -16), p.y); this.sprite(s2.c, p.x, p.y, s2.ox, s2.oy, p.i ? -1 : 1, 1); }
    if (b.dizzy > 0) this.dizzy(x, b.y - 10); else if (b.stun > 30) for (let i = 0; i < 3; i++) { const a = this.f * 0.12 + i * 2.1; this.rect(x + Math.cos(a) * 11, b.y - 10 + Math.sin(a) * 3, 2, 2, '#ffe14d'); }
  }
  fxPortal(x, y) { for (let j = -17; j <= 17; j++) { const w = 5 * Math.sqrt(Math.max(0, 1 - (j / 17) ** 2)); this.rect(x - w - 1, y + j, w * 2 + 2, 1, (j + this.f) % 6 < 3 ? '#ffffff' : '#ffc83a'); this.rect(x - w + 1, y + j, w * 2 - 2, 1, '#2a0a10'); } }
  lash(b, x, y) {
    const { kind, len } = b.lash, n = Math.floor(len / 5);
    for (let i = 0; i <= n; i++) { const px = x + b.face * i * 5, py = y + Math.sin(i * 0.7 + this.f * 0.5) * (kind === 'vine' ? 2.6 : kind === 'arm' ? 1 : 0.6);
      if (kind === 'chain') { this.rect(px - 3, py - 2, 6, 5, '#0a0618'); this.rect(px - 2, py - 1, 4, 3, i % 2 ? '#c8d0e0' : '#7a8498'); } else if (kind === 'arm') { this.rect(px - 3, py - 4, 6, 8, '#0a0618'); this.rect(px - 3, py - 3, 6, 6, '#6ab83a'); this.rect(px - 3, py - 3, 6, 2, '#b8f06a'); } else { this.rect(px - 3, py - 2, 6, 5, '#0a0618'); this.rect(px - 3, py - 1, 6, 3, '#5ab040'); if (i % 3 === 0) this.rect(px, py - 4, 1, 3, '#e8f4a8'); } }
    const ex = x + b.face * len; this.glow(ex, y, 14, b.def.color, 0.8); if (kind === 'chain') { this.rect(ex - 4, y - 5, 8, 10, '#0a0618'); this.rect(ex - 3, y - 4, 6, 8, '#e8f0ff'); } if (kind === 'arm') { this.rect(ex - 6, y - 6, 12, 12, '#0a0618'); this.rect(ex - 5, y - 5, 10, 10, '#b8f06a'); }
  }
  corpse(f) { const e = f.foe, img = figure(e.kind, namedPose('knock', f.t + 6)); this.sprite(f.t % 6 < 3 ? silhouette(img, '#ffffff') : img, f.x, f.y, OX, OY, e.face, 1 - f.t / 50); }

  shot(s) {
    const c = this.ctx, { x, y } = s, t = s.t, a = Math.atan2(s.vy, s.vx), col = s.owner?.def.color ?? '#ffffff', R = (dx, dy, w, h, k) => this.rect(x + dx, y + dy, w, h, k);
    const beam = (len, w, c1, c2) => { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(a); this.rect(-len, -w, len + w, w * 2, c1); this.rect(-len * 0.7, -w / 2, len * 0.7 + w, w, c2); c.restore(); };
    const orb = (r, c1, c2, gl = r * 4) => { this.glow(x, y, gl, c1, 0.9); for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); this.rect(x - w, y + j, w * 2, 1, c1); } const q = Math.max(1, r - 2); for (let j = -q; j <= q; j++) { const w = Math.round(Math.sqrt(q * q - j * j)); this.rect(x - w, y + j, w * 2, 1, c2); } };
    switch (s.kind) {
      case 'bolt': this.glow(x, y, 14, col, 0.8); beam(11, 2, col, '#ffffff'); break;
      case 'orb': orb(4, col, '#ffffff', 18); R(-s.vx * 2 - 1, -s.vy * 2 - 1, 3, 3, col); R(-s.vx * 3.4 - 1, -s.vy * 3.4, 2, 2, col); break;
      case 'arc': this.glow(x, y, 34, col, 0.9); this.swoosh(x - Math.sign(s.vx) * 8, y, Math.sign(s.vx), 20, -1.4, 1.4, 9, col, 1); this.swoosh(x - Math.sign(s.vx) * 14, y, Math.sign(s.vx), 17, -1.2, 1.2, 5, '#ffffff', 0.5); break;
      case 'quake': case 'equake': { const k = s.friendly ? '#ffb03a' : '#ff5a4a'; this.glow(x, y, 26, k, 0.7); for (let i = 0; i < 5; i++) { const h = 8 + ((t * 5 + i * 7) % 14); R(-10 + i * 4, 9 - h, 4, h, '#0a0618'); R(-9 + i * 4, 10 - h, 3, h - 1, i % 2 ? k : '#fff0c0'); } break; }
      case 'dagger': c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(s.friendly ? a : t * 0.5); this.rect(-6, -2, 12, 4, '#0a0618'); this.rect(-5, -1, 4, 2, '#8a5a34'); this.rect(-1, -1, 6, 2, '#ffffff'); c.restore(); break;
      case 'boomerang': c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(t * 0.55); this.swoosh(0, 0, 1, 10, -1.4, 1.6, 6, '#ffcf4a', 1); c.restore(); this.glow(x, y, 18, '#ffcf4a', 0.7); break;
      case 'tornado': { this.glow(x, y, 32, '#ffcf6a', 0.5); for (let i = 0; i < 34; i += 2) { const w = 4 + i * 0.42, o = Math.sin(t * 0.45 + i * 0.35) * 4; this.rect(x - w + o, y + 16 - i, w * 2, 2, i % 6 ? '#d8a050' : '#fff0c0'); this.rect(x - w + o + ((t * 3 + i * 5) % Math.max(4, w * 1.6)), y + 16 - i, 4, 1, '#ffffff'); } break; }
      case 'clone': { const im = figure(s.look, namedPose('rush', 6), t), k = s.look === 'centinela' ? '#4ad0ff' : '#ffc83a'; for (let i = 3; i >= 0; i--) this.sprite(i ? silhouette(im, k) : im, x - Math.sign(s.vx) * i * 9, y + 14, OX, OY, Math.sign(s.vx), i ? 0.4 - i * 0.09 : 0.85); this.glow(x, y, 34, k, 0.5); break; }
      case 'keg': c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(t * 0.18); this.rect(-7, -6, 14, 12, '#0a0618'); this.rect(-6, -5, 12, 10, '#9a5a2c'); this.rect(-6, -5, 12, 2, '#c8803e'); this.rect(-4, -5, 1, 10, '#d8d0b8'); this.rect(3, -5, 1, 10, '#d8d0b8'); c.restore(); break;
      case 'bullet': orb(3, '#ff5a3a', '#fff0b0', 12); break;
      case 'sting': beam(6, 1.5, '#ffd23a', '#ffffff'); this.glow(x, y, 10, '#ffd23a', 0.7); break;
      case 'plasma': orb(4 + (t % 6 < 3 ? 1 : 0), '#b85aff', '#ffffff', 16); break;
      case 'seed': orb(5, '#8adf3a', '#f0ffb0', 13); break;
      case 'fire': { const k = 1 - s.life / 32, r = Math.round(4 + k * 5); c.globalAlpha = 1 - k * 0.6; orb(r, '#ff6a1a', k < 0.5 ? '#fff0a0' : '#ffb03a', r * 3); c.globalAlpha = 1; break; }
      case 'ice': orb(4, '#6ad0ff', '#ffffff', 14); break;
      case 'meteor': orb(6, '#ff6a1a', '#fff0b0', 26); for (let i = 1; i < 6; i++) R(-3 + (i % 3), -i * 6, 5 - i * 0.7, 5, i % 2 ? '#ff8a2a' : '#ffd25a'); break;
      case 'molten': orb(5, '#ff6a1a', '#ffe08a', 18); break;
      case 'acid': orb(5, '#6ae02a', '#e8ff9a', 15); break;
      case 'puddle': { const k = Math.min(1, s.life / 20), q = s.acid ? ['#6ae02a', '#e8ff9a'] : ['#ff6a1a', '#ffe08a']; this.glow(x, y, 20, q[0], 0.6 * k); R(-10 * k, 1, 20 * k, 4, q[0]); R(-7 * k, 1, 14 * k, 1, q[1]); if (t % 10 < 5) R(-4 + (t >> 3) % 9, -2, 2, 2, q[1]); break; }
      case 'coin': { const w = Math.abs(Math.cos(t * 0.2)) * 5 + 1; this.glow(x, y, 14, '#ffc83a', 0.6); this.rect(x - w - 1, y - 6, w * 2 + 2, 12, '#0a0618'); this.rect(x - w, y - 5, w * 2, 10, '#ffc83a'); this.rect(x - w, y - 5, Math.max(1, w * 0.6), 10, '#fff0a0'); break; }
      case 'mortar': case 'bomb': orb(4, '#3a3448', '#8a84a0', 9); if (t % 4 < 2) R(-1, -7, 2, 3, '#ffe14d'); break;
      case 'snowball': case 'rock': case 'icicle': {
        if (s.kind === 'icicle') { for (let i = 0; i < 16; i++) { const w = 4 * (1 - i / 16); this.rect(x - w - 1, y - 9 + i, w * 2 + 2, 1, '#0a0618'); this.rect(x - w, y - 9 + i, w * 2, 1, i % 5 ? '#9adcff' : '#ffffff'); } break; }
        const sn = s.kind === 'snowball', img = cached(s.kind, () => { const p = new Pix(32, 32), r = sn ? 13 : 7; p.ball(16, 16, r, r, sn ? '#e4f2ff' : '#8a7484'); p.ball(12, 20, r * 0.25, r * 0.2, sn ? '#a8c8f0' : '#5a4858'); p.ball(20, 13, r * 0.2, r * 0.25, sn ? '#a8c8f0' : '#5a4858'); p.outline(); return p.canvas(); });
        c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(Math.round(t * 0.15 * Math.sign(s.vx || 1) / 0.4) * 0.4); c.drawImage(img, -16, -16); c.restore(); break; }
    }
  }

  effects(g) {
    const c = this.ctx;
    for (const f of g.fxs) {
      const k = f.t / f.life, { x, y } = f;
      switch (f.k) {
        case 'spark': case 'hit': { const n = f.big ? 8 : 5, r = (f.big ? 20 : 11) * (0.35 + k); this.glow(x, y, f.big ? 38 : 20, f.color, 1 - k); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + (f.k === 'hit' ? 0.4 : 0); for (let q = r * k; q < r; q += 1.5) this.rect(x + Math.cos(a) * q, y + Math.sin(a) * q, q < r * 0.7 ? 2 : 1, q < r * 0.7 ? 2 : 1, k < 0.4 ? '#ffffff' : f.color); } break; }
        case 'slash': { const l = 46 * Math.sin(k * 3.14); c.save(); c.translate(x, y); c.rotate(f.a); this.rect(-l, -2, l * 2, 4, f.color); this.rect(-l * 0.8, -1, l * 1.6, 2, '#ffffff'); c.restore(); break; }
        case 'boom': { const r = f.r * (0.4 + k * 0.8); this.glow(x, y, r * 2.2, '#ff9a3a', 1 - k); for (let i = 0; i < 7; i++) { const a = i * 0.9 + x, d = r * 0.6 * k + 3, q = Math.round(r * 0.55 * (1 - k)) + 1; const px = x + Math.cos(a) * d * 1.3, py = y + Math.sin(a) * d - k * 8; for (let j = -q; j <= q; j++) { const w = Math.round(Math.sqrt(q * q - j * j)); this.rect(px - w, py + j, w * 2, 1, k < 0.25 ? '#ffffff' : k < 0.5 ? '#ffe08a' : k < 0.75 ? '#ff7a2a' : '#5a3a48'); } } break; }
        case 'wave': { const r = f.r * k; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) this.rect(x + s * r - s * i * 2, y - 2 - Math.sin((i / 9) * 3.14) * 12 * (1 - k), 2, 2 + Math.sin((i / 9) * 3.14) * 12 * (1 - k), i < 4 ? '#ffffff' : f.color); break; }
        case 'nova': { const r = f.r * (1 - (1 - k) ** 3); this.glow(x, y, r * 1.3, f.color, (1 - k) * 0.8); this.ring(x, y, r, 6 * (1 - k) + 1, f.color, 1 - k * 0.6); this.ring(x, y, r * 0.86, 3 * (1 - k) + 1, '#ffffff', 1 - k); break; }
        case 'blink': { c.globalAlpha = 1 - k; const n = 14; for (let i = 0; i < n; i++) this.rect(Math.min(x, f.x2), y - 14 + i * 2 + Math.sin(i * 7) * 2, Math.abs(f.x2 - x), i % 3 === 0 ? 2 : 1, i % 2 ? f.color : '#ffffff'); c.globalAlpha = 1; break; }
        case 'portal': { const s = Math.min(1, f.t / 8, (f.life - f.t) / 8), rx = (f.side ? 5 : 20) * s, ry = (f.side ? 19 : 6) * s; this.glow(x, y, 34 * s, f.color, 0.9); for (let j = -ry; j <= ry; j++) { const w = rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)); this.rect(x - w - 1, y + j, w * 2 + 2, 1, (Math.round(j) + f.t) % 6 < 3 ? '#ffffff' : f.color); this.rect(x - w + 1, y + j, w * 2 - 2, 1, '#1a0430'); } break; }
        case 'mark': { if (this.f % 6 < 4) { this.ring(x, y - 1, 12 * (1 - k * 0.4), 1, f.color, 0.9); this.rect(x - 12, y - 2, 24, 2, f.color); this.rect(x - 1, y - 14, 3, 7, '#ffe14d'); this.rect(x - 1, y - 5, 3, 2, '#ffe14d'); } break; }
        case 'heal': text(c, '+', x - 2, y - f.t * 0.5, { c: f.color }); break;
        case 'spawn': { const w = 16 * (1 - k); this.glow(x, y - 20, 50, f.color, 1 - k); c.globalAlpha = 0.8 * (1 - k); this.rect(x - w, this.Y, w * 2, y - this.Y, f.color); this.rect(x - w / 2, this.Y, w, y - this.Y, '#ffffff'); c.globalAlpha = 1; break; }
      }
    }
  }

  // ------------------------------------------------------------------ interface
  bar(x, y, w, h, k, col, ghost = 0, rtl = false) {
    this.rect(x - 1, y - 1, w + 2, h + 2, '#0a0618'); this.rect(x, y, w, h, '#2a1c3c');
    const p = (v, c1) => { const q = Math.round(w * clamp(v, 0, 1)); this.rect(rtl ? x + w - q : x, y, q, h, c1); };
    if (ghost > k) p(ghost, '#ffffff'); p(k, col); const q = Math.round(w * clamp(k, 0, 1)); this.rect(rtl ? x + w - q : x, y, q, Math.max(1, h / 3 | 0), mix(col, '#ffffff', 0.5));
  }
  heroHud(h, g, i) {
    const c = this.ctx, rtl = i === 1, x = rtl ? W - 6 : 6, d = rtl ? -1 : 1, px = rtl ? W - 32 : 6;
    this.rect(px - 1, 5, 28, 28, '#0a0618'); this.rect(px, 6, 26, 26, mix(h.def.color, '#0a0420', 0.7)); this.rect(px, 6, 26, 1, h.def.color);
    const img = figure(h.def.id, namedPose('idle', 0)), hy = h.def.id === 'bruta' ? 22 : 25; c.save(); c.beginPath(); c.rect(px, 7, 26, 25); c.clip(); if (rtl) { c.translate(px * 2 + 26, 0); c.scale(-1, 1); } c.drawImage(img, px + 13 - OX - 1, 7 - hy + 8); c.restore();
    this.ghost[i] = Math.max(h.hp / h.maxHp, (this.ghost[i] ?? 1) - 0.008);
    const bx = rtl ? W - 36 - 92 : 37, col = h.hp / h.maxHp > 0.5 ? '#4adf6a' : h.hp / h.maxHp > 0.25 ? '#ffc83a' : this.f % 16 < 8 ? '#ff3a4a' : '#ff8a8a', al = rtl ? 'r' : 'l', tx = rtl ? W - 36 : 37;
    text(c, h.def.name, tx, 7, { al, c: h.def.color }); text(c, '♥X' + Math.max(0, h.lives), rtl ? bx : bx + 92, 7, { al: rtl ? 'l' : 'r', c: '#ff6a8a' });
    this.bar(bx, 15, 92, 6, h.hp / h.maxHp, col, this.ghost[i], rtl); this.bar(bx, 24, 72, 3, h.energy / 100, h.energy >= 50 ? h.def.color : '#6a7aa8', 0, rtl); this.rect(rtl ? bx + 92 - 37 : bx + 36, 23, 1, 5, '#ffffff');
    if (h.energy >= 50 && this.f % 40 < 26) text(c, h.energy >= 100 ? 'MAX' : 'SP', rtl ? bx + 6 : bx + 78, 23, { c: '#ffe14d' });
    text(c, h.weapon ? WEAPONS[h.weapon].name + ' ' + h.uses : h.def.arm, rtl ? W - 6 : 6, 37, { al, c: h.weapon ? '#ffb03a' : '#c8d0f0' });
    { const pn = { volt: 'FURIA', rin: 'SIFON', bruta: 'REGEN' }[h.def.id], on = h.def.id === 'volt' ? furious(h) : h.def.id === 'bruta' ? h.hp < h.maxHp : true, k = h.def.id === 'volt' ? Math.min(1, h.clean / FURY) : 1; text(c, pn, rtl ? W - 6 : 6, 47, { al, c: on ? (this.f % 40 < 20 && h.def.id !== 'rin' ? '#ffffff' : '#5affb0') : '#6a5a9a' }); this.rect(rtl ? W - 6 - 29 * k : 6, 54, 29 * k, 1, on ? '#5affb0' : '#6a5a9a'); }
    let q = 0; for (const [n, cc, s] of [['speedT', '#ffe14d', 'VEL'], ['armorT', '#7fffd0', 'ESC']]) if (h[n] > 0) { text(c, s, x + d * (62 + q), 37, { al, c: cc }); this.rect(rtl ? x - 62 - q - 17 : x + 62 + q, 45, 17 * h[n] / 720, 1, cc); q += 24; }
    if (h.combo > 2) { const s = h.comboT > 94 ? 3 : 2, yy = 62; text(c, String(h.combo), rtl ? W - 8 : 8, yy, { al, sc: s, grad: ['#fff0a0', '#ff6a2a'] }); text(c, h.combo > 14 ? 'IMPARABLE' : h.combo > 8 ? 'BRUTAL' : 'GOLPES', rtl ? W - 8 : 8, yy + 17, { al, c: '#ffe14d' }); this.rect(rtl ? W - 8 - 40 * h.comboT / 100 : 8, yy + 26, 40 * h.comboT / 100, 1, '#ffe14d'); }
  }
  hud(g, frame) {
    const c = this.ctx; g.heroes.forEach((h, i) => { if (!h.out) this.heroHud(h, g, i); });
    const solo = g.heroes.length === 1, sx = solo ? W - 7 : W / 2, al = solo ? 'r' : 'c';
    text(c, String(g.score()).padStart(7, '0'), sx, 7, { al, c: '#ffffff' }); text(c, solo ? `NIVEL ${g.levelIndex + 1} - ${g.level.name}` : `NIVEL ${g.levelIndex + 1}`, sx, 16, { al, c: '#ffc83a' });
    const b = g.boss;
    const live = g.bosses.filter((q) => !q.dead); // one bar each, side by side
    live.forEach((q, n) => {
      const bw = live.length > 1 ? 168 : 220, x = live.length > 1 ? 14 + n * (W - 28 - bw) : (W - bw) / 2, y = H - 13, k = clamp(1 - (q.intro - 30) / 70, 0, 1); q.ghostHp = Math.max(q.hp / q.maxHp, (q.ghostHp ?? 1) - 0.004);
      text(c, q.def.name + (live.length > 1 && live[0].kind === live[1].kind ? (n ? ' B' : ' A') : ''), x, y - 9, { c: q.rage ? '#ff5a3a' : '#ff8a8a' }); if (q.def.phases) text(c, `FASE ${q.phase}/3`, x + bw, y - 9, { al: 'r', c: '#ffc83a' }); if (g.queue.length) text(c, `QUEDAN ${g.queue.length + 1}`, x + bw, y - 9, { al: 'r', c: '#ffc83a' });
      this.bar(x, y, bw, 6, k * q.hp / q.maxHp, q.dizzy ? (frame % 8 < 4 ? '#ffffff' : '#ff3a4a') : '#ff3a5a', k < 1 ? 0 : q.ghostHp); if (q.def.phases) for (const p of [1, 2]) this.rect(x + bw * p / 3, y - 1, 1, 8, '#0a0618');
      if (q.ward > 0) this.rect(x, y, bw * q.ward / q.maxWard, 3, frame % 12 < 6 ? '#7fe8ff' : '#c8f8ff');
    });
    if (g.hordes[0]?.on) text(c, `OLEADAS: ${g.hordes[0].waves.length + (g.hordes[0].foes.some((e) => !e.dead) ? 1 : 0)}`, W / 2, 34, { al: 'c', c: '#ff8a8a' });
    if (b?.intro > 0) { const k = Math.min(1, (130 - b.intro) / 12, b.intro / 12), h = 44 * k; c.globalAlpha = 0.9; this.rect(0, 108 - h, W, h * 2, '#12041c'); c.globalAlpha = 1; const o = (frame * 2) % 16; for (const y of [108 - h, 108 + h - 4]) for (let x = -16; x < W; x += 16) { this.rect(x + o, y, 8, 4, '#ffc83a'); } if (h > 4) { const hh = g.nearestHero(b) ?? g.heroes[0], sl = (1 - k) * 90; c.save(); c.beginPath(); c.rect(0, 108 - h + 4, W, h * 2 - 8); c.clip(); for (const [im, px, f] of [[figure(hh.def.id, namedPose('idle', frame), frame, hh.weapon ?? ''), 58 - sl, 1], ...g.bosses.filter((q) => q.intro > 0 && !q.dead).reverse().map((q, n, l) => [q.mirror ? silhouette(figure(bossLook(q), namedPose('idle', frame), frame), '#5a1a9a') : figure(bossLook(q), namedPose('idle', frame), frame), W - 58 + sl - (l.length - 1 - n) * 40, -1])]) { c.save(); c.translate(Math.round(px), 156); c.scale(2 * f, 2); c.drawImage(im, -OX, -OY); c.restore(); } c.restore(); }
      if (k > 0.9) { text(c, hh2(g, b).def.name, 104, 84, { sc: 2, grad: ['#ffffff', hh2(g, b).def.color] }); const pair = g.bosses.filter((q) => q.intro > 0 && !q.dead); if (pair.length > 1) { text(c, pair[0].def.name, W - 138, 122, { al: 'r', c: pair[0].def.color }); text(c, 'Y ' + (pair[0].kind === pair[1].kind ? 'SU GEMELO' : pair[1].def.name), W - 138, 131, { al: 'r', c: pair[1].def.color }); text(c, g.heroes.length > 1 ? '¡DOS CONTRA DOS!' : '¡DOS CONTRA UNO!', W - 138, 142, { al: 'r', c: '#c8d8ff' }); } else { text(c, b.def.name, W - 104, 122, { al: 'r', sc: 2, grad: ['#ffffff', b.def.color] }); text(c, b.def.title, W - 104, 138, { al: 'r', c: '#c8d8ff' }); } text(c, 'VS', W / 2, 97, { al: 'c', sc: 3, grad: ['#fff0a0', '#ff3a4a'] }); } }
    if (g.bannerT > 0) { const k = Math.min(1, (130 - g.bannerT) / 8, g.bannerT / 10); c.globalAlpha = k; text(c, g.bannerA, W / 2, 66 - (1 - k) * 10, { al: 'c', sc: 3, grad: ['#fff0a0', '#ff3a4a'] }); text(c, g.bannerB, W / 2, 90, { al: 'c' }); c.globalAlpha = 1; }
    if (g.phase === 'intro') this.intro(g);
    if (g.phase === 'clear') this.clear(g);
    if (!b && g.phase === 'play' && g.phaseT > 240 && !g.foes.some((e) => Math.abs(cx(e) - g.cam.x - W / 2) < W / 2) && frame % 50 < 30) text(c, 'SIGUE →', W - 12, 96, { al: 'r', c: '#ffe14d' });
    if (g.levelIndex === 0 && g.phase === 'play' && g.bannerT <= 0 && !(b?.intro > 0)) { const L = g.tut ? g.tut.lesson : tipFor(g); if (L) this.card(g, L, g.tut); else this.tipId = ''; }
  }
  // ---- lesson card: animated demo, key caps that light up when pressed, and what the move does
  gate(g) {
    const x = g.tut.gate, f = this.f; this.glow(x, 130, 46, '#5ae0ff', 0.5);
    for (let y = 24; y < 192; y += 2) { const o = Math.sin(y * 0.12 + f * 0.15) * 2.5; this.rect(x + o - 2, y, 5, 2, y % 12 < 4 ? '#ffffff' : '#5ae0ff'); this.rect(x - o * 1.6, y, 2, 2, '#2a7aff'); }
    this.rect(x - 7, 184, 16, 8, '#0a0618'); this.rect(x - 6, 185, 14, 6, '#8a94ac'); this.rect(x - 2, 187, 6, 2, '#ff5a6a');
  }
  card(g, L, tut) {
    const c = this.ctx, h = g.living()[0]; if (!h) return;
    const ok = tut?.okT > 0, t = tut ? tut.t : (this.tipT = this.tipId === L.id ? this.tipT + 1 : 0); this.tipId = L.id;
    const w = 236, x = (W - w) / 2, y = 42 - Math.max(0, 10 - t) * 4, col = ok ? '#5affb0' : '#ffc83a', hh = 54;
    c.globalAlpha = 0.86; this.rect(x, y, w, hh, '#0c0420'); c.globalAlpha = 1; for (const [a, b, p, q] of [[x, y, w, 1], [x, y + hh - 1, w, 1], [x, y, 1, hh], [x + w - 1, y, 1, hh]]) this.rect(a, b, p, q, col);
    // demo of the move
    this.rect(x + 4, y + 4, 46, 46, mix(h.def.color, '#0a0420', 0.75)); const poses = [].concat(L.pose), n = poses[Math.floor(this.f / 26) % poses.length], loop = ['run', 'sprint'].includes(n), pt = loop ? this.f : n === 'fatal' ? 28 + (this.f % 72) : (this.f % 26) * 0.9;
    c.save(); c.beginPath(); c.rect(x + 4, y + 4, 46, 46); c.clip(); c.drawImage(figure(h.def.id, namedPose(n, pt, { def: h.def, flip: 0 }), this.f), Math.round(x + 25 - OX), Math.round(y + 47 - OY)); c.restore();
    text(c, L.name, x + 58, y + 6, { c: col }); if (tut) text(c, `${tut.i + 1}/${tut.total}`, x + w - 6, y + 6, { al: 'r', c: '#a8a0d0' });
    // key caps
    const lab = LABELS[this.device] ?? LABELS.keyboard; let kx = x + 58;
    for (const k of L.keys) {
      if (k === 'hold') { text(c, 'MANTEN', kx, y + 21, { c: '#a8a0d0' }); kx += 42; continue; }
      if (k.length === 1) { text(c, k, kx + 1, y + 21, { c: '#a8a0d0' }); kx += 11; continue; }
      const act = k === 'fwd' ? (h.face > 0 ? 'right' : 'left') : k, s2 = lab[act], kw = Math.max(15, s2.length * 6 + 7), on = h.ks[act], d = on ? 2 : 0;
      this.rect(kx - 1, y + 15, kw + 2, 18, '#05020e'); this.rect(kx, y + 18, kw, 14, '#6a5a9a'); this.rect(kx, y + 16 + d, kw, 13, on ? '#ffe14d' : '#efe8ff'); this.rect(kx, y + 16 + d, kw, 1, '#ffffff'); text(c, s2, kx + kw / 2 + 0.5, y + 20 + d, { al: 'c', c: '#1a0c34', o: null }); kx += kw + 4;
    }
    if (ok) text(c, '¡BIEN!', x + w - 8, y + 20, { al: 'r', sc: 1, c: this.f % 8 < 5 ? '#ffffff' : '#5affb0' });
    wrap(L.text, 28).forEach((s, i) => text(c, s, x + 58, y + 36 + i * 8, { c: '#d8e4ff' }));
    if (tut) for (let i = 0; i < tut.total; i++) this.rect(x + 1 + (i * (w - 2)) / tut.total, y + hh + 1, (w - 2) / tut.total - 1, 2, i < tut.i || (ok && i === tut.i) ? '#5affb0' : i === tut.i ? '#ffc83a' : '#3a2c5c');
    if (tut) text(c, this.device === 'touch' ? 'PAUSA (II) PARA OMITIR' : this.device === 'pad' ? 'SELECT: OMITIR' : 'TAB: OMITIR ENTRENAMIENTO', W / 2, H - 10, { al: 'c', c: '#8a7ab8' });
  }
  intro(g) {
    const c = this.ctx, t = g.phaseT, k = t < 14 ? 1 - (1 - t / 14) ** 3 : t > 92 ? 1 - ((t - 92) / 18) ** 2 : 1, x = W / 2 - (t < 60 ? (1 - k) * W : -(1 - k) * W);
    c.globalAlpha = 0.78 * clamp(k, 0, 1); this.rect(0, 70, W, 66, '#0c0420'); c.globalAlpha = 1; this.rect(x - W / 2, 70, W, 2, THEMES[this.theme].top); this.rect(W - (x + W / 2), 134, W, 2, THEMES[this.theme].top);
    text(c, `NIVEL ${g.levelIndex + 1} DE ${LEVELS.length}`, x, 79, { al: 'c', c: THEMES[this.theme].top }); text(c, g.level.name, x, 93, { al: 'c', sc: 2, grad: ['#ffffff', '#ffc83a'] }); text(c, g.level.hint, W - x, 118, { al: 'c', c: '#c8d8ff' });
  }
  clear(g) {
    const t = g.phaseT, c = this.ctx; if (t < 110) return; const k = clamp((t - 110) / 14, 0, 1), r = g.result, n = (v, d) => Math.round(v * clamp((t - d) / 24, 0, 1));
    c.globalAlpha = 0.8 * k; this.rect(W / 2 - 104, 56, 208, 100, '#0c0420'); c.globalAlpha = k; this.rect(W / 2 - 104, 56, 208, 2, '#ffc83a'); this.rect(W / 2 - 104, 154, 208, 2, '#ffc83a');
    text(c, '¡ZONA LIBERADA!', W / 2, 65, { al: 'c', sc: 2, grad: ['#ffffff', '#5affb0'] });
    [['TIEMPO', r.time, 130], ['SALUD', r.health, 154], ['FATALITIES', r.fatal, 178]].forEach(([a, v, d], i) => { text(c, a, W / 2 - 84, 90 + i * 13, { c: '#c8d8ff' }); text(c, n(v, d), W / 2 + 84, 90 + i * 13, { al: 'r' }); });
    text(c, 'TOTAL', W / 2 - 84, 136, { c: '#ffe14d' }); text(c, n(r.total, 204), W / 2 + 84, 136, { al: 'r', c: '#ffe14d' }); c.globalAlpha = 1;
  }
  fatalityOverlay(g) {
    const { t, h } = g.cine, c = this.ctx, b = Math.min(22, t); this.rect(0, 0, W, b, '#000000'); this.rect(0, H - b, W, b, '#000000');
    if (t > 8 && t < 98) text(c, h.def.fatality, W / 2, H - 14, { al: 'c', c: h.def.color });
    if (t > 110) { const k = clamp((t - 110) / 8, 0, 1), sc = 5; c.save(); c.translate(W / 2 + (Math.random() - 0.5) * (1 - k) * 12, 54); c.scale(2 - k, 2 - k); text(c, 'FATALITY', 0, -10, { al: 'c', sc, grad: ['#ff6a5a', '#a80a2a'], o: '#1a0008' }); c.restore(); }
  }
}
