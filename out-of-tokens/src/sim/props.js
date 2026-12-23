import { TAU, W } from '../core/util.js';

const near = (w, p, d) => { const q = w.nearest(p.x + (p.w || 0) / 2, p.y); return q && Math.abs(q.x - p.x - (p.w || 0) / 2) < d ? q : null; };
const zap = (w, x, y, ww, h, dmg = 1) => { for (const q of w.players) if (q.touches(x, y, ww, h)) q.hurt(w, dmg, x + ww / 2); };
const visible = (w, p, m = 30) => p.x + (p.w || 0) > w.cam.x - m && p.x < w.cam.x + W + m;

function carry(w, p, nx, ny) {
  p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
  for (const q of w.players) if (q.ride === p && q.alive) { q.x += p.dx; q.y = p.y; }
}

const UPD = {
  cp(w, p) {
    if (p.on || !w.players.some((q) => q.alive && q.x > p.x && Math.abs(q.y - p.y - p.h) < 120)) return;
    p.on = 1; w.cp = { x: p.x + 8, y: p.y + p.h }; w.sfx('checkpoint'); w.text(p.x + 8, p.y - 12, 'GIT COMMIT: PUNTO GUARDADO', '#7dff9a');
    for (const q of w.players) if (q.alive) q.hp = Math.min(q.maxHp, q.hp + 1);
  },
  mover(w, p) { const a = (w.t / p.per + (p.ph || 0)) * TAU; carry(w, p, p.x0 + Math.sin(a) * p.ax, p.y0 + Math.cos(a) * p.ay); },
  faller(w, p) {
    p.x0 ??= p.x; p.y0 ??= p.y;
    if (p.stepped) {
      p.n = (p.n || 0) + 1;
      if (p.n === 1) w.sfx('crumble');
      if (p.n > 34) { p.fv = (p.fv || 0) + 0.18; carry(w, p, p.x0, p.y + Math.min(p.fv, 6)); } else p.shake = 1;
      if (p.n > 190) { p.stepped = false; p.n = 0; p.fv = 0; p.shake = 0; p.x = p.x0; p.y = p.y0; }
    }
  },
  crusher(w, p) {
    const c = (w.t + (p.ph || 0)) % p.per, slam = p.per - 78;
    let k = 0;
    if (c >= slam && c < slam + 8) k = (c - slam) / 8; else if (c >= slam + 8 && c < slam + 38) k = 1; else if (c >= slam + 38) k = 1 - (c - slam - 38) / 40;
    p.k = k; p.shake = c > slam - 24 && c < slam ? 1 : 0;
    if (c === slam + 8 && visible(w, p, 0)) { w.shake(4); w.sfx('slam'); w.puff(p.x + 6, p.y + p.len, 3); w.puff(p.x + p.w - 6, p.y + p.len, 3); }
    if (c >= slam && c < slam + 38) zap(w, p.x + 3, p.y, p.w - 6, 12 + (p.len - 12) * k, 2);
  },
  laser(w, p) {
    const c = (w.t + (p.ph || 0)) % (p.on + p.off);
    p.live = c < p.on; p.soon = c > p.on + p.off - 26;
    if (c === 0 && visible(w, p, 0)) w.sfx('zap');
    if (p.live) zap(w, p.x + 5, p.y, 6, p.h);
  },
  jet(w, p) {
    const c = (w.t + (p.ph || 0)) % p.per, on = c < 62;
    p.live = on; p.soon = c > p.per - 30; p.k = on ? Math.min(1, c / 8, (62 - c) / 8) : 0;
    if (c === 0 && visible(w, p, 0)) w.sfx('jet');
    if (on && c > 4) zap(w, p.x + 3, p.y + p.h * (1 - p.k), 10, p.h * p.k);
    if (p.soon && w.t % 6 === 0) w.fx('smoke', p.x + 8, p.y + p.h - 4, { vy: -0.7, life: 20, r: 2, col: w.level.dust });
  },
  mine(w, p) {
    if (p.fuse) { if (--p.fuse === 0) { p.gone = true; w.explode(p.x + 6, p.y + 2, 30, 1, null); } return; }
    if (w.players.some((q) => q.touches(p.x - 8, p.y - 10, 28, 18))) { p.fuse = 26; w.sfx('beep'); }
  },
  pod(w, p) {
    if (!p.fly) { if (p.x > w.cam.x + W + 10 || w.state !== 'play') return; p.fly = 1; p.y0 = p.y; }
    p.fly++; p.x += 0.9; p.y = p.y0 + Math.sin(p.fly / 18) * 16;
    if (p.x > w.cam.x + W + 60 && p.fly > 60) p.gone = true;
  },
  tube(w, p) {
    if (p.open) return; if (p.wake) { if (--p.wake === 0) { p.open = 1; w.sfx('glass'); w.sparks(p.x + 13, p.y + 20, 14, '#9dffd0'); w.addFoe('mutant', p.x + 13, p.y + p.h, {}); } return; }
    if (near(w, p, 105)) { p.wake = 45; w.sfx('beep'); }
  },
  gen(w, p) {
    if (!near(w, p, 330) || !visible(w, p, 120)) return;
    p.n = (p.n ?? p.per - 30) + 1; if (p.n >= p.per && w.foesList.filter((e) => e.type === 'roller').length < 4) { p.n = 0; w.addFoe('roller', p.x, p.y, { dir: -1 }); w.sfx('drop'); }
  },
  stal(w, p) {
    p.y0 ??= p.y;
    if (!p.fall) { if (near(w, p, 26) && w.players.some((q) => q.y > p.y)) { p.fall = 1; w.sfx('crumble'); } return; }
    p.fall++; if (p.fall < 24) { p.shake = 1; return; }
    p.v = Math.min((p.v || 0) + 0.3, 6); p.y += p.v; zap(w, p.x + 2, p.y, 10, 22);
    if (w.map.solidPx(p.x + 7, p.y + 22) || p.y > w.map.h) { p.gone = true; w.sparks(p.x + 7, p.y + 18, 10, '#9fb0d8'); w.puff(p.x + 7, p.y + 22, 5); w.sfx('slam'); }
  },
};

export function updateProp(w, p) {
  if (p.flash) p.flash--;
  UPD[p.t]?.(w, p);
}
