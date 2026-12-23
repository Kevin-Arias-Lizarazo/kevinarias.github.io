import { makeCanvas, C, bayer, glow, mix, Pix, pal, hash2, SW } from './kit.js';
import { MATS, LIQ } from './materials.js';
import { Buf, around, organic, tech, spikes, oneway, liquid, conveyor, tufts, hang } from './paint.js';
import { detail } from './detail.js';
import { scatter } from './decor.js';
import { facades } from './facade.js';

const CT = 16, CW = CT * 16;

/** Wave crest frames shared by every liquid surface tile: 64 px period, 8 frames. */
function surfaceFrames(L) {
  const s = new Pix(64, 64), top = C(L.top), hi = C(L.hi);
  for (let f = 0; f < 8; f++) for (let x = 0; x < 64; x++) {
    const a = (x / 64) * Math.PI * 2, w = Math.round(3 + Math.sin(a * 2 + (f / 8) * Math.PI * 2) * 1.2 + Math.sin(a * 3 - (f / 8) * Math.PI * 4) * 0.7);
    for (let y = w; y < 8; y++) s.set(x, f * 8 + y, y === w ? top : y === w + 1 ? hi : pal(L.p, 0.9 - (y - w) / 30, x, y));
    if ((x * 7 + f * 3) % 23 === 0) s.set(x, f * 8 + w + 2, top);
  }
  return s.canvas();
}
function glowStrip(col) {
  const s = new Pix(16, 24), c = C(col);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 16; x++) if (bayer(x, y) < (y / 24) ** 2 * 0.9) s.set(x, y, c);
  return s.canvas();
}

export function makeTiles(level) {
  const m = level.map, M = MATS[level.id] || MATS.jungle, L = LIQ[M.liquid === 'water' && level.id !== 'jungle' ? 'lava' : M.liquid], H = m.h;
  const decor = scatter(level, M), fac = M.facades ? facades(level) : null;
  const chunks = new Map(), surf = [], convs = [];
  for (let ty = 0; ty < m.rows; ty++) for (let tx = 0; tx < m.cols; tx++) {
    const v = m.at(tx, ty);
    if (v === 4 && m.at(tx, ty - 1) !== 4) surf.push({ X: tx * 16, Y: ty * 16, h: hash2(tx, ty, 5) });
    if ((v === 6 || v === 7) && !(m.at(tx - 1, ty) === v)) { let w = 0; while (m.at(tx + w, ty) === v) w++; convs.push({ X: tx * 16, Y: ty * 16, w: w * 16, dir: v === 6 ? 1 : -1 }); }
  }
  const frames = surfaceFrames(L), gstrip = L.glow ? glowStrip(L.glow) : null;
  // blocks reuse the panel painter; organic planets get a cap-coloured lip and no paint stripe
  const MB = { ...M, marble: false, paint: M.kind === 'tech' ? M.paint : null, rim: M.kind === 'tech' ? M.rim : M.cap[M.cap.length - 2] };

  function build(ci) {
    const X0 = ci * CW, W = Math.min(CW, m.w - X0), cv = makeCanvas(W, H), g = cv.getContext('2d'), lights = [];
    if (fac) g.drawImage(fac(X0, W, H), 0, 0);
    for (const d of decor) if (d.x + d.img.width > X0 && d.x < X0 + W) { g.drawImage(d.img, d.x - X0, d.y - d.img.height + (d.sink ?? 2)); for (const l of d.lights || []) lights.push({ ...l, X: d.x + l.x, Y: d.y - d.img.height + (d.sink ?? 2) + l.y }); }
    const b = new Buf(W, H, X0), tx0 = ci * CT - 1, tx1 = ci * CT + CT;
    const solids = [];
    for (let tx = tx0; tx <= tx1; tx++) for (let ty = 0; ty < m.rows; ty++) {
      if (tx < 0 || tx >= m.cols) continue;
      const v = m.at(tx, ty); if (!v) continue;
      if (v === 1 || v === 5) {
        const n = around(m, tx, ty);
        if (v === 1) (M.kind === 'tech' ? tech(b, M, tx, ty, n) : organic(b, M, tx, ty, n));
        else tech(b, MB, tx, ty, n, M.metal, [16, 16]);
        solids.push([tx, ty, n, v]);
      } else if (v === 2) oneway(b, M, tx, ty, m);
      else if (v === 3) spikes(b, M, tx, ty);
      else if (v === 4) liquid(b, L, tx, ty, m);
      else conveyor(b, M, tx, ty, m);
    }
    for (const [tx, ty, n, v] of solids) if (v === 1) detail(b, M, tx, ty, n, (tx >= ci * CT && tx < ci * CT + CT) ? lights : []);
    for (const [tx, ty, n, v] of solids) { const R = rngT(tx, ty); if (n.aU && (v === 1 || M.kind !== 'tech') && M.tuft) tufts(b, M, tx, ty, n, R); hang(b, M, tx, ty, n, R); }
    // pits fade to darkness
    const dk = mix(C(M.body[0]), [0, 0, 0], 0.5).map(Math.round), fadeH = 64;
    for (let X = X0; X < X0 + W; X++) if (m.at(Math.floor(X / 16), m.rows - 1) === 0) for (let Y = H - fadeH; Y < H; Y++) if (!b.has(X, Y) && bayer(X, Y) < ((Y - (H - fadeH)) / fadeH) * 1.15) b.set(X, Y, dk);
    g.drawImage(b.canvas(), 0, 0);
    return { cv, lights };
  }
  const get = (ci) => { let c = chunks.get(ci); if (!c) chunks.set(ci, (c = build(ci))); return c; };

  return {
    draw(ctx, camX, camY, t) {
      const c0 = Math.max(0, Math.floor(camX / CW)), c1 = Math.min(Math.ceil(m.w / CW) - 1, Math.floor((camX + SW - 1) / CW));
      for (let ci = c0; ci <= c1; ci++) ctx.drawImage(get(ci).cv, ci * CW - camX, -camY);
      const x0 = camX - 32, x1 = camX + SW + 16, fr = (t >> 3) & 7, oc = ctx.globalCompositeOperation;
      // lights embedded in tiles and props
      for (let ci = c0; ci <= c1; ci++) for (const l of get(ci).lights) {
        const sx = l.X - camX, sy = l.Y - camY;
        if (l.holo) {
          if (((t + l.ph) % 140) < 4) continue;
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(96,208,255,0.16)'; ctx.fillRect(sx, sy, l.w, l.h);
          ctx.fillStyle = 'rgba(160,240,255,0.55)'; const cx = sx + l.w / 2, cy = sy + l.h / 2 - 2, k = Math.round(Math.sin(t * 0.05) * 5);
          for (let j = -6; j <= 6; j++) { const hw = Math.round(Math.sqrt(36 - j * j)); ctx.fillRect(cx - Math.abs(k * hw / 6), cy + j, Math.max(1, Math.abs(2 * k * hw / 6)), 1); }
          ctx.fillRect(cx - 9, cy, 18, 1);
          for (let j = (t >> 1) % 3; j < l.h; j += 3) { ctx.fillStyle = 'rgba(96,208,255,0.12)'; ctx.fillRect(sx, sy + j, l.w, 1); }
          ctx.globalCompositeOperation = oc; continue;
        }
        if (l.screen) { ctx.fillStyle = l.c; for (let k = 0; k < 3; k++) if (((t >> 4) + k + l.ph) % 5) ctx.fillRect(sx, sy + k, 2 + ((k * 3 + (t >> 4) + l.ph) % 5), 1); continue; }
        const on = Math.sin((t + l.ph) * 6.283 / l.per);
        if (l.flicker) { if (((t + l.ph) % 170) < 6 && (t & 2)) { ctx.fillStyle = 'rgba(10,6,20,0.75)'; ctx.fillRect(sx, sy, l.w, l.h); } continue; }
        if (l.glow || l.soft) {
          const r = l.r ?? 6; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = l.soft ? 0.35 + 0.25 * on : on > 0 ? 0.8 : 0.15;
          ctx.drawImage(glow(r, l.c), sx + (l.w ?? 1) / 2 - r, sy + (l.h ?? 1) / 2 - r); ctx.globalAlpha = 1; ctx.globalCompositeOperation = oc;
        } else if (on > 0) { ctx.fillStyle = l.c; ctx.fillRect(sx, sy, l.w ?? 1, l.h ?? 1); }
      }
      for (const s of surf) {
        if (s.X < x0 || s.X > x1) continue;
        const sx = s.X - camX, sy = s.Y - camY;
        ctx.drawImage(frames, s.X % 64, fr * 8, 16, 8, sx, sy - 3, 16, 8);
        if (gstrip) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 0.05 + s.X * 0.02); ctx.drawImage(gstrip, sx, sy - 24); ctx.globalAlpha = 1; ctx.globalCompositeOperation = oc;
          const p = (t + s.h * 400) % 120; if (p < 16) { ctx.fillStyle = L.hi; const bx = sx + 3 + Math.floor(s.h * 10); ctx.fillRect(bx, sy + 1 - (p >> 3), 2 + (p >> 3), 2); if (p > 10) { ctx.fillStyle = L.top; ctx.fillRect(bx - 1, sy - 3, 1, 1); ctx.fillRect(bx + 3, sy - 4, 1, 1); } } }
      }
      for (const c of convs) {
        if (c.X + c.w < x0 || c.X > x1) continue;
        const sx = c.X - camX, sy = c.Y - camY, off = ((t * 0.6 * c.dir) % 8 + 8) % 8;
        ctx.fillStyle = '#ffb028';
        for (let k = -8; k < c.w; k += 8) { const x = Math.round(k + off); if (x < 2 || x > c.w - 4) continue; const d = c.dir > 0 ? 0 : 1; ctx.fillRect(sx + x + d, sy + 1, 1, 1); ctx.fillRect(sx + x + 1 - d, sy + 2, 1, 1); ctx.fillRect(sx + x + d, sy + 3, 1, 1); }
      }
    },
  };
}
function rngT(tx, ty) { let k = 0; return () => hash2(tx, ty, 300 + k++); }
