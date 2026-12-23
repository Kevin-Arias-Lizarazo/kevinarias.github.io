import { clamp } from '../core/util.js';
import { mascot } from '../sim/mascots.js';
import { mascotSprite } from './mascots.js';
import { glow, tinted } from './sculpt.js';

/** Prison capsule carried by a boss; it cracks as the boss loses health (0 intact, 1 about to break). */
export function drawCapsule(ctx, x, y, id, t, damage = 0) {
  x = Math.round(x); y = Math.round(y);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + Math.sin(t / 14) * 0.15; ctx.drawImage(glow(32, '#ff4060'), x - 32, y - 32); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#120c1e'; ctx.fillRect(x - 19, y - 21, 38, 42); ctx.fillStyle = '#2a2048'; ctx.fillRect(x - 17, y - 16, 34, 33);
  const shake = damage > 0.75 && t % 6 < 3 ? 1 : 0; ctx.drawImage(mascotSprite(id, t / 26, damage > 0.9 ? 'happy' : 'sad'), x - 17 + shake, y - 17);
  ctx.fillStyle = '#ff8fa028'; ctx.fillRect(x - 17, y - 16, 34, 33); ctx.fillStyle = '#ffffff70'; ctx.fillRect(x - 14, y - 13, 2, 22); ctx.fillRect(x - 11, y - 13, 1, 12);
  ctx.fillStyle = '#e8ffff'; [[0.2, 8, -12, 1, 9], [0.35, 4, -4, 1, 8], [0.5, -8, -2, -1, 11], [0.65, -3, 8, 1, 7], [0.8, 12, 2, -1, 12]].forEach(([at, dx, dy, dir, n]) => { if (damage > at) for (let i = 0; i < n; i++) ctx.fillRect(x + dx + dir * ((i >> 1) + (i % 3 === 0 ? 1 : 0)), y + dy + i, 1, 1); });
  for (const yy of [y - 21, y + 15]) { ctx.fillStyle = '#6c7088'; ctx.fillRect(x - 19, yy, 38, 6); ctx.fillStyle = '#a8b0c8'; ctx.fillRect(x - 19, yy, 38, 1); }
  ctx.fillStyle = t % 40 < 20 ? '#ff5050' : '#5a2030'; ctx.fillRect(x + 12, y - 19, 3, 2); ctx.fillStyle = '#ffd75e'; ctx.fillRect(x - 3, y + 17, 6, 2);
}

/**
 * Follows a hero along its own footsteps, so walkers always stand where the hero stood.
 * Cosmetic: it reads the simulation and never writes to it.
 */
export class Companion {
  constructor(p) { this.p = p; this.trail = []; this.x = p.x - 20; this.y = p.y; this.last = -1; this.joy = 0; this.sad = 0; this.face = 1; }
  update(w) {
    const { p } = this; let n = this.last < 0 ? 1 : clamp(w.t - this.last, 0, 8); this.last = w.t;
    if (n && Math.hypot(p.x - this.x, p.y - this.y) > 170) { this.trail = []; this.x = p.x - p.face * 18; this.y = p.y; }
    while (n-- > 0) {
      const tail = this.trail[this.trail.length - 1];
      const step = !tail || Math.hypot(tail[0] - p.x, tail[1] - p.y) > 0.4; if (step) this.trail.push([p.x, p.y, p.ground]);
      const lag = p.slot ? 23 : 20, moving = this.trail.length > lag;
      // When the hero stops, keep walking until the companion also stands on something
      if (moving || (!step && this.trail.length > 1 && !this.trail[0][2])) this.trail.shift();
      const fly = mascot(p.pet)?.fly, [tx, ty] = fly ? [p.x - p.face * 32, p.y - 34 + Math.sin(w.t / 16) * 4] : this.trail[0] || [p.x, p.y], k = fly ? 0.12 : 0.5, was = this.x;
      this.x += (tx - this.x) * k; this.y += (ty - this.y) * k; this.speed = Math.abs(this.x - was);
      if (this.speed > 0.25) this.face = Math.sign(this.x - was); else if (Math.abs(p.x - this.x) > 6) this.face = Math.sign(p.x - this.x);
      if (p.hurtT > 20 || p.dead) this.sad = 70; else if (this.sad) this.sad--; if (this.joy) this.joy--;
      if (['bossDead', 'clear'].includes(w.state)) this.joy = 20;
    }
  }
  draw(ctx, w) {
    const { p } = this; if (!p.pet || p.dead > 140) return; this.update(w);
    const mood = this.sad ? 'sad' : this.joy ? 'happy' : 'idle', hop = this.joy && !mascot(p.pet).fly ? Math.abs(Math.sin(w.t / 7)) * 7 : 0;
    const s = mascotSprite(p.pet, w.t / (this.speed > 0.25 ? 5 : 16), mood); ctx.save(); ctx.translate(Math.round(this.x), Math.round(this.y - hop)); if (this.face < 0) ctx.scale(-1, 1); ctx.drawImage(s, -17, -31); ctx.restore();
  }
}

/** The freed mascot leaves the broken capsule and runs to the winner. */
export function drawRescue(ctx, w) {
  const r = w.rescue, age = w.t - r.t, p = w.nearest(r.x, r.y); if (!p) return;
  const k = clamp((age - 10) / 70, 0, 1), side = p.x < r.x ? 1 : -1, x = r.x + (p.x + side * 34 - r.x) * k, y = r.y + (p.y - r.y) * k * k - Math.sin(k * Math.PI) * 40 - (k === 1 ? Math.abs(Math.sin(w.t / 8)) * 9 : 0);
  const s = mascotSprite(r.id, w.t / 5, 'happy'); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow(32, '#7dff9a'), Math.round(x - 32), Math.round(y - 48)); ctx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (side > 0) ctx.scale(-1, 1); ctx.drawImage(age < 6 ? tinted(s) : s, -17, -31); ctx.restore();
}
