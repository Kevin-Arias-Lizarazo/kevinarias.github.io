import { C, hash2, pal, prism } from './kit.js';

const AMMO = ['.aaa.', 'a.bba', 'ab.ba', 'ab..a', '.aaa.'];
const FISH = ['a.a.a.a..', 'aaaaaaab.', 'a.a.a.a..'];
const CHIP = ['.p.p.p.', 'kkkkkkk', 'kgddddk', 'kddddrk', 'kkkkkkk', '.p.p.p.'];

/** Embedded detail for a solid tile, chosen by hash so it is stable across chunks. Returns lights. */
export function detail(b, M, tx, ty, n, lights) {
  const h = hash2(tx, ty, 77);
  if (h > (M.density ?? (M.kind === 'tech' ? 0.3 : 0.26))) return;
  const kind = M.details[Math.floor(hash2(tx, ty, 78) * M.details.length)], X0 = tx * 16, Y0 = ty * 16;
  const top = n.aU ? (M.kind === 'tech' ? 6 : M.capH + 4) : 1, r = (k) => hash2(tx, ty, 80 + k);
  const ix = X0 + 3 + Math.floor(r(1) * 10), iy = Y0 + Math.max(top, 2 + Math.floor(r(2) * 11)), lx = ix - b.ox;
  if (iy > Y0 + 13 && n.aD) return;
  const stamp = (rows, P, x, y) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (P[ch] && b.has(x + i, y + j)) b.set(x + i, y + j, P[ch]); }));
  switch (kind) {
    case 'stone': b.ell(lx, iy, 2 + r(3) * 2.5, 1.5 + r(4) * 1.5, M.stone, { clip: true, dither: 0.6 }); break;
    case 'root': { let x = ix, y = Y0 + (n.aU ? M.capH : 0); const l = 10 + r(5) * 14; for (let k = 0; k < l; k++) { x += Math.round(Math.sin(k * 0.5 + r(6) * 6) * 0.7); y++; if (b.has(x, y)) { b.set(x, y, M.body[4]); if (b.has(x + 1, y)) b.set(x + 1, y, M.body[1]); } if (k > 5 && r(7) > 0.5 && k % 6 === 0) { b.set(x - 1, y + 1, M.body[4]); b.set(x - 2, y + 2, M.body[4]); } } break; }
    case 'fossil': stamp(r(8) < 0.5 ? AMMO : FISH, { a: C('#e0c8a8'), b: C('#9a8068') }, ix - 3, iy - 2); break;
    case 'bone': for (let k = 0; k < 7; k++) b.set(ix + k - 3, iy, C('#e8dcc0')); for (const d of [-4, 4]) { b.set(ix + d, iy - 1, C('#e8dcc0')); b.set(ix + d, iy + 1, C('#c0b090')); } break;
    case 'chip': stamp(CHIP, { k: C('#1a1a22'), d: C('#2a3a3a'), p: C('#e0b040'), g: C('#40ff80'), r: C('#ff4040') }, ix - 3, iy - 2); lights.push({ X: ix - 1, Y: iy, c: '#40ff80', per: 90, ph: tx * 13 }); break;
    case 'glow': { const c = C(M.glow[Math.floor(r(9) * 2)]); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) b.set(ix + dx, iy + dy, c); lights.push({ X: ix, Y: iy, w: 2, h: 2, c: M.glow[Math.floor(r(9) * 2)], per: 160, ph: tx * 31, soft: true }); break; }
    case 'crystal': {
      const P = M.cryst[Math.floor(r(10) * 2)].map(C), base = r(11) * Math.PI * 2;
      for (let c = 0; c < 3; c++) prism(b, ix, iy + 2, 4 + r(12 + c) * 4, base + (c - 1) * 0.7, 1.6, P);
      lights.push({ X: ix, Y: iy, c: P === M.cryst[0] ? '#40f0ff' : '#ff60f0', per: 200, ph: tx * 17, soft: true, r: 7 }); break;
    }
    case 'ice': b.ell(lx, iy, 2 + r(3) * 2, 2 + r(4) * 2, '#8ad0f0', { clip: true, dither: 0.8 }); break;
    case 'crack': { let x = ix, y = Y0 + (n.aU ? 3 : 0); for (let k = 0; k < 10 + r(5) * 8; k++) { x += r(20 + k) < 0.5 ? -1 : 1; y++; if (b.has(x, y)) b.set(x, y, M.body[0]); if (b.has(x + 1, y)) b.set(x + 1, y, M.body[3]); } break; }
    case 'rebar': for (let k = 0; k < 9; k++) { if (b.has(ix + k - 4, iy)) b.set(ix + k - 4, iy, C(k % 3 ? '#7a3a24' : '#a85a34')); if (b.has(ix + k - 4, iy + 1)) b.set(ix + k - 4, iy + 1, M.body[0]); } break;
    case 'pipe': for (let k = 0; k < 16; k++) for (let j = 0; j < 3; j++) { const X = X0 + k; if (b.has(X, iy + j)) b.set(X, iy + j, pal(M.metal ?? M.body, j === 0 ? 0.85 : j === 1 ? 0.55 : 0.2, X, iy + j)); } if (r(13) > 0.5) for (let j = -1; j < 4; j++) b.set(X0 + 7, iy + j, M.body[1]); break;
    case 'vent': for (let j = 0; j < 4; j++) for (let k = 0; k < 8; k++) { const X = X0 + 4 + k, Y = Y0 + Math.max(top, 6) + j * 2; if (Y < Y0 + 15 && b.has(X, Y)) b.set(X, Y, M.body[0]); if (Y + 1 < Y0 + 15 && b.has(X, Y + 1)) b.set(X, Y + 1, M.body[4]); } break;
    case 'light': { const Y = Y0 + Math.max(top + 2, 7); b.set(X0 + 6, Y, M.body[0]); b.set(X0 + 9, Y, M.body[0]); for (let k = 7; k < 9; k++) { b.set(X0 + k, Y, C(M.light)); b.set(X0 + k, Y + 1, C('#ffffff')); } lights.push({ X: X0 + 7, Y, w: 2, h: 2, c: M.light, per: 120 + Math.floor(r(14) * 80), ph: tx * 7, glow: true }); break; }
    case 'screen': { const Y = Y0 + Math.max(top, 5); for (let j = 0; j < 6; j++) for (let k = 0; k < 10; k++) b.set(X0 + 3 + k, Y + j, j === 0 || j === 5 || k === 0 || k === 9 ? M.body[5] : C('#062014')); lights.push({ X: X0 + 5, Y: Y + 2, c: '#50ff90', screen: true, ph: tx * 11 }); break; }
    case 'bolt': for (const [dx, dy] of [[4, 5], [11, 5], [4, 11], [11, 11]]) { b.set(X0 + dx, Y0 + Math.max(dy, top), M.body[6] ?? M.body[5]); b.set(X0 + dx, Y0 + Math.max(dy, top) + 1, M.body[0]); } break;
    case 'rust': for (let j = 0; j < 6 + r(5) * 8; j++) if (b.has(ix, iy + j)) b.set(ix, iy + j, C(j % 3 ? '#8a3a18' : '#b05a24')); break;
    case 'coin': { const P = M.gold; for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) { const d = Math.hypot(k, j); if (d < 3.4 && b.has(ix + k, iy + j)) b.set(ix + k, iy + j, d > 2.4 ? P[1] : pal(P, 0.7 - (k + j) * 0.08, ix + k, iy + j)); } b.set(ix, iy, P[1]); b.set(ix, iy - 1, P[1]); break; }
    case 'vein': { let x = ix - 6, y = iy; for (let k = 0; k < 14; k++) { x++; y += r(30 + k) < 0.3 ? -1 : r(40 + k) < 0.3 ? 1 : 0; if (b.has(x, y)) b.set(x, y, M.gold[3]); } break; }
  }
}
