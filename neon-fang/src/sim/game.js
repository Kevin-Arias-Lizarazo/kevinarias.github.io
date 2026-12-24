// NEON FANG - match orchestration: levels, combat resolution, camera, lives, fatalities
import { VIEW_W, VIEW_H, LEVEL_H, clamp, sign, overlap, cx, cy, makeRng } from './constants.js';
import { World, hazardState } from './world.js';
import { LEVELS } from './levels.js';
import { HEROES, WEAPONS, FURY, furious, makeHero, updateHero, hurtHero, HERO_H } from './hero.js';
import { ENEMIES, makeEnemy, updateEnemy, shieldUp } from './enemies.js';
import { IMPACT, CINE } from './fatality.js';
import { Tutorial } from './tutorial.js';
import { makeBoss, updateBoss, bossPhase, bossHurt } from './bosses.js';

export const DIFFICULTY = { facil: { dmg: 0.6, pace: 0.8 }, normal: { dmg: 1, pace: 1 }, dificil: { dmg: 1.5, pace: 1.4 } };

export class Game {
  // heroes: ids; level: start index; on(type,data): presentation events
  constructor({ heroes = ['volt'], level = 0, difficulty = 'normal', seed = 1, on = () => {}, lives = 3, tutorial = false } = {}) {
    this.on = on; this.guided = tutorial; this.rng = makeRng(seed);
    this.dmgMul = DIFFICULTY[difficulty].dmg; this.bossPace = DIFFICULTY[difficulty].pace;
    this.heroes = heroes.map((id, i) => makeHero(HEROES.find((h) => h.id === id), i + 1, 40 + i * 22, 100));
    for (const h of this.heroes) h.lives = lives;
    this.load(level);
  }

  load(i) {
    this.levelIndex = i; this.level = LEVELS[i];
    this.world = new World(this.level); this.arena = this.level.arena;
    this.foes = []; this.shots = []; this.items = []; this.props = []; this.fxs = []; this.parts = []; this.pops = []; this.spikes = []; this.timers = [];
    this.bosses = []; this.queue = []; this.hordes = []; this.cine = null; this.hitstop = 0; this.shakeT = 0; this.flashT = 0; this.bannerT = 0; this.goT = 0;
    this.time = 0; this.levelFat = 0; this.phase = 'intro'; this.phaseT = 0; this.checkpoint = { ...this.level.spawn };
    this.pending = [];
    const hp = 1 + Math.min(i, 9) * 0.07 + Math.max(0, i - 9) * 0.03;
    for (const e of this.level.ents) {
      if (e.k === 'item') this.items.push({ kind: e.kind, x: e.x, y: e.y, vy: 0, t: 0, static: true });
      else if (e.k === 'crate' || e.k === 'barrel') this.props.push({ k: e.k, x: e.x - 8, y: e.y - 16, w: 16, h: 16, hp: e.k === 'crate' ? 12 : 8, drop: e.drop });
      else if (e.k === 'check') this.props.push({ k: 'check', x: e.x - 6, y: e.y - 34, w: 16, h: 34, on: false });
      else if (e.k === 'tank') this.props.push({ k: 'tank', x: e.x - 13, y: e.y - 46, w: 26, h: 46 });
      else if (e.k === 'horde') this.hordes.push({ x: e.x, waves: e.waves.map((w) => [...w]), on: false });
      else if (e.k === 'window') this.props.push({ k: 'window', x: e.x - 13, y: e.y - 14, w: 26, h: 30, t: 0 });
      else this.pending.push(e);
    }
    this.enemyScale = hp;
    for (const h of this.heroes) {
      if (h.lives <= 0) continue;
      Object.assign(h, { out: false, x: 40 + (h.player - 1) * 22, y: this.level.spawn.y - HERO_H, h: HERO_H, vx: 0, vy: 0, face: 1, st: 'free', t: 0, inv: 90, hp: h.maxHp, ride: null, onGround: true, trail: [], dash: false, combo: 0, slam: false });
      h.safe = { x: h.x, y: this.level.spawn.y };
    }
    this.cam = { x: 0, y: LEVEL_H - VIEW_H };
    this.tut = this.guided && i === 0 ? new Tutorial(this) : null;
    this.on('level', i);
  }

  // ------------------------------------------------------------ presentation hooks
  sfx(n) { this.on('sfx', n); }
  fx(o) { this.fxs.push({ t: 0, ...o }); }
  shake(n) { this.shakeT = Math.max(this.shakeT, n); }
  stop(n) { this.hitstop = Math.max(this.hitstop, n); }
  flash(color, n) { this.flashC = color; this.flashT = n; }
  banner(a, b) { this.bannerA = a; this.bannerB = b; this.bannerT = 130; }
  popup(x, y, s, color, big = false) { this.pops.push({ x, y, s, color, big, t: 0 }); }
  say(s, h, color) { this.popup(cx(h), h.y - 10, s, color, true); }
  later(t, fn) { this.timers.push({ t, fn }); }
  rand(a, b) { return a + this.rng() * (b - a); }
  burst(x, y, color, n, v) { for (let i = 0; i < n; i++) { const a = this.rand(0, 6.283), s = this.rand(0.3, 1) * v; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.5, g: 0.06, color, life: 14 + this.rand(0, 18), s: this.rng() < 0.3 ? 2 : 1 }); } }
  dust(x, y, n) { for (let i = 0; i < n; i++) this.parts.push({ x: x + this.rand(-6, 6), y: y - 1, vx: this.rand(-1.4, 1.4), vy: this.rand(-1.1, 0), g: -0.01, color: 'dust', life: 10 + this.rand(0, 14), s: 2 }); }

  // ------------------------------------------------------------ queries
  // the rival in charge: anyone still standing first, then a dizzy one
  get boss() { return this.bosses.find((b) => !b.dead && !b.dizzy) ?? this.bosses.find((b) => !b.dead) ?? this.bosses[0] ?? null; }
  moreBosses(b) { return this.queue.length > 0 || this.bosses.some((o) => o !== b && !o.dead); }
  living() { return this.heroes.filter((h) => !h.out); }
  nearestHero(e) {
    let best = null, bd = 1e9;
    for (const h of this.heroes) { if (h.out || h.st === 'dead') continue; const d = Math.abs(cx(h) - cx(e)); if (d < bd) { bd = d; best = h; } }
    return best;
  }
  nearestFoe(h, range) {
    let best = null, bd = range;
    for (const e of this.foes) { if (e.dead || e.ghost) continue; const d = Math.hypot(cx(e) - cx(h), cy(e) - cy(h)); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  addFoe(kind, x, y, o) { const e = makeEnemy(kind, x, y, this.enemyScale, o); this.foes.push(e); return e; }
  score() { return this.heroes.reduce((a, h) => a + h.score, 0); }

  // ------------------------------------------------------------ combat
  shot(o) { this.shots.push({ grav: 0, homing: 0, t: 0, friendly: false, hit: new Set(), ...o }); }
  ring(b, n, sp, a0, kind, dmg) { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.2832; this.shot({ x: cx(b), y: cy(b), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, kind, dmg, r: 4, life: 200 }); } this.sfx('eshoot'); }
  quake(b, dmg) { this.shake(12); this.sfx('boom'); this.dust(cx(b), b.y + b.h, 18); for (const s of [-1, 1]) this.shot({ x: cx(b) + s * b.w / 2, y: this.arena.floor - 9, vx: s * 3.1, vy: 0, kind: 'equake', dmg, r: 9, life: 80 }); }
  spike(x, y, kind, warn) { this.spikes.push({ x: clamp(x, this.arena.x0 + 10, this.arena.x1 - 10), y, kind, t: 0, warn }); }
  enemyMelee(e, box, dmg, heavy = false) {
    for (const h of this.living()) if (overlap(box, h)) hurtHero(h, dmg, sign(cx(h) - cx(e)) || e.face, this, { heavy, src: e });
  }

  // hero attack volume against foes and props; returns number of new hits
  strike(h, box, o) {
    let n = 0;
    for (const e of this.foes) if (!e.dead && !e.ghost && !h.hitSet.has(e) && (overlap(box, e) || this.segHit(e, box))) { h.hitSet.add(e); const gap = Math.abs(cx(e) - cx(h)) - e.w / 2, near = o.tip && gap < o.tip; if (this.hitFoe(e, { ...o, dmg: near ? (o.dmg * o.close) / 1.45 : o.dmg, note: o.tip ? (near ? '#8a94a8' : '#ffb03a') : null, dir: sign(cx(e) - cx(h)) || h.face }, h)) n++; }
    for (const p of this.props) if (p.hp > 0 && !h.hitSet.has(p) && overlap(box, p)) { h.hitSet.add(p); this.hitProp(p, o.dmg, h); }
    for (const s of this.shots) if (!s.friendly && s.hp && overlap(box, { x: s.x - 5, y: s.y - 5, w: 10, h: 10 })) { s.life = 0; this.explode(s.x, s.y, 0, 0, true); }
    return n;
  }
  segHit(e, box) {
    if (!e.isBoss) return false;
    if (e.lash?.len > 20) return overlap(box, { x: e.face > 0 ? cx(e) : cx(e) - e.lash.len, y: e.y + 8, w: e.lash.len, h: 14 });
    return false;
  }

  hitFoe(e, o, h) {
    if (e.dead || e.ghost || e.intro > 0 || e.morph > 0 || this.cine) return false;
    if (e.isBoss && e.dizzy > 0) { // last chance to fill the bar for the execution
      if (h && o.kind === 'melee') { h.energy = Math.min(100, h.energy + (h.def.id === 'rin' ? 20 : 10)); this.sfx('hit'); }
      this.fx({ k: 'spark', x: cx(e), y: cy(e), color: '#ffffff', life: 8 }); return false; }
    const x = clamp(cx(h ?? e) + (o.dir ?? 1) * 18, e.x, e.x + e.w), y = clamp(o.y ?? cy(h ?? e) - 2, e.y + 4, e.y + e.h - 4);
    if (e.ward > 0) { // energy shield: heavy hits and specials crack it twice as fast
      e.ward -= o.dmg * (o.heavy || o.kind === 'special' ? 2 : 1) * (o.smash ? 1.5 : 1); this.fx({ k: 'spark', x, y, color: '#7fe8ff', life: 9, big: o.heavy }); this.sfx('block'); if (o.kind === 'melee') this.stop(2);
      if (h) h.energy = Math.min(100, h.energy + 3);
      if (e.ward <= 0) { e.ward = 0; e.wardT = 0; this.sfx('break'); this.shake(8); this.burst(cx(e), cy(e), '#7fe8ff', 26, 4); this.popup(cx(e), e.y - 8, 'ESCUDO ROTO', '#7fe8ff', true); if (e.isBoss) e.next(); e.stun = 60; }
      return true;
    }
    if (!e.isBoss && shieldUp(e) && (o.dir ?? 1) === -e.face && o.kind !== 'special') {
      e.guard -= (o.heavy ? 30 : 6) * (o.smash ?? 1); e.vx = (o.dir ?? 1) * 1.2;
      this.fx({ k: 'spark', x, y, color: '#7fe8ff', life: 8 });
      if (e.guard <= 0) { this.sfx('break'); this.burst(cx(e), cy(e), '#7fe8ff', 14, 3); e.stun = 60; this.popup(cx(e), e.y, 'GUARDIA ROTA', '#7fe8ff'); } else this.sfx('block');
      return true;
    }
    let dmg = Math.max(1, Math.round(o.dmg * (e.dizzy > 0 ? 1.5 : 1) * (h && furious(h) ? 1.1 : 1)));
    // boss guard: attack from behind, break it with heavy hits, or use a special
    if (e.isBoss && e.s === 'guard' && (o.dir ?? 1) === -e.face && o.kind !== 'special') {
      e.blocked = (e.blocked ?? 0) + (o.heavy ? 3 : 1) * (o.smash ?? 1); e.vx = (o.dir ?? 1) * 1.6; e.hp = Math.max(1, e.hp - Math.ceil(dmg * 0.12)); this.fx({ k: 'spark', x, y, color: '#ffffff', life: 8 });
      if (e.blocked > 4) { this.sfx('break'); this.popup(cx(e), e.y, 'GUARDIA ROTA', '#ffe14d', true); e.next(); e.stun = 60; e.blocked = 0; } else this.sfx('block');
      return true;
    }
    e.hp -= dmg; e.flash = 5; if (o.bleed) e.bleed = o.bleed;
    this.fx({ k: 'hit', x, y, color: h?.def.color ?? '#ffffff', life: o.heavy ? 14 : 9, big: o.heavy });
    this.burst(x, y, '#ffe9a0', o.heavy ? 9 : 4, o.heavy ? 3.4 : 2.2);
    this.popup(cx(e) + this.rand(-5, 5), e.y - 2, (o.crit ? 'CRITICO ' : '') + dmg, o.crit ? '#ffe14d' : o.note ?? '#ffffff');
    this.sfx(o.kind === 'melee' ? (o.heavy ? 'hit2' : 'hit') : 'ehit');
    if (o.kind !== 'shot') { this.stop(o.heavy ? 6 : 3); if (o.heavy) this.shake(4); }
    if (h) { h.combo++; h.comboT = 100; h.bestCombo = Math.max(h.bestCombo, h.combo); h.energy = Math.min(100, h.energy + (o.kind === 'special' ? 0 : o.kind === 'melee' ? 8 : 3) * (h.def.id === 'rin' ? 2 : 1)); h.score += 10 * Math.min(10, h.combo); }

    if (e.isBoss) {
      if (e.hp <= 0 && (e.def.phases ?? 1) === e.phase) { this.finishBoss(e); return true; }
      if (e.hp <= 0) e.hp = 1;
      bossHurt(e, o, dmg, this); bossPhase(e, this); return true;
    }
    if (!e.def.fixed) {
      const k = e.def.heavy ? 0.25 : 1;
      if (!e.def.heavy || (o.heavy && e.def.human)) { e.stun = Math.max(e.stun, o.heavy ? 26 : o.kind === 'melee' ? 17 : 6); }
      e.vx = (o.dir ?? 1) * (o.kb ?? 0.8) * k;
      if (o.up && !e.def.heavy) { e.vy = o.up; e.onGround = false; }
    }
    // a finisher leaves humanoids dizzy instead of dead: fatality window
    if (e.def.human && e.dizzy <= 0 && !e.wasDizzy && o.heavy && o.kind === 'melee' && e.hp <= e.maxHp * 0.4) {
      e.hp = Math.max(1, e.hp); e.dizzy = 130; e.wasDizzy = true; e.stun = 0; e.vx *= 0.4; e.vy = Math.max(e.vy, -2); this.sfx('dizzy');
      return true;
    }
    if (e.hp <= 0) this.killFoe(e, h);
    return true;
  }

  finishBoss(b) {
    if (this.moreBosses(b)) { // one down, the fight goes on
      b.hp = 1; b.next(); b.stun = 0; b.vx = 0; b.dizzy = 220; this.stop(12); this.flash('#ffffff', 6); this.shake(10); this.sfx('dizzy'); return;
    }
    b.hp = 1; b.dizzy = 300; b.next(); b.stun = 0; b.vx = 0;
    for (const s of this.shots) if (!s.friendly) s.life = 0;
    for (const e of this.foes) if (e !== b && !e.dead) this.killFoe(e);
    this.spikes = []; this.stop(24); this.flash('#ffffff', 10); this.shake(16); this.sfx('phase'); this.banner('¡REMATALO!', this.living().some((h) => h.energy >= 100) ? 'PULSA FATALITY CERCA DEL JEFE' : 'GOLPEALO PARA LLENAR LA BARRA Y EJECUTALO');
    this.on('music', 'finish');
  }

  killFoe(e, h = this.nearestHero(e)) {
    if (e.dead) return;
    e.dead = true;
    if (h) h.score += e.def.score * (h.combo > 9 ? 2 : 1);
    this.popup(cx(e), e.y - 8, '+' + e.def.score, '#ffe14d');
    if (e.isBoss && this.moreBosses(e)) this.bossDown(e);
    else if (e.isBoss) {
      for (let i = 0; i < 14; i++) this.later(i * 7, () => { this.explode(cx(e) + this.rand(-34, 34), cy(e) + this.rand(-28, 28), 0, 0, true); this.shake(8); });
      this.flash('#ffffff', 20); this.stop(20); this.world.lock = null;
      this.phase = 'clear'; this.phaseT = 0; this.tally();
      this.on('music', 'clear');
    } else {
      this.explode(cx(e), cy(e), 0, 0, true);
      if (e.def.human && !e.fatal) this.fx({ k: 'corpse', x: cx(e), y: e.y + e.h, vx: (h ? sign(cx(e) - cx(h)) : 1) * 2.2, vy: -3.6, foe: e, life: 40 });
      if (this.level.spores && e.def.human && !e.fatal && this.foes.filter((f) => f.kind === 'hopper' && !f.dead).length < 4) this.addFoe('hopper', cx(e), e.y + e.h, { vy: -4, ward: 0, hp: 12 });
      if (this.rng() < 0.09) this.items.push({ kind: this.rng() < 0.5 ? 'energy' : 'heart', x: cx(e), y: e.y, vy: -3, t: 0 });
    }
  }

  // dizzy rivals, or anyone nearly beaten: under 20 health, or under 8% for a boss in its last phase
  executable(e) {
    if (e.dead || e.ghost || e.intro > 0 || e.morph > 0 || e.ward > 0) return false;
    if (e.dizzy > 0) return true;
    return e.isBoss ? e.phase === (e.def.phases ?? 1) && e.hp <= e.maxHp * 0.08 : e.hp < 20 && e.hp < e.maxHp;
  }
  tryFatality(h) {
    let best = null, bd = 64;
    for (const e of this.foes) { const d = Math.max(0, Math.abs(cx(e) - cx(h)) - e.w / 2); if (this.executable(e) && d < bd && (Math.abs(cy(e) - cy(h)) < 60 || e.isBoss)) { bd = d; best = e; } }
    if (!best) return false;
    if (h.energy < 100) { this.sfx('deny'); if (h.pk.fatality) this.say('BARRA INCOMPLETA', h, '#8a94a8'); return false; }
    h.energy = 0; // an execution costs the whole bar
    const e = best;
    h.face = sign(cx(e) - cx(h)) || h.face; h.st = 'fatal'; h.t = 0; h.vx = 0; h.vy = 0; h.anim = 'fatal';
    this.cine = { h, e, t: 0, near: e.w / 2 + 22, foot: e.y + e.h };
    e.lash = null; e.hands = null; for (const s of this.shots) if (!s.friendly) s.life = 0;
    this.sfx('fatality'); this.on('fatality', { hero: h.def.id });
    return true;
  }

  stepCine() {
    const c = this.cine; c.t++; c.h.clock++; if (c.e.flash > 0) c.e.flash--;
    const { h, e, t } = c, id = h.def.id, col = h.def.color, X = cx(e), Y = cy(e);
    if (t < 20) { const tx = X - h.face * c.near - h.w / 2; if (!this.world.boxSolid({ x: tx, y: h.y, w: h.w, h: h.h - 1 })) h.x += (tx - h.x) * 0.25; }
    if (id === 'volt' && t >= 24 && t < 90 && (t - 24) % 11 === 5) { this.sfx('hit'); this.sfx('dash'); this.shake(4); e.flash = 4; this.fx({ k: 'slash', x: X, y: Y, a: this.rand(-0.9, 0.9), color: col, life: 14 }); this.burst(X, Y, col, 8, 3); }
    if (id === 'rin') { if (t === 16) this.sfx('beam'); if (t > 20 && t < 104 && t % 4 === 0) { const a = this.rand(0, 6.28); this.parts.push({ x: X + Math.cos(a) * 46, y: c.foot - 60 + Math.sin(a) * 40, vx: -Math.cos(a) * 2.6, vy: -Math.sin(a) * 2.3, g: 0, color: t % 8 ? col : '#ffffff', life: 17, s: 2 }); } if (t === 60 || t === 82) this.sfx('blink'); }
    if (id === 'bruta') { if (t === 20) { this.sfx('hit2'); this.stop(0); this.shake(10); e.flash = 6; this.fx({ k: 'hit', x: X, y: Y, color: col, life: 16, big: true }); this.dust(X, c.foot, 10); } if (t === 48) { this.sfx('hit'); this.shake(4); } if (t === 82) this.sfx('dash'); }
    if (t === IMPACT[id]) {
      this.flash('#ffffff', 14); this.shake(24); this.sfx('boom'); this.sfx('fatal2');
      const y = id === 'rin' ? c.foot - 60 : id === 'bruta' ? c.foot : Y;
      this.fx({ k: 'nova', x: X, y, color: col, life: 40, r: id === 'volt' ? 120 : 180 }); this.burst(X, y, col, 60, 6); this.burst(X, y, id === 'bruta' ? '#c8a070' : '#ff3355', 40, 5); if (id === 'bruta') this.dust(X, y, 30);
      if (id === 'volt') for (const a of [0.6, -0.6, 0]) this.fx({ k: 'slash', x: X, y: Y, a, color: col, life: 22 });
    }
    this.updateFx();
    if (t >= CINE) {
      this.cine = null; h.st = 'free'; h.t = 0; h.inv = 50; h.fatalities++; this.levelFat++; h.score += e.isBoss ? 5000 : 1000; h.hp = Math.min(h.maxHp, h.hp + 8); h.clean = Math.max(h.clean, FURY);
      e.fatal = true; this.popup(cx(h), h.y - 14, e.isBoss ? '+5000' : '+1000', '#ffe14d', true); if (h.def.id === 'volt') this.say('FURIA +10%', h, '#ffe14d'); this.killFoe(e, h); this.foes = this.foes.filter((f) => f !== e);
    }
  }

  hitProp(p, dmg, h) {
    p.hp -= dmg; p.flash = 4; this.sfx('ehit');
    if (p.hp > 0) return;
    p.gone = true;
    if (p.k === 'barrel') this.explode(p.x + 8, p.y + 8, 52, 40, false, h);
    else { this.sfx('break'); this.burst(p.x + 8, p.y + 8, '#c98a4a', 14, 2.6); if (h) h.score += 50; if (p.drop) this.items.push({ kind: p.drop, x: p.x + 8, y: p.y + 14, vy: -3, t: 0 }); }
  }

  explode(x, y, radius, dmg, soft = false, owner = null, hostile = false) {
    this.fx({ k: 'boom', x, y, life: 24, r: Math.max(14, radius * 0.8) }); this.burst(x, y, '#ffb040', soft ? 9 : 18, soft ? 2.4 : 3.6); this.sfx('boom');
    if (!radius) return;
    this.shake(6);
    const box = { x: x - radius, y: y - radius, w: radius * 2, h: radius * 2 };
    if (!hostile) {
      for (const e of this.foes) if (!e.dead && overlap(box, e)) this.hitFoe(e, { dmg, kb: 3, up: -3, kind: 'blast', dir: sign(cx(e) - x) || 1, y }, owner);
      for (const p of this.props) if (p.hp > 0 && !p.gone && overlap(box, p)) this.later(5, () => { if (!p.gone) this.hitProp(p, 99, owner); });
    }
    if (hostile || !owner) for (const h of this.living()) if (overlap(box, h)) hurtHero(h, Math.min(dmg, 16), sign(cx(h) - x), this, { heavy: true, raw: true });
  }

  // ------------------------------------------------------------ main step
  update(inputs) {
    if (this.over || this.won) return;
    if (this.shakeT > 0) this.shakeT--;
    if (this.flashT > 0) this.flashT--;
    if (this.bannerT > 0) this.bannerT--;
    if (this.cine) { this.stepCine(); if (this.cine && !this.cine.e.isBoss && this.cine.t % 3 === 0) this.stepCine(); return; } // regular foes play faster
    if (this.hitstop > 0) { this.hitstop--; // keep presses made during the freeze
      this.heroes.forEach((h, i) => { const inp = inputs[i] ?? {}; if (inp.punch && !h.ks.punch && h.st === 'atk') h.queued = true; }); return; }
    this.time++; this.phaseT++;
    if (this.phase === 'intro' && this.phaseT > 110) this.phase = 'play';
    this.world.update();
    for (const t of [...this.timers]) if (--t.t <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.fn(); }

    this.heroes.forEach((h, i) => {
      if (h.out) return;
      updateHero(h, this.phase === 'play' ? inputs[i] ?? {} : {}, this);
      this.heroWorld(h);
    });
    this.updateCam();
    this.spawnNear();
    for (const e of this.foes) if (e.bleed > 0 && !e.dead && !e.dizzy && --e.bleed % 20 === 0) { // katana cuts keep hurting but never kill
      e.hp = Math.max(1, e.hp - 2); this.burst(cx(e), cy(e), '#ff2a4a', 4, 1.4); this.popup(cx(e) + 8, e.y + 4, '2', '#ff5a6a'); if (e.isBoss) bossPhase(e, this);
    }
    for (const e of this.foes) if (!e.dead && this.phase !== 'intro') { e.isBoss ? updateBoss(e, this) : updateEnemy(e, this); if (e.y > LEVEL_H + 40) e.dead = true; }
    this.pushBodies();
    this.foes = this.foes.filter((e) => !e.dead || this.cine?.e === e);
    if (this.tut && this.phase === 'play') this.tut.update();
    this.updateShots(); this.updateSpikes(); this.updateItems(); this.updateFx();
    this.props = this.props.filter((p) => !p.gone);

    if (this.phase === 'play') { this.updateHordes(); this.updateStage(); }
    if (!this.bosses.length && this.phase === 'play' && this.living().some((h) => cx(h) > this.arena.x0 + 60)) this.startBoss();
    if (this.phase === 'clear' && this.phaseT > 330) {
      if (this.levelIndex >= LEVELS.length - 1) { this.won = true; this.on('victory'); } else this.load(this.levelIndex + 1);
    }
  }

  // fighters do not stand inside each other
  pushBodies() {
    const [p, q] = this.bosses.filter((b) => !b.dead && b.onGround && !b.ghost); // partners keep their distance too
    if (p && q && Math.abs(cx(p) - cx(q)) < 30) { const d = (sign(cx(q) - cx(p)) || 1) * 0.9, lo = this.arena.x0 + 2, hi = this.arena.x1 - 2; q.x = clamp(q.x + d, lo, hi - q.w); p.x = clamp(p.x - d, lo, hi - p.w); }
    for (const b of this.bosses) if (!b.dead && !b.ghost && !(b.intro > 0) && b.onGround) for (const h of this.living()) {
      if (!h.onGround || h.st === 'dead' || h.st === 'special' || !overlap(h, b)) continue;
      const x = h.x + (sign(cx(h) - cx(b)) || 1) * 1.6;
      if (x > this.arena.x0 && x + h.w < this.arena.x1 && !this.world.boxSolid({ x, y: h.y, w: h.w, h: h.h - 1 })) h.x = x;
    }
  }

  startBoss() {
    this.foes = this.foes.filter((e) => cx(e) > this.arena.x0); this.pending = [];
    this.world.lock = { x0: this.arena.x0, x1: this.arena.x1 };
    for (const h of this.living()) h.x = Math.max(h.x, this.arena.x0 + 2);
    const kinds = [].concat(this.level.boss), many = kinds.length > 1, late = this.levelIndex > 9 && this.level.boss !== 'devorador' ? 1.15 : 1;
    this.queue = this.level.relay ? kinds.slice(1) : []; this.hordes = [];
    (this.level.relay ? kinds.slice(0, 1) : kinds).forEach((k, i) => this.addBoss(k, { dx: i ? -52 : 0, hp: (many ? 0.62 : 1) * late, ward: this.level.ward }));
    this.checkpoint = { x: this.arena.x0 + 40, y: this.arena.floor };
    this.on('music', this.level.boss === 'devorador' ? 'final' : 'boss'); this.on('boss', this.level.boss); this.sfx('warning');
  }

  addBoss(kind, o) { const b = makeBoss(kind, this, o); this.bosses.push(b); this.foes.push(b); return b; }
  // a partner falls: the survivor gets angry, or the next one in line steps in
  bossDown(e) {
    this.explode(cx(e), cy(e), 0, 0, true); this.shake(10); for (const h of this.living()) h.hp = Math.min(h.maxHp, h.hp + 20);
    if (this.queue.length) { const next = this.queue.shift(); this.later(70, () => { this.addBoss(next, { hp: 0.7 }); this.sfx('warning'); }); return; }
    for (const b of this.bosses) if (b !== e && !b.dead) { b.boost = 1.4; b.rage = true; this.banner('¡' + b.def.name + ' SE ENFURECE!', 'AHORA PELEA MAS RAPIDO'); this.sfx('roar'); }
  }

  // closed rooms: walls go up, waves come from both sides
  updateHordes() {
    const w = this.world, q = this.hordes[0]; if (!q || this.tut) return;
    if (!q.on) { if (!this.living().some((h) => cx(h) > q.x)) return; if (this.living().every((h) => cx(h) > q.x + 184)) { this.hordes.shift(); return; } q.on = true; q.wait = 40; w.lock = { x0: q.x - 200, x1: q.x + 184 }; for (const h of this.living()) h.x = clamp(h.x, w.lock.x0 + 2, w.lock.x1 - h.w - 2); this.banner('¡EMBOSCADA!', 'VENCE A TODOS PARA ABRIR EL PASO'); this.sfx('warning'); q.foes = []; return; }
    if (q.foes.some((e) => !e.dead) || --q.wait > 0) return;
    if (q.waves.length) { q.foes = q.waves.shift().map((k, i) => { const e = this.addFoe(k, i % 2 ? w.lock.x0 + 18 + i * 8 : w.lock.x1 - 18 - i * 8, 12 * 16, { ...this.wardFor(k), bounded: true }); this.fx({ k: 'spawn', x: cx(e), y: 12 * 16, color: '#ff4a6a', life: 26 }); e.stun = 26; return e; }); q.wait = 30; this.sfx('spawn'); return; }
    w.lock = null; this.hordes.shift(); this.banner('PASO ABIERTO', 'SIGUE HACIA LA DERECHA'); this.sfx('checkpoint'); this.items.push({ kind: 'heart', x: q.x, y: 150, vy: -2, t: 0 });
  }

  // hazards that belong to the whole stage
  updateStage() {
    const L = this.level, w = this.world, H = this.living().filter((h) => h.st !== 'dead'); if (!H.length || (this.bosses.length && !L.wind)) return;
    const h = H[Math.floor(this.time / 60) % H.length], top = this.cam.y - 8;
    if (L.meteors && this.time % L.meteors === 0) {
      const x = cx(h) + this.rand(-50, 90), y = w.floorBelow(x, h.y - 20);
      if (y !== null) { this.fx({ k: 'mark', x, y, color: '#ff5a3a', life: 48 }); this.later(26, () => { if (this.phase === 'play' && !this.bosses.length) this.shot({ x, y: top, vx: 0, vy: 3.4, grav: 0.16, kind: 'meteor', dmg: 13, r: 6, life: 90, blast: 20, ghost: false }); }); }
    }
    if (L.avalanche && this.time % L.avalanche === 0) {
      const x = this.cam.x + VIEW_W + 30, y = w.floorBelow(x, 60); if (y !== null && x < this.arena.x0) { this.shot({ x, y: y - 13, vx: -2.7, vy: 0, kind: 'snowball', dmg: 14, r: 12, life: 260, heavy: true, hp: 1 }); this.sfx('roar'); this.shake(3); }
    }
    if (L.wind) { // gusts change side; crouching or guarding holds the ground
      this.gust = Math.sin(this.time * 0.009) * L.wind * (this.bosses.length ? 0.5 : 1);
      for (const q of H) if (q.h === HERO_H && q.st !== 'block' && q.st !== 'atk') { const x = q.x + this.gust, lo = w.lock?.x0 ?? 0, hi = w.lock?.x1 ?? w.width; if (x > lo && x + q.w < hi && !w.boxSolid({ x, y: q.y, w: q.w, h: q.h - 1 })) q.x = x; }
    }
  }
  wardFor(kind) { return this.level.elite && ENEMIES[kind].human && this.rng() < this.level.elite ? { ward: 18 } : {}; }

  tally() {
    const secs = Math.floor(this.time / 60), tb = Math.max(0, 180 - secs) * 20, hb = this.living().reduce((a, h) => a + Math.round((h.hp / h.maxHp) * 1000), 0), fb = this.levelFat * 500;
    this.result = { secs, time: tb, health: hb, fatal: fb, total: tb + hb + fb };
    const L = this.living(); for (const h of L) h.score += Math.round(this.result.total / L.length);
  }

  heroWorld(h) {
    const w = this.world;
    if (h.st === 'dead') return;
    if (this.phase === 'play') {
      const t = w.hazardTile(h);
      if (h.y > LEVEL_H + 8 || t === '~') { this.pitfall(h, t === '~'); return; }
      if (t === '^') hurtHero(h, 14, -h.face, this, { heavy: true, raw: true });
      for (const z of w.hazards) {
        if (Math.abs(z.x - cx(h)) > 60) continue;
        if (z.k === 'icicle') { if (!z.drop && !z.shake && Math.abs(z.x - cx(h)) < 26) z.shake = 1; }
        const s = hazardState(z, w.time);
        if (s.on && overlap(s.box, { x: h.x + 2, y: h.y, w: h.w - 4, h: h.h })) { hurtHero(h, z.k === 'crusher' ? 26 : 14, sign(cx(h) - z.x) || -h.face, this, { heavy: true, raw: true }); if (z.k === 'icicle') this.breakIce(z); }
      }
    }
    for (const p of this.props) {
      if (p.k === 'check' && !p.on && Math.abs(cx(h) - cx(p)) < 16) { p.on = true; this.checkpoint = { x: p.x + 6, y: p.y + p.h }; this.sfx('checkpoint'); this.popup(cx(p), p.y, 'CHECKPOINT', '#6fffc9', true); this.burst(cx(p), p.y, '#6fffc9', 16, 2.5); h.hp = Math.min(h.maxHp, h.hp + 20); }
      if (p.k === 'window' && !p.used && Math.abs(cx(p) - cx(h)) < 90) { p.used = true; p.t = 1; this.sfx('break'); this.burst(cx(p), cy(p), '#bfe8ff', 14, 2.6); this.later(12, () => { const e = this.addFoe(this.rng() < 0.6 ? 'grunt' : 'ninja', cx(p), p.y + p.h, { vy: -3 }); e.stun = 24; e.vx = sign(cx(h) - cx(p)) * 1.2; }); }
    }
  }
  breakIce(z) { if (z.broken) return; z.broken = true; const s = hazardState(z, 0); this.burst(z.x, s.box.y + 14, '#bfe8ff', 12, 2.4); this.sfx('break'); }

  pitfall(h, liquid) {
    this.burst(cx(h), Math.min(h.y, LEVEL_H - 20), liquid ? '#ff8030' : '#ffffff', 18, 3); this.sfx('hurt'); this.shake(6);
    h.hp -= Math.round(25 * this.dmgMul); h.clean = 0;
    h.x = h.safe.x; h.y = h.safe.y - h.h; h.vx = 0; h.vy = 0; h.ride = null; h.dash = false; h.trail = []; h.inv = 80;
    if (h.hp <= 0) { h.hp = 0; h.st = 'dead'; h.t = 0; this.sfx('death'); } else { h.st = 'free'; h.t = 0; }
  }

  heroDied(h) {
    h.lives--; this.on('life', h);
    if (h.lives <= 0) { h.out = true; if (!this.living().length) { this.over = true; this.on('gameover'); } return; }
    const mate = this.living().find((o) => o !== h && o.st !== 'dead'), at = mate ? { x: mate.safe.x, y: mate.safe.y } : this.checkpoint;
    Object.assign(h, { x: at.x, y: at.y - HERO_H, h: HERO_H, vx: 0, vy: 0, hp: h.maxHp, energy: Math.max(50, h.energy), st: 'free', t: 0, inv: 130, ride: null, combo: 0, weapon: null, uses: 0, trail: [], slam: false });
    h.safe = { ...at };
    this.fx({ k: 'spawn', x: cx(h), y: at.y, color: h.def.color, life: 40 }); this.sfx('spawn');
  }

  updateCam() {
    const L = this.living(); if (!L.length) return;
    const f = L.reduce((a, h) => a + cx(h) + (L.length === 1 ? h.face * 26 : 0), 0) / L.length, b = L.reduce((a, h) => a + h.y, 0) / L.length;
    let tx = clamp(f - VIEW_W / 2, 0, this.world.width - VIEW_W);
    if (this.world.lock) tx = this.world.lock.x0; else tx = Math.min(tx, this.arena.x0);
    this.cam.x += clamp((tx - this.cam.x) * 0.09, -7, 7);
    this.cam.y += (clamp(b - 110, 0, LEVEL_H - VIEW_H) - this.cam.y) * 0.08;
    if (L.length > 1) for (const h of L) h.x = clamp(h.x, this.cam.x + 1, this.cam.x + VIEW_W - h.w - 1);
  }

  spawnNear() {
    this.pending = this.pending.filter((e) => {
      if (e.x > this.cam.x + VIEW_W + 40) return true;
      this.addFoe(e.k, e.x, e.up ? e.y + 16 : e.y, { ...(e.up ? { up: true } : {}), ...this.wardFor(e.k) }); return false;
    });
  }

  updateShots() {
    const w = this.world;
    for (const s of this.shots) {
      s.t++; s.life--;
      if (s.homing) {
        const tgt = s.friendly ? this.nearestFoe({ x: s.x, y: s.y, w: 0, h: 0 }, 150) : this.nearestHero({ x: s.x, w: 0 });
        if (tgt) {
          const sp = s.max ?? Math.hypot(s.vx, s.vy), a = Math.atan2(cy(tgt) - s.y, cx(tgt) - s.x);
          s.vx += Math.cos(a) * s.homing * sp; s.vy += Math.sin(a) * s.homing * sp;
          const v = Math.hypot(s.vx, s.vy) || 1; s.vx *= sp / v; s.vy *= sp / v;
        }
      }
      if (s.ax) s.vx += s.ax;
      s.vy += s.grav; s.x += s.vx; s.y += s.vy;
      const box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
      const ground = s.kind === 'quake' || s.kind === 'equake' || s.kind === 'snowball' || s.kind === 'puddle';
      if (!s.ghost && !ground && s.y > -20 && w.solidAt(s.x, s.y)) { this.endShot(s, true); continue; }
      if (ground && s.kind !== 'puddle') { if (w.solidAt(s.x + sign(s.vx) * s.r, s.y - 3) || !w.solidAt(s.x, s.y + s.r + 4)) s.life = 0; else if (s.t % 5 === 0) this.dust(s.x, s.y + s.r, 2); }
      if (s.friendly) {
        for (const e of this.foes) {
          if (e.dead || e.ghost || s.hit.has(e) || !(overlap(box, e) || this.segHit(e, box))) continue;
          s.hit.add(e);
          this.hitFoe(e, { dmg: s.dmg, dir: sign(s.vx) || 1, kind: 'shot', kb: s.pierce ? 1.6 : 0.6, y: s.y, up: s.kind === 'quake' ? -5 : 0 }, s.owner);
          if (!s.pierce) { this.endShot(s, true); break; }
        }
        if (s.life > 0) for (const p of this.props) if (p.hp > 0 && !s.hit.has(p) && overlap(box, p)) { s.hit.add(p); this.hitProp(p, s.dmg, s.owner); if (!s.pierce) { this.endShot(s, true); break; } }
        if (s.life > 0) for (const o of this.shots) if (!o.friendly && o.hp && o.life > 0 && Math.hypot(o.x - s.x, o.y - s.y) < 10) { o.life = 0; this.explode(o.x, o.y, 0, 0, true); if (!s.pierce) s.life = 0; }
      } else for (const h of this.living()) {
        if (!overlap(box, h)) continue;
        const r = hurtHero(h, s.dmg, sign(s.vx) || sign(cx(h) - s.x), this, { shot: s, heavy: s.heavy });
        if (r && r !== 'reflect' && !['puddle', 'equake', 'clone', 'tornado', 'boomerang'].includes(s.kind)) this.endShot(s, true);
      }
      if (s.life === 0 && s.blast) this.endShot(s, true);
    }
    this.shots = this.shots.filter((s) => s.life > 0 && s.y < LEVEL_H + 40 && s.y > -80 && s.x > this.cam.x - 60 && s.x < this.cam.x + VIEW_W + 60);
  }
  endShot(s, impact) {
    s.life = -1;
    if (s.blast) this.explode(s.x, s.y, s.blast, s.dmg, false, s.owner, !s.friendly);
    else if (impact) this.fx({ k: 'spark', x: s.x, y: s.y, color: s.friendly ? s.owner?.def.color ?? '#fff' : '#ff8060', life: 7 });
    if (s.puddle) { const f = this.world.floorBelow(s.x - s.vx, s.y - 12); if (f !== null) this.shot({ x: s.x, y: f - 4, vx: 0, vy: 0, kind: 'puddle', acid: s.kind === 'acid', dmg: 8, r: 7, life: 90 }); }
  }

  updateSpikes() {
    for (const s of this.spikes) {
      s.t++;
      if (s.t === s.warn) { this.sfx('swing2'); this.dust(s.x, s.y, 8); }
      const a = s.t - s.warn; s.k = a < 0 ? 0 : a < 5 ? a / 5 : a < 22 ? 1 : Math.max(0, 1 - (a - 22) / 10);
      if (a > 0 && a < 22) for (const h of this.living()) if (overlap({ x: s.x - 9, y: s.y - 58 * s.k, w: 18, h: 58 * s.k }, h)) hurtHero(h, 14, sign(cx(h) - s.x), this, { heavy: true, raw: true });
    }
    this.spikes = this.spikes.filter((s) => s.t < s.warn + 32);
    for (const z of this.world.hazards) if (z.k === 'icicle') { if (z.shake > 0 && !z.drop && ++z.shake > 20) z.drop = 1; else if (z.drop && !z.broken) { z.drop++; const b = hazardState(z, 0).box; if (this.world.solidAt(z.x, b.y + b.h) || b.y > LEVEL_H) this.breakIce(z); } }
  }

  updateItems() {
    for (const it of this.items) {
      it.t++;
      if (!it.static) { it.vy = Math.min(it.vy + 0.2, 4); it.y += it.vy; const f = this.world.floorBelow(it.x, it.y - 8); if (it.vy > 0 && f !== null && it.y >= f - 2) { it.y = f - 2; it.vy = 0; } }
      for (const h of this.living()) if (h.st !== 'dead' && it.t > 12 && overlap({ x: it.x - 9, y: it.y - 18, w: 18, h: 20 }, h)) { it.gone = true; this.pick(h, it.kind); }
    }
    this.items = this.items.filter((i) => !i.gone && i.y < LEVEL_H + 40);
  }
  pick(h, kind) {
    const L = { life: 'VIDA EXTRA', speed: 'VELOCIDAD', armor: 'ESCUDO', energy: 'ENERGIA', heart: 'SALUD' };
    if (kind === 'life') h.lives = Math.max(h.lives, Math.min(9, h.lives + 1));
    else if (kind === 'speed') h.speedT = 720;
    else if (kind === 'armor') h.armorT = 720;
    else if (kind === 'energy') h.energy = 100;
    else if (kind === 'heart') h.hp = Math.min(h.maxHp, h.hp + 40);
    else { h.weapon = kind; h.uses = WEAPONS[kind].uses; }
    h.score += 100; this.sfx(kind === 'life' ? 'life' : 'power'); this.say(L[kind] ?? WEAPONS[kind].name, h, '#ffe14d'); this.burst(cx(h), cy(h), '#ffe14d', 12, 2.4);
  }

  updateFx() {
    for (const f of this.fxs) { f.t++; if (f.k === 'corpse') { f.x += f.vx; f.y += f.vy; f.vy += 0.25; } }
    this.fxs = this.fxs.filter((f) => f.t < f.life);
    for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--; }
    this.parts = this.parts.filter((p) => p.life > 0); if (this.parts.length > 500) this.parts.splice(0, this.parts.length - 500);
    for (const p of this.pops) p.t++;
    this.pops = this.pops.filter((p) => p.t < (p.big ? 54 : 34));
  }
}
