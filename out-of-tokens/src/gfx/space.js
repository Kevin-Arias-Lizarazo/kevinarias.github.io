import { W, H, rng, vnoise, TAU } from '../core/util.js';
import { makeCanvas, ramp, mix, hex, bayer, sprite, glow } from './sculpt.js';

const cache = new Map();
const memo = (k, fn) => { let v = cache.get(k); if (!v) cache.set(k, (v = fn())); return v; };

/** One look per level destination, plus the developer's home planet at index 10. */
export const PLANETS = [
  { land: '#4a9a4a', sea: '#7a3a9a', cloud: '#e8c0e0', atm: '#c06ae0', k: 1 }, { land: '#5a5878', sea: '#28284a', cloud: '#8a86a8', atm: '#ff5aa8', city: '#ffb0e0', k: 1.3 },
  { land: '#5a4a9a', sea: '#2c2860', atm: '#4ae0f0', crater: 1, k: 1.6 }, { land: '#7a8498', sea: '#4a5268', atm: '#ff9a3a', city: '#ffb03a', k: 0.9 },
  { land: '#e0a050', sea: '#c06a30', cloud: '#ffe0a0', atm: '#ffb04a', bands: 1, k: 1 }, { land: '#e8f4ff', sea: '#7ab0e0', cloud: '#ffffff', atm: '#8ae0ff', k: 1 },
  { land: '#a05838', sea: '#5a3030', atm: '#ff6a2a', city: '#ff9a3a', ring: '#b08060', k: 1.2 }, { land: '#4ac8a0', sea: '#1c6a68', cloud: '#c0ffe0', atm: '#6affb0', bands: 1, k: 1.4 },
  { land: '#8a7ad8', sea: '#3c3478', atm: '#b08aff', city: '#7df0ff', ring: '#a89af0', k: 1 }, { land: '#e0b040', sea: '#8a2838', cloud: '#fff0b0', atm: '#ffd75e', ring: '#ffd75e', bands: 1, k: 0.8 },
  { land: '#5ab060', sea: '#2a6ac0', cloud: '#ffffff', atm: '#7ac0ff', k: 1 },
];

export function planet(i, r) {
  return memo(`p${i}_${r}`, () => {
    const p = PLANETS[i], pad = p.ring ? Math.round(r * 1.1) : Math.round(r * 0.14) + 2, n = (r + pad) * 2, c = makeCanvas(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), o = n / 2;
    const land = ramp(p.land), sea = ramp(p.sea), cl = p.cloud && ramp(p.cloud), atm = hex(p.atm), sd = i * 17 + 3;
    const put = (x, y, col, a = 255) => { const k = (y * n + x) * 4; im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2]; im.data[k + 3] = a; };
    const ringAt = (x, y, front) => { if (!p.ring) return null; const dx = x - o, dy = (y - o - dx * 0.22) / 0.26, q = Math.hypot(dx, dy) / r; if (q < 1.32 || q > 2.02 || (q > 1.62 && q < 1.68) || (dy > 0) !== front) return null; const v = 0.4 + 0.6 * vnoise(q * 22, 1, sd); return ramp(p.ring)[Math.min(4, Math.floor(v * 4 + bayer(x, y) * 0.8))]; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const nx = (x + 0.5 - o) / r, ny = (y + 0.5 - o) / r, q = nx * nx + ny * ny, back = ringAt(x, y, false), front = ringAt(x, y, true);
      if (q <= 1) {
        const z = Math.sqrt(1 - q), lit = nx * -0.55 + ny * -0.5 + z * 0.62, u = Math.atan2(nx, z) * 2 * p.k, v = Math.asin(ny) * 2.4 * p.k;
        let h = p.bands ? vnoise(v * 3.2 + vnoise(u, v * 2, sd) * 1.4, 2, sd) : vnoise(u * 1.6 + 9, v * 1.6 + 9, sd) * 0.6 + vnoise(u * 4 + 5, v * 4, sd + 1) * 0.4;
        if (p.crater) h -= vnoise(u * 5, v * 5, sd + 5) > 0.72 ? 0.3 : 0;
        const shade = Math.max(0, Math.min(4, Math.floor(lit * 4.2 + 0.5 + (h - 0.5) * 1.2 + (bayer(x, y) - 0.5) * 0.9))); let col = (h > 0.5 ? land : sea)[shade];
        if (cl && vnoise(u * 1.8 + 40, v * 5 + 7, sd + 2) > 0.66) col = cl[Math.max(0, shade - (shade > 1 ? 0 : 1))];
        if (p.city && shade < 2 && h > 0.45 && vnoise(x * 0.9, y * 0.9, sd + 3) > 0.74) col = hex(p.city);
        if (q > 0.84 && lit > 0.1) col = mix(col, atm, (q - 0.84) * 3.4); if (front) col = front; put(x, y, col);
      } else if (front || back) put(x, y, front || back); else { const d = Math.sqrt(q) - 1, a = 1 - d / 0.13; if (a > 0 && nx * -0.6 + ny * -0.55 > -0.2 && a > bayer(x, y)) put(x, y, atm, 110 * a); }
    }
    g.putImageData(im, 0, 0); return c;
  });
}

function nebula(seed, a, b) {
  return memo(`n${seed}`, () => {
    const w = 720, c = makeCanvas(w, H), g = c.getContext('2d'), im = g.createImageData(w, H), pal = [hex('#07051a'), hex('#0e0a2a'), mix(hex('#0e0a2a'), hex(a), 0.28), mix(hex('#140e34'), hex(a), 0.5), mix(hex(a), hex(b), 0.5), hex(b)];
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      let v = vnoise(x / 120, y / 90, seed) * 0.55 + vnoise(x / 48, y / 40, seed + 1) * 0.3 + vnoise(x / 18, y / 16, seed + 2) * 0.15; v = (v - 0.36) * 7.4 * (0.55 + 0.45 * Math.sin((y / H) * Math.PI));
      const p = pal[Math.max(0, Math.min(4, Math.floor(v + bayer(x, y) * 0.9)))], k = (y * w + x) * 4; im.data[k] = p[0]; im.data[k + 1] = p[1]; im.data[k + 2] = p[2]; im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  });
}
const SKIES = [['#5a2a8a', '#c05ab0'], ['#2a3a8a', '#e04a9a'], ['#1c5a8a', '#4ad0e0'], ['#7a3a2a', '#e0903a'], ['#8a4a2a', '#ffc060'], ['#2a6a9a', '#a0e8ff'], ['#8a2a2a', '#ff7a3a'], ['#1c7a6a', '#7affc0'], ['#4a3aa8', '#c08aff'], ['#8a6a1a', '#ffe07a'], ['#2a3a7a', '#7a8ae0']];

const stars = (() => { const r = rng(7), a = []; for (let i = 0; i < 170; i++) a.push([r() * W, r() * H, 0.15 + r() * r() * 2.2, r() * 60 | 0]); return a; })();
/** Deep-space backdrop. `warp` stretches the stars for hyperspace moments. */
export function drawSpace(ctx, i, scroll, t, warp = 0) {
  const [a, b] = SKIES[i], n = nebula(i * 11 + 4, a, b), o = Math.floor(scroll * 0.12) % (720 - W); ctx.drawImage(n, -Math.abs(o), 0);
  for (const [x, y, z, p] of stars) { const sx = (((x - scroll * z) % W) + W) % W, len = Math.max(1, Math.round(z * warp * 26)), tw = (t + p) % 90 < 6; ctx.fillStyle = z > 1.4 ? '#ffffff' : z > 0.6 ? (tw ? '#ffffff' : '#b8c0f0') : '#6a6aa8'; ctx.fillRect(Math.round(sx), Math.round(y), len + (z > 1.6 ? 1 : 0), z > 1.6 ? 2 : 1); if (tw && z > 1 && !warp) { ctx.fillRect(Math.round(sx) - 1, Math.round(y), 3, 1); ctx.fillRect(Math.round(sx), Math.round(y) - 1, 1, 3); } }
}

/** The team's rocket: a floppy-winged cruiser named "Pull Request". Faces right. */
export const shipSprite = (slot = 0, tilt = 0) => memo(`s${slot}${tilt}`, () => sprite(64, 40, (s) => {
  const c = slot ? '#38c890' : '#e8ecf8', a = slot ? '#ffd75e' : '#e0424f';
  s.poly([[14, 20], [4, 5 + tilt * 2], [16, 6 + tilt * 2], [32, 18]], a).poly([[14, 20], [4, 35 + tilt * 2], [16, 34 + tilt * 2], [32, 22]], a, { shade: 0.35 }); s.box(4, 14, 9, 12, '#5a5f7c').box(2, 16, 3, 8, '#8a8fa8');
  s.cap(16, 20, 42, 20, 9, 7.5, c).cap(42, 20, 58, 21, 7.4, 1.6, c, { sep: false }).ell(38, 16.5, 9, 5.4, '#5ad0f0').box(12, 18, 24, 3, a, { sep: false }).px(35, 14, '#ffffff').px(36, 14, '#ffffff').cap(26, 27, 44, 27, 2, 1.6, '#5a5f7c');
}));
export function drawShip(ctx, x, y, t, { slot = 0, tilt = 0, scale = 1, boost = 1 } = {}) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(scale, scale);
  const n = (10 + (t % 4) * 3) * boost; for (const [c, k] of [['#e0401a', 1], ['#ffb03a', 0.66], ['#fff6c8', 0.34]]) { ctx.fillStyle = c; for (let i = 0; i < n * k; i += 2) { const h = 8 * k * (1 - i / (n * k)) + 1; ctx.fillRect(-32 - i, Math.round(-h / 2), 2, Math.round(h)); } }
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow(24, '#ff8a3a'), -62, -24); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(shipSprite(slot, Math.sign(tilt)), -32, -20); ctx.restore();
}
export const asteroid = (r, v) => memo(`a${r}${v}`, () => sprite(r * 2 + 6, r * 2 + 6, (s) => {
  const o = r + 3, q = rng(v * 31 + r), pts = []; for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, d = r * (0.78 + q() * 0.24); pts.push([o + Math.cos(a) * d, o + Math.sin(a) * d]); }
  s.poly(pts, '#8a7a90', { shade: 0.6 }); s.ell(o - r * 0.2, o - r * 0.25, r * 0.6, r * 0.5, '#a898ac', { sep: false }); for (let i = 0; i < r / 3; i++) { const a = q() * TAU, d = q() * r * 0.6; s.ell(o + Math.cos(a) * d, o + Math.sin(a) * d, 1 + q() * r * 0.16, 1 + q() * r * 0.13, '#5a4c68', { sep: false, flat: 1 }); }
}));
