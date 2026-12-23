// NEON FANG - playable fighters: movement, melee chains, command moves, teleport, guard
import { clamp, sign, cx, cy } from './constants.js';
import { moveBody } from './world.js';

export const HERO_W = 14;
export const HERO_H = 30;
export const CROUCH_H = 18;

export const HEROES = [
  {
    id: 'volt', name: 'VOLT', title: 'CORREDOR DE NEON', speed: 2.55, jump: 7.1, jumps: 1, hp: 100, pow: 1, atkSpeed: 1.15, reach: 1.1, blink: 100,
    stats: { FUERZA: 3, VELOCIDAD: 5, DEFENSA: 3 }, color: '#25e0ff',
    arm: 'CUCHILLAS', special: { name: 'TORMENTA', cost: 50 }, cmd: { name: 'ARCO VOLTAICO', cost: 25 }, fatality: 'SOBRECARGA',
    passive: { name: 'FURIA', text: '+10% DE DAÑO TRAS EJECUTAR O 5 S SIN RECIBIR DAÑO' },
  },
  {
    id: 'rin', name: 'RIN', title: 'BRUJA DEL PULSO', speed: 2.35, jump: 6.9, jumps: 2, hp: 80, pow: 0.85, atkSpeed: 1, reach: 1, blink: 150,
    stats: { FUERZA: 2, VELOCIDAD: 4, DEFENSA: 2 }, color: '#ff5ad0',
    arm: 'BASTON', special: { name: 'NOVA', cost: 50 }, cmd: { name: 'PORTAL GEMELO', cost: 25 }, fatality: 'COLAPSO',
    passive: { name: 'SIFON', text: 'SUS GOLPES ROBAN EL DOBLE DE ENERGIA' },
  },
  {
    id: 'bruta', name: 'BRUTA', title: 'COLOSO DE HIERRO', speed: 2.1, jump: 6.9, jumps: 1, hp: 125, pow: 1.35, atkSpeed: 0.85, reach: 1.15, blink: 80,
    stats: { FUERZA: 5, VELOCIDAD: 2, DEFENSA: 5 }, color: '#ff8a2a',
    arm: 'PUÑOS', special: { name: 'TERREMOTO', cost: 50 }, cmd: { name: 'GANCHO RINO', cost: 25 }, fatality: 'ROMPETIERRA',
    passive: { name: 'REGENERACION', text: 'RECUPERA VIDA POCO A POCO' },
  },
];

// frames: total, active [on,off); r = reach, y/h = vertical box relative to body centre
export const MOVES = {
  p1: { dur: 15, on: 3, off: 8, dmg: 8, r: 26, y: 2, h: 16, kb: 1.4 },
  p2: { dur: 16, on: 3, off: 8, dmg: 9, r: 28, y: 2, h: 16, kb: 1.6 },
  p3: { dur: 26, on: 6, off: 13, dmg: 16, r: 33, y: 0, h: 24, kb: 4, up: -3.4, heavy: true },
  up: { dur: 25, on: 4, off: 12, dmg: 14, r: 24, y: -20, h: 40, kb: 0.8, up: -6.6, heavy: true },
  low: { dur: 19, on: 4, off: 10, dmg: 10, r: 30, y: 4, h: 14, kb: 2 },
  air: { dur: 21, on: 3, off: 16, dmg: 12, r: 26, y: 4, h: 26, kb: 2.4 },
  rush: { dur: 23, on: 3, off: 13, dmg: 14, r: 32, y: 2, h: 22, kb: 2.2 },
  hv: { dur: 32, on: 10, off: 17, dmg: 24, r: 38, y: -6, h: 34, kb: 5, up: -4, heavy: true },
  slide: { dur: 30, on: 3, off: 19, dmg: 17, r: 30, y: 8, h: 16, kb: 1.5, up: -4.4, heavy: true },
  dive: { dur: 90, on: 4, off: 90, dmg: 20, r: 24, y: 2, h: 32, kb: 2, up: -3, heavy: true },
};

// Melee weapons found on the way. Each has one strength and one cost, and breaks with use.
// katana: fast and makes the rival bleed. lanza: longest, strong at the tip, weak up close. mazo: huge damage and guard break, slow and short
export const WEAPONS = {
  katana: { name: 'KATANA', dmg: 1.15, reach: 1.25, spd: 1.3, kb: 0.9, uses: 44, bleed: 120 },
  lanza: { name: 'LANZA', dmg: 1.45, close: 0.6, tip: 26, reach: 1.8, spd: 1, kb: 1.2, uses: 34, keep: 24 },
  mazo: { name: 'MAZO', dmg: 2.1, reach: 1.05, spd: 0.68, kb: 1.8, uses: 26, smash: 3 },
};
// VOLT: bonus damage while the fury lasts (lost as soon as he is hurt)
export const FURY = 300;
export const furious = (h) => h.def.id === 'volt' && h.clean >= FURY;
const BARE = { name: '', dmg: 1, reach: 1, spd: 1, kb: 1 };
export const armOf = (h) => WEAPONS[h.weapon] ?? BARE;

export function makeHero(def, player, x, y) {
  return {
    isHero: true, bounded: true, def, player, x, y, w: HERO_W, h: HERO_H, vx: 0, vy: 0, face: 1, onGround: false,
    hp: def.hp, maxHp: def.hp, lives: 3, energy: 50, score: 0, st: 'free', t: 0, clock: 0, inv: 90,
    ks: {}, pk: {}, tap: { dir: 0, at: -99 }, downAt: -99, fwdAt: -99, jumps: 0, coyote: 0, jumpBuf: 0, drop: 0, flip: 0,
    move: null, hitSet: new Set(), dash: false,
    weapon: null, uses: 0, runT: 0, airN: 0, speedT: 0, armorT: 0, crit: 0, guardT: 0, combo: 0, comboT: 0, bestCombo: 0, fatalities: 0, blocks: 0, clean: 0,
    safe: { x, y }, out: false, anim: 'idle', trail: [],
  };
}

export const setSt = (h, st) => { h.st = st; h.t = 0; };
export function setHeight(h, H) { if (h.h !== H) { h.y += h.h - H; h.h = H; } }
const canStand = (h, g) => !g.world.boxSolid({ x: h.x, y: h.y - (HERO_H - CROUCH_H), w: h.w, h: 10 });

function startMove(h, name, g) {
  h.move = name; h.hitSet = new Set(); h.queued = false; setSt(h, 'atk');
  g.sfx(MOVES[name].heavy ? 'swing2' : 'swing');
}

export function updateHero(h, input, g) {
  const w = g.world, d = h.def;
  h.clock++; h.t++;
  const p = {};
  for (const n in input) p[n] = !!input[n] && !h.ks[n];
  h.pk = p; h.ks = { ...input };
  const k = h.ks;
  for (const n of ['inv', 'speedT', 'armorT', 'crit', 'drop', 'jumpBuf', 'flip']) if (h[n] > 0) h[n]--;
  if (h.comboT > 0 && --h.comboT === 0) h.combo = 0;
  h.energy = Math.min(100, h.energy + 0.05);
  if (h.st !== 'dead') {
    if (++h.clean === FURY && d.id === 'volt') { g.say('FURIA +10%', h, '#ffe14d'); g.sfx('power'); }
    if (d.id === 'bruta' && h.clock % 45 === 0 && h.hp < h.maxHp) { h.hp++; if (h.clock % 90 === 0) g.fx({ k: 'heal', x: cx(h) + 8, y: h.y, color: '#5aff7a', life: 24 }); }
  }

  const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  const press = p.right ? 1 : p.left ? -1 : 0;
  let dbl = 0;
  if (press) {
    if (h.tap.dir === press && h.clock - h.tap.at < 17) dbl = press;
    h.tap = { dir: press, at: dbl ? -99 : h.clock };
    h.fwdAt = h.clock;
  }
  if (k.down) h.downAt = h.clock;
  if (p.jump) h.jumpBuf = 7;
  const spd = d.speed * (h.speedT > 0 ? 1.4 : 1) * (h.dash ? 1.55 : 1);
  h.coyote = h.onGround ? 6 : Math.max(0, h.coyote - 1);
  if (h.onGround) { h.jumps = d.jumps - 1; h.airN = 0; }
  const slip = w.def.ice && h.onGround;

  switch (h.st) {
    case 'free': freeState(); break;
    case 'atk': attackState(); break;
    case 'block':
      h.guardT++; h.vx *= slip ? 0.97 : 0.7;
      if (dbl) blink(dbl);
      else if (!k.block || !h.onGround) setSt(h, 'free');
      break;
    case 'blink': h.vx = 0; h.vy = 0; if (h.t > 9) { setSt(h, 'free'); h.crit = 34; } break;
    case 'special': specialState(); break;
    case 'cmd': cmdState(); break;
    case 'land': h.vx *= 0.7; if (h.t > 9) setSt(h, 'free'); break;
    case 'hurt': h.vx *= 0.94; if (h.t > 13) setSt(h, 'free'); break;
    case 'knock': if (h.onGround && h.t > 4) { setSt(h, 'down'); g.sfx('land'); g.dust(cx(h), h.y + h.h, 6); } break;
    // invulnerable while on the floor, while getting up, and briefly after
    case 'down': h.vx *= 0.85; h.inv = Math.max(h.inv, 5); if (h.t > 26) setSt(h, 'getup'); break;
    case 'getup': h.vx = 0; h.inv = Math.max(h.inv, 5); if (h.t > 13) { setSt(h, 'free'); h.inv = 60; } break;
    case 'dead': h.vx *= 0.96; if (h.t > 85) g.heroDied(h); break;
  }

  h.trail.unshift({ x: h.x, y: h.y, on: Math.abs(h.vx) > 3 });
  h.trail.length = Math.min(h.trail.length, 9);
  if (h.st !== 'blink') {
    const air = !h.onGround, vy = h.vy;
    moveBody(h, w, { drop: h.drop > 0 });
    if (air && h.onGround && vy > 2.5) { g.dust(cx(h), h.y + h.h, 4); g.sfx('step'); }
  }
  if (h.onGround && !h.ride && h.clock % 10 === 0 && !nearDanger()) h.safe = { x: h.x, y: h.y + h.h };
  h.anim = pickAnim();

  function nearDanger() {
    for (const dx of [-18, 0, 18]) {
      const x = cx(h) + dx;
      if (w.floorBelow(x, h.y + h.h - 4) === null || w.hazardTile({ x: x - 8, y: h.y, w: 16, h: h.h + 14 })) return true;
    }
    return false;
  }

  function jump() {
    setHeight(h, HERO_H);
    h.vy = -d.jump * (w.def.gravity < 1 ? 0.8 : 1);
    h.jumpBuf = 0; h.coyote = 0; h.onGround = false; h.ride = null;
    g.sfx('jump'); g.dust(cx(h), h.y + h.h, 4);
  }

  function freeState() {
    const crouch = h.onGround && k.down && !h.dash;
    if (crouch) setHeight(h, CROUCH_H);
    else if (h.h !== HERO_H && canStand(h, g)) setHeight(h, HERO_H);
    const low = h.h !== HERO_H;
    if (dir) h.face = dir;
    if (dbl && h.onGround && !low) { h.dash = true; g.dust(cx(h), h.y + h.h, 6); g.sfx('dash'); }
    // holding a direction breaks into a run; a double tap runs at once
    h.runT = dir && h.onGround && !low && dir === h.runDir ? h.runT + 1 : h.onGround ? 0 : h.runT; if (dir) h.runDir = dir;
    if (h.runT === 20 && !h.dash) { h.dash = true; g.dust(cx(h), h.y + h.h, 4); }
    if (!dir || (h.dash && sign(h.vx) === -dir && !press)) h.dash = false;
    const target = low ? 0 : dir * spd, a = slip ? 0.09 : h.onGround ? 0.45 : 0.3;
    h.vx += clamp(target - h.vx, -a, a);

    if (h.jumpBuf && low && h.ground === '=') { h.drop = 12; h.jumpBuf = 0; h.onGround = false; }
    else if (h.jumpBuf && h.coyote > 0) jump();
    else if (p.jump && h.jumps > 0 && !h.onGround) { h.jumps--; jump(); h.flip = 22; g.burst(cx(h), h.y + h.h, d.color, 8, 2); }
    if (!k.jump && h.vy < -2.8 && !h.launched) h.vy = -2.8;
    if (h.vy >= 0) h.launched = false;

    if (p.fatality && g.tryFatality(h)) return;
    if (k.block && h.onGround && canStand(h, g)) { setHeight(h, HERO_H); h.guardT = 0; h.dash = false; setSt(h, 'block'); return; }
    if (p.special) { if (h.energy >= d.special.cost) { special(); return; } g.sfx('deny'); }
    if (p.punch) {
      // command move: DOWN, FORWARD + PUNCH
      if (h.clock - h.downAt < 20 && h.clock - h.fwdAt < 14 && h.fwdAt >= h.downAt - 8 && !k.up && h.energy >= d.cmd.cost && canStand(h, g)) { command(); return; }
      if (!h.onGround) startMove(h, k.up ? 'up' : 'air', g);
      else if (low) startMove(h, 'low', g);
      else if (k.up) startMove(h, 'up', g);
      else if (h.dash) { startMove(h, 'rush', g); h.dash = false; }
      else startMove(h, 'p1', g);
      return;
    }
    if (p.heavy) startMove(h, !h.onGround ? 'dive' : h.dash ? 'slide' : 'hv', g);
  }

  function attackState() {
    const m = MOVES[h.move], t = h.t * d.atkSpeed * armOf(h).spd;
    if (h.t === 1 && h.move !== 'dive') lunge();
    if (h.move === 'dive') { h.vx *= 0.96; h.vy = h.t < 7 ? -1.5 : 7; if (h.onGround && h.t > 7) { slam(); return; } }
    else if (h.move === 'rush' || h.move === 'slide') { h.dash = false; h.vx = h.face * (h.move === 'slide' ? 4.6 : 4) * Math.max(0, 1 - h.t / 28); }
    else if (h.onGround) h.vx *= slip ? 0.97 : 0.8;
    if (t >= m.on && t < m.off) meleeBox(m);
    if (p.fatality && t >= m.on && g.tryFatality(h)) return;
    if (p.punch) h.queued = 'punch'; if (p.heavy) h.queued = 'heavy';
    if (t >= m.off + 1 && h.queued && h.onGround && ['p1', 'p2', 'rush'].includes(h.move)) { // ground chain, heavy closes it at any point
      if (dir) h.face = dir;
      startMove(h, h.queued === 'heavy' ? 'hv' : k.up ? 'up' : k.down ? 'low' : h.move === 'p2' ? 'p3' : 'p2', g); return;
    }
    if (h.move === 'air' && h.queued && t >= 11 && !h.onGround) { // air chain: two more swings or a dive
      if (dir) h.face = dir;
      if (h.queued === 'heavy' || h.airN < 2) { h.airN++; startMove(h, h.queued === 'heavy' ? 'dive' : 'air', g); return; }
    }
    if (t >= m.off) { // recovery cancels
      if (h.jumpBuf && h.onGround) { setSt(h, 'free'); jump(); return; }
      if (p.special && h.energy >= d.special.cost) { special(); return; }
      if (k.block && h.onGround && canStand(h, g)) { setHeight(h, HERO_H); h.guardT = 0; setSt(h, 'block'); return; }
    }
    if ((h.move === 'air' && h.onGround) || (h.move !== 'dive' && t >= m.dur) || h.t > 140) setSt(h, 'free');
  }

  function meleeBox(m) {
    const arm = armOf(h), r = m.r * d.reach * arm.reach, mid = h.y + h.h / 2, crit = h.crit > 0;
    const box = { x: h.face > 0 ? cx(h) - 4 : cx(h) - r + 4, y: mid - 12 + m.y, w: r, h: m.h };
    const n = g.strike(h, box, { dmg: m.dmg * d.pow * arm.dmg * (crit ? 2 : 1), kb: m.kb * arm.kb, up: m.up ?? (h.onGround ? 0 : -2.4), heavy: m.heavy, kind: 'melee', crit, bleed: arm.bleed, smash: arm.smash, tip: arm.tip, close: arm.close });
    if (n && crit) h.crit = 0;
    if (n && h.move === 'air') h.vy = Math.min(h.vy, -2.4);
    if (n && h.weapon && --h.uses <= 0) { g.sfx('break'); g.say(arm.name + ' ROTA', h, '#c8d0f0'); g.burst(cx(h) + h.face * 14, mid, '#c8d0f0', 12, 3); h.weapon = null; h.uses = 0; }
  }

  // attacks close the last gap to the rival, so fists always feel in range
  function lunge() {
    let best = null, bd = 74;
    for (const e of g.foes) { const dx = (cx(e) - cx(h)) * h.face; if (!e.dead && !e.ghost && dx > 0 && dx < bd && Math.abs(cy(e) - cy(h)) < 40) { bd = dx; best = e; } }
    if (best && h.onGround) h.vx = h.face * clamp((bd - best.w / 2 - 17 - (armOf(h).keep ?? 0)) * 0.2, 0, 6);
  }

  function slam() {
    g.shake(6); g.sfx('land'); g.dust(cx(h), h.y + h.h, 10); g.fx({ k: 'wave', x: cx(h), y: h.y + h.h, color: d.color, life: 14, r: 44 });
    g.strike(h, { x: cx(h) - 40, y: h.y + 6, w: 80, h: 26 }, { dmg: 12 * d.pow, kb: 2.4, up: -4, heavy: true, kind: 'melee' });
    setSt(h, 'land');
  }

  // BLOCK + forward, forward: vanish and reappear on the other side of the rival
  function blink(dr) {
    if (h.energy < 12) { g.sfx('deny'); return; }
    h.energy -= 12;
    let foe = null, bd = d.blink + 60;
    for (const e of g.foes) {
      const dx = (cx(e) - cx(h)) * dr;
      if (!e.dead && !e.ghost && dx > 0 && dx < bd && Math.abs(cy(e) - cy(h)) < 60) { bd = dx; foe = e; }
    }
    const fx = cx(h), fy = cy(h);
    let tx = foe ? (dr > 0 ? foe.x + foe.w + 5 : foe.x - h.w - 5) : h.x + dr * d.blink;
    if (w.lock) tx = clamp(tx, w.lock.x0, w.lock.x1 - h.w);
    tx = clamp(tx, g.cam.x + 2, g.cam.x + 382 - h.w);
    while (w.boxSolid({ x: tx, y: h.y, w: h.w, h: h.h - 1 }) && Math.abs(tx - h.x) > 4) tx -= dr * 4;
    h.x = tx;
    h.face = foe ? sign(cx(foe) - cx(h)) || dr : dr;
    h.inv = Math.max(h.inv, 20); setSt(h, 'blink');
    g.fx({ k: 'blink', x: fx, y: fy, x2: cx(h), color: d.color, life: 16 });
    g.burst(fx, fy, d.color, 10, 2.5); g.burst(cx(h), cy(h), d.color, 10, 2.5);
    g.sfx('blink');
  }

  function special() {
    h.energy -= d.special.cost; h.dash = false; h.hitSet = new Set(); setHeight(h, HERO_H);
    h.sdir = h.face; h.slam = false; setSt(h, 'special'); h.inv = Math.max(h.inv, 40);
    g.sfx('special'); g.stop(6); g.flash(d.color, 6); g.say(d.special.name, h, d.color);
  }

  function specialState() {
    if (d.id === 'volt') { // three crossing lightning dashes
      const leg = Math.floor(h.t / 12);
      if (h.t % 12 === 1) { h.hitSet = new Set(); g.sfx('dash'); g.shake(3); }
      h.face = leg % 2 ? -h.sdir : h.sdir; h.vy = 0; h.vx = h.face * (h.t % 12 < 9 ? 7 : 1);
      g.strike(h, { x: h.x - 12, y: h.y - 4, w: 38, h: 38 }, { dmg: 20, kb: 1, up: -2, heavy: leg >= 2, kind: 'special' });
      h.inv = Math.max(h.inv, 12);
      if (h.t >= 35) { h.vx = 0; setSt(h, 'free'); }
    } else if (d.id === 'rin') { // radial burst that erases bullets
      h.vx = 0; h.vy = h.t < 12 ? -1.2 : -0.35;
      if (h.t === 14) {
        g.shake(8); g.fx({ k: 'nova', x: cx(h), y: cy(h), color: d.color, life: 26, r: 110 }); g.sfx('boom');
        g.strike(h, { x: cx(h) - 105, y: cy(h) - 85, w: 210, h: 170 }, { dmg: 50, kb: 4, up: -4, heavy: true, kind: 'special' });
        for (const s of g.shots) if (!s.friendly && Math.hypot(s.x - cx(h), s.y - cy(h)) < 170) { s.life = 0; g.burst(s.x, s.y, d.color, 4, 2); }
      }
      if (h.t > 34) setSt(h, 'free');
    } else { // leap and slam: quake runs along the ground both ways
      h.vx = 0; h.inv = Math.max(h.inv, 8);
      if (h.t === 1) h.vy = -4.5;
      if (h.t > 12 && !h.slam) h.vy = 7;
      if (h.t > 14 && h.onGround && !h.slam) {
        h.slam = true; g.shake(14); g.sfx('boom'); g.dust(cx(h), h.y + h.h, 20);
        g.strike(h, { x: cx(h) - 50, y: h.y - 20, w: 100, h: 60 }, { dmg: 42, kb: 4, up: -6, heavy: true, kind: 'special' });
        for (const s of [-1, 1]) g.shot({ x: cx(h) + s * 12, y: h.y + h.h - 9, vx: s * 4, vy: 0, kind: 'quake', dmg: 26, r: 9, life: 46, friendly: true, owner: h, pierce: true });
      }
      if (h.slam && h.t > 44) setSt(h, 'free');
      if (h.t > 120) setSt(h, 'free');
    }
  }

  function command() {
    h.energy -= d.cmd.cost; h.dash = false; setHeight(h, HERO_H); h.hitSet = new Set(); h.downAt = -99; setSt(h, 'cmd');
    g.say(d.cmd.name, h, d.color); g.sfx('special');
  }

  function cmdState() {
    if (d.id === 'volt') {
      h.vx *= 0.8;
      if (h.t === 7) { g.shot({ x: cx(h) + h.face * 18, y: h.y + 13, vx: h.face * 5.2, vy: 0, kind: 'arc', dmg: 26, r: 13, life: 60, friendly: true, owner: h, pierce: true }); g.sfx('laser'); }
      if (h.t > 22) setSt(h, 'free');
    } else if (d.id === 'rin') {
      h.vx *= 0.8;
      if (h.t === 6) {
        // her staff strikes out of a second portal, next to the rival
        const foe = g.nearestFoe(h, 230), px = foe ? cx(foe) : cx(h) + h.face * 90, py = foe ? cy(foe) : h.y + 14;
        g.fx({ k: 'portal', x: cx(h) + h.face * 18, y: h.y + 13, color: d.color, life: 46, side: true }); g.fx({ k: 'portal', x: px + h.face * 26, y: py, color: d.color, life: 46, side: true });
        for (let i = 0; i < 3; i++) g.later(7 + i * 8, () => { h.hitSet = new Set(); g.fx({ k: 'slash', x: px, y: py - 6 + i * 6, a: 0.4 - i * 0.4, color: d.color, life: 12 }); g.strike(h, { x: px - 28, y: py - 24, w: 56, h: 48 }, { dmg: 15, kb: 1, up: i === 2 ? -5 : -1, heavy: i === 2, kind: 'special' }); g.sfx('swing2'); });
      }
      if (h.t > 24) setSt(h, 'free');
    } else { // armoured rush into rising uppercut
      h.inv = Math.max(h.inv, 2);
      if (h.t < 14) h.vx = h.face * 4.6; else h.vx *= 0.85;
      if (h.t === 14) { h.vy = -5; h.launched = true; }
      g.strike(h, { x: h.face > 0 ? h.x : h.x - 18, y: h.y - 12, w: 32, h: 42 }, { dmg: 36, kb: 2, up: -7, heavy: true, kind: 'melee' });
      if (h.t > 18 && h.onGround) setSt(h, 'free');
    }
  }

  function pickAnim() {
    if (h.st === 'atk') return h.move;
    if (h.st !== 'free') return h.st;
    if (!h.onGround) return h.flip > 0 ? 'flip' : h.vy < 0.4 ? 'jump' : 'fall';
    if (h.h !== HERO_H) return 'crouch';
    if (dir) return h.dash ? 'sprint' : 'run';
    return 'idle';
  }
}

// o: heavy (knockdown), src (melee attacker), shot (projectile), raw (ignores guard)
export function hurtHero(h, dmg, dir, g, o = {}) {
  if (h.inv > 0 || h.st === 'dead' || h.out || g.cine || g.phase !== 'play') return false;
  dir = dir || 1;
  if (h.st === 'block' && !o.raw && (h.face === -dir || Math.abs(o.shot?.vx ?? 9) < 0.8)) {
    h.blocks++;
    if (h.guardT < 10) { // perfect guard: parry
      h.energy = Math.min(100, h.energy + 15); h.inv = 14; h.score += 50;
      g.sfx('parry'); g.stop(5); g.fx({ k: 'spark', x: cx(h) + h.face * 10, y: h.y + 12, color: '#ffffff', life: 12, big: true });
      g.say('PARRY', h, '#ffffff');
      if (o.src && !o.src.isBoss) { o.src.stun = 55; o.src.vx = -dir * 2; }
      if (o.shot) { Object.assign(o.shot, { friendly: true, owner: h, vx: -dir * Math.max(4, Math.abs(o.shot.vx) * 1.6), vy: o.shot.vy * -0.4, dmg: 16, grav: 0, homing: 0, life: 80 }); return 'reflect'; }
      return 'block';
    }
    h.vx = dir * 2; h.energy = Math.max(0, h.energy - dmg * 0.35);
    h.hp = Math.max(1, h.hp - Math.floor(dmg * 0.1)); h.inv = 8;
    g.sfx('block'); g.fx({ k: 'spark', x: cx(h) + h.face * 9, y: h.y + 12, color: h.def.color, life: 8 });
    return 'block';
  }
  dmg = Math.max(1, Math.round(dmg * g.dmgMul * (h.armorT > 0 ? 0.4 : 1) * (h.def.id === 'bruta' ? 0.9 : 1)));
  h.hp -= dmg; h.clean = 0; h.combo = 0; h.dash = false; h.queued = false;
  if (h.h !== HERO_H) setHeight(h, HERO_H);
  g.sfx('hurt'); g.shake(o.heavy ? 7 : 4); g.stop(4); g.burst(cx(h), cy(h), '#ff3355', 9, 2.6); g.popup(cx(h), h.y, '-' + dmg, '#ff5566');
  h.face = -dir;
  if (h.hp <= 0) {
    h.hp = 0; setSt(h, 'dead'); h.vx = dir * 2.4; h.vy = -4.6; g.sfx('death'); g.stop(14); g.flash('#ff2244', 8);
  } else if (o.heavy || dmg >= 20) {
    setSt(h, 'knock'); h.vx = dir * 2.8; h.vy = -4; h.inv = 70; h.onGround = false; h.ride = null;
  } else { setSt(h, 'hurt'); h.vx = dir * 2; h.vy = -1.6; h.inv = 48; }
  return true;
}
