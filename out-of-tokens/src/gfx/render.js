import { W, H, TAU, clamp } from '../core/util.js';
import { WEAPONS } from '../sim/data.js';
import { makeScenery } from './scenery.js';
import { drawRig, bodySprite, FX, FY } from './heroes.js';
import { art, chip } from './critters.js';
import { drawBoss } from './bosses.js';
import { Companion, drawRescue } from './companion.js';
import { glow, lamp, tinted, makeCanvas, bayer } from './sculpt.js';
import { text } from './font.js';

const CHIP = { spread: '#e0703a', laser: '#e0405a', flame: '#e8a020', rocket: '#5e8a4a', homing: '#8a5ae0' };
const LIT = { orb: '#ff6a5a', tracer: '#ffd75e', fireball: '#ff8a2a', plasma: '#e05aff', spark: '#ffe04a', frost: '#9fe8ff', acid: '#8af04a', gold: '#ff3a4a' };

export class Renderer {
  constructor(world) { this.w = world; this.scene = makeScenery(world.level); this.dark = world.level.dark ? makeCanvas(W, H) : null; this.lights = []; this.pets = world.players.map((p) => new Companion(p)); }

  draw(ctx) {
    const { w } = this, j = w.shakeV, sx = j ? Math.round((Math.random() - 0.5) * j) : 0, sy = j ? Math.round((Math.random() - 0.5) * j) : 0;
    const cx = Math.round(w.cam.x) + sx, cy = clamp(Math.round(w.cam.y) + sy, 0, w.map.h - H); this.cx = cx; this.cy = cy; this.lights.length = 0;
    ctx.imageSmoothingEnabled = false;
    this.scene.back(ctx, cx, cy, w.t); this.scene.tiles(ctx, cx, cy, w.t);
    ctx.save(); ctx.translate(-cx, -cy);
    for (const p of w.props) if (!p.gone && p.x + (p.w || 40) > cx - 40 && p.x < cx + W + 40) this.prop(ctx, p);
    for (const p of w.parts) if (p.k === 'smoke' || p.k === 'ghost') this.part(ctx, p);
    if (w.boss) { drawBoss(ctx, w.boss, w); this.light(w.boss.x, w.boss.y - 70, 170, '', 0.95); }
    for (const e of w.foesList) this.foe(ctx, e);
    for (const it of w.items) if (it.x > cx - 20 && it.x < cx + W + 20) this.item(ctx, it);
    if (w.rescue) { drawRescue(ctx, w); this.light(w.players[0].x, w.players[0].y, 150, '', 1); }
    for (const c of this.pets) { c.draw(ctx, w); if (this.dark && c.p.pet) this.light(c.x, c.y - 14, 40, '', 0.7); }
    for (const p of w.players) this.player(ctx, p);
    for (const z of w.hazards) this.hazard(ctx, z);
    for (const s of w.shots) this.shot(ctx, s);
    for (const b of w.bullets) this.bullet(ctx, b);
    for (const p of w.parts) if (p.k !== 'smoke' && p.k !== 'ghost' && p.k !== 'text') this.part(ctx, p);
    ctx.restore();
    this.scene.front(ctx, cx, cy, w.t);
    if (this.dark) this.shade(ctx);
    ctx.save(); ctx.translate(-cx, -cy); for (const p of w.parts) if (p.k === 'text') text(ctx, p.s, p.x, p.y, p.col, { align: 0.5, alpha: Math.min(1, p.life / 15) }); ctx.restore();
    if (w.flashV > 0) { ctx.globalAlpha = Math.min(1, w.flashV); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
  light(x, y, r, col, a = 1) { this.lights.push(x, y, r, a); void col; }
  glow(ctx, x, y, r, col, a = 0.8) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(glow(r, col), Math.round(x - r), Math.round(y - r)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; if (this.dark) this.lights.push(x, y, r * 1.8, a); }
  shade(ctx) {
    const g = this.dark.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = `rgba(8,5,28,${this.w.level.dark})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < this.lights.length; i += 4) { const r = Math.round(this.lights[i + 2] / 8) * 8 || 8; g.globalAlpha = Math.min(1, this.lights[i + 3]); g.drawImage(lamp(r), Math.round(this.lights[i] - this.cx - r), Math.round(this.lights[i + 1] - this.cy - r)); }
    g.globalAlpha = 1; ctx.drawImage(this.dark, 0, 0);
  }

  player(ctx, p) {
    const { w } = this, id = p.hero.id; if (p.dead > 140) return;
    const x = Math.round(p.x), y = Math.round(p.y);
    if (p.dead) { const lying = p.ground || p.dead > 60; ctx.save(); ctx.translate(x, y - (lying ? 5 : 14)); ctx.rotate(-p.face * (lying ? Math.PI / 2 : Math.min(1.4, p.dead / 14))); if (p.dead < 95 || p.dead % 6 < 3) { if (p.face < 0) ctx.scale(-1, 1); const s = bodySprite(id, 'hurt', 0); ctx.drawImage(p.dead < 5 ? tinted(s) : s, -FX, -FY + 14); } ctx.restore(); return; }
    this.light(x, y - 18, 136, '', 1);
    if (p.guard) { const r = 26 + Math.sin(w.t / 5) * 1.5; if (p.guard > 40 || p.guard % 8 < 5) this.bubble(ctx, x, y - 15, r, '#6dffa0'); }
    if (p.shield && (p.shield > 120 || p.shield % 10 < 6)) this.bubble(ctx, x, y - 16, 23, '#8ab4ff');
    if (!(p.inv && !p.dash && w.t % 6 < 3)) {
      let pose = 'idle', f = p.anim; if (p.hurtT > 8) pose = 'hurt'; else if (p.dash) { pose = 'run'; f = 1; } else if (!p.ground) pose = p.vy < 0.6 ? 'jump' : 'fall'; else if (p.crouch) pose = 'crouch'; else if (Math.abs(p.vx) > 0.35) { pose = 'run'; f = p.anim * 0.95; }
      drawRig(ctx, id, x, y + 1, { pose, f, face: p.face, ax: p.ax, ay: p.ay, gun: p.weapon, recoil: p.recoil });
    }
    if (p.slash > 6) { const k = (18 - p.slash) / 12; ctx.save(); ctx.translate(x + p.face * 8, y - 16); ctx.scale(p.face, 1); for (let i = 0; i < 4; i++) { ctx.strokeStyle = ['#ffffff', '#7df9ff', '#38c8e0', '#2a6aa0'][i]; ctx.globalAlpha = 1 - k * 0.5; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 32 - i * 3, -1.9 + k * 2.4 - 0.5 - i * 0.12, -1.2 + k * 2.6); ctx.stroke(); } ctx.restore(); ctx.globalAlpha = 1; }
    if (p.drone && (p.drone > 90 || p.drone % 8 < 5)) { const s = art('heroDrone', w.t / 3); ctx.save(); ctx.translate(Math.round(p.droneX), Math.round(p.droneY)); if (p.face < 0) ctx.scale(-1, 1); ctx.drawImage(s, -11, -9); ctx.restore(); }
    if (w.players.length > 1) text(ctx, `P${p.slot + 1}`, x, y - 52, p.slot ? '#7dff9a' : '#7df9ff', { align: 0.5 });
  }
  bubble(ctx, x, y, r, col) { this.glow(ctx, x, y, Math.round(r / 4) * 4 + 8, col, 0.45); ctx.fillStyle = col; const n = 44; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + this.w.t / 40; if (i % 11 < 8) ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1 + (i % 2), 1 + (i % 2)); } }

  foe(ctx, e) {
    if (this.dark && !e.hidden) this.light(e.x, e.y - e.h / 2, 40, '', 0.7);
    const { w } = this, x = Math.round(e.x), y = Math.round(e.y), hot = e.flash > 5, im = (s) => (hot ? tinted(s) : s);
    const put = (n, f, ay = 1, dy = 2, rot = 0) => { const s = im(art(n, f)); ctx.save(); ctx.translate(x, y); if (rot) { ctx.translate(0, -e.h / 2); ctx.rotate(rot); ctx.drawImage(s, -s.width >> 1, -s.height >> 1); } else { if (e.dir < 0) ctx.scale(-1, 1); ctx.drawImage(s, -s.width >> 1, Math.round(-s.height * ay) + dy); } ctx.restore(); };
    const rig = (id, pose, gun = 'std') => drawRig(ctx, id, x, y + 1, { pose, f: e.anim * 1.4, face: e.dir, ax: e.ax, ay: e.ay, gun, recoil: e.recoil, filter: hot ? tinted : null });
    const pose = !e.ground ? 'jump' : Math.abs(e.vx) > 0.1 ? 'run' : 'idle';
    switch (e.type) {
      case 'trooper': rig('trooper', pose); break;
      case 'shield': rig('shield', pose); { const s = im(art('shieldPlate')); ctx.save(); ctx.translate(x, y); ctx.scale(e.dir, 1); ctx.drawImage(s, e.open ? -16 : 8, e.open ? -30 : -35); ctx.restore(); } break;
      case 'grenadier': rig('grenadier', pose, 'rocket'); break;
      case 'sniper': {
        ctx.fillStyle = '#0c0818'; ctx.fillRect(x - 13, y - 33, 26, 35); ctx.fillStyle = e.hidden ? '#2c2a48' : '#ffd98a'; ctx.fillRect(x - 11, y - 31, 22, 31);
        if (!e.hidden) { ctx.save(); ctx.beginPath(); ctx.rect(x - 24, y - 40, 48, 40); ctx.clip(); drawRig(ctx, 'sniper', x, y + 13, { pose: 'idle', face: e.dir, ax: e.ax, ay: e.ay, recoil: e.recoil, filter: hot ? tinted : null }); ctx.restore(); } else { ctx.fillStyle = '#3e3c60'; for (let i = 0; i < 6; i++) ctx.fillRect(x - 11, y - 30 + i * 5, 22, 3); }
        ctx.fillStyle = '#6a6484'; ctx.fillRect(x - 15, y, 30, 4); ctx.fillStyle = '#9a94b8'; ctx.fillRect(x - 15, y, 30, 1);
        if (e.sight) { ctx.fillStyle = '#ff3050'; ctx.globalAlpha = e.sight > 45 ? 0.9 : 0.4; for (let d = 18; d < 420; d += e.sight > 45 ? 3 : 6) ctx.fillRect(Math.round(x + e.ax * d), Math.round(y - 14 + e.ay * d), 1, 1); ctx.globalAlpha = 1; } this.light(x, y - 14, 40, '', 0.8); break;
      }
      case 'turret': { ctx.save(); ctx.translate(x, y - 12); ctx.rotate(e.a ?? Math.PI); ctx.drawImage(im(art('turretHead')), -22 - (e.recoil > 0 ? 2 : 0), -22); ctx.restore(); ctx.drawImage(im(art('turretBase')), x - 16, y - 23); this.light(x, y - 12, 32, '', 0.6); break; }
      case 'bug': put('bug', e.anim * 3); break;
      case 'drone': put('drone', w.t / 2, 1, 5); this.glow(ctx, x, y - 5, 10, '#ff4040', 0.5); break;
      case 'diver': { const s = im(art('diver', w.t / 3)); ctx.save(); ctx.translate(x, y - 8); ctx.rotate((e.a ?? 1.57) + 2.36); ctx.drawImage(s, -13, -13); ctx.restore(); if (e.dive) this.glow(ctx, x, y - 8, 14, '#ff8a3a', 0.6); break; }
      case 'bat': if (e.awake) put('bat', w.t / 4, 1, 6); else put('batSleep', 0, 1, 10); break;
      case 'frog': put('frog', e.ground ? 0 : 1, 1, 3); break;
      case 'mutant': put(e.mini ? 'mini' : 'mutant', e.anim * 2, 1, 2); this.light(x, y - 10, 32, '', 0.6); break;
      case 'astro': rig('astro', 'fly'); this.glow(ctx, x - e.dir * 10, y - 4, 8 + (w.t % 5), '#5ac8ff', 0.8); break;
      case 'buggy': put('buggy', Math.abs(e.anim) * 4, 1, 1); break;
      case 'tank': { const o = e.recoil > 6 ? -e.dir * 2 : 0; ctx.save(); ctx.translate(x + o, y); if (e.dir < 0) ctx.scale(-1, 1); ctx.drawImage(im(art('tank', Math.abs(e.anim) * 4)), -40, -49); ctx.restore(); break; }
      case 'roller': put('snowball', 0, 1, 0, e.anim || 0.01); break;
    }
    if (e.max > 4 && e.hp < e.max && e.type !== 'sniper') { ctx.fillStyle = '#120c1e'; ctx.fillRect(x - 11, y - e.h - 10, 22, 4); ctx.fillStyle = '#ff5d73'; ctx.fillRect(x - 10, y - e.h - 9, Math.round((20 * e.hp) / e.max), 2); }
  }

  prop(ctx, p) {
    const { w } = this, x = Math.round(p.x + (p.shake ? (w.t % 4 < 2 ? 1 : -1) : 0)), y = Math.round(p.y), im = (s) => (p.flash > 5 ? tinted(s) : s), id = w.level.id;
    switch (p.t) {
      case 'cp': ctx.drawImage(art('flag', p.on ? 1 + ((w.t >> 3) % 4) : 0), x - 6, y - 6); if (p.on) this.glow(ctx, x + 10, y + 6, 20, '#38c868', 0.35); break;
      case 'mover': case 'faller': { const crumb = p.t === 'faller', top = crumb ? '#e0a060' : '#7df0ff', body = crumb ? '#7a5a4c' : '#565a78'; ctx.fillStyle = '#120c1e'; ctx.fillRect(x - 1, y - 1, p.w + 2, 12); ctx.fillStyle = body; ctx.fillRect(x, y, p.w, 10); ctx.fillStyle = '#ffffff30'; ctx.fillRect(x, y + 2, p.w, 1); ctx.fillStyle = '#00000050'; ctx.fillRect(x, y + 8, p.w, 2); ctx.fillStyle = top; ctx.fillRect(x, y, p.w, 2);
        if (crumb) { ctx.fillStyle = '#3a2830'; for (let i = 6; i < p.w; i += 11) { ctx.fillRect(x + i, y + 3, 1, 4); ctx.fillRect(x + i + 1, y + 5, 2, 1); } } else { for (let i = 4; i < p.w - 4; i += 8) { ctx.fillStyle = (w.t >> 3) % 4 === (i >> 3) % 4 ? '#eaffff' : '#3a3d58'; ctx.fillRect(x + i, y + 5, 4, 2); } this.glow(ctx, x + p.w / 2, y + 12, 16, '#38c8f0', 0.5); } this.light(x + p.w / 2, y, 48, '', 0.6); break; }
      case 'crusher': { const len = p.len * (p.k || 0) + 12 * (1 - (p.k || 0)); ctx.fillStyle = '#3a3548'; ctx.fillRect(x + 10, y, 12, Math.max(0, len - 28)); ctx.fillStyle = '#6c7088'; ctx.fillRect(x + 12, y, 3, Math.max(0, len - 28)); ctx.drawImage(art('crusher'), x - 3, Math.round(y + len - 32)); if (p.shake) this.glow(ctx, x + 16, y + len, 14, '#ff4040', 0.7); break; }
      case 'laser': {
        ctx.fillStyle = '#3a3d52'; ctx.fillRect(x + 2, y - 4, 12, 7); ctx.fillRect(x + 2, y + p.h - 5, 12, 5); ctx.fillStyle = p.live ? '#ff5050' : p.soon ? '#ffd75e' : '#5a2434'; ctx.fillRect(x + 6, y, 4, 3); ctx.fillRect(x + 6, y + p.h - 5, 4, 2);
        if (p.live) { const n = w.t % 4 < 2 ? 1 : 0; ctx.fillStyle = '#ff3050'; ctx.fillRect(x + 5 - n, y + 3, 6 + n * 2, p.h - 8); ctx.fillStyle = '#ffd0d8'; ctx.fillRect(x + 7, y + 3, 2, p.h - 8); for (let k = 20; k < p.h; k += 34) this.glow(ctx, x + 8, y + k, 18, '#ff3050', 0.45); } else if (p.soon && w.t % 4 < 2) { ctx.fillStyle = '#ff305080'; ctx.fillRect(x + 7, y + 3, 1, p.h - 8); } break; }
      case 'jet': { ctx.fillStyle = '#3a3548'; ctx.fillRect(x + 1, y + p.h - 3, 14, 3); ctx.fillStyle = '#8a8fa8'; ctx.fillRect(x + 1, y + p.h - 3, 14, 1); if (p.k) this.flames(ctx, x + 8, y + p.h - 2, p.h * p.k, 7, id === 'desert'); break; }
      case 'mine': ctx.drawImage(art('mine', p.fuse ? w.t / 3 : w.t / 24), x - 2, y - 4); if (p.fuse) this.glow(ctx, x + 6, y, 14, '#ff4040', 0.8); break;
      case 'crate': ctx.drawImage(im(art('crate')), x - 2, y - 3); break;
      case 'barrel': ctx.drawImage(im(art('barrel')), x - 3, y - 5); break;
      case 'pod': if (p.fly) { ctx.drawImage(im(art('pod', w.t / 5)), x - 5, y - 6); this.glow(ctx, x + 12, y + 8, 18, '#ffd75e', 0.4); } break;
      case 'tube': ctx.drawImage(art('tube', p.open ? 1 : 0), x - 4 + (p.wake ? (w.t % 4 < 2 ? 1 : -1) : 0), y - 5); if (!p.open) this.glow(ctx, x + 13, y + 20, 30, '#30d0a0', p.wake ? 0.8 : 0.35); break;
      case 'stal': ctx.drawImage(art('stal'), x - 2, y - 2); break;
    }
  }
  flames(ctx, x, y, h, r, sand) { const cols = sand ? ['#8a6030', '#d8a050', '#ffe8b0'] : ['#e0401a', '#ff9a2a', '#fff2a0'], t = this.w.t; for (let k = 0; k < 3; k++) { ctx.fillStyle = cols[k]; for (let i = 0; i < h; i += 3) { const q = i / h, ww = (r - k * 2) * (1 - q * 0.65) + Math.sin(t / 2 + i / 5 + k) * 1.6; if (ww > 0.6 && q < 1 - k * 0.16) ctx.fillRect(Math.round(x - ww + Math.sin(t / 5 + i / 9) * 2 * q), Math.round(y - i - 3), Math.round(ww * 2), 3); } } if (!sand) for (let i = 10; i < h; i += 26) this.glow(ctx, x, y - i, 22, '#ff7a2a', 0.45); }

  item(ctx, it) {
    if (it.life < 120 && it.life % 8 < 4) return; const t = this.w.t, bob = it.fixed || it.ground ? Math.sin(t / 12 + it.x) * 1.5 : 0, x = Math.round(it.x), y = Math.round(it.y - 2 + bob);
    if (CHIP[it.kind]) { ctx.drawImage(chip(WEAPONS[it.kind].letter, CHIP[it.kind]), x - 11, y - 16); text(ctx, WEAPONS[it.kind].letter, x, y - 11, '#fff', { align: 0.5, outline: null }); this.glow(ctx, x, y - 7, 20, CHIP[it.kind], 0.5); return; }
    const s = art(it.kind, it.kind === 'coin' ? t / 5 + it.x / 9 : t / 9); ctx.drawImage(s, x - (s.width >> 1), y - s.height + 2); if (it.kind !== 'coin') this.glow(ctx, x, y - 8, 18, { gem: '#48d8ff', heal: '#ffb27d', life: '#38ff78', speed: '#4a9aff', shield: '#8ab4ff' }[it.kind], 0.45); else if (this.dark) this.light(x, y - 6, 16, '', 0.5);
  }

  hazard(ctx, z) {
    const t = this.w.t, live = z.t >= z.warn, x = Math.round(z.x), y = Math.round(z.y), left = z.warn + z.life - z.t;
    if (!live) { if (z.warn < 4) return; const k = z.t / z.warn; ctx.globalAlpha = 0.12 + 0.22 * k * (t % 6 < 3 ? 1 : 0.5); ctx.fillStyle = '#ff3050'; ctx.fillRect(x, y, z.w, z.h); ctx.globalAlpha = 0.9; if (z.dir === 'h') { const yy = y + (z.h >> 1); for (let i = 0; i < z.w; i += 8) ctx.fillRect(x + ((i + t) % z.w), yy, 4, 1); } else { ctx.fillRect(x, y + z.h - 2, z.w, 2); for (let i = 0; i < z.h; i += 8) { ctx.fillRect(x, y + ((i + t) % z.h), 1, 4); ctx.fillRect(x + z.w - 1, y + ((i + t) % z.h), 1, 4); } } ctx.globalAlpha = 1; return; }
    if (z.k === 'beam') { const n = Math.min(1, (z.t - z.warn + 1) / 4, left / 6), hz = z.dir === 'h', cw = (hz ? z.h : z.w) * n; [['#c01850', 1], ['#ff5080', 0.7], ['#ffffff', 0.34]].forEach(([c, k]) => { ctx.fillStyle = c; const q = Math.max(1, Math.round(cw * k + Math.sin(t) * 1)); if (hz) ctx.fillRect(x, Math.round(y + z.h / 2 - q / 2), z.w, q); else ctx.fillRect(Math.round(x + z.w / 2 - q / 2), y, q, z.h); }); for (let i = 14; i < (hz ? z.w : z.h); i += 40) this.glow(ctx, hz ? x + i : x + z.w / 2, hz ? y + z.h / 2 : y + i, 26, '#ff3070', 0.35); } else if (z.k === 'fire') { const k = Math.min(1, (z.t - z.warn + 2) / 8, left / 8); for (let i = 7; i < z.w; i += 13) this.flames(ctx, x + i, y + z.h, z.h * k * (0.8 + 0.2 * Math.sin(i + t / 4)), 8); } else if (z.k === 'root') { const k = Math.min(1, (z.t - z.warn + 1) / 5, left / 8); for (const [o, h, ww] of [[4, 0.7, 5], [13, 1, 7], [21, 0.8, 5]]) { const hh = Math.round(z.h * h * k); for (let i = 0; i < hh; i++) { const q = Math.max(1, Math.round(ww * (i / hh) + 0.5)), px = x + o - (q >> 1) + Math.round(Math.sin(i / 6 + o) * 1.5), py = y + z.h - hh + i; ctx.fillStyle = '#2a4a2c'; ctx.fillRect(px - 1, py, q + 2, 1); ctx.fillStyle = '#5a9a48'; ctx.fillRect(px, py, q, 1); ctx.fillStyle = '#b8e07a'; ctx.fillRect(px, py, 1, 1); } } } else { const c = z.k === 'acidwave' ? ['#3f9a3a', '#8af04a', '#e0ffb0'] : ['#c05a2a', '#ffb03a', '#fff2c0']; for (let k = 0; k < 3; k++) { ctx.fillStyle = c[k]; for (let i = 0; i < z.w; i += 2) { const h = (z.h - k * 5) * (0.55 + 0.45 * Math.sin((i / z.w) * Math.PI)) + Math.sin(t / 2 + i) * 2; if (h > 0) ctx.fillRect(x + i, Math.round(y + z.h - h), 2, Math.round(h)); } } this.glow(ctx, x + z.w / 2, y + z.h / 2, 20, c[1], 0.5); }
  }

  shot(ctx, s) {
    const x = Math.round(s.x), y = Math.round(s.y), v = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / v, uy = s.vy / v; const streak = (n, r, c) => { ctx.fillStyle = c; for (let i = 0; i < n; i++) ctx.fillRect(Math.round(s.x - ux * i - r / 2), Math.round(s.y - uy * i - r / 2), r, r); };
    switch (s.k) {
      case 'laser': streak(30, 5, '#e02060'); streak(28, 3, '#ff7aa8'); streak(26, 1, '#ffffff'); this.glow(ctx, x - ux * 12, y - uy * 12, 24, '#ff3070', 0.55); break;
      case 'flame': { const q = 1 - s.life / 21, r = 3 + q * 7, c = ['#fff8c8', '#ffd04a', '#ff8a2a', '#e0441a', '#7a3038'][Math.min(4, Math.floor(q * 5))]; ctx.fillStyle = c; for (let j = -r; j <= r; j++) { const ww = Math.sqrt(r * r - j * j) + (bayer(j | 0, this.w.t) - 0.5) * 2.4; ctx.fillRect(Math.round(s.x - ww), Math.round(s.y + j), Math.round(ww * 2), 1); } if (s.life % 3 === 0) this.glow(ctx, x, y, 20, '#ff7a2a', 0.4); break; }
      case 'rocket': { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(uy, ux)); ctx.drawImage(art('missile', this.w.t / 2), -11, -7); ctx.restore(); this.glow(ctx, x - ux * 10, y - uy * 10, 16, '#ff9a3a', 0.7); break; }
      case 'homing': streak(8, 3, '#8a5ae0'); streak(4, 2, '#f0d8ff'); this.glow(ctx, x, y, 12, '#a070ff', 0.8); break;
      case 'spread': streak(5, 5, '#c8402a'); streak(3, 3, '#ffd75e'); this.glow(ctx, x, y, 10, '#ff8a3a', 0.6); break;
      default: streak(9, 3, '#e08a20'); streak(7, 2, '#fff2a8'); this.glow(ctx, x, y, 10, '#ffc04a', 0.6);
    }
  }
  bullet(ctx, b) {
    const x = Math.round(b.x), y = Math.round(b.y), s = art(b.k, this.w.t / 5), c = LIT[b.k];
    if (s && b.k !== 'gold') { const turn = b.k === 'missile' ? Math.atan2(b.vy, b.vx) : b.k === 'shell' ? Math.atan2(b.vy, b.vx) : ['rock', 'ticket', 'invoice', 'bomb', 'bag'].includes(b.k) ? this.w.t * 0.12 * Math.sign(b.vx || 1) : 0; ctx.save(); ctx.translate(x, y); if (turn) ctx.rotate(turn); ctx.drawImage(s, -s.width >> 1, -s.height >> 1); ctx.restore(); if (b.k === 'missile') this.glow(ctx, x, y, 14, '#ff8a3a', 0.5); this.light(x, y, 24, '', 0.6); return; }
    if (s) { ctx.drawImage(s, x - 7, y - 7); this.glow(ctx, x, y, 12, c, 0.5); return; }
    if (b.k === 'snowball') { const q = art('snowball'); ctx.drawImage(q, x - 10, y - 10, 20, 20); return; }
    const r = b.r + 1, col = c || '#ff6a5a'; ctx.fillStyle = '#2a0c1c'; ctx.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2); ctx.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2); ctx.fillStyle = col; ctx.fillRect(x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 2, 2);
    if (b.k === 'tracer') { ctx.fillStyle = col; const v = Math.hypot(b.vx, b.vy); for (let i = 2; i < 9; i++) ctx.fillRect(Math.round(b.x - (b.vx / v) * i), Math.round(b.y - (b.vy / v) * i), 2, 2); } this.glow(ctx, x, y, 13, col, 0.7);
  }

  part(ctx, p) {
    const q = p.life / p.max, x = Math.round(p.x), y = Math.round(p.y);
    switch (p.k) {
      case 'smoke': { const r = Math.max(1, p.r * (1.5 - q)); ctx.globalAlpha = Math.min(0.75, q); ctx.fillStyle = p.col || '#8a86a0'; const a = Math.round(r); ctx.fillRect(x - a, y - a + 1, a * 2, a * 2 - 1); ctx.fillRect(x - a + 1, y - a, a * 2 - 2, a * 2 + 1); ctx.globalAlpha = 1; break; }
      case 'spark': ctx.fillStyle = q > 0.6 ? '#ffffff' : p.col; ctx.fillRect(x, y, q > 0.4 ? 2 : 1, q > 0.4 ? 2 : 1); break;
      case 'ember': ctx.fillStyle = p.col || (q > 0.7 ? '#fff2a8' : q > 0.4 ? '#ffb03a' : '#d8482a'); ctx.fillRect(x, y, q > 0.5 ? 3 : 2, q > 0.5 ? 3 : 2); break;
      case 'debris': case 'shell': ctx.fillStyle = p.col || '#ffd75e'; if (p.k === 'shell') ctx.fillRect(x, y, p.life % 6 < 3 ? 3 : 2, p.life % 6 < 3 ? 1 : 2); else { ctx.fillRect(x - 2, y - 1, 4, 3); ctx.fillStyle = '#ffffff50'; ctx.fillRect(x - 2, y - 1, 4, 1); } break;
      case 'boom': { const k = 1 - q, r = p.r * (0.55 + k * 0.75), cs = k < 0.16 ? ['#ffffff', '#ffffff', '#fff2a8'] : k < 0.45 ? ['#ff8a2a', '#ffd04a', '#fff8d0'] : ['#7a3048', '#d8482a', '#ffb03a']; for (let i = 0; i < 3; i++) { ctx.fillStyle = cs[i]; const rr = r * (1 - i * 0.27), hole = k > 0.45 ? r * (k - 0.42) * 1.7 : 0; for (let j = -rr | 0; j <= rr; j++) { const ww = Math.sqrt(Math.max(0, rr * rr - j * j)) + Math.sin(j * 1.7 + p.x) * 1.5; if (hole && Math.abs(j) < hole) { const hw = Math.sqrt(hole * hole - j * j); if (ww > hw) { ctx.fillRect(Math.round(p.x - ww), y + j, Math.round(ww - hw), 1); ctx.fillRect(Math.round(p.x + hw), y + j, Math.round(ww - hw), 1); } } else ctx.fillRect(Math.round(p.x - ww), y + j, Math.round(ww * 2), 1); } } this.glow(ctx, x, y, Math.round((p.r * 2.2) / 8) * 8 + 8, '#ff9a3a', q * 0.9); break; }
      case 'ring': { const r = p.r * (1 - q * q), n = Math.max(12, Math.round(r * 3)); ctx.fillStyle = p.col; ctx.globalAlpha = q; for (let i = 0; i < n; i++) ctx.fillRect(Math.round(p.x + Math.cos((i / n) * TAU) * r), Math.round(p.y + Math.sin((i / n) * TAU) * r), 2, 2); ctx.globalAlpha = 1; break; }
      case 'flash': { const r = 3 + p.life; ctx.fillStyle = '#fff8d0'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#ffc04a'; for (let i = 0; i < 4; i++) { const a = p.a + (i * TAU) / 4; for (let d = 2; d < (i ? r : r * 1.7); d++) ctx.fillRect(Math.round(p.x + Math.cos(a) * d), Math.round(p.y + Math.sin(a) * d), 1, 1); } this.glow(ctx, x, y, 22, '#ffb04a', 0.7); break; }
      case 'ghost': { const id = ['prompt', 'semi', 'mono', 'patch'][p.hero]; ctx.save(); ctx.globalAlpha = q * 0.5; ctx.translate(x, y + 1); if (p.face < 0) ctx.scale(-1, 1); ctx.drawImage(tinted(bodySprite(id, 'run', 1), '#7df9ff'), -FX, -FY); ctx.restore(); break; }
    }
  }
}
