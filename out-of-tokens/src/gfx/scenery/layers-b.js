import { C, bands, pal, pfbm, rng, ball, limb, fillPoly, prect, ridge, clamp01 } from './kit.js';
import { blink, pulse } from './layers-a.js';

function beam(x, y, len, ph, spd, col = '255,230,160') {
  return { x, y, r: 300, draw(ctx, sx, sy, t) {
    const a = -Math.PI / 2 + Math.sin(t * spd + ph) * 0.75, w = 0.09, o = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    for (const [k, al] of [[1, 0.07], [0.55, 0.08]]) {
      ctx.fillStyle = `rgba(${col},${al})`; ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a - w * k) * len, sy + Math.sin(a - w * k) * len); ctx.lineTo(sx + Math.cos(a + w * k) * len, sy + Math.sin(a + w * k) * len); ctx.fill();
    }
    ctx.fillStyle = `rgb(${col})`; ctx.fillRect(sx - 1, sy - 1, 3, 3); ctx.globalCompositeOperation = o;
  } };
}
/** Stacked-triangle pine with snow on the branch tips. */
export function pine(s, x, base, h, p, snow) {
  const tiers = Math.max(3, Math.round(h / 12));
  for (let i = 0; i < 2; i++) for (let j = 0; j < h * 0.18; j++) s.set(x + i, base - j, p[1]);
  for (let k = 0; k < tiers; k++) {
    const ty = base - h * 0.15 - (k / tiers) * h * 0.85, hw = (1 - k / tiers) * h * 0.32 + 2, th = h * 0.85 / tiers + 4;
    for (let j = 0; j < th; j++) { const w = hw * (j / th); for (let i = -w; i <= w; i++) {
      const xx = Math.round(x + i), yy = Math.round(ty - th + j), edge = j > th - 2;
      s.set(xx, yy, snow && (j < 2 + (w - Math.abs(i)) * 0.2 && i < w * 0.3 || (edge && (Math.abs(i) > w - 3))) ? snow : pal(p, 0.3 + (i < 0 ? 0.25 : 0) - j / th * 0.2, xx, yy));
    } }
  }
}
function mesaTop(list) {
  return (x) => { let y = 999; for (const [cx, hw, top, sl] of list) for (const d of [x - cx, x - cx - 1000, x - cx + 1000]) { const e = Math.abs(d) - hw; y = Math.min(y, e < 0 ? top + Math.abs(Math.sin(d * 0.2)) * 1.2 : top + e * sl); } return y; };
}

export const B = {
  base: [
    { f: 0.05, y: 128, w: 900, h: 142, build(s) {
      ridge(s, (x) => 20 + pfbm(x / 900 * 7, 7, 31, 4, 0.6) * 70, bands(['#0a1022', '#111a32', '#1a2642', '#263452'], 5), { fade: 90, base: 0.7, rim: '#5a6c96', lit: 0.6 });
    } },
    { f: 0.12, y: 96, w: 1100, h: 174, build(s, an) {
      const p = bands(['#05080f', '#0a1020', '#111a2e', '#1a263e', '#26344e'], 6), r = rng(51);
      for (let x = 0; x < s.w; x++) for (let y = 150; y < 174; y++) s.set(x, y, pal(p, 0.3 - (y - 150) / 60, x, y));
      for (let x = 20; x < s.w;) {
        const kind = Math.floor(r() * 3);
        if (kind === 0) { const w = 90 + r() * 40; ball(s, x + w / 2, 150, w / 2, 44, p, 0.15, 0.7); for (let i = 0; i < w; i += 8) for (let j = 0; j < 40; j++) if (s.get(x + i, 150 - j)) s.set(x + i, 150 - j, p[1]); prect(s, Math.round(x + w / 2 - 12), 128, 24, 22, p, 0.08); an.push(blink(Math.round(x + w / 2 - 1), 104, 3, 2, '#ff9a30', 100, x | 0, 0.5)); x += w + 30; }
        else if (kind === 1) { const h = 90 + r() * 30; prect(s, x + 4, 150 - h, 6, h, p, (i) => 0.35 - i * 0.04); prect(s, x - 6, 150 - h - 14, 26, 14, p, 0.45); prect(s, x - 4, 150 - h - 11, 22, 4, bands(['#6a4010', '#ffb040'], 3), 0.6); an.push(beam(x + 7, 150 - h - 16, 260, r() * 6, 0.008 + r() * 0.006)); x += 70; }
        else { limb(s, x, 150, x + 6, 112, 2, 2, p, 0.2, 0.5); ball(s, x + 10, 104, 16, 7, p, 0.25, 0.85); limb(s, x + 10, 104, x + 22, 92, 1, 1, p, 0.3, 0.6); an.push(blink(x + 22, 90, 2, 2, '#ff4030', 70, x | 0, 0.4)); x += 60; }
      }
    } },
    { f: 0.24, y: 150, w: 960, h: 120, build(s, an) {
      const p = bands(['#04060c', '#080c18', '#0e1424', '#161e32'], 5), wire = C('#3a4660'), r = rng(53);
      for (let x = 0; x < s.w; x++) {
        for (let y = 40; y < 120; y++) s.set(x, y, pal(p, (x % 32 === 0 ? 0.15 : 0.45) - (y - 40) / 140 + (y === 40 ? 0.4 : 0), x, y));
        for (let k = 0; k < 3; k++) s.set(x, 30 + k * 3 + (((x + k * 3) >> 2) & 1), wire);
        if (x % 40 === 0) for (let y = 28; y < 40; y++) s.set(x, y, p[2]);
      }
      for (let x = 60; x < s.w; x += 240 + Math.floor(r() * 80)) {
        limb(s, x - 10, 40, x - 6, 0, 1.4, 1.4, p, 0.3, 0.5); limb(s, x + 10, 40, x + 6, 0, 1.4, 1.4, p, 0.3, 0.5);
        prect(s, x - 14, -2 + 2, 28, 16, p, (i) => (i === 0 ? 0.6 : 0.35)); prect(s, x - 10, 5, 20, 4, bands(['#5a3810', '#ffa040'], 3), 0.5);
        an.push(beam(x, 2, 220, r() * 6, 0.011));
      }
      for (let x = 20; x < s.w; x += 64) an.push(pulse(x, 46, 7, '#ff8a20', 90, x * 3));
    } },
    { f: 0.4, y: 160, w: 1000, h: 110, build(s, an) {
      const p = bands(['#020308', '#060912', '#0b101c', '#121a2a'], 5), r = rng(57);
      for (let x = 30; x < s.w; x += 120 + Math.floor(r() * 100)) {
        if (r() < 0.5) { const w = 46 + r() * 20, h = 50 + r() * 20; prect(s, x, 110 - h, w, h, p, (i) => 0.25 + (i < 6 ? 0.25 : 0) - (i > w - 6 ? 0.15 : 0)); ball(s, x + w / 2, 110 - h, w / 2, 8, p, 0.25, 0.7); for (let j = 110 - h; j < 110; j += 6) prect(s, Math.round(x + w - 10), j, 4, 1, p, 0.6); }
        else { limb(s, x, 110, x, 10, 2, 2, p, 0.2, 0.5); limb(s, x - 20, 14, x + 60, 14, 2, 2, p, 0.2, 0.5); for (let i = -20; i < 60; i += 6) { s.set(x + i, 12, p[3]); s.set(x + i + 3, 16, p[3]); } limb(s, x + 50, 14, x + 50, 50, 0.6, 0.6, p, 0.3, 0.4); an.push(blink(x - 1, 6, 3, 3, '#ff3020', 60, x | 0, 0.5)); }
      }
    } },
  ],

  desert: [
    { f: 0.04, y: 118, w: 1000, h: 152, build(s) {
      const top = mesaTop([[80, 70, 30, 4.5], [330, 40, 14, 5], [520, 110, 40, 3.6], [790, 55, 22, 4.2], [930, 30, 50, 5.5], [660, 20, 70, 3]]);
      const p = bands(['#8a2c44', '#a8424e', '#c4605a', '#dc8064', '#f0a474'], 7);
      for (let x = 0; x < s.w; x++) {
        const y0 = Math.round(Math.min(top(x), 110 + pfbm(x / 1000 * 12, 12, 3) * 20)), sl = top(x + 1) - top(x - 1);
        for (let y = y0; y < s.h; y++) {
          const strata = Math.sin(y * 0.5 + pfbm(x / 1000 * 30, 30, 5) * 2) * 0.08, lit = sl < -0.5 ? -0.2 : sl > 0.5 ? 0.2 : 0, groove = pfbm(x / 1000 * 120, 120, 6, 1) > 0.76 ? -0.12 : 0;
          s.set(x, y, y - y0 < 1 ? C('#ffd0a0') : y - y0 < 3 ? pal(p, 0.85, x, y) : pal(p, 0.5 + strata + lit + groove + clamp01((y - 100) / 60) * 0.3, x, y));
        }
      }
    } },
    { f: 0.1, y: 150, w: 1100, h: 120, build(s) {
      const p = bands(['#6a2440', '#963a44', '#c45a44', '#e8864a', '#ffc070'], 8), top = (x) => 30 + Math.sin(x / 1100 * Math.PI * 6) * 12 + pfbm(x / 1100 * 5, 5, 7) * 30;
      for (let x = 0; x < s.w; x++) {
        const y0 = Math.round(top(x)), sl = top(x + 3) - top(x - 3);
        for (let y = y0; y < s.h; y++) s.set(x, y, y === y0 && sl > 0 ? C('#ffe0a0') : pal(p, 0.5 + sl * 0.12 - (y - y0) / 160, x, y));
      }
    } },
    { f: 0.2, y: 80, w: 1200, h: 190, build(s, an) {
      const r = rng(61), p = bands(['#2a1a2a', '#3c2c40', '#54445a', '#6e5a70', '#927a88'], 6), led = ['#40ff80', '#ff4040', '#40c0ff'];
      for (let x = 60; x < s.w; x += 220 + Math.floor(r() * 120)) {
        const a = (r() - 0.5) * 0.5, w = 34 + r() * 16, h = 90 + r() * 60, bx = x, by = 170, ca = Math.cos(a), sa = Math.sin(a);
        const pt = (u, v) => [bx + u * ca - v * sa, by + u * sa + v * ca];
        fillPoly(s, [pt(-w / 2, 0), pt(w / 2, 0), pt(w / 2, -h), pt(-w / 2, -h)], (px, py) => { const u = (px - bx) * ca + (py - by) * sa, v = -(px - bx) * sa + (py - by) * ca; const slot = ((Math.floor(-v) % 10) < 2) || Math.abs(u) > w / 2 - 3; return pal(p, (slot ? 0.2 : 0.45) + (u < -w / 2 + 3 ? 0.3 : 0) + v / 600, px, py); });
        for (let k = 0; k < 12; k++) { const [lx, ly] = pt(-w / 2 + 6 + (k % 3) * 6, -10 - k * 7); an.push(blink(Math.round(lx), Math.round(ly), 2, 1, led[k % 3], 50 + k * 13, Math.floor(r() * 60), 0.5)); }
        if (r() < 0.6) { const rx = x + 110; for (let k = 0; k < 5; k++) limb(s, rx + k * 12, 170, rx + k * 12 + 10, 110 - k * 4 + Math.abs(k - 2) * 8, 2.5, 1.5, bands(['#5a3a3a', '#c8a088', '#f0e0c8'], 4), 0.2, 0.7); limb(s, rx - 4, 120, rx + 60, 112, 3, 2, bands(['#5a3a3a', '#c8a088', '#f0e0c8'], 4), 0.2, 0.6); }
      }
      const dp = bands(['#8a3a3a', '#b25a42', '#d8824c', '#f0aa5a'], 6);
      for (let x = 0; x < s.w; x++) { const y0 = Math.round(150 + Math.sin(x * 0.012) * 8 + pfbm(x / 1200 * 9, 9, 2) * 14); for (let y = y0; y < s.h; y++) s.set(x, y, y === y0 ? C('#ffd890') : pal(dp, 0.6 - (y - y0) / 90, x, y)); }
    } },
    { f: 0.36, y: 182, w: 900, h: 88, build(s) {
      const p = bands(['#3a1424', '#5a2430', '#7e3a36', '#a0543c'], 6);
      for (let x = 0; x < s.w; x++) { const y0 = Math.round(14 + Math.sin(x / 900 * Math.PI * 4) * 8 + pfbm(x / 900 * 8, 8, 9) * 18), sl = Math.cos(x / 900 * Math.PI * 4);
        for (let y = y0; y < s.h; y++) s.set(x, y, y === y0 ? C('#e08a5a') : pal(p, 0.55 + sl * 0.12 - (y - y0) / 70 + (Math.sin(x * 0.25 + y * 1.3) > 0.85 ? 0.15 : 0), x, y)); }
    } },
  ],

  snow: [
    { f: 0.04, y: 84, w: 1000, h: 186, build(s) {
      const p = bands(['#1a3058', '#2a4a74', '#466e96', '#78a0c0', '#b8daf0', '#f0ffff'], 9);
      const top = (x) => { const n = pfbm(x / 1000 * 6, 6, 71, 5, 0.55); return 10 + (1 - Math.abs(n * 2 - 1)) * -10 + n * 130; };
      for (let x = 0; x < s.w; x++) {
        const y0 = Math.round(top(x)), sl = top(x + 2) - top(x - 2);
        for (let y = y0; y < s.h; y++) { const sn = y - y0 < 20 + pfbm(x / 1000 * 40, 40, 3) * 22; s.set(x, y, pal(p, (sn ? 0.65 : 0.3) + (sl > 0 ? 0.25 : -0.12) - (y - y0) / 400 + clamp01((y - 150) / 40) * 0.2, x, y)); }
      }
    } },
    { f: 0.1, y: 130, w: 1100, h: 140, build(s) {
      const p = bands(['#0c1a36', '#14284a', '#203c60', '#36587a', '#7aa8c8', '#d8f0ff'], 8);
      const top = (x) => { const n = pfbm(x / 1100 * 9, 9, 73, 4, 0.5); return 10 + n * 90 - (1 - Math.abs(n * 2 - 1)) * 10; };
      for (let x = 0; x < s.w; x++) { const y0 = Math.round(top(x)), sl = top(x + 2) - top(x - 2);
        for (let y = y0; y < s.h; y++) { const sn = y - y0 < 8 + pfbm(x / 1100 * 50, 50, 4) * 14; s.set(x, y, pal(p, (sn ? 0.7 : 0.25) + (sl > 0 ? 0.2 : -0.1) - (y - y0) / 200, x, y)); } }
    } },
    { f: 0.22, y: 150, w: 900, h: 120, build(s) {
      const p = bands(['#061020', '#0c1a30', '#14283e', '#1e3a50'], 5), r = rng(75), sn = C('#a8cce0');
      for (let x = 0; x < s.w; x++) for (let y = 70; y < 120; y++) s.set(x, y, pal(p, 0.3 - (y - 70) / 100, x, y));
      for (let k = 0; k < 120; k++) { const x = r() * 900; pine(s, Math.round(x), 74 + Math.round(r() * 20), 26 + r() * 30, p, sn); }
    } },
    { f: 0.38, y: 130, w: 1000, h: 140, build(s, an) {
      const p = bands(['#02060e', '#06101c', '#0c1a2a', '#142638'], 5), r = rng(77), sn = C('#7aa0bc');
      for (let x = 0; x < s.w; x++) for (let y = 110; y < 140; y++) s.set(x, y, y < 112 ? sn : pal(p, 0.4 - (y - 110) / 60, x, y));
      for (let x = 20; x < s.w; x += 50 + Math.floor(r() * 90)) pine(s, x, 112, 60 + r() * 50, p, sn);
      const cx = 600; prect(s, cx, 84, 44, 28, p, (i) => 0.35 - i / 40); fillPoly(s, [[cx - 6, 86], [cx + 22, 68], [cx + 50, 86]], () => sn);
      prect(s, cx + 30, 64, 5, 14, p, 0.3);
      an.push(blink(cx + 8, 92, 8, 7, '#ffc060', 400, 0, 0.97)); an.push(pulse(cx + 12, 95, 14, '#ff9a40', 200, 0));
      an.push({ x: cx + 32, y: 60, r: 20, draw(ctx, sx, sy, t) { ctx.fillStyle = 'rgba(200,220,240,0.35)'; for (let k = 0; k < 5; k++) { const ph = ((t * 0.4 + k * 12) % 60); ctx.fillRect(sx + Math.round(Math.sin((t + k * 30) * 0.03) * 3 + ph * 0.3), sy - ph, 3 + (ph / 20 | 0), 2); } } });
    } },
  ],
};
