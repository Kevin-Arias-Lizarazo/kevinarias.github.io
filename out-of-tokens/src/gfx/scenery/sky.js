import { Pix, C, bands, bayer, mix, planet, halo, stars, fbm2, clamp01, css, SW, SH } from './kit.js';

/** Flat bands with a narrow dithered seam: the classic 16-bit gradient. */
export function palB(p, v, x, y, sharp = 2.2) {
  const f = clamp01(v) * (p.length - 1 - 1e-6), i = Math.floor(f), fr = clamp01((f - i - 0.5) * sharp + 0.5);
  return p[fr > bayer(x, y) ? i + 1 : i];
}

function gradient(s, stops, hy, n, neb) {
  const p = bands(stops, n);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    let c = palB(p, y / hy, x, y);
    if (neb) {
      const v = fbm2(x / neb.sx, y / neb.sy, neb.seed, 4), m = neb.mask ? neb.mask(x, y) : 1, k = clamp01((v - neb.th) / (1 - neb.th) * 2.4) * m;
      if (k > 0) { const lv = Math.floor(k * 4 + bayer(x, y)) / 4, nc = k > 0.6 ? C(neb.c2) : C(neb.c1); if (lv > 0) c = mix(c, nc, Math.min(0.9, lv * neb.k)).map(Math.round); }
    }
    s.set(x, y, c);
  }
}

const SKIES = {
  jungle(s) {
    gradient(s, ['#140a2a', '#2e1450', '#5a2068', '#9a3470', '#d85a5e', '#f58f52', '#ffc46a'], 215, 11, { sx: 120, sy: 26, seed: 3, th: 0.55, k: 0.5, c1: '#7a3a7e', c2: '#c25a7a', mask: (x, y) => clamp01((y - 60) / 60) });
    const tw = stars(s, 90, 11, 110, ['#ffd8f0', '#c8b8ff']);
    halo(s, 250, 230, 160, '#ffb070', 0.5);
    planet(s, 352, 74, 44, { p: ['#1c1440', '#36306a', '#4f6a98', '#7aaab8', '#bfe4d8', '#f0fff0'], bands: 16, seed: 4, ring: { rx: 84, ry: 15, tilt: -0.12, p: ['#3a2a58', '#7a6a98', '#d8c8e8'] }, L: [0.2, -0.6], atmo: '#ffd0a8' });
    planet(s, 96, 44, 9, { p: ['#30183a', '#6a3a6a', '#c07890', '#ffd0c8'], craters: true, seed: 8, L: [0.5, 0.2] });
    return { tw };
  },
  city(s) {
    gradient(s, ['#04030c', '#0b0820', '#171032', '#2a1648', '#4a1d56', '#7a2a62'], 230, 10, { sx: 140, sy: 20, seed: 9, th: 0.5, k: 0.45, c1: '#2a2450', c2: '#3c3266' });
    const tw = stars(s, 60, 21, 120, ['#c8c8ff', '#ffe8ff']);
    halo(s, 118, 62, 80, '#9a8ad0', 0.3);
    planet(s, 118, 62, 36, { p: ['#2a2442', '#4a4670', '#7c7aa2', '#b4b4cc', '#e4e4f0'], craters: true, seed: 2, L: [-0.4, -0.5], texK: 0.4 });
    for (const [x, y, r] of [[170, 40, 4], [180, 52, 2], [162, 30, 2], [190, 46, 1]]) planet(s, x, y, r, { p: ['#2a2442', '#6a668a', '#c4c4dc'], seed: x });
    halo(s, 240, 280, 260, '#ff5aa0', 0.32);
    return { tw };
  },
  cave(s) {
    gradient(s, ['#0c0a26', '#14103a', '#1c1648', '#241c56', '#2c2060'], 270, 6);
    // a fissure in the vault opens onto space
    const crack = (x) => 30 + Math.sin(x * 0.045) * 10 + Math.sin(x * 0.13) * 4 - Math.abs(x - 300) * 0.28;
    const mask = (x, y) => y < crack(x);
    for (let y = 0; y < 90; y++) for (let x = 200; x < 400; x++) if (mask(x, y)) s.set(x, y, palB(bands(['#020210', '#0a0830', '#1a1250'], 4), y / 60, x, y));
    const tw = stars(s, 90, 5, 70, ['#bff', '#fcf'], mask);
    planet(s, 330, 22, 12, { p: ['#0a1a3a', '#1a5a7a', '#3ab0c0', '#a0fff0'], bands: 10, seed: 6, L: [-0.5, 0.4] });
    for (let x = 200; x < 400; x++) { const y = Math.floor(crack(x)); if (y > 0) { s.set(x, y, C('#3a2c78')); s.set(x, y + 1, C('#2a2068')); } }
    halo(s, 300, 30, 90, '#5a48b0', 0.35);
    return { tw };
  },
  base(s) {
    gradient(s, ['#03060f', '#081024', '#0f1a36', '#172648', '#26335a', '#3c3c62'], 240, 10);
    const tw = stars(s, 220, 31, 200, ['#dfe8ff', '#ffe8c8', '#c8d8ff']);
    halo(s, 380, 58, 70, '#9ab0d8', 0.3);
    planet(s, 380, 58, 28, { p: ['#1a2238', '#3a4664', '#76829e', '#b8c2d6', '#eef2fa'], craters: true, seed: 12, L: [-0.6, -0.3], texK: 0.45 });
    planet(s, 92, 84, 11, { p: ['#2a1a30', '#7a4a3a', '#d08a4a', '#ffd08a'], bands: 8, seed: 3, ring: { rx: 22, ry: 5, tilt: 0.2, p: ['#4a3a4a', '#a08a7a', '#e8d8c0'] }, L: [-0.5, -0.4] });
    return { tw };
  },
  desert(s) {
    gradient(s, ['#4a1238', '#86203e', '#c43c34', '#ec6a32', '#fca244', '#ffd07a', '#fff0b4'], 225, 12);
    halo(s, 318, 82, 150, '#fff0a0', 0.55);
    halo(s, 410, 44, 60, '#ff6a40', 0.5);
    planet(s, 318, 82, 24, { p: ['#ffd070', '#ffe8a0', '#fff6d0', '#ffffff'], L: [0, 0], texK: 0 });
    planet(s, 410, 44, 11, { p: ['#c02a20', '#ff5a30', '#ff9a60', '#ffd0a0'], L: [-0.3, 0.2], texK: 0 });
    planet(s, 84, 52, 16, { p: ['#a04a58', '#c46a68', '#e09a88', '#f8c8a8'], craters: true, seed: 4, L: [0.6, -0.1], texK: 0.25 });
    return { tw: [] };
  },
  snow(s) {
    gradient(s, ['#03061a', '#071230', '#0b2048', '#12345e', '#1e5076', '#3a7090', '#6aa0b4'], 230, 11);
    const tw = stars(s, 200, 41, 170, ['#e0f0ff', '#c0e0ff', '#ffe0ff']);
    planet(s, 392, 52, 30, { p: ['#081a34', '#163a5c', '#3a7aa0', '#9ad8ec', '#f0ffff'], bands: 6, seed: 7, L: [0.9, -0.2], texK: 0.2 });
    return { tw, aurora: true };
  },
  factory(s) {
    gradient(s, ['#140806', '#2a0e0a', '#4a1810', '#742a16', '#a2421c', '#cc6624', '#e8904a'], 225, 11, { sx: 110, sy: 18, seed: 14, th: 0.48, k: 0.6, c1: '#3a1610', c2: '#24100c' });
    halo(s, 150, 96, 110, '#ff7a30', 0.4);
    planet(s, 150, 96, 30, { p: ['#8a1a10', '#c03a18', '#e86a2a', '#ffa860'], L: [0, 0], texK: 0.15, bands: 5, seed: 2 });
    for (let y = 80; y < 112; y++) for (let x = 100; x < 200; x++) if (Math.sin(y * 0.9 + Math.sin(x * 0.05) * 2) > 0.7 && bayer(x, y) < 0.5) { const o = s.get(x, y); if (o) s.set(x, y, mix(o, C('#4a1810'), 0.5).map(Math.round)); }
    return { tw: [] };
  },
  lab(s) {
    gradient(s, ['#010608', '#03121a', '#062028', '#0a2e36'], 270, 7, { sx: 100, sy: 50, seed: 22, th: 0.55, k: 0.5, c1: '#0e3a44', c2: '#1a5a5a' });
    const tw = stars(s, 160, 51, 270, ['#c8fff0', '#ffffff', '#a0ffd0']);
    planet(s, 300, 120, 56, { p: ['#031410', '#0c3424', '#1a6a3a', '#40b04a', '#a8f070', '#f0ffc0'], bands: 18, seed: 9, L: [-0.55, -0.5], atmo: '#b8ffb0' });
    planet(s, 168, 60, 10, { p: ['#14202a', '#3a5060', '#8aa0aa', '#e0f0f0'], craters: true, seed: 3, L: [-0.6, -0.2] });
    return { tw };
  },
  ship(s) {
    gradient(s, ['#020108', '#06041a', '#0c0828', '#140c34'], 270, 6, { sx: 90, sy: 60, seed: 5, th: 0.42, k: 0.7, c1: '#3a1458', c2: '#7a2a7a' });
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const v = fbm2(x / 70 + 40, y / 40, 77, 4); if (v > 0.6) { const o = s.get(x, y); if (bayer(x, y) < (v - 0.6) * 4) s.set(x, y, mix(o, C('#2a4ab0'), 0.45).map(Math.round)); } }
    const tw = stars(s, 320, 61, 270, ['#ffffff', '#d8c8ff', '#ffe0c0', '#c0e0ff']);
    halo(s, 330, 150, 110, '#ffb050', 0.35);
    planet(s, 330, 150, 58, { p: ['#2a1208', '#6a3410', '#b0661c', '#e8a43a', '#ffd878', '#fff4c8'], bands: 14, seed: 13, ring: { rx: 108, ry: 18, tilt: -0.18, p: ['#4a2a18', '#a07038', '#f0d08a'] }, L: [-0.6, -0.4], atmo: '#ffe0a0' });
    return { tw };
  },
  bank(s) {
    gradient(s, ['#070205', '#16040c', '#2c0814', '#480e1e', '#661826', '#82242c'], 240, 10, { sx: 100, sy: 40, seed: 17, th: 0.5, k: 0.55, c1: '#5a1030', c2: '#8a2040' });
    const tw = stars(s, 160, 71, 200, ['#ffe08a', '#ffffff', '#ffc860']);
    halo(s, 126, 64, 80, '#ffc040', 0.35);
    planet(s, 126, 64, 28, { p: ['#5a3008', '#9a6010', '#d8a020', '#ffd84a', '#fff4b0'], L: [-0.5, -0.5], texK: 0 });
    // the moon is a giant credit coin: rim and an engraved token glyph
    for (let a = 0; a < 360; a += 1) { const r = a * Math.PI / 180, x = Math.round(126 + Math.cos(r) * 23), y = Math.round(64 + Math.sin(r) * 23); s.set(x, y, C(Math.sin(r + 2.3) > 0 ? '#8a5208' : '#fff0a0')); }
    const g = ['..XXXX..', '.X....X.', 'X..XX..X', 'X.X..X.X', 'X.X....X', 'X.X..X.X', 'X..XX..X', '.X....X.', '..XXXX..'];
    g.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'X') { s.set(118 + i * 2, 55 + j * 2, C('#9a6010')); s.set(119 + i * 2, 55 + j * 2, C('#7a4808')); } }));
    planet(s, 404, 96, 14, { p: ['#200810', '#5a1424', '#a03040', '#e87a70'], bands: 7, seed: 5, ring: { rx: 26, ry: 6, tilt: -0.3, p: ['#5a3008', '#c89030', '#fff0a0'] }, L: [-0.5, -0.4] });
    return { tw };
  },
};

function auroraStrip() {
  const w = 640, h = 130, s = new Pix(w, h);
  const cols = [C('#2aff9a'), C('#4af0d0'), C('#b070ff')];
  for (let x = 0; x < w; x++) {
    const a = x / w * Math.PI * 2, top = 20 + Math.sin(a * 2) * 14 + Math.sin(a * 5 + 1) * 8, len = 50 + Math.sin(a * 3 + 2) * 26;
    const k = 0.5 + 0.5 * Math.sin(a * 9) * Math.sin(a * 4 + 1);
    for (let y = Math.floor(top); y < Math.min(h, top + len); y++) {
      const f = (y - top) / len, inten = (f < 0.12 ? f / 0.12 : (1 - f) ** 1.5) * (0.4 + 0.6 * k);
      if (bayer(x, y) < inten * 0.9) s.set(x, y, f < 0.25 ? cols[2] : f < 0.5 ? cols[1] : cols[0]);
    }
  }
  return s.canvas();
}

/** Static sky canvas plus twinkle and aurora animation. */
export function makeSkyArt(id) {
  const s = new Pix(SW, SH), info = (SKIES[id] || SKIES.jungle)(s), img = s.canvas();
  const tw = info.tw.filter((_, i) => i % 2 === 0).slice(0, 40), au = info.aurora ? auroraStrip() : null;
  return {
    img,
    draw(ctx, scroll, t) {
      ctx.drawImage(img, 0, 0);
      for (let i = 0; i < tw.length; i++) {
        const st = tw[i], ph = (t * 0.05 + i * 1.7) % 6.283, v = Math.sin(ph);
        if (v > 0.6) { ctx.fillStyle = css(st.c, 0.9); ctx.fillRect(st.x - 1, st.y, 3, 1); ctx.fillRect(st.x, st.y - 1, 1, 3); if (v > 0.93) { ctx.fillStyle = '#fff'; ctx.fillRect(st.x, st.y, 1, 1); } }
      }
      if (au) {
        const o = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 2; k++) {
          ctx.globalAlpha = 0.22 + 0.12 * Math.sin(t * 0.013 + k * 2);
          const ox = Math.round(scroll * 0.03 + t * (k ? 0.11 : -0.07) + k * 200), w = au.width; let x = -(((ox % w) + w) % w);
          for (; x < SW; x += w) ctx.drawImage(au, x, 14 + k * 10);
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = o;
      }
    },
  };
}
