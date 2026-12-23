import { T, clamp, approach, rand, overlap } from '../core/util.js';
import { HEROES, WEAPONS, START_LIVES, COINS_PER_LIFE } from './data.js';

const D = Math.SQRT1_2;

export class Player {
  constructor(heroIdx, slot, diff) {
    this.hero = HEROES[heroIdx]; this.heroIdx = heroIdx; this.slot = slot;
    this.maxHp = Math.max(2, this.hero.hp + diff.hp);
    this.lives = START_LIVES; this.score = 0; this.coins = 0;
    this.weapon = 'std'; this.special = null; this.ammo = 0;
    this.w = 12; this.reset(0, 0);
  }
  reset(x, y) {
    Object.assign(this, { x, y, vx: 0, vy: 0, h: 28, face: 1, ax: 1, ay: 0, hp: this.maxHp, inv: 120, dead: 0, ground: false, crouch: false,
      coyote: 0, jbuf: 0, fcd: 0, acd: 0, dash: 0, slash: 0, guard: 0, drone: 0, speedT: 0, shield: 0, drop: 0, anim: 0, shootT: 0, hurtT: 0, jumps: 0,
      ride: null, safeX: x, safeY: y, land: 0, wall: 0, droneX: x, droneY: y - 40, recoil: 0 });
  }
  get alive() { return this.dead === 0; }
  get cx() { return this.x; }
  get cy() { return this.y - this.h / 2; }

  /** Muzzle position for the current aim; also used by the renderer. */
  muzzle() {
    const sy = this.y - (this.crouch ? 12 : 21);
    return [this.x + this.ax * 17 - (this.ay && !this.ax ? -this.face * 2 : 0), sy + this.ay * 17];
  }

  update(w, i) {
    const L = w.level, m = w.map;
    if (this.dead) { this.dead++; this.vy = Math.min(this.vy + 0.25, 6); this.vx *= 0.97; m.move(this); return; }
    for (const k of ['inv', 'fcd', 'acd', 'slash', 'guard', 'drone', 'speedT', 'shield', 'drop', 'shootT', 'hurtT', 'land', 'recoil', 'jbuf', 'coyote']) if (this[k] > 0) this[k]--;
    const wasGround = this.ground;
    let dx = (i.r ? 1 : 0) - (i.l ? 1 : 0), dy = (i.d ? 1 : 0) - (i.u ? 1 : 0);
    if (this.hurtT > 14) { dx = 0; }

    // Aim
    if (dx) this.face = dx;
    const wantCrouch = this.ground && dy > 0 && !dx && !i.lock;
    if (wantCrouch !== this.crouch) { this.crouch = wantCrouch; this.h = wantCrouch ? 16 : 28; }
    if (this.crouch || !dy) { this.ax = this.face; this.ay = 0; }
    else if (!dx) { this.ax = 0; this.ay = dy; }
    else { this.ax = dx * D; this.ay = dy * D; }
    if (i.lock && this.ground) dx = 0;

    // Horizontal movement
    const max = this.hero.speed * (this.speedT ? 1.4 : 1);
    if (this.dash > 0) {
      this.dash--; this.vx = this.face * 5.2; this.vy = 0;
      if (w.t % 2 === 0) w.fx('ghost', this.x, this.y, { hero: this.heroIdx, face: this.face, life: 14 });
    } else if (this.crouch) this.vx = approach(this.vx, 0, this.ground && L.ice ? 0.03 : 0.4);
    else {
      const ice = L.ice && this.ground;
      const a = dx ? (ice ? 0.075 : this.ground ? 0.42 : 0.28) : (ice ? 0.03 : this.ground ? 0.5 : 0.16);
      this.vx = approach(this.vx, dx * max, a);
    }

    // Jump
    if (this.ground) { this.coyote = 7; this.jumps = 0; }
    if (i.jumpP) this.jbuf = 7;
    const under = m.atPx(this.x, this.y + 2);
    if (this.jbuf && i.d && this.ground && (under === 2 || this.ride) && !m.solidPx(this.x, this.y + 2)) { this.drop = 10; this.jbuf = 0; this.ground = false; this.ride = null; this.y += 1; }
    else if (this.jbuf && (this.coyote || (this.hero.double && this.jumps < 1))) {
      if (!this.coyote) { this.jumps++; w.fx('ring', this.x, this.y, { col: '#7df9ff', life: 14, r: 12 }); w.sfx('jump2'); } else w.sfx('jump');
      this.vy = -this.hero.jump * (L.lowg ? 0.86 : 1); this.jbuf = 0; this.coyote = 0; this.ride = null; this.dash = 0;
      if (wasGround) w.puff(this.x, this.y, 4);
    }
    if (!i.jump && this.vy < -2.2 && !this.bounced) this.vy = -2.2;
    if (this.vy >= 0) this.bounced = false;
    if (!this.dash) this.vy = Math.min(this.vy + (L.lowg ? 0.145 : 0.32), L.lowg ? 3.4 : 6.5);

    // Environmental push
    let push = w.wind || 0;
    if (this.ground) { const t = m.atPx(this.x, this.y + 2); if (t === 6 || t === 7) push += (t === 6 ? 1 : -1) * 0.95 * w.convDir; }
    const keep = this.vx; this.vx += push;
    const fall = this.vy;
    m.move(this);
    if (this.vx) this.vx = keep; else if (!this.wall) this.vx = keep;
    if (this.crouch === false && this.h < 28) this.h = 28;
    this.rideProps(w, fall);
    if (this.ground && !wasGround && fall > 2.5) { this.land = 8; w.puff(this.x, this.y, 5); w.sfx('land'); }
    const lo = w.cam.x + 8, hi = w.cam.x + 472;
    if (this.x < lo) { this.x = lo; } if (this.x > hi) { this.x = hi; }

    // Remember solid footing, away from edges and hazards
    if (this.ground && !this.ride && w.t % 6 === 0) {
      const tx = Math.floor(this.x / T), ty = Math.floor((this.y + 2) / T);
      if ([-1, 0, 1].every((o) => m.solid(tx + o, ty) && m.at(tx + o, ty - 1) === 0) && !w.hazards.length) { this.safeX = this.x; this.safeY = this.y; }
    }
    // Tiles that hurt
    const foot = m.atPx(this.x, this.y - 2);
    if (foot === 3) { if (this.hurt(w, 1, this.x - this.face)) { this.vy = -4; this.bounced = true; } }
    if (foot === 4 || this.y > m.h + 30) this.fall(w);
    if (!this.alive) return;

    this.useAbility(w, i);
    this.shoot(w, i);
    if (this.ground && Math.abs(this.vx) > 0.2) this.anim += Math.abs(this.vx) * 0.115; else if (this.ground) this.anim += 0.06;
    if (this.speedT && w.t % 4 === 0 && Math.abs(this.vx) > 0.5) w.fx('ghost', this.x, this.y, { hero: this.heroIdx, face: this.face, life: 10 });
  }

  rideProps(w, fall) {
    this.ride = null;
    if (this.drop) return;
    for (const p of w.props) {
      if (!p.plat || p.gone) continue;
      if (fall >= 0 && this.x + 7 > p.x && this.x - 7 < p.x + p.w && this.y >= p.y - 0.5 && this.y - fall <= p.y + 7 + Math.abs(p.dy || 0)) {
        this.y = p.y; this.vy = 0; this.ground = true; this.ride = p; p.stepped = true;
        return;
      }
    }
  }

  useAbility(w, i) {
    if (this.drone) {
      this.droneX += (this.x - this.face * 14 - this.droneX) * 0.12; this.droneY += (this.y - 44 + Math.sin(w.t / 12) * 3 - this.droneY) * 0.12;
      if (this.drone % 16 === 0) {
        const e = w.nearestFoe(this.droneX, this.droneY, 220);
        if (e) { const a = Math.atan2(e.cy - this.droneY, e.cx - this.droneX); w.shots.push({ x: this.droneX, y: this.droneY, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, k: 'mini', dmg: 0.7, life: 50, own: this }); w.sfx('mini'); }
      }
    }
    if (this.slash > 8) {
      const cx = this.x + this.face * 12, cy = this.y - 16;
      for (const b of w.bullets) if (Math.hypot(b.x - cx, b.y - cy) < 34 && !b.solid) { b.life = 0; w.sparks(b.x, b.y, 4, '#7df9ff'); this.score += 5; }
      for (const e of w.foes()) if (!this.slashHit.has(e) && w.foeTouch(e, cx - 26, cy - 24, 52, 48)) { this.slashHit.add(e); w.damage(e, 5 * this.hero.pow, { x: cx, y: cy, vx: this.face, own: this, k: 'slash' }); }
    }
    if (!i.abilP || this.acd) return;
    this.acd = this.hero.cd;
    if (this.hero.abil === 'dash') { this.dash = 13; this.inv = Math.max(this.inv, 18); w.sfx('dash'); w.puff(this.x, this.y, 6); }
    if (this.hero.abil === 'slash') { this.slash = 18; this.slashHit = new Set(); w.sfx('slash'); }
    if (this.hero.abil === 'shield') { this.guard = 170; w.sfx('shield'); }
    if (this.hero.abil === 'drone') { this.drone = 480; this.droneX = this.x; this.droneY = this.y - 20; w.sfx('power'); }
  }

  shoot(w, i) {
    if (i.swapP && this.special) { this.weapon = this.weapon === 'std' ? this.special : 'std'; w.sfx('select'); }
    if (!i.fire || this.fcd || this.dash) return;
    const wp = WEAPONS[this.weapon], [mx, my] = this.muzzle();
    this.fcd = wp.cd; w.fired += wp.cd / 9; this.shootT = 14; this.recoil = 4;
    const base = Math.atan2(this.ay, this.ax), pow = this.hero.pow;
    const add = (a, o = {}) => w.shots.push({ x: mx, y: my, vx: Math.cos(a) * wp.spd, vy: Math.sin(a) * wp.spd, k: this.weapon, dmg: wp.dmg * pow, life: wp.life, pierce: wp.pierce, hit: wp.pierce ? new Set() : null, splash: wp.splash, homing: wp.homing, own: this, ...o });
    if (this.weapon === 'spread') for (const o of [-0.3, -0.15, 0, 0.15, 0.3]) add(base + o);
    else if (this.weapon === 'flame') { const a = base + rand(-0.13, 0.13); add(a, { spin: rand(6), vx: Math.cos(a) * wp.spd + this.vx * 0.6, hit: new Set() }); }
    else if (this.weapon === 'homing') add(base + rand(-0.35, 0.35));
    else add(base);
    w.sfx(wp.sfx);
    if (this.weapon !== 'flame') { w.fx('flash', mx, my, { life: 4, a: base }); if (this.weapon !== 'laser') w.fx('shell', this.x + this.face * 5, my - this.ay * 8, { vx: -this.face * rand(0.6, 1.6), vy: rand(-2.6, -1.6), g: 0.2, life: 34 }); }
    if (this.weapon !== 'std' && --this.ammo <= 0) { this.weapon = 'std'; this.special = null; w.text(this.x, this.y - 44, '¡SIN TOKENS!', '#ff6b6b'); w.sfx('empty'); }
  }

  give(w, kind) {
    if (WEAPONS[kind]) {
      const full = Math.round(WEAPONS[kind].ammo * (this.hero.ammoMul || 1));
      this.ammo = this.special === kind ? Math.min(this.ammo + full, full * 2) : full;
      this.special = this.weapon = kind; w.text(this.x, this.y - 44, WEAPONS[kind].name, '#ffd75e'); w.sfx('weapon'); this.score += 100;
      return;
    }
    if (kind === 'speed') { this.speedT = 720; w.text(this.x, this.y - 44, '¡OVERCLOCK!', '#7df9ff'); w.sfx('power'); }
    if (kind === 'shield') { this.shield = 900; this.shieldHp = 3; w.text(this.x, this.y - 44, '¡PROTECCIÓN!', '#8ab4ff'); w.sfx('power'); }
    if (kind === 'life') { this.lives++; w.text(this.x, this.y - 44, '+1 VIDA', '#7dff9a'); w.sfx('life'); }
    if (kind === 'heal') { this.hp = Math.min(this.maxHp, this.hp + 2); w.text(this.x, this.y - 44, 'CAFÉ +2', '#ffb27d'); w.sfx('heal'); }
    if (kind === 'coin') { this.addCoins(w, 1); w.sfx('coin'); }
    if (kind === 'gem') { this.addCoins(w, 10); w.sfx('gem'); w.text(this.x, this.y - 44, '+10', '#ffd75e'); }
  }
  addCoins(w, n) {
    this.score += n * 10; this.coins += n;
    while (this.coins >= COINS_PER_LIFE) { this.coins -= COINS_PER_LIFE; this.lives++; if (w) { w.text(this.x, this.y - 54, '100 CRÉDITOS: +1 VIDA', '#7dff9a'); w.sfx('life'); } }
  }

  hurt(w, dmg, fromX) {
    if (!this.alive || this.inv || this.dash || w.god) return false;
    if (this.guard) { w.sfx('block'); return false; }
    if (this.shield) { this.inv = 40; w.sfx('block'); w.sparks(this.x, this.cy, 8, '#8ab4ff'); if (--this.shieldHp <= 0) { this.shield = 0; w.fx('ring', this.x, this.cy, { col: '#8ab4ff', life: 18, r: 26 }); } return false; }
    this.hp -= dmg; this.inv = 95; this.hurtT = 26; this.vx = (this.x < fromX ? -1 : 1) * 1.8; this.vy = Math.min(this.vy, -2);
    w.shake(4); w.sfx('hurt'); w.sparks(this.x, this.cy, 10, '#ff5d73');
    if (this.hp <= 0) this.die(w);
    return true;
  }
  fall(w) {
    if (!w.god) { this.hp -= 1; w.sfx('hurt'); }
    w.shake(5); this.h = 28; this.crouch = false;
    if (this.hp <= 0) return this.die(w);
    const min = w.cam.x + 24;
    this.x = Math.max(this.safeX, min); this.y = this.safeY; this.vx = this.vy = 0; this.inv = 110; this.ride = null;
    if (this.x !== this.safeX) { const s = w.safeSpot(this.x); this.x = s[0]; this.y = s[1]; }
    w.fx('ring', this.x, this.cy, { col: '#ffffff', life: 20, r: 24 });
  }
  die(w) {
    this.hp = 0; this.dead = 1; this.lives--; this.vy = -4.2; this.vx = -this.face * 1.4; this.h = 12; this.crouch = false;
    this.special = null; this.weapon = 'std'; this.ammo = 0;
    w.sfx('die'); w.freeze(10); w.shake(8); w.boom(this.x, this.y - 14, 0.7, true);
  }
  touches(x, y, w, h) { return this.alive && overlap(this.x - this.w / 2, this.y - this.h, this.w, this.h, x, y, w, h); }
}
