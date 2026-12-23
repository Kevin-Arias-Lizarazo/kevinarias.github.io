import { TAU, lerp } from '../core/util.js';
import { bossSprite as S } from './bossart.js';
import { tinted, glow } from './sculpt.js';
import { drawCapsule } from './companion.js';
import { text } from './font.js';

const FEES = ['+IVA', '+ENVÍO', '+TASA', '+MORA', 'TOTAL'];
/** Where each boss keeps its captive, in world coordinates. Null hides it for a moment. */
const CELL = [
  (b) => [b.x + 4, b.gy - 30], (b) => [b.x - b.dir * 4, b.y + 44], (b) => [b.x, b.y - b.n * 34 - 20], (b) => [b.x + 24, b.gy - 38],
  (b) => { const [x, y] = b.trail[18]; return y < b.gy - 24 ? [x, y - 6] : null; }, (b) => [b.x + b.dir * 2, b.y - (b.pose === 'slide' ? 50 : 36)],
  (b) => [b.x - 46, b.y - 16], (b) => (b.blobs[0] ? [b.x, b.y - b.blobs[0].r * 1.75 - 18] : null), (b) => (b.blink ? null : [b.x, b.y + 34]),
  (b) => [[b.x, b.y + 38], [b.x, b.y - 56], [b.x, b.y + 48], [b.x, b.y + 30]][b.phase],
];

/** Draws a boss in world coordinates (ctx already follows the camera). */
export function drawBoss(ctx, b, w) {
  if (b.gone) return;
  const hot = b.flash > 5, im = (n, f = hot) => (f ? tinted(S(n)) : S(n));
  const put = (n, x, y, { f, flip, rot = 0, sx = 1, sy = 1, ax = 0.5, ay = 0.5 } = {}) => {
    const s = im(n, f); ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (rot) ctx.rotate(rot); ctx.scale(flip ? -sx : sx, sy); ctx.drawImage(s, Math.round(-s.width * ax), Math.round(-s.height * ay)); ctx.restore();
  };
  const light = (x, y, r, c, a = 0.8) => { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(glow(r, c), Math.round(x - r), Math.round(y - r)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
  const t = b.t;
  ({
    0() {
      for (const h of b.heads) {
        const x0 = b.x - 6 - h.n * 10, y0 = b.gy - 42, mx = b.x - 26 + h.n * 24, my = Math.min(h.y, y0) - 34 + h.n * 8, dead = h.hp <= 0;
        for (let i = 0; i <= 9; i++) { const k = i / 9, x = lerp(lerp(x0, mx, k), lerp(mx, h.x + 16, k), k), y = lerp(lerp(y0, my, k), lerp(my, h.y, k), k); ctx.globalAlpha = 1; put(`neck${h.n}`, x, y, { f: h.flash > 5, sx: 1 - k * 0.2, sy: 1 - k * 0.2 }); }
        put(`head${h.n}${h.open && !dead ? 'o' : ''}`, h.x, h.y, { f: h.flash > 5, rot: dead ? -0.5 : Math.sin(t / 30 + h.n) * 0.06 }); if (dead) { ctx.globalAlpha = 0.45; ctx.drawImage(tinted(S(`head${h.n}`), '#2a2438'), Math.round(h.x - 32), Math.round(h.y - 28)); ctx.globalAlpha = 1; }
      }
      put('hydraBase', b.x, b.gy + 2, { f: false, ay: 1, sy: 1 + Math.sin(t / 24) * 0.02 });
    },
    1() {
      put('copter', b.x, b.y - 6, { flip: b.dir < 0, rot: b.tilt || 0 }); ctx.save(); ctx.translate(Math.round(b.x + b.dir * 7), Math.round(b.y - 40)); ctx.rotate(b.tilt || 0);
      const r = [66, 40, 12, 40][(t >> 1) % 4]; ctx.fillStyle = '#e8eef8'; ctx.globalAlpha = 0.85; ctx.fillRect(-r, 0, r * 2, 2); ctx.globalAlpha = 0.25; ctx.fillRect(-68, -1, 136, 3); ctx.restore(); ctx.globalAlpha = 1; if (b.t % 40 < 20) light(b.x - b.dir * 58, b.y - 20, 10, '#ff4040');
    },
    2() { const q = b.sq > 0 ? b.sq / 60 : b.air ? -0.08 : 0; for (let i = 0; i < b.n; i++) { const y = b.y - i * 34 * (1 - q), x = b.x + Math.sin(t / 14 + i * 0.9) * (b.air ? 0 : i * 1.3); put(`block${i + 5 - b.n}`, x, y + 2, { ay: 1, sx: 1 + q, sy: 1 - q }); if (!hot && !q) text(ctx, FEES[i + 5 - b.n], x, y - 32, '#a02040', { align: 0.5, outline: null }); if (b.eyeT && b.eye === i) light(x, y - 18, 26, '#ff8a3a'); } },
    3() {
      const x = b.x - 22; ctx.drawImage(S('wall'), Math.round(x - 46), Math.round(b.gy - 228)); const cy = b.gy - 112;
      if (b.open > 0.05) { put('core', b.x - 22, cy, { f: hot }); light(b.x - 22, cy, 34, '#ff8a2a', 0.6 + Math.sin(t / 6) * 0.2); }
      const s = S('shutter'), h = Math.round(24 * (1 - b.open)); if (h > 0) { ctx.drawImage(s, 0, 24 - h, 48, h, Math.round(b.x - 46), Math.round(cy - 23), 48, h); ctx.drawImage(s, 0, 0, 48, h, Math.round(b.x - 46), Math.round(cy + 24 - h), 48, h); }
      for (const g of b.guns) { const gx = b.x - 44, gy = b.gy - g.oy; if (g.hp > 0) put('gun', gx, gy, { f: g.flash > 5, rot: g.a, ax: 16 / 44 }); else if (t % 8 < 4) light(gx, gy, 12, '#ff6a2a', 0.5); }
      for (let i = 0; i < 6; i++) { const fx = b.x + 4 + i * 13, fh = 5 + Math.abs(Math.sin(t / 7 + i * 2)) * 9; light(fx, b.gy - 214, 10 + (fh | 0), '#ff6a1a', 0.55); }
      text(ctx, t % 90 < 60 ? '¡PAGÁ!' : '402', x + 19, b.gy - 169, t % 20 < 14 ? '#ffd75e' : '#ff8a3a', { align: 0.5, outline: null });
    },
    4() {
      const clip = () => { ctx.beginPath(); ctx.rect(w.cam.x - 20, w.cam.y - 60, 540, b.gy - w.cam.y + 60); ctx.clip(); }; ctx.save(); clip();
      for (let i = 63; i >= 9; i -= 9) { const [x, y] = b.trail[i]; if (y < b.gy + 30) { const [px, py] = b.trail[Math.max(0, i - 6)]; put(i === 63 ? 'wormTail' : 'wormSeg', x, y, { rot: Math.atan2(py - y, px - x) }); } }
      const a = b.mode === 'peek' ? (b.dirv ? Math.PI + 0.35 : -0.35) : Math.atan2(b.vy, b.vx || 0.01); if (b.y < b.gy + 40) { ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); ctx.rotate(a); if (Math.abs(a) > Math.PI / 2) ctx.scale(1, -1); const s = im('wormHead'); ctx.drawImage(s, -34, -32); ctx.restore(); } ctx.restore();
    },
    5() { const q = b.sq > 0 ? b.sq / 70 : 0; if (b.pose === 'slide') put('yeti_slide', b.x, b.y + 2, { flip: b.dir < 0, ay: 1 }); else put(`yeti_${b.pose}`, b.x, b.y + 2, { flip: b.dir < 0, ay: 0.98, sx: 1 + q, sy: 1 - q + Math.sin(t / 20) * 0.012 }); },
    6() {
      const y = b.y; for (const a of b.arms) { const sh = a.shake ? (t % 4 < 2 ? 1 : -1) : 0, ly = lerp(w.cam.y + 34, b.gy - 40, a.k), x = a.x + sh; for (let k = w.cam.y - 10; k < ly; k += 16) ctx.drawImage(S('rod'), Math.round(x - 8), Math.round(k)); put('press', x, ly - 2, { f: hot && a.k > 0.5, ay: 0 }); }
      put('machine', b.x, y - 14, { f: hot }); const p = w.nearest(b.x, y) || b, a = Math.atan2(p.y - 14 - y, p.x - b.x); put('lens', b.x + Math.cos(a) * 6, y - 16 + Math.sin(a) * 6, { f: hot }); light(b.x + Math.cos(a) * 6, y - 16 + Math.sin(a) * 6, 24, '#ff5a2a', 0.6); if (b.phase && t % 6 === 0) w.fx('smoke', b.x + 50, y - 50, { vy: -0.9, life: 34, r: 4, col: '#4a4358' });
    },
    7() { for (const o of [...b.blobs].reverse()) { const q = o.sq > 0 ? Math.sin(o.sq / 2) * o.sq / 70 : o.vy < -1 ? -0.12 : Math.sin(t / 12 + o.id) * 0.03, k = (o.r * 2.3) / 104; put('blob', o.x, o.y + 3, { f: o.flash > 5, flip: o.dir < 0, sx: k * (1 + q), sy: k * (1 - q), ay: 1 }); } },
    8() {
      const cy = b.y - 30; if (b.blink && b.blink % 4 < 2) return; light(b.x, cy, 60, '#5a4aff', 0.5); put('kernel', b.x, cy, { f: hot, rot: b.ang * 0.4 }); put('iris', b.x + Math.cos(b.eye) * 9, cy + Math.sin(b.eye) * 9, { f: false });
      for (let i = 0; i < b.shields; i++) { const a = b.ang + (i * TAU) / b.shields; put('plate', b.x + Math.cos(a) * 52, cy + Math.sin(a) * 52, { f: false, rot: a }); }
      const m = b.meter || 0; for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + (i / 20) * TAU, on = i < m * 20; ctx.fillStyle = on ? (m > 0.75 && t % 10 < 5 ? '#ffffff' : m > 0.5 ? '#ff5050' : '#ffd75e') : '#3a2c60'; ctx.fillRect(Math.round(b.x + Math.cos(a) * 35) - 1, Math.round(cy + Math.sin(a) * 35) - 1, 3, 3); }
    },
    9() {
      const f = hot || (b.morph > 0 && b.morph % 8 < 4);
      if (b.phase === 0) { put('throne', b.x, b.y - 24, { f, flip: b.dir < 0 }); for (const d of [-1, 1]) light(b.x + d * 18, b.y + 24, 16 + (t % 6), '#5af0e0', 0.7); if (t % 5 === 0) w.fx('smoke', b.x + b.dir * 18, b.y - 46, { vy: -0.5, vx: -b.dir * 0.2, life: 30, r: 2, col: '#c0b8c8' }); }
      if (b.phase === 1) { const q = b.sq > 0 ? b.sq / 90 : 0; put('mech', b.x, b.y + 3 + Math.abs(Math.sin((b.anim || 0) * 3)) * -3, { f, flip: b.dir < 0, ay: 1, sx: 1 + q, sy: 1 - q }); }
      if (b.phase === 2) { put('vault', b.x, b.y - 22, { f }); light(b.x - 18, b.y - 29, 18, '#ff3a3a', 0.6); light(b.x + 18, b.y - 29, 18, '#ff3a3a', 0.6); for (const h of b.hands) put('hand', h.x, h.y - 16, { f: false, flip: h.d > 0 }); }
      if (b.phase === 3) { light(b.x, b.y - 22, 70, '#ff3050', 0.5 + Math.sin(t / 5) * 0.2); put('rate', b.x, b.y - 22, { f, rot: Math.sin(t / 14) * 0.3 }); }
    },
  })[b.id]();
  const cell = !w.rescue && CELL[b.id](b);
  if (cell) { if (b.id === 1) { ctx.fillStyle = '#4a4458'; ctx.fillRect(Math.round(cell[0]) - 12, Math.round(b.y + 18), 1, 8); ctx.fillRect(Math.round(cell[0]) + 11, Math.round(b.y + 18), 1, 8); } drawCapsule(ctx, cell[0], cell[1], b.captive, t, 1 - b.hp / b.max); }
}
