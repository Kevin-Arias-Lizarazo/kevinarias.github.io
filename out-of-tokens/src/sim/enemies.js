import { W, clamp, approach, rand, TAU } from '../core/util.js';

const face = (e, p) => { if (p) e.dir = p.x < e.x ? -1 : 1; };
const gravity = (w, e) => { e.vy = Math.min(e.vy + (w.level.lowg ? 0.14 : 0.3), 6); };
const rate = (w, n) => Math.round(n * w.diff.rate);

function edgeAhead(w, e) {
  const x = e.x + e.dir * (e.w / 2 + 3);
  return !w.map.solidPx(x, e.y + 4) && w.map.atPx(x, e.y + 4) !== 2;
}
function walk(w, e, speed) {
  e.vx = e.dir * speed; gravity(w, e); w.map.move(e);
  if (e.ground && (e.wall || edgeAhead(w, e))) e.dir *= -1;
  e.anim += Math.abs(speed) * 0.12;
}
/** Eight-way aim, like a soldier would hold a rifle. */
function aim8(e, p, oy) {
  const a = Math.round(Math.atan2(p.cy - (e.y + oy), p.x - e.x) / (Math.PI / 4)) * (Math.PI / 4);
  e.ax = Math.cos(a); e.ay = Math.sin(a);
}

/** Runner that keeps its distance and fires bursts. */
function soldier(w, e, { speed, range, burst, gap, rest }) {
  const p = w.nearest(e.x, e.y); gravity(w, e);
  if (!p) { e.vx = 0; w.map.move(e); return; }
  const d = Math.abs(p.x - e.x);
  e.state ??= 'run';
  if (e.state === 'run') {
    if (e.turned > 0) e.turned--; else face(e, p);
    e.vx = e.dir * speed; e.anim += speed * 0.12;
    if (e.ground && edgeAhead(w, e)) { e.vx = 0; if (d < range * 1.5) { e.state = 'aim'; e.st = 0; } }
    if (d < range && w.onScreen(e, -8)) { e.state = 'aim'; e.st = 0; }
  } else {
    e.vx = 0; face(e, p); e.st++;
    if (e.st < 22) aim8(e, p, -20);
    const n = e.st - rate(w, 30);
    if (n >= 0 && n % gap === 0 && n / gap < burst) { w.shootFoe(e.x + e.ax * 15, e.y - 20 + e.ay * 15, Math.atan2(e.ay, e.ax), 2.6); e.recoil = 5; }
    if (n > burst * gap + rate(w, rest)) { e.state = 'run'; if (d < 60) { e.dir *= -1; e.turned = 40; } }
  }
  w.map.move(e);
  if (e.wall && e.ground && e.state === 'run') { e.vy = -5; e.turned = 0; }
}

export const FOES = {
  bug: { name: 'Bug', w: 18, h: 14, hp: 2, score: 100, upd: (w, e) => walk(w, e, 0.65) },
  trooper: { name: 'Mercenario 404', w: 14, h: 28, hp: 2, score: 200, upd: (w, e) => soldier(w, e, { speed: 1.05, range: 175, burst: 2, gap: 14, rest: 55 }) },
  shield: {
    name: 'Guardia CAPTCHA', w: 16, h: 28, hp: 5, score: 350,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); gravity(w, e); e.st = (e.st || 0) + 1;
      const closed = rate(w, 130), c = e.st % rate(w, 190); e.open = c > closed;
      if (p && c % 50 === 0) face(e, p);
      e.vx = e.open || !e.ground || edgeAhead(w, e) ? 0 : e.dir * 0.55;
      if (e.vx) e.anim += 0.08;
      e.ax = e.dir; e.ay = 0;
      if (e.open && (c === closed + 22 || c === closed + 36)) { w.shootFoe(e.x + e.dir * 15, e.y - 19, e.dir > 0 ? 0 : Math.PI, 3); e.recoil = 5; }
      w.map.move(e);
    },
    // The raised shield stops frontal fire; explosions, fire and blades get through.
    blocks: (e, s) => !e.open && !['rocket', 'slash', 'flame'].includes(s.k) && s.vx * e.dir < 0 && Math.abs(s.vx) > Math.abs(s.vy) * 0.6,
  },
  grenadier: {
    name: 'Ticketero', w: 14, h: 28, hp: 3, score: 300,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); gravity(w, e); e.vx = 0; w.map.move(e); if (!p) return;
      face(e, p); e.st = (e.st || 0) + 1; e.ax = e.dir * 0.7; e.ay = -0.7;
      if (e.st % rate(w, 95) === 60 && w.onScreen(e)) {
        e.recoil = 10; w.sfx('throw');
        w.bullets.push({ x: e.x, y: e.y - 28, vx: clamp(p.x - e.x, -210, 210) / 58, vy: -4.4, g: 0.15, r: 5, k: 'ticket', life: 200, bomb: 26 });
      }
    },
  },
  sniper: {
    name: 'Ventanero', w: 16, h: 24, hp: 2, score: 300, noTouch: true,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); e.st = (e.st ?? 0) + 1;
      const c = e.st % rate(w, 170), n = c - rate(w, 60);
      e.hidden = n < 0; e.sight = 0;
      if (e.hidden || !p) return;
      face(e, p);
      if (n < 45) e.a = Math.atan2(p.cy - (e.y - 14), p.x - e.x);
      if (n > 8 && n < 62) e.sight = n;
      e.ax = Math.cos(e.a); e.ay = Math.sin(e.a);
      if (n === 62 && w.onScreen(e)) { w.shootFoe(e.x + e.ax * 14, e.y - 14 + e.ay * 14, e.a, 5, 'tracer'); e.recoil = 8; }
    },
  },
  turret: {
    name: 'Torreta', w: 22, h: 20, hp: 6, score: 350,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); e.a ??= Math.PI; if (!p) return;
      const want = Math.atan2(p.cy - (e.y - 12), p.x - e.x), d = ((want - e.a + Math.PI * 3) % TAU) - Math.PI;
      e.a += clamp(d, -0.03, 0.03); e.st = (e.st || 0) + 1;
      const c = e.st % rate(w, 110);
      if ((c === 70 || c === 78 || c === 86) && w.onScreen(e)) { w.shootFoe(e.x + Math.cos(e.a) * 17, e.y - 12 + Math.sin(e.a) * 17, e.a, 2.7); e.recoil = 5; }
    },
  },
  drone: {
    name: 'Dron de métricas', w: 22, h: 14, hp: 2, score: 200, fly: true,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); e.t0 ??= rand(100); e.st = (e.st || 0) + 1; e.hy ??= e.y;
      if (p) { e.vx = approach(e.vx, clamp((p.x - e.x) * 0.02, -1.2, 1.2), 0.03); face(e, p); }
      e.x += e.vx; e.y = e.hy + Math.sin((e.st + e.t0) / 24) * 12;
      if (p && Math.abs(p.x - e.x) < 34 && e.st % rate(w, 70) === 0) { w.sfx('drop'); w.bullets.push({ x: e.x, y: e.y + 2, vx: e.vx * 0.5, vy: 0.6, g: 0.09, r: 4, k: 'bomb', life: 200, bomb: 22 }); }
    },
  },
  diver: {
    name: 'Puntero nulo', w: 16, h: 16, hp: 2, score: 250, fly: true,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); e.st = (e.st || 0) + 1; e.hy ??= e.y; e.a ??= Math.PI / 2;
      if (p && !(e.dive >= 18)) e.a = Math.atan2(p.cy - e.y, p.x - e.x);
      if (!e.dive) {
        e.x -= 0.7; e.y = e.hy + Math.sin(e.st / 16) * 5;
        if (p && e.st > 50 && Math.abs(p.x - e.x) < 150) { e.dive = 1; w.sfx('dive'); }
        return;
      }
      if (++e.dive < 18) { e.x += rand(-1, 1); return; }
      e.x += Math.cos(e.a) * 4.3; e.y += Math.sin(e.a) * 4.3;
      if (w.map.solidPx(e.x, e.y)) w.kill(e, null);
    },
  },
  bat: {
    name: 'Fuga de memoria', w: 18, h: 12, hp: 1, score: 150, fly: true,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); e.awake ||= !!p && Math.abs(p.x - e.x) < 130; if (!e.awake || !p) return;
      e.st = (e.st || 0) + 1; if (e.st === 1) w.sfx('bat'); face(e, p);
      e.vx = approach(e.vx, e.dir * 1.7, 0.05); e.vy = approach(e.vy, clamp((p.cy - 6 - e.y) * 0.04, -1.4, 1.4) + Math.sin(e.st / 7) * 0.6, 0.12);
      e.x += e.vx; e.y += e.vy;
    },
  },
  frog: {
    name: 'Fork', w: 20, h: 16, hp: 3, score: 200,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); gravity(w, e);
      if (e.ground) {
        e.vx = w.level.ice ? e.vx * 0.96 : 0; e.hopV = 0; e.st = (e.st || 0) + 1; if (p) face(e, p);
        if (e.st > rate(w, 45)) { e.st = 0; e.hopV = e.dir * rand(1.3, 2.1); e.vy = -rand(4.2, 5.6); e.vx = e.hopV; }
      } else if (e.hopV) e.vx = e.hopV;
      w.map.move(e); if (e.wall) e.hopV = 0;
    },
  },
  mutant: {
    name: 'Mutante regex', w: 24, h: 22, hp: 5, score: 250,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); gravity(w, e); e.anim += 0.08;
      if (e.ground) {
        if (p && w.t % 40 === 0) face(e, p);
        e.vx = e.dir * (e.mini ? 1 : 0.55); e.st = (e.st || 0) + 1;
        if (e.st > rate(w, e.mini ? 60 : 110)) {
          e.st = 0; e.vy = -4.4;
          if (!e.mini && p && w.onScreen(e)) for (const o of [-0.4, 0, 0.4]) w.bullets.push({ x: e.x, y: e.y - 18, vx: e.dir * 1.6 + o, vy: -3 + Math.abs(o), g: 0.12, r: 4, k: 'acid', life: 160 });
        }
      }
      w.map.move(e); if (e.wall) e.dir *= -1;
    },
    die: (w, e) => { if (!e.mini) for (const dir of [-1, 1]) w.addFoe('mutant', e.x + dir * 6, e.y - 4, { mini: true, dir, w: 14, h: 12, hp: 1, vy: -3.5 }); },
  },
  astro: {
    name: 'Auditor espacial', w: 16, h: 28, hp: 3, score: 300, fly: true,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); e.st = (e.st || 0) + 1; e.hy ??= e.y; if (!p) return; face(e, p);
      e.vx = approach(e.vx, clamp((p.x - e.dir * 125 - e.x) * 0.03, -1.3, 1.3), 0.04); e.hy = approach(e.hy, clamp(p.y - 40, w.cam.y + 50, w.map.h), 0.35);
      e.x += e.vx; e.y = e.hy + Math.sin(e.st / 20) * 10; aim8(e, p, -20);
      if (e.st % rate(w, 115) === 0 && w.onScreen(e)) { const a = Math.atan2(p.cy - e.y + 20, p.x - e.x); for (const o of [-0.22, 0, 0.22]) w.shootFoe(e.x + e.ax * 14, e.y - 20 + e.ay * 14, a + o, 2.3); e.recoil = 6; }
    },
  },
  buggy: {
    name: 'Buggy de scraping', w: 46, h: 24, hp: 9, score: 600, dmg: 2, vehicle: true,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); gravity(w, e); e.st = (e.st || 0) + 1;
      e.spd = approach(e.spd ?? 0, e.dir * 2.7, 0.06); e.vx = e.spd; e.anim += e.vx * 0.1; w.map.move(e);
      if (e.ground && w.t % 5 === 0) w.puff(e.x - e.dir * 20, e.y, 1);
      if (e.wall) { e.dir *= -1; e.spd = 0; } else if (e.ground && edgeAhead(w, e)) e.vy = -5.2;
      if (e.dir < 0 && e.x < w.cam.x + 20) e.dir = 1; else if (e.dir > 0 && e.x > w.cam.x + W - 20) e.dir = -1;
      if (p && e.st % rate(w, 80) === 0 && w.onScreen(e)) w.shootFoe(e.x, e.y - 24, Math.atan2(p.cy - e.y + 24, p.x - e.x), 3);
    },
  },
  tank: {
    name: 'Tanque monorepo', w: 58, h: 34, hp: 22, score: 1200, dmg: 2, vehicle: true,
    upd: (w, e) => {
      const p = w.nearest(e.x, e.y); gravity(w, e); e.turned = (e.turned || 0) - 1; e.st = (e.st || 0) + 1;
      if (p && e.turned <= 0) { const d = e.dir; face(e, p); if (d !== e.dir) e.turned = 60; }
      e.vx = p && Math.abs(p.x - e.x) > 120 && !edgeAhead(w, e) ? e.dir * 0.5 : 0; e.anim += e.vx * 0.2; w.map.move(e);
      if (!w.onScreen(e) || !p) return;
      const c = e.st % rate(w, 150);
      if (c === 60) { e.recoil = 12; w.sfx('cannon'); w.shake(3); w.bullets.push({ x: e.x + e.dir * 40, y: e.y - 30, vx: clamp((p.x - e.x) / 62, -3.6, 3.6), vy: -3.6, g: 0.12, r: 6, k: 'shell', life: 200, bomb: 34 }); }
      if (c === 84 || c === 92 || c === 100) w.shootFoe(e.x + e.dir * 30, e.y - 13, e.dir > 0 ? 0 : Math.PI, 3.2);
    },
  },
  roller: {
    name: 'Bola rodante', w: 24, h: 24, hp: 5, score: 150, dmg: 2,
    upd: (w, e) => {
      gravity(w, e); e.spd ??= e.dir * 1.9; e.vx = e.spd; w.map.move(e); e.anim += e.spd * 0.09;
      if (e.wall) w.kill(e, null); else if (e.ground && w.t % 6 === 0) w.puff(e.x, e.y, 1);
    },
  },
};

export function makeFoe(w, type, x, y, o = {}) {
  const d = FOES[type]; if (!d) throw new Error(`Unknown foe ${type}`);
  // Whole numbers: a fraction would silently cost the player one more shot
  const hp = Math.max(1, Math.round(d.hp * w.diff.foe * (1 + w.levelIdx * 0.03)));
  return {
    type, def: d, x, y, w: d.w, h: d.h, hp, max: hp, vx: 0, vy: 0, dir: -1, anim: 0, flash: 0, ax: -1, ay: 0, recoil: 0, ...o,
    get cx() { return this.x; }, get cy() { return this.y - this.h / 2; },
  };
}
export function updateFoe(w, e) {
  if (e.flash) e.flash--;
  if (e.recoil) e.recoil--;
  e.def.upd(w, e); if (e.gone) return;
  if (!e.def.noTouch) for (const p of w.players) if (p.touches(e.x - e.w / 2 + 2, e.y - e.h + 2, e.w - 4, e.h - 3)) p.hurt(w, e.def.dmg || 1, e.x);
  if (e.y > w.map.h + 40 || e.x < w.cam.x - 120 || e.x > w.cam.x + W + 260) e.gone = true;
  else if (!e.def.fly && w.map.atPx(e.x, e.y - 2) === 4) { w.sfx('splash'); e.gone = true; }
}
