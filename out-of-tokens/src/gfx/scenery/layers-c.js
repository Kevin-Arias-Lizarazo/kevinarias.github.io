import { C, Pix, bands, pal, pfbm, rng, ball, limb, fillPoly, prect, bayer, glow, css } from './kit.js';
import { blink, pulse, tower } from './layers-a.js';

/** Pre-rendered rotation frames of a gear: rotating one tooth period loops seamlessly. */
function gearFrames(R, teeth, p, K = 6) {
  const out = [];
  for (let k = 0; k < K; k++) {
    const n = R * 2 + 2, s = new Pix(n, n), c = R + 1, off = (k / K) * (Math.PI * 2 / teeth);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - off;
      const tooth = Math.cos(a * teeth) > -0.1, rin = R - 4;
      if (d > R || (d > rin && !tooth) || d < R * 0.16) continue;
      const spoke = d > R * 0.3 && d < rin - 3 && Math.cos((a + off) * 0 + a * 5) < 0.45;
      if (spoke) continue;
      const lit = (-dx - dy) / (d + 1) * 0.25;
      s.set(x, y, pal(p, (d > rin - 2 ? 0.55 : d < R * 0.3 ? 0.6 : 0.4) + lit, x, y));
    }
    out.push(s.canvas());
  }
  return out;
}
function gear(x, y, R, teeth, p, spd) {
  const fr = gearFrames(R, teeth, p);
  return { x, y, r: R + 2, draw(ctx, sx, sy, t) { const k = Math.floor((t * spd) % fr.length + fr.length) % fr.length; ctx.drawImage(fr[k], sx - R - 1, sy - R - 1); } };
}
function stream(x, y, h, w) {
  return { x, y, r: 30, draw(ctx, sx, sy, t) {
    ctx.fillStyle = '#ffb030'; ctx.fillRect(sx, sy, w, h);
    ctx.fillStyle = '#fff0a0'; for (let k = 0; k < h; k += 7) ctx.fillRect(sx + 1 + ((k >> 3) & 1), sy + (k + t * 2) % h, 1, 3);
    const g = glow(16, '#ff8020'), o = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 + 0.2 * Math.sin(t * 0.2); ctx.drawImage(g, sx + w / 2 - 16, sy + h - 16); ctx.globalAlpha = 1; ctx.globalCompositeOperation = o;
  } };
}
/** Wall with rounded window holes: the sky shows through. */
function hull(s, p, win, trim) {
  const [wx0, wy, ww, wh, gap, rad] = win, inWin = (x, y) => {
    const lx = ((x - wx0) % gap + gap) % gap; if (lx >= ww || y < wy || y >= wy + wh) return false;
    const cx = Math.min(lx, ww - 1 - lx), cy = Math.min(y - wy, wy + wh - 1 - y); return !(cx < rad && cy < rad && Math.hypot(rad - cx, rad - cy) > rad);
  };
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    if (inWin(x, y)) continue;
    const near = inWin(x - 1, y) || inWin(x + 1, y) || inWin(x, y - 1) || inWin(x, y + 1), near2 = inWin(x - 3, y) || inWin(x + 3, y) || inWin(x, y - 3) || inWin(x, y + 3);
    let v = 0.3 + (x % 48 === 0 ? -0.15 : x % 48 === 1 ? 0.1 : 0) + (y % 40 === 0 ? -0.12 : 0) - y / 900;
    if (near2) v = 0.55; if (near) v = 0.75;
    if (!near && near2 && (x + y) % 12 === 0) v = 0.95;
    s.set(x, y, near && trim && (y === wy - 1) ? C(trim) : pal(p, v, x, y));
  }
  return inWin;
}

export const Cc = {
  factory: [
    { f: 0.05, y: 50, w: 1000, h: 220, build(s, an) {
      const p = bands(['#2c100c', '#3c1810', '#4e2216', '#62301e'], 5), sm = bands(['#3a1a14', '#5a2c20', '#7a4230'], 4), r = rng(81);
      for (let x = 0; x < s.w; x++) for (let y = 170 + Math.round(pfbm(x / 1000 * 20, 20, 3) * 12); y < 220; y++) s.set(x, y, pal(p, 0.5 - (y - 170) / 100, x, y));
      for (let x = 30; x < s.w; x += 70 + Math.floor(r() * 80)) {
        const h = 90 + r() * 90, w = 5 + Math.floor(r() * 4), top = 200 - h;
        for (let k = 0; k < 6; k++) ball(s, x + w / 2 + k * 9 + r() * 4, top - 6 - k * 5 - r() * 4, 6 + k * 2.2, 4 + k * 1.4, sm, 0.2, 0.75);
        prect(s, x, top, w, h, p, (i, j) => 0.45 + (i === 0 ? 0.2 : 0) + ((j % 16) < 2 ? 0.25 : 0));
        an.push({ x: x + 1, y: top - 3, r: 8, draw(ctx, sx, sy, t) { const k = (t + x) >> 2; ctx.fillStyle = k & 1 ? '#ffd060' : '#ff7a20'; ctx.fillRect(sx, sy + (k & 2 ? 1 : 0), w - 2, 3 - (k & 2 ? 1 : 0)); } });
      }
    } },
    { f: 0.12, y: 116, w: 1100, h: 154, build(s, an) {
      const p = bands(['#2e140e', '#3c1c12', '#4c2618', '#5e301e'], 5), wc = bands(['#7a2a10', '#ff8a2a', '#ffd070'], 4), r = rng(83);
      for (let x = 0; x < s.w;) {
        const w = 100 + Math.floor(r() * 80), h = 50 + Math.floor(r() * 40), y0 = 154 - h;
        for (let i = 0; i < w; i++) { const tooth = i % 24, ry = y0 - (tooth < 18 ? tooth * 0.5 : (24 - tooth) * 1.5); for (let y = Math.round(ry); y < 154; y++) s.set(x + i, y, pal(p, y < y0 ? (tooth < 18 ? 0.55 : 0.2) : 0.35 - (y - y0) / 200, x + i, y)); }
        for (let i = 6; i < w - 10; i += 14) prect(s, x + i, y0 + 10, 8, 6, wc, (a, b) => 0.4 + b * 0.08);
        if (r() < 0.6) { const tx = x + w - 30; limb(s, tx, y0, tx, y0 - 30, 1, 1, p, 0.3, 0.5); limb(s, tx + 16, y0, tx + 16, y0 - 30, 1, 1, p, 0.3, 0.5); ball(s, tx + 8, y0 - 38, 13, 10, p, 0.2, 0.7); }
        an.push(blink(x + 20, y0 + 10, 8, 6, 'rgba(255,240,180,0.6)', 37, x, 0.2));
        x += w + 10 + Math.floor(r() * 40);
      }
    } },
    { f: 0.22, y: 20, w: 1000, h: 250, build(s, an) {
      const p = bands(['#2a120c', '#3a1a10', '#4a2416', '#5a2e1c', '#6e3c22'], 6), gp = bands(['#2a120a', '#4a2414', '#6a3a20', '#8a5430', '#a87040'], 6), r = rng(85);
      for (let x = 0; x < s.w; x++) for (const yy of [70]) { for (let j = 0; j < 7; j++) s.set(x, yy + j, pal(p, j === 0 ? 0.8 : 0.4 - j * 0.04, x, yy + j)); if (((x + yy) % 14) < 1) for (let j = 7; j < 18; j++) s.set(x, yy + j, p[2]); }
      for (let x = 40; x < s.w; x += 230 + Math.floor(r() * 60)) { prect(s, x, 70, 10, 180, p, (i) => 0.3 + (i < 2 ? 0.25 : 0)); for (let y = 80; y < 250; y += 20) { limb(s, x + 10, y, x + 40, y + 20, 1, 1, p, 0.3, 0.4); } }
      for (let k = 0; k < 5; k++) { const x = 120 + k * 190 + Math.floor(r() * 40), y = 110 + Math.floor(r() * 50), R = 22 + Math.floor(r() * 16); an.push(gear(x, y, R, 10 + Math.floor(R / 4), gp, k % 2 ? 0.12 : -0.12)); if (r() < 0.8) an.push(gear(x + R + 11, y - R + 2, 14, 8, gp, k % 2 ? -0.2 : 0.2)); }
    } },
    { f: 0.38, y: 100, w: 900, h: 170, build(s, an) {
      const p = bands(['#050202', '#0c0605', '#160c08', '#24160e'], 5), r = rng(87);
      for (let x = 100; x < s.w; x += 300 + Math.floor(r() * 100)) {
        for (const cx of [x - 14, x + 14]) for (let j = 0; j < 50; j += 3) { s.set(cx, j, p[3]); s.set(cx, j + 1, p[2]); s.set(cx + (j % 2 ? 1 : -1), j + 2, p[2]); }
        const cp = bands(['#22100a', '#3a1c10', '#552a18', '#723c22'], 5);
        fillPoly(s, [[x - 22, 50], [x + 22, 50], [x + 16, 82], [x - 16, 82]], (px, py) => pal(cp, 0.55 - (py - 50) / 70 + (px < x - 14 ? 0.25 : 0) + ((py - 50) % 10 === 0 ? -0.2 : 0), px, py));
        prect(s, x - 24, 48, 48, 4, bands(['#5a1a08', '#ff7a20', '#ffd070'], 4), 0.6);
        an.push(stream(x + 16, 82, 88, 3));
      }
    } },
  ],

  lab: [
    { f: 0.07, y: 0, w: 960, h: 270, build(s, an) {
      const p = bands(['#041214', '#08201f', '#0e2e2c', '#16403c', '#24584e'], 7);
      hull(s, p, [40, 30, 150, 120, 240, 10], '#7affd0');
      for (let x = 0; x < s.w; x += 40) an.push(blink(x + 20, 170, 3, 2, '#50ffb0', 120, x * 3, 0.6));
    } },
    { f: 0.16, y: 64, w: 1000, h: 206, build(s, an) {
      const r = rng(91), mp = bands(['#0a1a1c', '#1a3436', '#365a5a', '#6a9a90', '#c0f0e0'], 6), lq = bands(['#06281e', '#0a4a30', '#14804a', '#3ac070', '#a0ffb0'], 7), dk = bands(['#04140e', '#0a2418'], 3);
      for (let x = 50; x < s.w; x += 150 + Math.floor(r() * 60)) {
        const w = 34, h = 118, y0 = 206 - h - 30;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = Math.abs(i - w / 2) / (w / 2); s.set(x + i, y0 + j, pal(lq, 0.65 - e * e * 0.55 - j / 400 + (i === 6 || i === 7 ? 0.35 : 0), x + i, y0 + j)); }
        const sx = x + w / 2, sy = y0 + 50 + r() * 20;
        ball(s, sx, sy - 14, 7, 8, dk, 0, 0.9); ball(s, sx, sy + 6, 9, 13, dk, 0, 0.9); limb(s, sx - 6, sy, sx - 13, sy + 18, 2, 1.5, dk, 0, 0.9); limb(s, sx + 6, sy, sx + 12, sy + 20, 2, 1.5, dk, 0, 0.9);
        prect(s, x - 4, y0 - 12, w + 8, 12, mp, (i, j) => 0.6 - j / 20 + (i < 3 ? 0.2 : 0)); prect(s, x - 6, y0 + h, w + 12, 16, mp, (i, j) => 0.5 - j / 30 + (i < 3 ? 0.2 : 0));
        prect(s, x - 6, y0 + h + 16, w + 12, 30, mp, 0.15);
        an.push(pulse(Math.round(sx), y0 + 60, 26, '#30ff90', 180, x));
        an.push({ x: x + 4, y: y0, r: 40, draw(ctx, X, Y, t) { ctx.fillStyle = '#c8ffd8'; for (let k = 0; k < 6; k++) { const yy = h - 4 - ((t * (0.4 + k * 0.07) + k * 37) % (h - 6)); ctx.fillRect(X + 3 + ((k * 7) % (w - 10)) + Math.round(Math.sin((t + k * 20) * 0.08)), Y + yy, k % 2 + 1, k % 2 + 1); } } });
      }
    } },
    { f: 0.28, y: 108, w: 900, h: 162, build(s, an) {
      const p = bands(['#020a0a', '#061414', '#0c201e', '#14302c', '#1e443c'], 6), r = rng(93);
      for (let x = 0; x < s.w; x++) {
        for (let j = 0; j < 6; j++) s.set(x, 70 + j, pal(p, j < 1 ? 0.9 : 0.45 - j / 14, x, 70 + j));
        s.set(x, 52, p[3]); s.set(x, 61, p[2]); if (x % 24 < 2) for (let j = 52; j < 70; j++) s.set(x, j, p[3]);
        for (let j = 0; j < 5; j++) s.set(x, 20 + j, pal(p, 0.55 - Math.abs(j - 1.5) / 5, x, 20 + j));
        if (x % 80 < 4) for (let j = 18; j < 27; j++) s.set(x, j, p[4]);
        for (let j = 76; j < 162; j++) if (x % 90 < 8) s.set(x, j, pal(p, 0.3 - (x % 90) / 30, x, j));
      }
      for (let x = 40; x < s.w; x += 130 + Math.floor(r() * 60)) {
        prect(s, x, 30, 26, 22, p, (i, j) => (i < 2 || j < 2 ? 0.7 : 0.4)); prect(s, x + 3, 33, 20, 14, bands(['#031a12', '#0a3a24'], 3), 0.5); limb(s, x + 13, 52, x + 13, 52, 2, 2, p, 0.3, 0.5);
        an.push({ x: x + 4, y: 34, r: 30, draw(ctx, X, Y, t) { ctx.fillStyle = '#50ff90'; for (let k = 0; k < 5; k++) { const w = 4 + ((k * 7 + (t >> 4) * 3 + x) % 12); if (((t >> 4) + k) % 7 !== 0) ctx.fillRect(X, Y + k * 3, Math.min(17, w), 1); } } });
      }
    } },
    { f: 0.45, y: 168, w: 900, h: 102, build(s) {
      const p = bands(['#010505', '#030c0b', '#071614', '#0c201c'], 5), r = rng(95);
      for (let x = 0; x < s.w; x += 140 + Math.floor(r() * 80)) { const w = 120, sag = 18 + r() * 14; for (let i = 0; i < w; i++) { const y = 4 + sag * Math.sin((i / w) * Math.PI); for (let k = 0; k < 2; k++) s.set(x + i, y + k, p[2 + k]); } }
      for (let x = 30; x < s.w; x += 110 + Math.floor(r() * 120)) { const w = 30 + r() * 20, h = 40 + r() * 30; prect(s, x, 102 - h, w, h, p, (i) => 0.3 + (i < 3 ? 0.3 : 0)); ball(s, x + w / 2, 102 - h, w / 2, 6, p, 0.3, 0.7); }
    } },
  ],

  ship: [
    { f: 0.02, drift: 0.35, y: 0, w: 900, h: 270, build(s) {
      const r = rng(101);
      for (let k = 0; k < 90; k++) { const x = Math.floor(r() * 900), y = Math.floor(r() * 270), l = 2 + Math.floor(r() * 7), c = C(['#8a7ac8', '#c8c0f0', '#ffffff'][k % 3]); for (let i = 0; i < l; i++) s.set(x + i, y, i === l - 1 ? c : [c[0] * 0.5, c[1] * 0.5, c[2] * 0.6]); }
    } },
    { f: 0.16, y: 0, w: 1020, h: 270, build(s, an) {
      const p = bands(['#0c0a1a', '#16122a', '#221c3a', '#30284e', '#463a66', '#6a5a8a'], 8);
      hull(s, p, [40, 24, 220, 150, 340, 18], '#c8a0ff');
      for (let x = 40; x < s.w; x += 340) { for (let i = 0; i < 220; i += 4) an.push(blink(x + i, 24 + 150 + 6, 2, 1, '#b070ff', 120, i * 2, 0.5)); }
      for (let x = 0; x < s.w; x++) for (let j = 214; j < 270; j++) s.set(x, j, pal(p, (j === 214 ? 0.9 : 0.35) - (j - 214) / 120 + (x % 34 === 0 ? -0.1 : 0), x, j));
    } },
    { f: 0.32, y: 110, w: 900, h: 160, build(s, an) {
      const p = bands(['#05040c', '#0a0816', '#120e22', '#1c1630', '#2a2244'], 6), r = rng(103);
      for (let x = 0; x < s.w; x += 150 + Math.floor(r() * 60)) {
        prect(s, x, 0, 18, 160, p, (i, j) => 0.4 + (i < 3 ? 0.3 : i > 14 ? -0.2 : 0) + ((j % 30) < 2 ? 0.2 : 0));
        const cx = x + 40, cw = 50; fillPoly(s, [[cx, 110], [cx + cw, 110], [cx + cw + 6, 160], [cx - 6, 160]], (px, py) => pal(p, 0.45 - (py - 110) / 100, px, py));
        prect(s, cx + 4, 100, cw - 8, 10, p, (i, j) => (j < 1 ? 0.9 : 0.35));
        for (let k = 0; k < 6; k++) an.push(blink(cx + 6 + k * 7, 116, 3, 2, ['#ff4060', '#40ff90', '#40c0ff', '#ffd040'][k % 4], 40 + k * 11, k * 17 + x, 0.6));
        an.push({ x: cx + 8, y: 72, r: 40, draw(ctx, X, Y, t) { ctx.fillStyle = css('#60d0ff', 0.35 + 0.1 * Math.sin(t * 0.1)); ctx.fillRect(X, Y + 4, cw - 16, 20); ctx.fillStyle = '#a0f0ff'; for (let k = 0; k < 4; k++) ctx.fillRect(X + 3, Y + 7 + k * 4, 4 + ((k * 5 + (t >> 5) * 7) % 26), 1); ctx.fillStyle = css('#60d0ff', 0.15); ctx.fillRect(X + 10, Y + 24, cw - 36, 4); } });
      }
      for (let x = 0; x < s.w; x++) for (const yy of [8, 16]) { for (let j = 0; j < 4; j++) s.set(x, yy + j, pal(p, 0.6 - j / 6, x, yy + j)); }
    } },
    { f: 0.48, y: 186, w: 900, h: 84, build(s) {
      const p = bands(['#020106', '#06040e', '#0c0a1a'], 4), r = rng(107);
      for (let x = 0; x < s.w; x += 90 + Math.floor(r() * 120)) { const w = 40 + r() * 40, h = 20 + r() * 40; prect(s, x, 84 - h, w, h, p, (i, j) => 0.3 + (j < 1 ? 0.4 : 0) + (i % 10 === 0 ? 0.15 : 0)); }
    } },
  ],

  bank: [
    { f: 0.05, y: 50, w: 1000, h: 220, build(s, an) {
      const p = bands(['#1a050c', '#2a0a14', '#3a101c', '#4e1824'], 5), wc = bands(['#6a3a10', '#e0a030', '#ffe080'], 4), r = rng(111);
      for (let x = 0; x < s.w;) {
        const w = 16 + Math.floor(r() * 26), h = 70 + Math.floor(r() * 130);
        tower(s, x, 220 - h, w, h, p, { r, v: 0.4, grad: 0.3, win: [1, 1, 3, 4, 0.2, wc] });
        for (let j = 220 - h; j < 220; j++) s.set(x, j, C('#8a5a20'));
        if (r() < 0.4) { fillPoly(s, [[x, 220 - h], [x + w, 220 - h], [x + w / 2, 220 - h - 20]], (px, py) => pal(p, 0.5, px, py)); an.push(blink(Math.round(x + w / 2), 220 - h - 22, 1, 2, '#ffd050', 80, x, 0.5)); }
        x += w + Math.floor(r() * 6);
      }
    } },
    { f: 0.12, y: 70, w: 1100, h: 200, build(s, an) {
      const r = rng(113), gp = bands(['#3a1a08', '#6a3a10', '#a06818', '#d8a030', '#ffe070'], 7);
      for (let x = 20; x < s.w; x += 28 + Math.floor(r() * 50)) {
        const n = 10 + Math.floor(r() * 30), w = 18 + Math.floor(r() * 14);
        for (let k = 0; k < n; k++) { const cy = 200 - k * 4, ox = Math.round(Math.sin(k * 0.7 + x) * 1.2); for (let i = 0; i < w; i++) for (let j = 0; j < 4; j++) { const e = Math.abs(i - w / 2) / (w / 2); s.set(x + i + ox, cy - j, pal(gp, j === 3 ? 0.75 : 0.5 - e * 0.35 + (i < w * 0.3 ? 0.15 : 0) - 0.15, x + i, cy - j)); } }
        if (r() < 0.6) an.push({ x: x + Math.floor(w / 2), y: 200 - n * 4 + 4, r: 6, draw(ctx, X, Y, t) { const ph = (t + x * 5) % 160; if (ph < 12) { ctx.fillStyle = '#fff6c0'; const k = ph < 6 ? ph >> 1 : (12 - ph) >> 1; ctx.fillRect(X - k, Y, k * 2 + 1, 1); ctx.fillRect(X, Y - k, 1, k * 2 + 1); } } });
      }
    } },
    { f: 0.22, y: 20, w: 1000, h: 250, build(s) {
      const mp = bands(['#22141f', '#2e1a29', '#3a2233', '#462a3d', '#563449'], 6), gd = bands(['#3a2206', '#6a4610', '#a07a28', '#c8a860'], 5), cr = bands(['#2a040c', '#4a0a16', '#6e1220', '#8e2228'], 5), r = rng(117);
      for (let x = 0; x < s.w; x++) {
        for (let j = 0; j < 30; j++) s.set(x, j, j === 26 || j === 4 ? pal(gd, 0.7, x, j) : pal(mp, 0.35 + Math.sin(x * 0.07 + j * 0.3 + pfbm(x / 1000 * 40, 40, 2) * 6) * 0.08, x, j));
        if (x % 100 < 26) { const i = x % 100; for (let j = 30; j < 250; j++) { const fl = (i % 5) === 0 ? -0.15 : 0, cap = j < 40 || j > 236; s.set(x, j, cap ? pal(gd, 0.4 + (j < 40 ? (40 - j) / 20 : 0) + (i < 4 ? 0.2 : 0), x, j) : pal(mp, 0.45 + fl + (i < 6 ? 0.2 : i > 20 ? -0.2 : 0) + (Math.sin(j * 0.12 + i * 0.5 + x) > 0.96 ? 0.3 : 0), x, j)); } }
      }
      for (let x = 46; x < s.w; x += 200) { const bw = 44, bh = 100 + Math.floor(r() * 30); for (let j = 30; j < 30 + bh; j++) for (let i = 0; i < bw; i++) { const tail = j > 30 + bh - 12 && Math.abs(i - bw / 2) < (j - (30 + bh - 12)) * 1.8; if (tail) continue; s.set(x + i, j, pal(cr, 0.45 + (i < 4 ? 0.25 : i > bw - 4 ? -0.2 : 0) + Math.sin(i * 0.4) * 0.06, x + i, j)); }
        ball(s, x + bw / 2, 70, 12, 12, gd, 0.2, 0.95); for (let j = -6; j <= 6; j++) s.set(x + bw / 2, 70 + j, gd[1]); }
    } },
    { f: 0.4, y: 160, w: 900, h: 110, build(s) {
      const p = bands(['#140810', '#200e1a', '#2e1424', '#3c1c2e'], 5), gd = bands(['#2a1804', '#5a3808', '#8a6010'], 4), r = rng(119);
      for (let x = 60; x < s.w; x += 300) { ball(s, x, 60, 40, 40, p, 0.15, 0.6); for (let a = 0; a < 6.283; a += 0.01) s.set(x + Math.cos(a) * 38, 60 + Math.sin(a) * 38, gd[Math.sin(a + 2.3) > 0 ? 1 : 3]); ball(s, x, 60, 30, 30, p, 0.3, 0.7); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; limb(s, x, 60, x + Math.cos(a) * 24, 60 + Math.sin(a) * 24, 2, 2, p, 0.5, 0.8); } ball(s, x, 60, 6, 6, gd, 0.3, 1); }
      for (let x = 0; x < s.w; x += 60 + Math.floor(r() * 80)) { const w = 30 + r() * 30; for (let i = -w; i < w; i++) { const hh = Math.sqrt(1 - (i / w) ** 2) * 18; for (let j = 0; j < hh; j++) s.set(x + i, 110 - j, pal(gd, 0.3 + (bayer(x + i, j) < 0.2 ? 0.6 : 0) - j / 60, x + i, j)); } }
    } },
  ],
};
