import { C, bands, pal, pfbm, fbm2, rng, ball, limb, prect, ridge, clamp01, bayer, glow, prism } from './kit.js';

/** Fern frond: a curved stem with leaflets. */
export function frond(s, x, y, len, ang, curl, c1, c2, leaf = 5) {
  let px = x, py = y, a = ang;
  for (let i = 0; i < len; i++) {
    px += Math.cos(a); py += Math.sin(a); a += curl;
    s.set(px, py, c1);
    const l = Math.max(1, Math.round(leaf * Math.sin((i / len) * Math.PI)));
    if (i % 2 === 0) for (let k = 1; k <= l; k++) { s.set(px + Math.cos(a - 1.2) * k, py + Math.sin(a - 1.2) * k + k * 0.3, k === l ? c2 : c1); s.set(px + Math.cos(a + 1.2) * k, py + Math.sin(a + 1.2) * k + k * 0.3, c1); }
  }
}
/** Vine hanging from a point, with a few leaves. */
export function vine(s, x, y, len, c, leafC, seed) {
  const r = rng(seed);
  for (let i = 0; i < len; i++) {
    const xx = x + Math.sin(i * 0.12 + seed) * 2.2; s.set(xx, y + i, c);
    if (r() < 0.18) { s.set(xx + 1, y + i, leafC); s.set(xx + 2, y + i + 1, leafC); }
    else if (r() < 0.12) { s.set(xx - 1, y + i, leafC); s.set(xx - 2, y + i + 1, leafC); }
  }
}
/** Animated waterfall column. */
export function fall(x, y, w, h, c1, c2) {
  return { x, y, r: w + 2, draw(ctx, sx, sy, t) {
    ctx.fillStyle = c1; ctx.fillRect(sx, sy, w, h);
    ctx.fillStyle = c2;
    for (let i = 0; i < w; i++) for (let k = 0; k < h; k += 9) { const o = (k + t * (1.2 + (i % 2) * 0.4) + i * 5) % h; ctx.fillRect(sx + i, sy + o, 1, 3); }
    ctx.fillRect(sx - 2, sy + h - 2 - ((t >> 3) & 1), w + 4, 2);
  } };
}
export function blink(x, y, w, h, c, per, ph, duty = 0.5) {
  return { x, y, r: w + 4, draw(ctx, sx, sy, t) { if (((t + ph) % per) / per < duty) { ctx.fillStyle = c; ctx.fillRect(sx, sy, w, h); } } };
}
export function pulse(x, y, r, c, per, ph) {
  const g = glow(r, c);
  return { x, y, r, draw(ctx, sx, sy, t) {
    const o = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin((t + ph) * 6.283 / per); ctx.drawImage(g, sx - r, sy - r);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = o;
  } };
}

/** Tower block with window grid, used by city and bank skylines. */
export function tower(s, x, y, w, h, p, o = {}) {
  const r = o.r, sd = Math.floor(r() * 1e6), side = r() < 0.5;
  const top = o.jag ? (i) => y + Math.floor((pfbm(Math.floor(i / 3) * 0.6, 1e6, sd, 2) * 0.5 + (side ? i / w : 1 - i / w) * 0.7) * o.jag) : () => y;
  for (let i = 0; i < w; i++) for (let j = top(i); j < y + h; j++) {
    const edge = i === 0 ? 0.25 : i === w - 1 ? -0.15 : 0;
    s.set(x + i, j, pal(p, (o.v ?? 0.3) + edge + ((j - y) / h) * (o.grad ?? 0.2), x + i, j));
  }
  if (o.win) {
    const [ww, wh, gx, gy, lit, cols] = o.win;
    for (let j = y + 4; j + wh < y + h - 2; j += gy) for (let i = 2; i + ww < w - 1; i += gx) {
      if (j < top(i) + 2) continue;
      const on = r() < lit;
      prect(s, x + i, j, ww, wh, on ? cols : p, on ? 0.2 + r() * 0.8 : 0.05);
    }
  }
}

export const A = {
  jungle: [
    { f: 0.08, y: 80, w: 960, h: 190, build(s, an) {
      const p = bands(['#4a1e5c', '#6e2c6c', '#924078', '#b45e84', '#d88a8c'], 7);
      const top = (x) => 6 + pfbm(x / 960 * 8, 8, 2, 4, 0.55) * 120;
      ridge(s, top, p, { fade: 150, base: 0.5, rim: '#ffb088', lit: 0.5, tex: (x, y) => clamp01((y - 100) / 90) * 0.45 + (Math.sin(y * 0.4 + x * 0.05) > 0.8 ? 0.08 : 0) });
      for (const fx of [150, 430, 760]) {
        const y0 = Math.round(top(fx)) + 8, w = 3;
        for (let y = y0 - 3; y < 190; y++) for (let i = -2; i < w + 2; i++) s.set(fx + i, y, pal(p, 0.2, fx + i, y));
        an.push(fall(fx, y0, w, 190 - y0, '#d8a8d8', '#fff4ff'));
      }
      for (let y = 120; y < 190; y++) for (let x = 0; x < s.w; x++) if (bayer(x, y) < clamp01((y - 120) / 80) * 0.55 && Math.sin(x * 0.03 + y * 0.2) > -0.2) s.set(x, y, C('#e8a090'));
    } },
    { f: 0.18, y: 30, w: 1100, h: 240, build(s, an) {
      const r = rng(7), tp = bands(['#1c0c28', '#2e1640', '#46245a', '#6a3a6e'], 5), cp = bands(['#180c2c', '#2a1846', '#42265e', '#643a72', '#9a5a7c'], 7);
      for (let x = 30; x < s.w; x += 170 + Math.floor(r() * 90)) {
        const cy = 30 + r() * 40, tw = 6 + r() * 5, lean = (r() - 0.5) * 20;
        limb(s, x + lean, cy + 10, x, 240, tw * 0.7, tw, tp, 0.1, 0.65);
        limb(s, x - tw * 2.5, 240, x, 200, 2, tw * 0.7, tp, 0.1, 0.5); limb(s, x + tw * 2.5, 240, x, 205, 2, tw * 0.6, tp, 0.05, 0.4);
        for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.6; ball(s, x + lean + Math.sin(a) * 46, cy + Math.abs(a) * 9 - r() * 6, 22 + r() * 14, 9 + r() * 5, cp, 0.12, 0.85); }
        for (let k = 0; k < 5; k++) { const vx = x + lean + (r() - 0.5) * 90; vine(s, vx, cy + 12, 30 + r() * 70, C('#2a1640'), C('#5a3a6a'), k + x); }
        for (let k = 0; k < 4; k++) an.push(pulse(Math.round(x + (r() - 0.5) * 6), Math.round(cy + 40 + r() * 120), 5, k % 2 ? '#40e0ff' : '#ff70d0', 140, Math.floor(r() * 140)));
      }
    } },
    { f: 0.32, y: 118, w: 900, h: 152, build(s, an) {
      const r = rng(9), p = bands(['#0e0820', '#1a1030', '#281a44', '#3a2656', '#58366a'], 6);
      for (let x = 0; x < s.w; x += 10 + Math.floor(r() * 14)) ball(s, x, 34 + pfbm(x / 900 * 6, 6, 4) * 40, 14 + r() * 14, 10 + r() * 8, p, 0.15, 0.8);
      for (let x = 0; x < s.w; x++) { let y = 60; while (y < s.h && !s.get(x, y)) y++; for (; y < s.h; y++) s.set(x, y, pal(p, 0.25 - (y - 60) / 260, x, y)); }
      for (let k = 0; k < 26; k++) vine(s, r() * s.w, 40 + r() * 20, 20 + r() * 50, C('#140c26'), C('#3a2650'), k + 40);
      for (let k = 0; k < 8; k++) an.push(pulse(Math.round(r() * 900), Math.round(70 + r() * 60), 4, '#b0ff70', 100, k * 31));
    } },
    { f: 0.5, y: 150, w: 800, h: 120, build(s) {
      const r = rng(13), c1 = C('#0c0716'), c2 = C('#3a1e44');
      for (let y = 70; y < 120; y++) for (let x = 0; x < s.w; x++) if (y > 76 + pfbm(x / 800 * 10, 10, 5) * 20) s.set(x, y, pal(bands(['#08050e', '#120a1c', '#1c1028'], 3), 0.6 - (y - 70) / 60, x, y));
      for (let x = 0; x < s.w; x += 26 + Math.floor(r() * 40)) {
        const n = 4 + Math.floor(r() * 4), base = 96 + r() * 8;
        for (let k = 0; k < n; k++) frond(s, x, base, 26 + r() * 24, -Math.PI / 2 + (k / (n - 1) - 0.5) * 2.2, (k < n / 2 ? -1 : 1) * 0.035, c1, c2, 4);
      }
    } },
  ],

  city: [
    { f: 0.05, y: 56, w: 1000, h: 214, build(s, an) {
      const r = rng(21), p = bands(['#120c2a', '#1c1438', '#2a1c48', '#3a2656', '#4e3062'], 6), wc = bands(['#4a3a7a', '#8a6ab0', '#e0a8f0'], 4);
      for (let x = 0; x < s.w;) {
        const w = 14 + Math.floor(r() * 30), h = 60 + Math.floor(r() * 140);
        tower(s, x, 214 - h, w, h, p, { r, v: 0.35, grad: 0.35, jag: r() < 0.35 ? 10 : 0, win: [1, 1, 3, 4, 0.18, wc] });
        if (r() < 0.4) { const ax = x + Math.floor(w / 2); for (let j = 0; j < 14; j++) s.set(ax, 214 - h - j, p[2]); an.push(blink(ax - 1, 214 - h - 15, 2, 2, '#ff3050', 90, Math.floor(r() * 90), 0.3)); }
        x += w + Math.floor(r() * 4) - 1;
      }
    } },
    { f: 0.13, y: 40, w: 1100, h: 230, build(s, an) {
      const r = rng(23), p = bands(['#0a0718', '#120c24', '#1c1432', '#281c40', '#36244c'], 6), wc = bands(['#5a3a6a', '#d88a6a', '#ffd8a0'], 4);
      for (let x = 10; x < s.w;) {
        const w = 30 + Math.floor(r() * 40), h = 90 + Math.floor(r() * 120);
        tower(s, x, 230 - h, w, h, p, { r, v: 0.4, grad: 0.3, jag: r() < 0.5 ? 18 : 0, win: [2, 2, 5, 6, 0.22, wc] });
        if (r() < 0.55) {
          const nx = x + (r() < 0.5 ? 2 : w - 6), ny = 230 - h + 20 + Math.floor(r() * 40), nh = 20 + Math.floor(r() * 30), col = ['#ff3aa0', '#30e8ff', '#ffe040', '#a060ff'][Math.floor(r() * 4)];
          prect(s, nx, ny, 5, nh, bands(['#0a0612', '#2a1a3a'], 2), 0.5);
          an.push({ x: nx, y: ny, r: 10, draw(ctx, sx, sy, t) {
            const flick = ((t + nx * 7) % 230) < 8 && (t & 2);
            if (flick) return;
            ctx.fillStyle = col; for (let k = 2; k < nh - 2; k += 4) ctx.fillRect(sx + 1, sy + k, 3, 2);
            ctx.globalAlpha = 0.25; ctx.fillRect(sx - 2, sy, 9, nh); ctx.globalAlpha = 1;
          } });
        }
        x += w + 8 + Math.floor(r() * 30);
      }
    } },
    { f: 0.24, y: 122, w: 960, h: 148, build(s) {
      const p = bands(['#07050f', '#0e0a1a', '#181026', '#241834', '#342444'], 6), r = rng(29);
      for (let x = 0; x < s.w; x++) {
        if (x > 610 && x < 690) { const d = x < 650 ? (x - 610) * 0.9 : -1; if (d > 0) for (let j = 0; j < 9; j++) s.set(x, 40 + d * 0.6 + j, pal(p, 0.5 - j / 18, x, j)); continue; }
        for (let j = 0; j < 9; j++) s.set(x, 40 + j, pal(p, j === 0 ? 0.9 : 0.55 - j / 18, x, 40 + j));
        if (x % 6 < 1) for (let j = 34; j < 40; j++) s.set(x, j, p[2]);
        s.set(x, 34, p[2]);
      }
      for (let x = 40; x < s.w; x += 120) if (x < 600 || x > 700) prect(s, x, 49, 12, 99, p, (i) => 0.45 - i / 30);
      for (let k = 0; k < 6; k++) { const cx = 30 + Math.floor(r() * 560); prect(s, cx, 34, 16, 6, p, 0.3); prect(s, cx + 3, 30, 9, 4, p, 0.25); }
    } },
    { f: 0.4, y: 40, w: 1000, h: 230, build(s, an) {
      const r = rng(33), p = bands(['#05030b', '#0b0716', '#130e22', '#1d162e'], 5), wc = bands(['#3a2030', '#c86a40', '#ffc070'], 4);
      for (let x = 0; x < s.w;) {
        const w = 60 + Math.floor(r() * 50), h = 120 + Math.floor(r() * 90);
        tower(s, x, 230 - h, w, h, p, { r, v: 0.35, grad: 0.25, jag: 24, win: [5, 7, 11, 14, 0.12, wc] });
        if (r() < 0.5) an.push(blink(x + 13, 230 - h + 30, 5, 7, 'rgba(255,190,110,0.85)', 300 + Math.floor(r() * 200), Math.floor(r() * 300), 0.6));
        x += w + 30 + Math.floor(r() * 60);
      }
    } },
  ],

  cave: [
    { f: 0.1, y: 0, w: 900, h: 270, build(s, an) {
      const p = bands(['#120e34', '#1c1648', '#2a205a', '#3a2c6c'], 5), r = rng(41), wall = bands(['#0e0a28', '#141034', '#1a1540', '#211b4c', '#2a2258'], 7);
      const seam = (x, y, f) => { const a = f(x, y), b = f(x - 900, y); return a + (b - a) * (x / 900); };
      for (let y = 0; y < 270; y++) for (let x = 0; x < 900; x++) {
        const n = seam(x, y, (X, Y) => fbm2(X / 46, Y / 30, 5, 2));
        s.set(x, y, pal(wall, 0.2 + n * 0.75 - Math.abs(y - 150) / 500, x, y));
      }
      for (let k = 0; k < 9; k++) {
        let x = r() * 900, y = 60 + r() * 160, a = (r() - 0.5) * 0.6; const c1 = C(k % 2 ? '#2a5e8e' : '#5e2a7e'), c2 = C(k % 2 ? '#1c3664' : '#38205a');
        for (let i = 0; i < 160 + r() * 200; i++) { a += (r() - 0.5) * 0.5; a *= 0.9; x += Math.cos(a); y += Math.sin(a) * 0.8; s.set(x, y, c1); if (bayer(x | 0, y | 0) < 0.5) s.set(x, y + 1, c2); if (r() < 0.02) s.set(x, y - 1, C('#9af0ff')); }
      }
      for (let x = 0; x < s.w; x++) {
        const t1 = 26 + pfbm(x / 900 * 14, 14, 3, 3) * 50 + (pfbm(x / 900 * 40, 40, 8, 1) > 0.7 ? 40 * (pfbm(x / 900 * 40, 40, 8, 1) - 0.7) * 3 : 0);
        for (let y = 0; y < t1; y++) s.set(x, y, pal(p, 0.15 + (y / t1) * 0.35, x, y));
        const b1 = 180 + pfbm(x / 900 * 10, 10, 5, 3) * 50;
        for (let y = Math.floor(b1); y < 270; y++) s.set(x, y, pal(p, 0.55 - (y - b1) / 120, x, y));
      }
      for (let k = 0; k < 7; k++) { const x = Math.floor(r() * 900), y = 200 + Math.floor(r() * 30); an.push(pulse(x, y, 10, k % 2 ? '#30e0ff' : '#ff40d0', 200, k * 40)); }
    } },
    { f: 0.22, y: 0, w: 1000, h: 270, build(s, an) {
      const p = bands(['#0c0926', '#151038', '#201848', '#2e2258', '#463478'], 6), r = rng(43);
      for (let x = 60; x < s.w; x += 180 + Math.floor(r() * 120)) {
        const w = 14 + r() * 14;
        for (let y = 0; y < 270; y++) { const k = Math.abs(y - 140) / 140, hw = w * (0.35 + k * k * 1.6); for (let i = -hw; i < hw; i++) s.set(x + i, y, pal(p, 0.25 + (i / hw) * -0.25 + Math.sin(y * 0.3 + i) * 0.05, x + i, y)); }
      }
      const CY = bands(['#06223a', '#0e4a6a', '#1a8aa8', '#48d8ee', '#c8ffff'], 7), MG = bands(['#24062e', '#561466', '#9a2aa6', '#e060e8', '#ffd0ff'], 7);
      for (let k = 0; k < 7; k++) {
        const x = 70 + k * 140 + Math.floor(r() * 60), y = 110 + Math.floor(r() * 120), P = k % 2 ? CY : MG, n = 3 + Math.floor(r() * 3);
        ball(s, x, y + 4, 20 + r() * 8, 7, p, 0.15, 0.6);
        for (let c = 0; c < n; c++) prism(s, x + (c - n / 2) * 5, y + 2, 16 + r() * 26, -Math.PI / 2 + (c / (n - 1) - 0.5) * 1.3 + (r() - 0.5) * 0.2, 3 + r() * 2.5, P, 0.85);
        an.push(pulse(x, y - 14, 26, k % 2 ? '#30c8ff' : '#e040ff', 180, k * 37));
      }
      for (let x = 0; x < s.w; x++) { const b = 250 + pfbm(x / 1000 * 12, 12, 9) * 16; for (let y = Math.floor(b); y < 270; y++) s.set(x, y, pal(p, 0.3 - (y - b) / 40, x, y)); }
    } },
    { f: 0.38, y: 0, w: 900, h: 270, build(s, an) {
      const p = bands(['#070516', '#0e0a24', '#171034', '#221846'], 5), r = rng(47);
      for (let x = 0; x < s.w; x++) {
        const t1 = 10 + pfbm(x / 900 * 20, 20, 11, 3) * 30, sp = pfbm(x / 900 * 60, 60, 12, 1), drop = sp > 0.6 ? (sp - 0.6) * 160 : 0;
        for (let y = 0; y < t1 + drop; y++) s.set(x, y, pal(p, 0.15 + (1 - y / (t1 + drop)) * 0.2 + (x % 7 === 0 ? 0.1 : 0), x, y));
      }
      for (let k = 0; k < 10; k++) { const x = Math.floor(r() * 900); an.push({ x, y: 50, r: 2, draw(ctx, sx, sy, t) { const ph = (t + k * 47) % 140; if (ph < 90) { ctx.fillStyle = '#7ad8ff'; ctx.fillRect(sx, sy + ph * ph / 40, 1, 2); } } }); }
      for (let x = 0; x < s.w; x += 70 + Math.floor(r() * 60)) {
        const cap = k2(r);
        const h = 10 + r() * 14; limb(s, x, 270, x, 270 - h, 2, 1.5, bands(['#1a1030', '#4a3a6a'], 3), 0.2, 0.6);
        ball(s, x, 270 - h, 6 + r() * 4, 3 + r() * 2, cap, 0.3, 1);
        an.push(pulse(x, 270 - h, 8, cap === CAPS[0] ? '#40f0ff' : '#ff50e0', 120, x));
      }
    } },
    { f: 0.6, y: 0, w: 800, h: 270, build(s) {
      const p = bands(['#04030c', '#08061a', '#0e0a26'], 4);
      for (let x = 0; x < s.w; x++) {
        const t1 = pfbm(x / 800 * 9, 9, 21, 3) * 34 - 6, sp = pfbm(x / 800 * 30, 30, 22, 1), d = sp > 0.66 ? (sp - 0.66) * 200 : 0;
        for (let y = 0; y < t1 + d; y++) s.set(x, y, pal(p, 0.4 - y / 80, x, y));
      }
    } },
  ],
};
const CAPS = [bands(['#0a3a5a', '#1a9ab0', '#7af8ff', '#e0ffff'], 5), bands(['#3a0a4a', '#a02aa0', '#ff70f0', '#ffe0ff'], 5)];
function k2(r) { return CAPS[r() < 0.5 ? 0 : 1]; }
