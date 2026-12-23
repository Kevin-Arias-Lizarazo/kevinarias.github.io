import { W, H, clamp, rand, pick, overlap, TAU } from '../core/util.js';

/** Shots, enemy bullets, timed hazards, pickups and particles. Mixed into World. */
export const combat = {
  fx(k, x, y, o = {}) { if (this.parts.length < 520) this.parts.push({ k, x, y, vx: 0, vy: 0, g: 0, life: 20, max: o.life || 20, ...o }); },
  text(x, y, s, col = '#fff') { this.fx('text', x, y, { s, col, vy: -0.55, life: 55 }); },
  puff(x, y, n) { for (let i = 0; i < n; i++) this.fx('smoke', x + rand(-5, 5), y - 1, { vx: rand(-0.7, 0.7), vy: rand(-0.6, -0.1), life: 16 + rand(12), r: rand(1.5, 3.5), col: this.level.dust }); },
  sparks(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(0.8, 3.4); this.fx('spark', x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.06, life: 10 + rand(14), col }); } },
  shake(n) { this.shakeV = Math.max(this.shakeV, n); },
  freeze(n) { this.hitstop = Math.max(this.hitstop, n); },
  boom(x, y, s = 1, quiet) {
    this.fx('boom', x, y, { life: 24 + s * 6, r: 15 * s }); this.fx('ring', x, y, { col: '#fff3c4', life: 14, r: 26 * s });
    for (let i = 0; i < 9 * s; i++) { const a = rand(TAU), v = rand(0.5, 2.6) * Math.sqrt(s); this.fx('ember', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.8, g: 0.09, life: 24 + rand(26) }); }
    for (let i = 0; i < 5 * s; i++) this.fx('smoke', x + rand(-9, 9) * s, y + rand(-9, 9) * s, { vy: rand(-0.9, -0.2), vx: rand(-0.4, 0.4), life: 34 + rand(24), r: rand(3, 6) * s, col: '#4a4358' });
    for (let i = 0; i < 4 * s; i++) this.fx('debris', x, y, { vx: rand(-2.4, 2.4), vy: rand(-4.4, -1.6), g: 0.2, life: 50, a: rand(6), col: pick(['#58526e', '#8b86a3', '#c96b3b']) });
    this.shake(2 + s * 2.4); if (!quiet) this.sfx(s > 1.4 ? 'bigboom' : 'boom');
  },

  shootFoe(x, y, a, spd, k = 'orb', o = {}) { this.bullets.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 3, k, life: 240, ...o }); this.sfx('foeshot'); },
  /** Telegraphed rectangle: harmless for `warn` frames, then hurts for `life` frames. */
  hazard(o) { this.hazards.push({ t: 0, warn: 40, life: 30, vx: 0, dmg: 1, k: 'beam', ...o }); },

  damage(e, dmg, s) {
    if (e.bossPart) { e.bossPart.hit(this, dmg, s, e); return; }
    e.hp -= dmg; e.flash ||= 8; if (s?.k !== 'flame') this.sfx('hit');
    if (e.hp <= 0 && !e.gone) this.kill(e, s?.own);
  },
  kill(e, own) {
    if (e.gone) return;
    e.gone = true; this.boom(e.x, e.cy, e.def.vehicle ? 1.9 : e.w > 20 ? 1 : 0.8); if (e.def.vehicle) this.freeze(5);
    if (own) { own.score += e.def.score; this.kills++; this.text(e.x, e.y - e.h - 6, String(e.def.score), '#ffe9a8'); }
    e.def.die?.(this, e);
    if (e.item) { this.drop(e.x, e.cy, e.item); return; }
    if (!own) return;
    for (let i = e.def.vehicle ? 8 : pick([1, 2]); i > 0; i--) this.drop(e.x, e.cy, 'coin');
    if (Math.random() < 0.07) this.drop(e.x, e.cy, pick(['heal', 'heal', 'speed', 'shield', 'spread', 'laser', 'flame', 'rocket', 'homing']));
  },
  drop(x, y, kind) { this.items.push({ kind, x, y, vx: rand(-1.2, 1.2), vy: rand(-4, -2.6), w: 12, h: 12, t: 0, life: kind === 'coin' ? 420 : 900 }); },
  /** Blast owned by a player hurts foes and props; otherwise it hurts players. */
  explode(x, y, r, dmg, own) {
    this.boom(x, y, r / 26);
    if (!own) { for (const p of this.players) if (p.alive && Math.hypot(p.x - x, p.cy - y) < r + 6) p.hurt(this, 1, x); return; }
    for (const e of this.foes()) if (!e.hidden && !e.gone && !e.armor && Math.hypot(e.cx - x, e.cy - y) < r + Math.min(e.w, e.h) / 2) this.damage(e, dmg, { x, y, vx: 0, vy: 0, k: 'rocket', own });
    this.hitProps(x - r, y - r, r * 2, r * 2, dmg, own);
  },
  hitProps(x, y, w, h, dmg, own) {
    let hit = false;
    for (const p of this.props) {
      if (!(p.hp > 0) || p.gone || !overlap(x, y, w, h, p.x, p.y, p.w, p.h) || !this.onScreen({ x: p.x + p.w / 2, y: p.y + p.h, h: p.h }, 6)) continue;
      hit = true; p.hp -= dmg; p.flash ||= 8; if (p.hp > 0) continue;
      p.gone = true; const cx = p.x + p.w / 2;
      if (p.t === 'barrel') { this.fuses.push({ x: cx, y: p.y + p.h / 2, at: this.t + 5, own }); continue; }
      this.boom(cx, p.y + p.h / 2, 0.6); if (own) own.score += 50;
      if (p.item) this.drop(cx, p.y, p.item); else for (let i = 0; i < 4; i++) this.drop(cx, p.y, 'coin');
    }
    return hit;
  },

  stepShots() {
    const out = [], foes = this.foes();
    for (const s of this.shots) {
      if (s.homing) this.steer(s);
      if (s.k === 'rocket') { if (Math.hypot(s.vx, s.vy) < 7) { s.vx *= 1.05; s.vy *= 1.05; } this.fx('smoke', s.x - s.vx, s.y - s.vy, { life: 16, r: 2.2, col: '#8d879d' }); }
      if (s.k === 'flame') { s.vx *= 0.955; s.vy = s.vy * 0.955 - 0.03; }
      s.x += s.vx; s.y += s.vy; s.life--;
      if (s.life > 0 && this.onScreen(s, 14) && !this.shotHits(s, foes)) out.push(s);
    }
    this.shots = out;
  },
  steer(s) {
    const e = this.nearestFoe(s.x, s.y, 240);
    if (e) {
      const a = Math.atan2(e.cy - s.y, e.cx - s.x), c = Math.atan2(s.vy, s.vx), d = ((a - c + Math.PI * 3) % TAU) - Math.PI, n = c + clamp(d, -0.14, 0.14);
      s.vx = Math.cos(n) * 4.6; s.vy = Math.sin(n) * 4.6;
    }
    if (this.t % 2) this.fx('spark', s.x, s.y, { life: 9, col: '#c08bff' });
  },
  /** Resolves one shot against foes, props and terrain. Returns true when it is spent. */
  shotHits(s, foes) {
    const r = s.k === 'flame' ? 4 + (21 - s.life) * 0.4 : s.k === 'laser' ? 5 : 3.5;
    const blast = () => { this.explode(s.x, s.y, s.splash, s.dmg, s.own); return true; };
    for (const e of foes) {
      if (e.gone || e.hidden || s.hit?.has(e) || !this.foeTouch(e, s.x - r, s.y - r, r * 2, r * 2)) continue;
      if (e.armor || e.def?.blocks?.(e, s)) { this.sfx('clank'); this.sparks(s.x, s.y, 3, '#cfd6e6'); if (s.splash) this.boom(s.x, s.y, 0.7); return true; }
      if (s.splash) return blast();
      this.damage(e, s.dmg, s); if (s.k !== 'flame') this.sparks(s.x, s.y, 3, '#ffe9a8');
      if (!s.hit) return true;
      s.hit.add(e);
    }
    if (this.hitProps(s.x - r, s.y - r, r * 2, r * 2, s.dmg, s.own) && !s.pierce) return s.splash ? blast() : true;
    if (!this.map.solidPx(s.x, s.y)) return false;
    if (s.k === 'flame') { s.vx *= 0.3; s.vy *= 0.3; s.life -= 2; return false; }
    if (s.splash) return blast();
    this.sparks(s.x, s.y, 3, '#ffd75e'); return true;
  },

  stepBullets() {
    this.bullets = this.bullets.filter((b) => {
      if (b.home && b.life > (b.homeUntil ?? 100)) {
        const p = this.nearest(b.x, b.y), v = Math.hypot(b.vx, b.vy);
        if (p) { const a = Math.atan2(p.cy - b.y, p.x - b.x); b.vx += Math.cos(a) * b.home; b.vy += Math.sin(a) * b.home; const n = v / (Math.hypot(b.vx, b.vy) || 1); b.vx *= n; b.vy *= n; }
      }
      b.vy += b.g || 0; b.x += b.vx; b.y += b.vy; b.life--;
      if (b.hp > 0) for (const s of this.shots) if (s.life > 0 && Math.hypot(s.x - b.x, s.y - b.y) < b.r + 5) {
        b.hp -= s.dmg; if (!s.pierce) s.life = 0;
        if (b.hp <= 0) { this.boom(b.x, b.y, 0.5); if (s.own) s.own.score += 30; return false; }
      }
      if (b.life <= 0 || b.x < this.cam.x - 60 || b.x > this.cam.x + W + 60 || b.y > this.cam.y + H + 40 || b.y < this.cam.y - 200) return false;
      if (!b.ghost && this.map.solidPx(b.x, b.y)) {
        if (b.bounce > 0) { b.bounce--; b.y -= b.vy; b.vy = -Math.abs(b.vy) * 0.8; } else { if (b.bomb) this.explode(b.x, b.y, b.bomb, 1, null); else this.sparks(b.x, b.y, 3, '#ff8f6b'); return false; }
      }
      for (const p of this.players) if (!p.dash && p.touches(b.x - b.r + 1, b.y - b.r + 1, b.r * 2 - 2, b.r * 2 - 2)) {
        if (b.bomb) this.explode(b.x, b.y, b.bomb, 1, null); else p.hurt(this, 1, b.x - b.vx);
        return !!b.solid;
      }
      return true;
    });
  },
  stepHazards() {
    for (const z of this.hazards) {
      z.t++; if (z.t === z.warn) { this.sfx(z.snd || 'zap'); if (z.quake) this.shake(z.quake); }
      if (z.t < z.warn) continue;
      z.x += z.vx;
      if (z.wave && !this.map.solidPx(z.x + z.w / 2, z.y + z.h + 4)) z.life = 0;
      for (const p of this.players) if (p.touches(z.x, z.y, z.w, z.h)) p.hurt(this, z.dmg, z.x + z.w / 2);
    }
    this.hazards = this.hazards.filter((z) => z.t < z.warn + z.life);
  },
  stepItems() {
    for (const it of this.items) {
      it.t++; it.life--;
      if (!it.fixed) {
        it.vy = Math.min(it.vy + (this.level.lowg ? 0.1 : 0.2), 4); const { vy } = it; this.map.move(it);
        if (it.ground) { it.vx *= 0.8; if (vy > 1.4) it.vy = -vy * 0.4; }
        if (it.y > this.map.h + 20) it.life = 0;
      }
      const p = this.nearest(it.x, it.y); if (!p || it.t < 14) continue;
      const money = it.kind === 'coin' || it.kind === 'gem';
      if (money && Math.hypot(p.x - it.x, p.cy - it.y + 6) < 44) { it.x += (p.x - it.x) * 0.2; it.y += (p.cy - it.y + 6) * 0.2; }
      if (p.touches(it.x - 8, it.y - 14, 16, 16)) { it.life = 0; p.give(this, it.kind); this.sparks(it.x, it.y - 6, 5, '#ffe98a'); }
    }
    this.items = this.items.filter((i) => i.life > 0);
  },
  stepParts() {
    for (const p of this.parts) {
      p.life--; p.vy += p.g; p.x += p.vx; p.y += p.vy;
      if ((p.k === 'shell' || p.k === 'debris') && p.vy > 0 && this.map.solidPx(p.x, p.y + 1)) { p.vy *= -0.45; p.vx *= 0.6; }
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  },
};
