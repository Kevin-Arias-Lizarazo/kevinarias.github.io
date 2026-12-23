import { Pix, C, rng, hash2, bands, ball, limb, fillPoly, drawWrap, SW, SH } from './kit.js';
import { frond, vine } from './layers-a.js';
import { pine } from './layers-b.js';

const PW = 1400;
function conduit(s, x, c) {
  for (let i = -60; i < 60; i++) { for (const j of [1, 2, 3, 7, 8]) s.set(x + i, j, c); if ((i + 60) % 30 < 3) for (let j = 0; j < 11; j++) s.set(x + i, j, c); }
  for (let i = 0; i < 40; i++) { const y = 9 + Math.sin((i / 40) * Math.PI) * 12; s.set(x + i - 20, y, c); s.set(x + i - 20, y + 1, c); }
}
function pipeRun(s, x, c) {
  for (let i = -70; i < 70; i++) { for (let j = 28; j < 36; j++) s.set(x + i, j, c); if ((i + 70) % 44 < 4) for (let j = 25; j < 40; j++) s.set(x + i, j, c); }
  const vx = x + 20; for (let j = 18; j < 28; j++) { s.set(vx, j, c); s.set(vx + 1, j, c); }
  for (let a = 0; a < 6.283; a += 0.05) { s.set(vx + Math.round(Math.cos(a) * 7), 14 + Math.round(Math.sin(a) * 3), c); s.set(vx + Math.round(Math.cos(a) * 7), 15 + Math.round(Math.sin(a) * 3), c); }
  for (let i = -6; i < 7; i++) s.set(vx + i, 15, c);
}
/** Sparse dark foreground strips (1.3x parallax) hugging the top and bottom edges. */
function silhouettes(id) {
  const top = new Pix(PW, 44), bot = new Pix(PW, 40), r = rng(id.length * 977 + 3);
  const D = { jungle: '#06030a', city: '#040309', cave: '#030208', base: '#020307', desert: '#1a0810', snow: '#020610', factory: '#070302', lab: '#010505', ship: '#030209', bank: '#050204' }[id] || '#050308';
  const p = bands([D, D, '#1c1424'], 3), dk = C(D), rim = C({ desert: '#5a2a20', snow: '#3a5a7a', factory: '#4a2010', bank: '#4a3010', lab: '#0c3028' }[id] || '#241a34');
  let tUsed = false, bUsed = false;
  for (let x = 80 + r() * 200; x < PW - 80; x += 300 + r() * 320) {
    const up = r() < 0.5;
    if (up) {
      tUsed = true;
      if (id === 'jungle') { for (let k = 0; k < 4; k++) vine(top, x + k * 7, 0, 12 + r() * 30, dk, dk, k); for (let k = 0; k < 5; k++) ball(top, x - 10 + k * 9, 2, 10, 6, p, 0, 0.3); }
      else if (id === 'cave') for (let k = 0; k < 3; k++) fillPoly(top, [[x + k * 12 - 8, 0], [x + k * 12 + 8, 0], [x + k * 12, 18 + r() * 24]], () => dk);
      else if (id === 'snow') for (let k = 0; k < 2; k++) limb(top, x - 40 + k * 30, 0, x + k * 30, 10 + k * 6, 3, 1, p, 0, 0.3);
      else if (id === 'factory') { for (let j = 0; j < 34; j += 3) { top.set(x, j, dk); top.set(x + 1, j + 1, dk); top.set(x - 1, j + 1, dk); } limb(top, x, 34, x + 4, 40, 1.5, 1.5, p, 0, 0.3); }
      else if (id === 'lab' || id === 'city') { for (let k = 0; k < 3; k++) { const w = 60 + r() * 40, sag = 10 + r() * 20; for (let i = 0; i < w; i++) { const y = Math.sin((i / w) * Math.PI) * sag; top.set(x + i, y, dk); top.set(x + i, y + 1, dk); } } }
      else if (id === 'ship' || id === 'base') conduit(top, x, dk);
      else if (id === 'bank') { for (let i = -70; i <= 70; i++) { const y = 4 + (1 - (i / 70) ** 2) * 14; for (let j = 0; j < y; j++) top.set(x + i, j, dk); if (i % 10 === 0) for (let j = 0; j < 5; j++) top.set(x + i, y + j, dk); } }
      else if (id === 'desert') { bUsed = true; ball(bot, x, 46, 70, 20, p, 0, 0.25); }
    } else {
      bUsed = true;
      if (id === 'jungle') for (let k = 0; k < 6; k++) frond(bot, x, 40, 18 + r() * 14, -Math.PI / 2 + (k / 5 - 0.5) * 2.4, (k < 3 ? -1 : 1) * 0.04, dk, dk, 4);
      else if (id === 'snow') { ball(bot, x, 44, 60, 14, p, 0, 0.2); pine(bot, Math.round(x + 20), 40, 30, p, null); }
      else if (id === 'cave') { ball(bot, x, 44, 30, 16, p, 0, 0.25); fillPoly(bot, [[x - 6, 40], [x + 2, 40], [x - 1, 18]], () => dk); }
      else if (id === 'desert') { ball(bot, x, 46, 80, 18, p, 0, 0.25); for (let k = 0; k < 8; k++) limb(bot, x - 30 + k * 3, 32, x - 34 + k * 4, 22 - r() * 6, 0.6, 0.5, p, 0, 0.2); }
      else if (id === 'base') { for (let i = 0; i < 80; i++) { bot.set(x + i, 30 + Math.round(Math.sin(i * 0.4) * 4), dk); bot.set(x + i, 34 + Math.round(Math.cos(i * 0.4) * 4), dk); } for (let k = 0; k < 4; k++) ball(bot, x + 100 + k * 12, 38, 8, 5, p, 0, 0.2); }
      else if (id === 'bank') for (let k = 0; k < 8; k++) ball(bot, x + k * 8 - 30, 40 - (4 - Math.abs(k - 4)) * 3, 8, 5, p, 0, 0.3);
      else pipeRun(bot, x, dk);
    }
  }
  for (const s of [top, bot]) for (let y = 1; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.get(x, y) && !s.get(x, y - 1) && hash2(x, y) < 0.6) s.set(x, y, rim);
  return { top: tUsed ? top.canvas() : null, bot: bUsed ? bot.canvas() : null };
}

/** Stateless particle position: wraps a seeded point through the screen. */
const wrap = (v, n) => ((v % n) + n) % n;

const FX = {
  rain(ctx, cx, cy, t, st) {
    for (const [n, len, a, sp, par, col] of [[70, 4, 0.3, 6, 0.6, '#7a7ab0'], [55, 8, 0.45, 9, 1, '#b8c0f0']]) {
      ctx.fillStyle = col; ctx.globalAlpha = a;
      for (let i = 0; i < n; i++) { const x = wrap(hash2(i, n) * 540 - cx * par - t * sp * 0.25, 540) - 30, y = wrap(hash2(i, 7 + n) * 300 + t * sp, 300) - 20; ctx.fillRect(Math.round(x), Math.round(y), 1, len); ctx.fillRect(Math.round(x) - 1, Math.round(y) + len - 1, 1, 1); }
    }
    ctx.globalAlpha = 1;
    // splashes on the first walkable surface
    ctx.fillStyle = '#c8d0ff';
    for (let k = 0; k < 16; k++) {
      const per = 26, c = Math.floor((t + k * 11) / per), p = (t + k * 11) % per, X = cx + Math.floor(hash2(k, c, 9) * SW), Y = st.surface(X);
      if (Y === null) continue;
      const sx = X - cx, sy = Y - cy;
      if (p < 3) ctx.fillRect(sx - 1, sy - 1, 3, 1);
      else if (p < 9) { const d = p - 2; ctx.fillRect(sx - d, sy - 1 - (d < 4 ? d : 6 - d), 1, 1); ctx.fillRect(sx + d, sy - 1 - (d < 4 ? d : 6 - d), 1, 1); }
    }
  },
  snow(ctx, cx, cy, t) {
    for (const [n, s, sp, par, a] of [[60, 1, 0.35, 0.5, 0.6], [45, 2, 0.6, 0.9, 0.8], [14, 3, 1.1, 1.3, 0.9]]) {
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = a;
      for (let i = 0; i < n; i++) {
        const ph = hash2(i, s) * 6.28, x = wrap(hash2(i, 3 + s) * 520 - cx * par - t * 0.3 * sp + Math.sin(t * 0.02 + ph) * 8, 520) - 20, y = wrap(hash2(i, 9 + s) * 300 + t * sp - cy * par * 0.5, 300) - 15;
        if (s === 3) { ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); } else ctx.fillRect(Math.round(x), Math.round(y), s, s);
      }
    }
    ctx.globalAlpha = 1;
  },
  sand(ctx, cx, cy, t, st) {
    const wind = st.windy ? 1.2 + 0.8 * Math.sin(t * 0.012) : 0.4;
    for (let i = 0; i < 90; i++) {
      const sp = 3 + hash2(i, 1) * 6, x = wrap(hash2(i, 2) * 560 - cx * 1.1 - t * sp * wind, 560) - 40, y = wrap(hash2(i, 3) * 290 + Math.sin(t * 0.03 + i) * 6 - cy, 290) - 10, l = Math.round(2 + wind * sp * 0.8);
      ctx.fillStyle = i % 3 ? 'rgba(255,214,150,0.45)' : 'rgba(255,240,200,0.7)'; ctx.fillRect(Math.round(x), Math.round(y), l, 1);
    }
    if (st.windy) { const g = Math.max(0, Math.sin(t * 0.012)) ** 3; if (g > 0.05) { ctx.fillStyle = `rgba(240,170,100,${(g * 0.12).toFixed(3)})`; ctx.fillRect(0, 0, SW, SH); } }
  },
  motes(ctx, cx, cy, t, st) {
    const [n, cols, rise, glowy] = st.motes;
    for (let i = 0; i < n; i++) {
      const ph = hash2(i, 4) * 6.28, x = wrap(hash2(i, 5) * 520 - cx * 1.1 + Math.sin(t * 0.013 + ph) * 18, 520) - 20, y = wrap(hash2(i, 6) * 300 - t * rise * (0.5 + hash2(i, 8)) + Math.cos(t * 0.017 + ph) * 10 - cy * 0.9, 300) - 15;
      const b = Math.sin(t * 0.06 + ph * 3), c = cols[i % cols.length];
      if (glowy) { if (b < -0.3) continue; ctx.globalAlpha = 0.25 + 0.2 * b; ctx.fillStyle = c; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); ctx.globalAlpha = 1; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
      else { ctx.globalAlpha = 0.35 + 0.3 * b; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    }
    ctx.globalAlpha = 1;
  },
  glitter(ctx, cx, cy, t) {
    for (let i = 0; i < 40; i++) {
      const x = wrap(hash2(i, 5) * 520 - cx * 1.05 + Math.sin(t * 0.02 + i) * 6, 520) - 20, y = wrap(hash2(i, 6) * 300 + t * 0.4 - cy, 300) - 15, b = (t + i * 23) % 90;
      ctx.fillStyle = '#ffe070';
      if (b < 6) { ctx.fillStyle = '#fff6c0'; ctx.fillRect(Math.round(x) - 2, Math.round(y), 5, 1); ctx.fillRect(Math.round(x), Math.round(y) - 2, 1, 5); }
      else if (i % 2) ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  },
};
const MOTES = {
  jungle: [26, ['#d8ff70', '#ffe070', '#ff90e0'], 0.15, true], cave: [30, ['#60f0ff', '#ff70f0', '#b0a0ff'], 0.2, true],
  base: [30, ['#9aa8c0', '#c0c8d8'], 0.1, false], factory: [46, ['#ffb040', '#ff7020', '#ffe080'], 0.9, true],
  lab: [30, ['#70ffb0', '#b0ffd0'], 0.35, true], ship: [26, ['#b0a0e0', '#d8d0ff'], 0.08, false], bank: [10, ['#ffe070'], 0.1, false],
  city: [0, [], 0, false], desert: [16, ['#ffe0a0'], 0.05, false], snow: [0, [], 0, false],
};

export function makeFront(level) {
  const id = level.id, m = level.map, sil = silhouettes(id), tops = new Map();
  const st = {
    windy: !!level.windy, motes: MOTES[id] || MOTES.ship,
    surface(X) { const tx = Math.floor(X / 16); if (tx < 0 || tx >= m.cols) return null; if (!tops.has(tx)) { let y = 0; while (y < m.rows && m.at(tx, y) === 0) y++; tops.set(tx, y < m.rows && m.at(tx, y) !== 3 && m.at(tx, y) !== 4 ? y * 16 : null); } return tops.get(tx); },
  };
  const rain = level.rain || id === 'city', snow = level.snow || id === 'snow', sand = id === 'desert' || (level.windy && !snow);
  return {
    draw(ctx, camX, camY, t) {
      if (st.motes[0]) FX.motes(ctx, camX, camY, t, st);
      if (id === 'bank') FX.glitter(ctx, camX, camY, t);
      if (rain) FX.rain(ctx, camX, camY, t, st);
      if (snow) FX.snow(ctx, camX, camY, t);
      if (sand) FX.sand(ctx, camX, camY, t, st);
      if (sil.top) drawWrap(ctx, sil.top, camX * 1.3, 0);
      if (sil.bot) drawWrap(ctx, sil.bot, camX * 1.3, SH - sil.bot.height);
    },
  };
}
