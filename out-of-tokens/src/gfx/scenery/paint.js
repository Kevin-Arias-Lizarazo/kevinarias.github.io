import { Sculpt, C, pal, hash2, vnoise, bayer, clamp01, mix, fbm2 } from './kit.js';

/** Chunk pixel buffer addressed in world pixels. */
export class Buf extends Sculpt {
  constructor(w, h, ox) { super(w, h); this.ox = ox; }
  set(X, Y, c, a = 255) { const x = X - this.ox; if (x < 0 || Y < 0 || x >= this.w || Y >= this.h) return; const k = (Y * this.w + x) * 4, d = this.d; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = a; }
  has(X, Y) { const x = X - this.ox; return x >= 0 && Y >= 0 && x < this.w && Y < this.h && this.d[(Y * this.w + x) * 4 + 3] > 0; }
  in(X) { const x = X - this.ox; return x >= -24 && x < this.w + 24; }
}
export const isG = (v) => v === 1 || v >= 5;

/** Neighbourhood of a tile. Above the map counts as solid so ceilings get no grass. */
export function around(m, tx, ty) {
  const at = (x, y) => (y < 0 ? m.at(x, 0) : m.at(x, y)), G = (x, y) => isG(at(x, y));
  let up = 0; while (up < 5 && G(tx, ty - 1 - up)) up++;
  return { aU: !G(tx, ty - 1), aD: ty + 1 < m.rows && !G(tx, ty + 1), aL: !G(tx - 1, ty), aR: !G(tx + 1, ty), up, above: at(tx, ty - 1), below: at(tx, ty + 1), G, at };
}

function outlineEdges(i, j, n) { return (n.aL && i === 0) || (n.aR && i === 15) || (n.aD && j === 15); }

/** Organic ground: lit cap, textured body that darkens with depth. */
export function organic(b, M, tx, ty, n) {
  const X0 = tx * 16, Y0 = ty * 16, cap = M.cap, body = M.body, rim = C(M.rim), dark = body[0];
  for (let i = 0; i < 16; i++) {
    const X = X0 + i, capH = M.capH + Math.floor(vnoise(X / 4, 3, 5) * (M.capVar + 0.99)), drip = hash2(X, 1, 4);
    for (let j = 0; j < 16; j++) {
    const Y = Y0 + j;
    if (n.aU && n.aL && i + j < 2) continue; if (n.aU && n.aR && 15 - i + j < 2) continue;
    if (n.aD && n.aL && i + 15 - j < 3) continue; if (n.aD && n.aR && 30 - i - j < 3) continue;
    const dT = n.aU ? j : n.up * 16 + j;
    if (outlineEdges(i, j, n)) { b.set(X, Y, dark); continue; }
    if (n.aU && (dT < capH || (dT < capH + 3 && drip > 0.78 - (dT - capH) * 0.1))) {
      if (dT === 0) { b.set(X, Y, (n.aL && i < 2) || (n.aR && i > 13) ? cap[cap.length - 2] : rim); continue; }
      const v = 0.92 - (dT / (capH + 2)) * 0.75 + (n.aL && i < 2 ? 0.1 : 0) - (n.aR && i > 13 ? 0.2 : 0);
      b.set(X, Y, pal(cap, v, X, Y)); continue;
    }
    const q = vnoise(X / 3.2, Y / 3.2, 11), tex = (vnoise(X / 9, Y / 5, 7) - 0.5) * 0.3 + Math.sin(Y * 0.45 + vnoise(X / 14, Y / 30, 3) * 5) * M.strata;
    let v = 0.14 + 0.66 * (1 - clamp01((dT - (n.aU ? capH : 0)) / M.fade)) + tex + (q > 0.78 ? 0.14 : q < 0.2 ? -0.1 : 0);
    if (n.aL && i < 2) v += 0.12; if (n.aR && i > 13) v -= 0.14; if (n.aD && j > 12) v -= 0.25;
    b.set(X, Y, pal(body, v, X, Y));
    }
  }
}

/** Tech plating: world-aligned panels with seams, rivets and a bright walkable lip. */
export function tech(b, M, tx, ty, n, P = M.body, panel = M.panel) {
  const X0 = tx * 16, Y0 = ty * 16, [pw, ph] = panel, rim = C(M.rim), paint = C(M.paint), dark = P[0];
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const X = X0 + i, Y = Y0 + j, px = X % pw, py = Y % ph;
    if (n.aU && n.aL && i + j < 1) continue; if (n.aU && n.aR && 15 - i + j < 1) continue;
    if (outlineEdges(i, j, n)) { b.set(X, Y, dark); continue; }
    if (n.aU && j < 5) {
      if (j === 0) { b.set(X, Y, rim); continue; }
      if (M.marble) { b.set(X, Y, pal(M.gold, j === 1 ? 0.95 : j === 4 ? 0.15 : 0.55 + (X % 6 === 0 ? 0.2 : 0), X, Y)); continue; }
      if (j === 2 && M.paint) { b.set(X, Y, (X >> 3) % 6 === 0 && M.hazard ? dark : paint); continue; }
      b.set(X, Y, pal(P, j === 1 ? 0.85 : j === 4 ? 0.1 : 0.6 - ((X & 3) === 0 ? 0.2 : 0), X, Y)); continue;
    }
    const dT = n.aU ? j : n.up * 16 + j;
    let v = 0.28 + 0.4 * (1 - clamp01(dT / 72)) + 0.04;
    if (px === 0 || py === 0) v -= 0.28; else if (px === 1 || py === 1) v += 0.12; else if (px === pw - 1 || py === ph - 1) v -= 0.08;
    if ((px === 3 || px === pw - 4) && (py === 3 || py === ph - 4)) v += 0.4; else if ((px === 3 || px === pw - 4) && (py === 4 || py === ph - 3)) v -= 0.25;
    if (M.marble) { const vn = Math.abs(Math.sin(X * 0.06 + Y * 0.03 + fbm2(X / 18, Y / 18, 2, 2) * 9)); v = 0.34 + (vn < 0.05 ? 0.5 : vn < 0.13 ? 0.18 : 0) - clamp01(dT / 96) * 0.15 + (px === 0 || py === 0 ? -0.2 : 0); }
    if (n.aL && i < 2) v += 0.14; if (n.aR && i > 13) v -= 0.15; if (n.aD && j > 13) v -= 0.25;
    let c = pal(P, v, X, Y);
    if (M.rust) { const r = vnoise(X / 7, Y / 5, 9); if (r > 0.63 && bayer(X, Y) < (r - 0.63) * 4) c = mix(c, C(M.rust), 0.4).map(Math.round); }
    if (M.marble && Math.abs(Math.sin(X * 0.021 - Y * 0.05 + vnoise(X / 30, Y / 30, 4) * 7)) < 0.01) c = M.gold[2];
    b.set(X, Y, c);
  }
}

/** Spikes: three sharp cones with a lit flank, bright tip and dark base. */
export function spikes(b, M, tx, ty) {
  const X0 = tx * 16, Y0 = ty * 16, P = M.spike, dark = C('#120c1e');
  for (const cx of [2.5, 8, 13.5]) for (let j = 3; j < 16; j++) {
    const hw = ((j - 3) / 13) * 2.9 + 0.3;
    for (let i = Math.floor(cx - hw - 1); i <= cx + hw + 1; i++) {
      const d = i + 0.5 - cx, X = X0 + i, Y = Y0 + j;
      if (i < 0 || i > 15) continue;
      if (Math.abs(d) > hw) { if (Math.abs(d) < hw + 1 && !b.has(X, Y)) b.set(X, Y, dark); continue; }
      b.set(X, Y, j < 5 ? P[P.length - 1] : pal(P, (d < 0 ? 0.8 : 0.35) - (j - 4) / 40 + (Math.abs(d) < 0.6 ? 0.15 : 0), X, Y));
    }
    b.set(X0 + Math.round(cx - 0.5), Y0 + 2, dark);
  }
  for (let i = 0; i < 16; i++) { b.set(X0 + i, Y0 + 13, (i & 1) ? C('#8a1a24') : C('#c02a30')); b.set(X0 + i, Y0 + 14, C('#5a0e18')); b.set(X0 + i, Y0 + 15, P[0]); }
}

/** One-way platform: a thin readable slab with end caps and themed supports. */
export function oneway(b, M, tx, ty, m) {
  const X0 = tx * 16, Y0 = ty * 16, eL = m.at(tx - 1, ty) !== 2, eR = m.at(tx + 1, ty) !== 2, st = M.oneway, dark = C('#120c1e');
  const P = st === 'wood' ? M.wood : st === 'stone' ? M.stoneP : st === 'ice' ? M.ice : st === 'glass' ? M.glass : st === 'gold' ? M.gold : M.girder;
  const th = st === 'stone' ? 7 : 6;
  for (let i = 0; i < 16; i++) {
    const X = X0 + i, endL = eL && i < 2, endR = eR && i > 13, bottom = th + (st === 'stone' ? Math.floor(hash2(X, 2, 3) * 3) - (endL || endR ? 2 : 0) : 0);
    for (let j = 0; j < bottom; j++) {
      const Y = Y0 + j;
      if ((endL && i === 0 && (j === 0 || j === bottom - 1)) || (endR && i === 15 && (j === 0 || j === bottom - 1))) continue;
      if (j === bottom - 1 || (eL && i === 0) || (eR && i === 15)) { b.set(X, Y, dark); continue; }
      let v;
      if (j === 0) v = 1; else if (j === 1) v = 0.82;
      else if (st === 'wood') v = 0.5 + Math.sin(X * 0.35 + j * 2) * 0.1 - (X % 16 === 0 ? 0.3 : 0) - j * 0.04;
      else if (st === 'grate' || st === 'girder') v = j === 3 && X % 4 === 0 ? 0.1 : 0.5 - j * 0.06;
      else if (st === 'glass') { b.set(X, Y, P[3], 150); continue; }
      else if (st === 'gold') v = j === 2 ? 0.7 : 0.45 - j * 0.05;
      else v = 0.6 - j * 0.07 + (vnoise(X / 3, Y / 2, 3) - 0.5) * 0.25;
      if (endL) v += 0.15; if (endR) v -= 0.15;
      b.set(X, Y, pal(P, v, X, Y));
    }
    // supports
    if (st === 'grate' || st === 'girder') { const k = (X + 4) % 8, y = th + (k < 4 ? k : 8 - k); if (!(eL && i < 2) && !(eR && i > 13)) b.set(X, Y0 + y, P[2]); }
    if (st === 'ice' && hash2(X, ty, 8) > 0.72) for (let j = 0; j < 2 + hash2(X, 3, 1) * 4; j++) b.set(X, Y0 + th + j, P[3 - Math.min(2, j >> 1)]);
    if (st === 'wood' && ((endL && i === 3) || (endR && i === 12))) for (let j = th; j < th + 6; j++) b.set(X, Y0 + j, C('#5a3a20'));
    if (st === 'glass' && (endL || endR || X % 16 === 8)) for (let j = 2; j < th - 1; j++) b.set(X, Y0 + j, P[1]);
  }
}

/** Liquid body; the surface is animated at draw time. */
export function liquid(b, L, tx, ty, m) {
  const surf = m.at(tx, ty - 1) !== 4, X0 = tx * 16, Y0 = ty * 16;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const X = X0 + i, Y = Y0 + j, dS = surf ? j : 16 + j, c = Math.sin(X * 0.18 + Y * 0.35 + fbm2(X / 10, Y / 6, 4, 2) * 6);
    b.set(X, Y, pal(L.p, 0.92 - dS / 30 + (c > 0.88 ? 0.18 : 0), X, Y));
  }
}

/** Conveyor housing with rollers; chevrons are animated at draw time. */
export function conveyor(b, M, tx, ty, m) {
  const X0 = tx * 16, Y0 = ty * 16, c = (x) => m.at(x, ty) === 6 || m.at(x, ty) === 7, eL = !c(tx - 1), eR = !c(tx + 1), P = M.metal, dark = C('#120c1e');
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const X = X0 + i, Y = Y0 + j;
    if ((eL && i === 0) || (eR && i === 15)) { b.set(X, Y, dark); continue; }
    if (j === 0) { b.set(X, Y, C(M.rim)); continue; }
    if (j < 4) { b.set(X, Y, pal([C('#18141c'), C('#2a2430'), C('#3a3442')], j === 1 ? 0.8 : 0.3, X, Y)); continue; }
    if (j === 4) { b.set(X, Y, dark); continue; }
    const dx = i - 7.5, dy = j - 9.5, r = Math.hypot(dx, dy);
    if (r < 4.5) { b.set(X, Y, r < 1.5 ? dark : pal(P, 0.75 - (dx + dy) * 0.08 + (r > 3.5 ? -0.25 : 0), X, Y)); continue; }
    b.set(X, Y, pal(P, (j > 13 ? 0.15 : 0.4) + (j === 5 ? 0.3 : 0) + (eL && i < 2 ? 0.2 : 0), X, Y));
  }
}

/** Grass blades, snow cornices, sand ripples, rubble or crystals on exposed tops. */
export function tufts(b, M, tx, ty, n, R) {
  const X0 = tx * 16, Y0 = ty * 16, top = M.tuft, cap = M.cap;
  if (n.above === 3 || n.above === 4) return;
  for (let i = 0; i < 16; i++) {
    const X = X0 + i, h = hash2(X, ty, 9);
    if (top === 'grass') {
      if ((n.aL && i < 1) || (n.aR && i > 14)) continue;
      const hh = h > 0.35 ? 1 + Math.floor(h * h * 5) : 0;
      for (let k = 1; k <= hh; k++) b.set(X + (k > 2 && h > 0.8 ? 1 : 0), Y0 - k, k === hh ? cap[cap.length - 1] : cap[cap.length - 2]);
      if (h > 0.985) { b.set(X, Y0 - hh - 1, C(hash2(X, 2) > 0.5 ? '#ff7ad8' : '#7affff')); }
    } else if (top === 'snow') {
      const hh = Math.floor(vnoise(X / 5, ty, 2) * 2.6);
      for (let k = 1; k <= hh; k++) b.set(X, Y0 - k, k === hh ? C('#ffffff') : cap[cap.length - 2]);
    } else if (top === 'sand') {
      if (h > 0.6) b.set(X, Y0 - 1, cap[cap.length - 2]);
    } else if (top === 'rubble') {
      if (h > 0.86) { b.set(X, Y0 - 1, M.body[4]); b.set(X + 1, Y0 - 1, M.body[2]); }
      if (h > 0.985) for (let k = 1; k < 5; k++) b.set(X + (k >> 1), Y0 - k, C('#8a4a30'));
    } else if (top === 'moss') {
      const v = vnoise(X / 3, ty, 4);
      if (v > 0.45) b.set(X, Y0 - 1, cap[v > 0.7 ? cap.length - 1 : cap.length - 3]);
      if (h > 0.975) { const g = C(hash2(X, 5) > 0.5 ? '#60f0ff' : '#ff70f0'); b.set(X, Y0 - 1, g); b.set(X, Y0 - 2, g); }
    }
  }
  if (top === 'snow') for (const side of [n.aL ? -1 : 0, n.aR ? 1 : 0]) if (side) for (let k = 1; k <= 2; k++) for (let j = 0; j < 4 - k; j++) b.set(side < 0 ? X0 - k : X0 + 15 + k, Y0 + j - 1, j === 0 ? C('#ffffff') : cap[2]);
}

/** Things hanging from exposed undersides. */
export function hang(b, M, tx, ty, n, R) {
  if (!n.aD || n.below === 4 || M.under === 'none') return;
  const Y0 = ty * 16 + 16, X0 = tx * 16;
  for (let i = 1; i < 15; i++) {
    const X = X0 + i, h = hash2(X, ty, 6);
    if (M.under === 'roots' && h > 0.86) { const l = 3 + Math.floor(R() * 9); for (let k = 0; k < l; k++) b.set(X + (k > 4 && h > 0.93 ? 1 : 0), Y0 + k, k === l - 1 && h > 0.97 ? C('#7affff') : M.body[3]); }
    if ((M.under === 'icicles' || M.under === 'stalactite') && h > 0.8 && i % 3 === 1) {
      const l = 3 + Math.floor(R() * (M.under === 'icicles' ? 7 : 10)), P = M.under === 'icicles' ? M.cap : M.body;
      for (let k = 0; k < l; k++) { const w = Math.floor((1 - k / l) * 2); for (let d = -w; d <= w; d++) b.set(X + d, Y0 + k, P[d < 0 ? P.length - 2 : d > 0 ? 1 : 3]); }
    }
    if (M.under === 'rebar' && h > 0.9) for (let k = 0; k < 3 + Math.floor(R() * 4); k++) b.set(X + (k > 2 ? 1 : 0), Y0 + k, C('#7a3e2a'));
  }
}
