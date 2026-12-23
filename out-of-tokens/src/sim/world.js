import { T, W, H, clamp, rand, overlap } from '../core/util.js';
import { DIFFS } from './data.js';
import { buildLevel } from './levels.js';
import { Player } from './player.js';
import { makeFoe, updateFoe } from './enemies.js';
import { makeBoss } from './bosses.js';
import { updateProp } from './props.js';
import { combat } from './combat.js';

/**
 * One level being played. Deterministic apart from Math.random and free of DOM access:
 * the browser renders it, the tests drive it with a bot.
 */
export class World {
  constructor({ levelIdx, heroes = [0], diff = 1, players, sfx = () => {}, onMusic = () => {}, onRescue = () => {} }) {
    this.levelIdx = levelIdx; this.diff = DIFFS[diff]; this.level = buildLevel(levelIdx); this.map = this.level.map; this.sfx = sfx; this.onMusic = onMusic; this.onRescue = onRescue;
    Object.assign(this, { t: 0, st: 0, time: 0, hitstop: 0, shakeV: 0, wind: 0, convDir: 1, flashV: 0, kills: 0, look: 0, fired: 0, rescue: null, boss: null, camLock: null, state: 'intro',
      foesList: [], shots: [], bullets: [], hazards: [], items: [], parts: [], fuses: [] });
    this.props = this.level.props.map((p) => ({ ...p }));
    this.items = this.level.items.map((i) => ({ ...i }));
    this.spawns = this.level.spawns.map((s) => ({ ...s, done: false }));
    this.cp = { x: 40, y: this.floorAt(40) };
    this.cam = { x: 0, y: clamp(this.cp.y - 200, 0, this.map.h - H) };
    this.players = players || heroes.map((h, i) => new Player(h, i, this.diff));
    this.players.forEach((p, i) => { p.reset(40 + i * 22, this.cp.y); if (p.lives <= 0) p.dead = 9999; });
  }
  floorAt(x) { return this.map.floorRow(Math.floor(x / T), this.level.startRow) * T; }
  safeSpot(x) {
    for (let tx = Math.floor(x / T); tx < this.map.cols - 1; tx++) {
      const r = this.map.floorRow(tx, Math.floor(this.cam.y / T) + 3);
      if (r * T < this.cam.y + H - 8 && this.map.solid(tx + 1, r) && this.map.at(tx, r - 1) === 0) return [tx * T + 8, r * T];
    }
    return [this.cp.x, this.cp.y];
  }

  foes() { return this.boss ? this.foesList.concat(this.boss.targets()) : this.foesList; }
  nearest(x, y) {
    let best = null, bd = 1e9;
    for (const p of this.players) if (p.alive) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  nearestFoe(x, y, max) {
    let best = null, bd = max;
    for (const e of this.foes()) if (!e.hidden && !e.gone && !e.armor && this.onScreen(e)) { const d = Math.hypot(e.cx - x, e.cy - y); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  onScreen(e, m = 0) { return e.x > this.cam.x - m && e.x < this.cam.x + W + m && e.y > this.cam.y - m && e.y - (e.h || 0) < this.cam.y + H + m; }
  foeTouch(e, x, y, w, h) { return !e.hidden && overlap(e.x - e.w / 2, e.y - e.h, e.w, e.h, x, y, w, h); }
  addFoe(type, x, y, o) { const e = makeFoe(this, type, x, y, o); this.foesList.push(e); return e; }

  step(inputs) {
    if (this.flashV > 0) this.flashV -= 0.06;
    this.shakeV = this.shakeV > 0.2 ? this.shakeV * 0.88 : 0;
    if (this.hitstop > 0) { this.hitstop--; return; }
    this.t++; this.st++;
    const live = this.state === 'play' || this.state === 'boss', control = live || this.state === 'bossDead' || (this.state === 'intro' && this.st > 40);
    if (live) this.time++;
    if (this.level.windy) {
      const c = this.t % 660; if (c === 401) this.sfx('wind');
      this.wind = c > 400 ? -0.55 * Math.min(1, (c - 400) / 60, (660 - c) / 40) : 0;
    }
    for (const p of this.props) if (!p.gone) updateProp(this, p);
    this.players.forEach((p, i) => { if (p.alive || p.dead < 400) p.update(this, control ? inputs[i] || {} : {}); });
    this.spawn();
    for (const e of this.foesList) updateFoe(this, e);
    this.foesList = this.foesList.filter((e) => !e.gone);
    this.boss?.step(this);
    this.stepShots(); this.stepBullets(); this.stepHazards(); this.stepItems(); this.stepParts();
    const due = this.fuses.filter((f) => f.at <= this.t);
    this.fuses = this.fuses.filter((f) => f.at > this.t);
    for (const f of due) { this.explode(f.x, f.y, 46, 6, f.own || this.players[0]); this.explode(f.x, f.y, 34, 1, null); }
    this.camera(); this.flow();
  }
  spawn() {
    if (this.state !== 'play') return;
    for (const s of this.spawns) {
      if (s.done || s.x > this.cam.x + W + 20 || s.x < this.cam.x - 30 || s.y < this.cam.y - 60 || s.y > this.cam.y + H + 90) continue;
      s.done = true; const { type, x, y, opts } = s; this.addFoe(type, x, y, opts);
    }
  }
  camera() {
    const alive = this.players.filter((p) => p.alive); if (!alive.length) return;
    let tx, ty;
    if (alive.length === 1) { const p = alive[0]; this.look += (p.face * 34 - this.look) * 0.03; tx = p.x - W / 2 + this.look + 14; ty = p.y; } else { tx = (alive[0].x + alive[1].x) / 2 - W / 2 + 14; ty = Math.max(alive[0].y, alive[1].y); }
    if (this.camLock !== null) this.cam.x += clamp(this.camLock - this.cam.x, -4, 4);
    else this.cam.x += clamp((clamp(tx, 0, this.level.arena.x) - this.cam.x) * 0.16, -6, 6);
    this.cam.y += (clamp(ty - 178, 0, this.map.h - H) - this.cam.y) * 0.1;
  }

  flow() {
    const A = this.level.arena;
    if (this.state === 'intro' && this.st > 100) this.to('play');
    if (this.state === 'play' && this.players.some((p) => p.alive && p.x > A.x + 70)) this.enterArena(A);
    if (this.state === 'warn' && this.st > 150) { this.to('boss'); this.boss.active = true; }
    if (this.state === 'boss' && this.boss.dead) {
      this.to('bossDead'); this.bullets = []; this.hazards = []; this.onMusic(null);
      for (const e of this.foesList) this.kill(e, null);
    }
    if (this.state === 'bossDead') this.bossOutro();
    this.respawns();
  }
  to(state) { this.state = state; this.st = 0; }
  enterArena(A) {
    this.to('warn'); this.camLock = A.x; this.sfx('warning'); this.onMusic('boss'); this.cp = { x: A.x + 60, y: A.gy };
    for (const p of this.players) if (p.alive && p.x < A.x + 30) { p.x = A.x + 40; p.y = A.gy; p.vy = 0; }
    this.foesList = []; this.bullets = []; this.boss = makeBoss(this, this.levelIdx, A);
  }
  bossOutro() {
    const b = this.boss, s = this.st;
    for (const p of this.players) p.inv = Math.max(p.inv, 2);
    if (s < 130 && s % 9 === 0) this.boom(b.x + rand(-b.w, b.w) * 0.5, b.y - rand(b.h), rand(0.7, 1.5));
    if (s === 130) {
      b.gone = true; this.boom(b.x, b.y - b.h / 2, 3.4); this.flashV = 1; this.freeze(8); this.shake(14); this.sfx('glass');
      this.rescue = { id: b.captive, x: b.x, y: b.y - b.h / 2, t: this.t }; this.onRescue(b.captive);
      for (let i = 0; i < 34; i++) this.drop(b.x + rand(-30, 30), b.y - b.h / 2, i % 9 ? 'coin' : 'gem');
    }
    if (s === 280) for (const it of this.items) if (it.kind === 'coin' || it.kind === 'gem') { const p = this.nearest(it.x, it.y); if (p) { it.life = 0; p.give(this, it.kind); } }
    if (s > 310 && this.players.some((p) => p.alive)) this.to('clear');
  }

  respawns() {
    if (this.state === 'over' || this.state === 'clear') return;
    const buddy = this.players.find((p) => p.alive);
    if (buddy) { for (const p of this.players) if (p.dead > 100 && p.lives > 0) this.revive(p, buddy.safeX, buddy.safeY); return; }
    if (Math.min(...this.players.map((p) => p.dead)) < 95) return;
    if (this.players.every((p) => p.lives <= 0)) { this.to('over'); return; }
    if (this.camLock === null) this.rewind();
    this.players.forEach((p, i) => { if (p.lives > 0) this.revive(p, this.cp.x + i * 20, this.cp.y); });
  }
  /** Back to the last checkpoint: everything after it is restored. */
  rewind() {
    this.foesList = []; this.bullets = []; this.hazards = []; this.shots = []; this.fuses = [];
    for (const s of this.spawns) if (s.x > this.cp.x - 60) s.done = false;
    this.props = this.props.map((p) => (p.t === 'cp' || p.x < this.cp.x ? p : { ...this.level.props[p.id] }));
    this.cam.x = clamp(this.cp.x - 160, 0, this.level.arena.x); this.cam.y = clamp(this.cp.y - 178, 0, this.map.h - H);
  }
  revive(p, x, y) { p.reset(x, y); p.inv = 170; this.fx('ring', x, y - 14, { col: '#7dff9a', life: 24, r: 34 }); this.sfx('respawn'); }
}
Object.assign(World.prototype, combat);
