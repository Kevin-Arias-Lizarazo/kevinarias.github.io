import { sprite, ramp } from './sculpt.js';

/** Sprite geometry: feet at (FX, FY); arms are a separate layer pivoting on the shoulder. */
export const FX = 26, FY = 50, SW = 52, SH = 54, ARM = 34;
const DARK = '#2a2438', SKIN = '#e8a878';

/** Two-bone leg from hip to foot, knee bending forward. */
function leg(s, hx, hy, fx, fy, col, boot, r = 2.7) {
  const L = 6.4, dx = fx - hx, dy = fy - hy, d = Math.min(Math.hypot(dx, dy), L * 2 - 0.1) || 0.1, h = Math.sqrt(L * L - (d * d) / 4);
  const kx = hx + dx / 2 + (dy / d) * h, ky = hy + dy / 2 - (dx / d) * h;
  s.cap(hx, hy, kx, ky, r, r - 0.4, col); s.cap(kx, ky, fx, fy - 1.5, r - 0.4, r - 0.7, boot, { sep: false });
  s.ell(fx + 1.4, fy - 1.6, 3.6, 2.2, boot);
}

const HEADS = {
  prompt(s, x, y, f) {
    s.ell(x, y, 6, 6, SKIN).ell(x - 3.5, y + 0.5, 2, 2.4, '#d8956a');
    s.cap(x - 5, y + 2, x - 3, y - 4, 1.6, 1.6, '#4a2f28', { sep: false });
    s.box(x + 2, y - 1, 2, 3, '#fff6e0', { flat: 4, sep: false }).px(x + 3, y, '#20182c').px(x + 3, y + 1, '#20182c');
    s.ell(x + 3, y + 0.5, 2.9, 2.9, '#ffd75e', { clip: false, sep: false, flat: 3 }).ell(x + 3, y + 0.5, 1.9, 1.9, '#bfeaff', { flat: 4, sep: false }).px(x + 3, y, '#20182c').px(x + 3, y + 1, '#20182c');
    s.cap(x + 1, y + 3.6, x + 5.5, y + 3.4, 1.3, 1, '#4a2f28').px(x + 6, y + 2, '#4a2f28').px(x + 7, y + 1, '#4a2f28');
    s.box(x - 7, y - 6, 15, 2, '#3a3358', { shade: 0.6 }).box(x - 5, y - 15, 10, 9, '#3a3358', { shade: 0.55 }).box(x - 5, y - 8, 10, 2, '#e0424f', { sep: false }); f;
  },
  semi(s, x, y, f) {
    const w = Math.sin(f) * 2.4; s.cap(x - 4, y - 3, x - 10, y + 1 + w * 0.5, 3, 2.6, '#8a4fe0'); s.cap(x - 10, y + 1 + w * 0.5, x - 15, y + 7 + w, 2.6, 1, '#8a4fe0', { sep: false });
    s.ell(x, y, 6, 6, '#f0b48c').ell(x - 1.2, y - 2.4, 6.6, 5, '#8a4fe0').cap(x + 2, y - 4, x + 5, y - 1, 2, 1, '#8a4fe0', { sep: false });
    s.box(x - 1, y - 1, 8, 3, '#38f0e0', { shade: 0.7 }).px(x + 5, y, '#ffffff').px(x + 4, y, '#e8ffff');
    s.box(x - 5, y + 3, 11, 3, '#ff4d8d').box(x - 6, y - 5, 2, 3, '#ffd75e', { sep: false });
  },
  mono(s, x, y, f) {
    s.box(x - 8, y - 8, 17, 14, '#c9c2a8').box(x - 5, y - 6, 13, 9, '#123528', { flat: 1 });
    const c = '#6dffa0', b = Math.sin(f * 0.7) > 0.96; for (const e of [x, x + 5]) { if (b) s.px(e, y - 2, c); else s.px(e, y - 4, c).px(e, y - 3, c).px(e, y - 2, c); }
    s.px(x + 1, y, c).px(x + 2, y + 1, c).px(x + 3, y + 1, c).px(x + 4, y, c);
    s.cap(x - 4, y - 9, x - 6, y - 14, 0.8, 0.8, '#8d8a80').ell(x - 6, y - 15, 2, 2, '#ff5d5d'); s.px(x + 6, y + 4, '#ff5d5d').px(x + 4, y + 4, '#ffd75e');
  },
  patch(s, x, y, f) {
    const tw = Math.sin(f * 0.8) * 0.6;
    s.poly([[x - 6, y - 3], [x - 6 + tw, y - 13], [x, y - 6]], '#f08a3c').poly([[x + 1, y - 6], [x + 6, y - 13], [x + 6, y - 3]], '#f08a3c').px(x - 4, y - 8, '#ffd9c0').px(x + 4, y - 8, '#ffd9c0');
    s.ell(x, y - 0.5, 6.6, 6, '#f08a3c').ell(x + 3.4, y + 2, 4, 2.8, '#fff0dc', { sep: false }).cap(x + 5, y + 1.4, x + 8, y + 1.8, 1.8, 1, '#fff0dc', { sep: false }).px(x + 8, y + 1, '#20182c').px(x + 9, y + 1, '#20182c');
    s.px(x + 3, y - 1, '#20182c').px(x + 3, y - 2, '#20182c').px(x + 2, y - 2, '#ffffff');
    s.box(x - 6, y - 6, 13, 3, '#4a5a78').ell(x + 3, y - 5, 2.4, 2.2, '#7df0ff').ell(x - 1.6, y - 5, 2, 2, '#7df0ff');
  },
  // Enemy heads reuse the same rig
  trooper(s, x, y) { s.box(x - 6, y - 7, 12, 12, '#6c7a8c').box(x - 2, y - 3, 9, 4, '#ff4040', { shade: 0.7 }).px(x + 4, y - 2, '#ffe0d0').px(x + 5, y - 2, '#ffe0d0').box(x - 7, y - 8, 14, 3, '#56627a'); },
  shield(s, x, y) { s.ell(x, y, 6.5, 6.6, '#4f6fb0').box(x - 1, y - 2, 8, 4, '#ffd75e', { shade: 0.6 }).box(x - 2, y - 8, 3, 5, '#e8eef8'); },
  grenadier(s, x, y) { s.ell(x, y, 6, 6, SKIN).ell(x - 1, y - 2.6, 6.8, 4.8, '#c8743a').box(x - 1, y - 3, 9, 2, '#a85a2c').box(x + 1, y - 1, 5, 2, DARK, { flat: 1, sep: false }).px(x + 5, y - 1, '#ffffff').box(x + 1, y + 3, 5, 1, '#6a3a30', { flat: 1, sep: false }); },
  sniper(s, x, y) { s.ell(x, y, 6.2, 6.4, '#7a4a8c').ell(x + 2.6, y + 0.4, 3.6, 3.8, '#20182c', { flat: 0 }).px(x + 3, y, '#ff5050').px(x + 4, y, '#ff9080').cap(x - 3, y - 5, x - 7, y - 2, 2.4, 1.2, '#7a4a8c'); },
  astro(s, x, y) { s.ell(x, y, 7.4, 7.4, '#dfe6f2').ell(x + 2, y, 5.2, 4.8, '#e0702c').ell(x + 0.6, y - 1.6, 1.8, 1.3, '#ffe9b0', { flat: 4, sep: false }); },
};

const KIT = {
  prompt: { legs: '#38406e', boots: '#2c2638', torso: '#38406e', arm: '#38406e', hand: '#f4f0ff', gun: '#8b93b8', glow: '#ffd75e', bulk: 0,
    back(s, x, y, f) { const w = Math.sin(f) * 2; s.poly([[x - 1, y - 9], [x - 5, y - 7], [x - 13 - w, y + 7 + w * 0.6], [x - 6, y + 9], [x - 1, y + 2]], '#d23b4a', { shade: 0.5 }); },
    chest(s, x, y) { s.poly([[x + 1, y - 9], [x + 5, y - 8], [x + 3, y - 2]], '#f6f2ff', { sep: false, shade: 0.8 }).box(x + 1, y - 9, 4, 2, '#e0424f', { sep: false }).px(x + 2, y - 3, '#ffd75e').px(x + 2, y - 1, '#ffd75e'); } },
  semi: { legs: '#2b4a66', boots: '#ff4d8d', torso: '#23b3a8', arm: '#23b3a8', hand: '#f0b48c', gun: '#c0c8dc', glow: '#ff6bd6', bulk: -0.7,
    back(s, x, y, f) { const w = Math.sin(f + 1) * 2; s.cap(x - 2, y - 8, x - 9, y - 6 + w * 0.4, 1.8, 1.8, '#ff4d8d').cap(x - 9, y - 6 + w * 0.4, x - 15, y - 3 + w, 1.8, 1, '#ff4d8d', { sep: false }); },
    chest(s, x, y) { s.box(x - 4, y - 2, 9, 2, '#1d2f48', { sep: false }).px(x + 2, y - 7, '#eaffff').px(x + 2, y - 5, '#eaffff').px(x + 1, y - 4, '#eaffff'); } },
  mono: { legs: '#6f7f96', boots: '#e07b30', torso: '#8fa0b8', arm: '#8fa0b8', hand: '#e07b30', gun: '#e0a030', glow: '#6dffa0', bulk: 1.8,
    back(s, x, y) { s.box(x - 11, y - 10, 6, 13, '#56627a').box(x - 10, y - 8, 3, 2, '#6dffa0', { sep: false, shade: 0.8 }); },
    chest(s, x, y) { s.box(x - 2, y - 8, 7, 5, '#3b465c', { sep: false }).px(x, y - 6, '#6dffa0').px(x + 2, y - 6, '#ffd75e').box(x - 1, y - 2, 6, 1, '#3b465c', { sep: false, flat: 1 }); } },
  patch: { legs: '#e8e2d4', boots: '#4a5a78', torso: '#f0ece0', arm: '#f0ece0', hand: '#f08a3c', gun: '#58c0d8', glow: '#7df0ff', bulk: 0,
    back(s, x, y, f) { const w = Math.sin(f) * 2.4; s.cap(x - 3, y + 1, x - 10, y - 1 + w * 0.4, 2, 3.4, '#f08a3c').cap(x - 10, y - 1 + w * 0.4, x - 14, y - 6 + w, 3.2, 1.6, '#fff0dc', { sep: false }); s.box(x - 8, y - 10, 5, 9, '#4a5a78'); },
    chest(s, x, y) { s.box(x - 4, y - 3, 9, 2, '#e0702c', { sep: false }).box(x + 1, y - 8, 3, 3, '#7df0ff', { sep: false, shade: 0.8 }); } },
  trooper: { legs: '#4c5a4e', boots: '#2c2a34', torso: '#5e7258', arm: '#5e7258', hand: '#3a3644', gun: '#6a6478', bulk: 0, chest(s, x, y) { s.box(x - 1, y - 8, 6, 5, '#454f48', { sep: false }).px(x + 1, y - 6, '#ff5050'); } },
  shield: { legs: '#39457a', boots: '#2c2a40', torso: '#4f6fb0', arm: '#4f6fb0', hand: '#e8eef8', gun: '#6a6478', bulk: 0.6 },
  grenadier: { legs: '#7a5a3c', boots: '#3a2c28', torso: '#c8743a', arm: '#c8743a', hand: SKIN, gun: '#8c5a34', bulk: 0.8, back(s, x, y) { s.box(x - 9, y - 9, 6, 11, '#8c5a34'); for (let i = 0; i < 3; i++) s.box(x - 9, y - 11 + i * 3, 5, 2, '#fff0c0'); } },
  sniper: { legs: '#4a3560', boots: '#2c2438', torso: '#7a4a8c', arm: '#7a4a8c', hand: '#2c2438', gun: '#565068', bulk: -0.3 },
  astro: { legs: '#c4cddd', boots: '#e0702c', torso: '#dfe6f2', arm: '#dfe6f2', hand: '#e0702c', gun: '#7a7490', bulk: 0.6, back(s, x, y) { s.box(x - 10, y - 11, 7, 14, '#8a92a8').box(x - 9, y + 3, 4, 3, '#4a4458'); }, chest(s, x, y) { s.box(x, y - 7, 5, 4, '#7a88a8', { sep: false }).px(x + 1, y - 6, '#6dffa0').px(x + 3, y - 6, '#ff5050'); } },
};

/** Poses return foot offsets, body offset and lean. */
const POSES = {
  idle: (f) => ({ a: [-3, 0], b: [4, 0], y: Math.sin((f / 4) * Math.PI * 2) * 0.7 + 0.4, lean: 0 }),
  run: (f) => { const t = (f / 8) * Math.PI * 2, foot = (p) => [Math.cos(p) * 8.5, -Math.max(0, Math.sin(p)) * 6]; return { a: foot(t + Math.PI), b: foot(t), y: Math.abs(Math.sin(t)) * -1.6 + 0.6, lean: 2.4 }; },
  jump: () => ({ a: [-6, -3], b: [5, -7], y: -1, lean: 1 }),
  fall: () => ({ a: [-5, -5], b: [4, -1], y: -1, lean: -0.6 }),
  crouch: () => ({ a: [-6, 0], b: [6, 0], y: 8.5, lean: 1.5 }),
  hurt: () => ({ a: [2, -3], b: [8, -2], y: 1, lean: -4.5 }),
  fly: (f) => ({ a: [-7, -1 + (f % 2)], b: [-3, -3], y: 0, lean: 3 }),
};
export const FRAMES = { idle: 4, run: 8, jump: 1, fall: 1, crouch: 1, hurt: 1, fly: 2 };

function body(id, pose, f) {
  const k = KIT[id], p = POSES[pose](f), b = k.bulk, hy = FY - 11.4 + p.y, x = FX, sx = x + p.lean, ty = hy - 1, sway = (f / FRAMES[pose]) * Math.PI * 2 + (pose === 'run' ? 0 : 0.6);
  return sprite(SW, SH, (s) => {
    k.back?.(s, sx - 1, ty, sway);
    leg(s, x - 1.6, hy, x + p.a[0], FY + p.a[1], ramp(k.legs).map((c, i, r) => r[Math.max(0, i - 1)]), k.boots, 2.7 + b * 0.5);
    s.cap(x, hy - 0.5, sx, ty - 7, 4.1 + b, 4.9 + b, k.torso);
    leg(s, x + 1.4, hy, x + p.b[0], FY + p.b[1], k.legs, k.boots, 2.8 + b * 0.5);
    s.box(x - 4 - b, hy - 2, 9 + b * 2, 2, DARK, { sep: false }).px(x + 2, hy - 2, '#ffd75e').px(x + 3, hy - 2, '#ffd75e');
    k.chest?.(s, sx, ty);
    HEADS[id](s, Math.round(sx + 1 + (pose === 'hurt' ? -1 : 0)), Math.round(ty - 16.5), sway);
  });
}
/** Shoulder height above the feet for every pose, so arms follow the body. */
export function shoulder(pose, f) { const p = POSES[pose](f); return [p.lean - 0.5, 19.6 - p.y]; }

const GUNS = {
  std(s, P, g) { s.cap(...P(3), ...P(12), 2.4, 2, g.gun).cap(...P(12), ...P(18), 1.3, 1.3, DARK).cap(...P(5, 2), ...P(4, 5), 1.2, 1.2, DARK); },
  spread(s, P) { s.cap(...P(2), ...P(13), 2.9, 2.6, '#c85a3a').cap(...P(13, -2.2), ...P(18, -3), 1.2, 1.2, DARK).cap(...P(13, 2.2), ...P(18, 3), 1.2, 1.2, DARK).cap(...P(13), ...P(19), 1.2, 1.2, '#ffb27d'); },
  laser(s, P) { s.cap(...P(2), ...P(14), 2.7, 2, '#d8e4f4').cap(...P(6, -1.5), ...P(14, -1.2), 1, 1, '#ff4d6d').cap(...P(14), ...P(19), 1, 1.6, '#ff4d6d'); },
  flame(s, P) { s.cap(...P(2, 3), ...P(8, 3), 2.6, 2.6, '#e0424f').cap(...P(2), ...P(13), 2.1, 2.1, '#a0906a').cap(...P(13), ...P(18), 1.6, 2.6, '#4a4458'); },
  rocket(s, P) { s.cap(...P(-6, -1), ...P(16, -1), 3.5, 3.5, '#5e8a4a').cap(...P(15, -1), ...P(18, -1), 3.9, 3.9, '#3a4a36').cap(...P(-7, -1), ...P(-5, -1), 3.9, 3.9, '#3a4a36'); },
  homing(s, P) { s.cap(...P(2), ...P(13), 3, 2.4, '#8a5ae0').cap(...P(13, -2), ...P(17, -3), 1.1, 1.1, '#c8a8ff').cap(...P(13, 2), ...P(17, 3), 1.1, 1.1, '#c8a8ff').ell(...P(15), 1.8, 1.8, '#f0d8ff'); },
};
function arm(id, gun, ang) {
  const k = KIT[id], c = Math.cos(ang), n = Math.sin(ang), o = ARM;
  const P = (d, side = 0) => [o + c * d - n * side, o + n * d + c * side];
  return sprite(ARM * 2, ARM * 2, (s) => {
    GUNS[gun](s, P, k);
    const [hx, hy] = P(7, 1.4), ex = o + (hx - o) * 0.4 - 1.5, ey = o + (hy - o) * 0.4 + 3.2 * Math.max(0.2, c);
    s.cap(o, o, ex, ey, 2.6 + k.bulk * 0.4, 2.2 + k.bulk * 0.4, k.arm).cap(ex, ey, hx, hy, 2.2 + k.bulk * 0.4, 1.9, k.arm, { sep: false }).ell(hx, hy, 2.1, 2.1, k.hand);
  });
}

const cache = new Map();
const memo = (key, fn) => { let v = cache.get(key); if (!v) cache.set(key, (v = fn())); return v; };
export const bodySprite = (id, pose, f) => memo(`b${id}${pose}${f}`, () => body(id, pose, f));
export const armSprite = (id, gun, ang) => { const q = Math.round(ang / (Math.PI / 8)); return memo(`a${id}${gun}${q}`, () => arm(id, gun, (q * Math.PI) / 8)); };

/** Draws a rigged character. `ax/ay` is the aim vector in world space. */
export function drawRig(ctx, id, x, y, { pose, f = 0, face = 1, ax = face, ay = 0, gun = 'std', recoil = 0, filter, noArm }) {
  f = ((Math.floor(f) % FRAMES[pose]) + FRAMES[pose]) % FRAMES[pose];
  const im = (c) => (filter ? filter(c) : c), [ox, oy] = shoulder(pose, f);
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (face < 0) ctx.scale(-1, 1);
  ctx.drawImage(im(bodySprite(id, pose, f)), -FX, -FY);
  if (!noArm) { const a = Math.atan2(ay, ax * face), r = recoil > 0 ? 2 : 0; ctx.drawImage(im(armSprite(id, gun, a)), Math.round(ox - ARM - Math.cos(a) * r), Math.round(-oy - ARM - Math.sin(a) * r)); }
  ctx.restore();
}
/** Pre-renders the common frames so the first seconds of play never hitch. */
export function warmHero(id) { for (const p of Object.keys(FRAMES)) if (p !== 'fly') for (let f = 0; f < FRAMES[p]; f++) bodySprite(id, p, f); for (const a of [-2, -1, 0, 1, 2]) armSprite(id, 'std', (a * Math.PI) / 4); }
