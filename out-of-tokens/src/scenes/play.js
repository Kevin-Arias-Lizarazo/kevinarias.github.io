import { W, H, clamp } from '../core/util.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { save, persist, qualifies, addScore, unlockMascot } from '../core/save.js';
import { World } from '../sim/world.js';
import { WEAPONS } from '../sim/data.js';
import { LEVELS } from '../sim/levels.js';
import { Renderer } from '../gfx/render.js';
import { bodySprite } from '../gfx/heroes.js';
import { art, chip } from '../gfx/critters.js';
import { drawSpace } from '../gfx/space.js';
import { tinted } from '../gfx/sculpt.js';
import { Menu, title, text, panel, hint, textWidth } from './ui.js';
import { HowTo, Options, lines } from './menus.js';
import { PetPicker } from './pets.js';
import { mascot } from '../sim/mascots.js';
import { mascotSprite } from '../gfx/mascots.js';

const CHIP = { std: '#6a7090', spread: '#e0703a', laser: '#e0405a', flame: '#e8a020', rocket: '#5e8a4a', homing: '#8a5ae0' };

export class Play {
  constructor(game) {
    const { run } = game; this.game = game; this.t = 0; this.level = LEVELS[run.level]; run.players.forEach((p) => { p.pet = save.pets[p.slot]; });
    this.world = new World({ levelIdx: run.level, players: run.players, diff: run.diff, sfx: (n) => audio.sfx(n), onRescue: (id) => { this.fresh = unlockMascot(id); }, onMusic: (id) => audio.music(id === 'boss' && run.level === 9 ? 'final' : id) });
    this.view = new Renderer(this.world); if (run.level > save.reached) { save.reached = run.level; persist(); } audio.music(this.level.id); input.setTouchVisible(true); this.warm();
  }
  warm() { for (const p of this.world.players) { for (const f of [0, 2, 4, 6]) bodySprite(p.hero.id, 'run', f); bodySprite(p.hero.id, 'jump', 0); } }
  pause() { if (this.paused || ['clear', 'over'].includes(this.world.state)) return; audio.sfx('select'); this.paused = true; this.pets = new PetPicker(this.world.players); input.setTouchVisible(false); this.menu = new Menu([{ label: 'SEGUIR', run: () => this.resume() }, { label: 'CONTROLES', run: () => { this.sub = new HowTo(this.game, () => { this.sub = null; }); } }, { label: 'OPCIONES', run: () => { this.sub = new Options(this.game, () => { this.sub = null; }); } }, { label: 'SALIR AL MENÚ', run: () => this.game.go('Title') }], { x: 362, y: 122, gap: 18, w: 130 }); }
  resume() { this.paused = false; input.setTouchVisible(true); }
  update() {
    this.t++; if (this.sub) { this.sub.update(); return; }
    if (this.paused) { if (this.pets.update()) return; if (input.menu.start || input.menu.back) { audio.sfx('back'); this.resume(); } else if (input.menu.left) this.pets.enter(); else this.menu.update(); return; }
    if (input.menu.start || input.players.some((p) => p.startP)) { this.pause(); return; }
    const w = this.world; if (w.state === 'clear') { this.tally(); return; } if (w.state === 'over') { if (w.st === 0) { audio.music('gameover'); input.setTouchVisible(false); } w.st++; if (w.st > 60) this.game.go('GameOver'); return; }
    if (!save.shake) w.shakeV = 0; w.step(input.players);
  }
  tally() {
    const w = this.world; if (!this.sum) { input.setTouchVisible(false); audio.music('select'); const secs = Math.round(w.time / 60), alive = w.players.filter((p) => p.lives > 0); this.sum = { t: 0, rows: [['TIEMPO', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, Math.max(0, 300 - secs) * 10], ['ENEMIGOS', w.kills, w.kills * 20], ['VIDAS', alive.reduce((a, p) => a + p.lives, 0), alive.reduce((a, p) => a + p.lives, 0) * 500]] }; const bonus = this.sum.rows.reduce((a, r) => a + r[2], 0); w.players.forEach((p) => { p.pet = save.pets[p.slot]; }); alive.forEach((p) => { p.score += Math.round(bonus / alive.length); }); this.sum.bonus = bonus; }
    const s = this.sum; s.t++; if ([20, 45, 70].includes(s.t)) audio.sfx('tally'); if (s.t === 100) audio.sfx('checkpoint'); if ((s.t > 110 && (input.menu.ok || input.tap || input.players.some((p) => p.fireP || p.jumpP))) || s.t > 60 * 12) { if (this.left) return; this.left = true; this.game.nextLevel(); }
  }

  draw(ctx) {
    if (this.sub) { this.sub.draw(ctx); return; } const w = this.world; this.view.draw(ctx); this.hud(ctx, w); this.banners(ctx, w);
    if (this.paused) { ctx.globalAlpha = 0.6; ctx.fillStyle = '#0a0618'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; this.pets.draw(ctx); panel(ctx, 274, 52, 182, 170, { edge: this.pets.focus ? '#4a3f7a' : '#ffd75e' }); text(ctx, 'PAUSA', 365, 74, '#fff', { s: 2, align: 0.5, grad: ['#fff6d0', '#ffd75e', '#ff9a3a'] }); this.menu.draw(ctx, this.t, !this.pets.focus); text(ctx, `NIVEL ${w.levelIdx + 1}: ${w.level.name}`, 240, 234, '#a8a0d0', { align: 0.5 }); }
    if (this.sum) this.drawTally(ctx);
  }
  hud(ctx, w) {
    w.players.forEach((p, i) => {
      const r = i === 1, x = r ? W - 134 : 6, X = (n, ww = 0) => (r ? x + 128 - n - ww : x + n); panel(ctx, x, 5, 128, 33, { alpha: 0.72, edge: r ? '#38a870' : '#4a6ad0' });
      ctx.save(); ctx.beginPath(); ctx.rect(X(3, 24), 8, 24, 27); ctx.clip(); const s = bodySprite(p.hero.id, 'idle', 0); ctx.drawImage(p.hurtT > 10 ? tinted(s) : s, X(3, 24) - 15, -1); ctx.restore();
      text(ctx, `×${Math.max(0, p.lives)}`, X(30, r ? 12 : 0), 10, p.lives > 1 ? '#fff' : '#ff8fa0'); for (let n = 0; n < p.maxHp; n++) { const hx = X(48 + n * 9, 8), on = n < p.hp; ctx.fillStyle = '#0a0716'; ctx.fillRect(hx, 9, 8, 8); ctx.fillStyle = on ? (p.hp <= 1 && w.t % 20 < 10 ? '#ff5d73' : '#5ae07a') : '#3a2c50'; ctx.fillRect(hx + 1, 10, 6, 6); if (on) { ctx.fillStyle = '#d0ffd8'; ctx.fillRect(hx + 1, 10, 6, 1); } }
      const wp = WEAPONS[p.weapon]; text(ctx, wp.name, X(30, r ? textWidth(wp.name) : 0), 21, p.weapon === 'std' ? '#c8c0e8' : '#ffd75e'); const full = wp.ammo ? wp.ammo * (p.hero.ammoMul || 1) : 1, k = wp.ammo ? clamp(p.ammo / full, 0, 1) : 1, bx = X(30, 92); ctx.fillStyle = '#0a0716'; ctx.fillRect(bx, 30, 92, 4); ctx.fillStyle = p.weapon === 'std' ? '#5a5478' : CHIP[p.weapon]; ctx.fillRect(bx + 1, 31, Math.round(90 * k), 2);
      const cd = p.acd / p.hero.cd, ax = X(130, 14); ctx.fillStyle = '#0a0716'; ctx.fillRect(ax, 6, 14, 14); ctx.fillStyle = cd ? '#3a2c60' : '#7df9ff'; ctx.fillRect(ax + 1, 7, 12, 12); if (cd) { ctx.fillStyle = '#5a8ad0'; ctx.fillRect(ax + 1, 19 - Math.round(12 * (1 - cd)), 12, Math.round(12 * (1 - cd))); } text(ctx, '★', ax + 5, 10, cd ? '#8a82b8' : '#ffffff', { outline: null });
      let e = 0; for (const [t, k2, c] of [[p.speedT, 'speed', 720], [p.shield, 'shield', 900], [p.drone, 'heroDrone', 480]]) if (t) { const im = art(k2), ix = X(130 + e++ * 20, 16); ctx.drawImage(im, ix - 2, 21, 18, 16); ctx.fillStyle = '#7dff9a'; ctx.fillRect(ix, 38, Math.round((14 * t) / c), 1); }
      if (p.special && p.weapon === 'std') { ctx.drawImage(chip(WEAPONS[p.special].letter, CHIP[p.special]), X(4, 22), 40); text(ctx, WEAPONS[p.special].letter, X(15, 0), 45, '#fff', { align: 0.5, outline: null }); }
    });
    const solo = w.players.length === 1, sum = w.players.reduce((a, p) => a + p.score, 0), coins = w.players.map((p) => p.coins).join(' · '), sx = solo ? W - 8 : 240, al = solo ? 1 : 0.5; text(ctx, String(sum).padStart(7, '0'), sx, 8, '#fff', { align: al }); text(ctx, `NIVEL ${w.levelIdx + 1}`, solo ? W - 66 : 240, solo ? 8 : 18, '#a8a0d0', { align: al }); const cw = textWidth(coins); ctx.drawImage(art('coin', w.t / 7), solo ? W - 26 - cw : 232 - cw, solo ? 17 : 26); text(ctx, coins, solo ? W - 8 : 248, solo ? 22 : 31, '#ffd75e', { align: solo ? 1 : 0.5 });
    const b = w.boss; if (b && !b.gone && w.state !== 'warn') { this.bar = this.bar === undefined ? 0 : this.bar + (b.hp / b.max - this.bar) * 0.08; panel(ctx, 90, 248, 300, 15, { alpha: 0.8, edge: '#e0424f' }); ctx.fillStyle = '#3a1428'; ctx.fillRect(94, 256, 292, 4); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(94, 256, Math.round(292 * clamp(this.bar, 0, 1)), 4); ctx.fillStyle = b.flash > 5 ? '#fff' : '#e0424f'; ctx.fillRect(94, 256, Math.round(292 * clamp(Math.min(this.bar, b.hp / b.max), 0, 1)), 4); text(ctx, b.name, 240, 246, '#ffd0d8', { align: 0.5 }); }
  }
  banners(ctx, w) {
    if (w.state === 'intro') { const k = w.st < 16 ? w.st / 16 : w.st > 84 ? (100 - w.st) / 16 : 1, h = Math.round(64 * clamp(k, 0, 1)); ctx.globalAlpha = 0.82; ctx.fillStyle = '#0a0618'; ctx.fillRect(0, 132 - h / 2, W, h); ctx.globalAlpha = 1; ctx.fillStyle = '#ffd75e'; ctx.fillRect(0, 131 - h / 2, W, 1); ctx.fillRect(0, 132 + h / 2, W, 1); if (k > 0.8) { const o = Math.max(0, 16 - w.st) * 12; text(ctx, `NIVEL ${w.levelIdx + 1} · ${w.level.planet.toUpperCase()}`, 240 - o, 107, '#7df9ff', { align: 0.5 }); text(ctx, w.level.name, 240 + o, 121, '#fff', { s: 2, align: 0.5, grad: ['#fff6d0', '#ffd75e', '#ff9a3a', '#e0506a'] }); text(ctx, w.level.hint, 240, 146, '#e8e4ff', { align: 0.5 }); } }
    if (w.state === 'warn' && w.boss) { const s = w.st; ctx.globalAlpha = 0.18 + 0.14 * Math.sin(s / 6); ctx.fillStyle = '#ff1030'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; for (const y of [78, 176]) { ctx.fillStyle = '#1a0a14'; ctx.fillRect(0, y, W, 14); ctx.fillStyle = '#ffc83a'; for (let x = -20; x < W + 20; x += 20) for (let j = 0; j < 14; j++) ctx.fillRect(x + ((s * (y < 100 ? 1 : -1)) % 20) + j, y + j, 10, 1); } ctx.globalAlpha = 0.85; ctx.fillStyle = '#12060f'; ctx.fillRect(0, 92, W, 84); ctx.globalAlpha = 1; if (s % 30 < 20) text(ctx, '¡ALERTA! JEFE DETECTADO', 240, 100, '#ff5d73', { align: 0.5 }); const n = Math.max(0, Math.floor((s - 20) / 2)); text(ctx, w.boss.name.slice(0, n), 240, 118, '#fff', { s: 3, align: 0.5, grad: ['#ffffff', '#ffd0d8', '#ff5d73', '#a02040'] }); if (s > 60) text(ctx, w.boss.sub, 240, 156, '#e8e4ff', { align: 0.5 }); }
    if (w.state === 'over') { ctx.globalAlpha = clamp(w.st / 60, 0, 1); ctx.fillStyle = '#0a0618'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
  drawTally(ctx) {
    const s = this.sum, m = this.world.rescue && mascot(this.world.rescue.id);
    if (m && s.t > 10) { panel(ctx, 110, 206, 260, 50, { edge: '#7dff9a' }); ctx.drawImage(mascotSprite(m.id, s.t / 6, 'happy'), 118, 208, 45, 45); text(ctx, this.fresh ? `¡LIBERASTE A ${m.name}!` : `${m.name} ESTÁ A SALVO`, 172, 213, '#7dff9a'); text(ctx, `"${m.say}"`, 172, 226, '#fff', { outline: null }); text(ctx, 'Elegí tu mascota en la pausa', 172, 240, '#a8a0d0', { outline: null }); }
    panel(ctx, 110, 58, 260, 144); text(ctx, '¡PLANETA DEPURADO!', 240, 74, '#fff', { s: 2, align: 0.5, grad: ['#eaffe8', '#7dff9a', '#38b868'] }); s.rows.forEach((r, i) => { if (s.t < 20 + i * 25) return; const y = 106 + i * 16; text(ctx, r[0], 136, y, '#a8a0d0'); text(ctx, String(r[1]), 262, y, '#fff', { align: 1 }); text(ctx, `+${r[2]}`, 346, y, '#ffd75e', { align: 1 }); }); if (s.t > 100) { text(ctx, 'BONO TOTAL', 136, 162, '#7dff9a'); text(ctx, `+${s.bonus}`, 346, 162, '#7dff9a', { align: 1 }); if (s.t % 40 < 28) text(ctx, 'DISPARÁ PARA DESPEGAR', 240, 184, '#fff', { align: 0.5 }); } }
}

const ABC = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789;_ ';
/** Arcade-style name entry shared by Game Over and victory. */
class NameEntry {
  constructor(done) { this.done = done; this.name = [...save.name.toUpperCase().padEnd(6, ' ').slice(0, 6)].map((c) => (ABC.includes(c) ? c : 'A')); this.i = 0; this.t = 0; }
  finish() { audio.sfx('confirm'); this.done(this.name.join('').trim() || 'DEV'); }
  update() {
    this.t++; const m = input.menu, turn = (d) => { this.name[this.i] = ABC[(ABC.indexOf(this.name[this.i]) + d + ABC.length) % ABC.length]; audio.sfx('move'); };
    // Typed letters win over the menu meaning of the same keys (Z, J, W, A, S, D)
    const typed = [...input.text.toUpperCase()].filter((c) => c !== ' ' && ABC.includes(c));
    if (typed.length && this.t > 20) { for (const c of typed) { if (!this.typed) { this.typed = true; this.name.fill(' '); this.i = 0; } this.name[this.i] = c; this.i = Math.min(5, this.i + 1); } audio.sfx('type'); return; }
    if (m.up) turn(-1); if (m.down) turn(1); if (m.left) this.i = Math.max(0, this.i - 1); if (m.right) this.i = Math.min(5, this.i + 1); if (this.t > 20 && m.ok) { if (this.i >= 5) { this.finish(); return; } this.i++; audio.sfx('select'); }
    if (input.tap) { const { x, y } = input.tap, k = Math.floor((x - 150) / 30); if (y > 214) this.finish(); else if (k >= 0 && k < 6) { this.i = k; turn(y < 178 ? -1 : 1); } }
  }
  draw(ctx) { text(ctx, '¡ENTRASTE AL RANKING! ESCRIBÍ TU NOMBRE', 240, 142, '#7dff9a', { align: 0.5 }); this.name.forEach((c, k) => { const x = 165 + k * 30, on = k === this.i; panel(ctx, x - 12, 164, 24, 28, { edge: on ? '#ffd75e' : '#4a3f7a' }); text(ctx, c, x, 171, on ? '#fff' : '#a8a0d0', { s: 2, align: 0.5 }); if (on) { text(ctx, '▲', x, 153, '#ffd75e', { align: 0.5 }); text(ctx, '▼', x, 197, '#ffd75e', { align: 0.5 }); } }); text(ctx, '► LISTO ◄', 240, 222, '#ffd75e', { align: 0.5 }); }
}
const total = (run) => run.players.reduce((a, p) => a + p.score, 0);

export class GameOver {
  constructor(game) { this.game = game; this.t = 0; const { run } = game; this.score = total(run); audio.music('gameover'); input.setTouchVisible(false); if (qualifies(this.score)) this.entry = new NameEntry((name) => { this.mark = addScore({ name, score: this.score, level: run.level + 1, hero: run.heroes[0] }); this.entry = null; this.options(); }); else this.options(); }
  options() { const { run } = this.game; this.menu = new Menu([{ label: `NUEVA PARTIDA DESDE EL NIVEL ${run.level + 1}`, run: () => this.game.newRun(run.heroes, run.level, true) }, { label: 'VER RANKING', run: () => this.game.go('Ranking', { mark: this.mark ?? -1 }) }, { label: 'MENÚ PRINCIPAL', run: () => this.game.go('Title') }], { y: 162, gap: 18, w: 230 }); }
  update() { this.t++; if (this.t < 30) return; (this.entry || this.menu).update(); }
  draw(ctx) { drawSpace(ctx, 6, this.t * 0.2, this.t); ctx.globalAlpha = 0.5; ctx.fillStyle = '#0a0410'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; text(ctx, 'GAME OVER', 240, 34, '#fff', { s: 5, align: 0.5, grad: ['#ffd0d8', '#ff5d73', '#c02848', '#701838'] }); lines(ctx, 'Tus agentes se quedaron sin tokens. El Dev actualiza su CV.', 240, 88, 400, '#e8e4ff'); text(ctx, `CRÉDITOS TOTALES: ${this.score.toLocaleString('es-AR')}`, 240, 110, '#ffd75e', { align: 0.5 }); (this.entry || this.menu).draw(ctx, this.t); }
}
export class Victory {
  constructor(game) { this.game = game; this.t = 0; this.score = total(game.run); input.setTouchVisible(false); audio.music('victory'); const done = (name) => { this.mark = name ? addScore({ name, score: this.score, level: 10, hero: game.run.heroes[0] }) : -1; this.entry = null; }; if (qualifies(this.score)) this.entry = new NameEntry(done); }
  update() { this.t++; if (this.entry) this.entry.update(); else if (this.t > 60 && (input.any || input.tap)) this.game.go('Ranking', { mark: this.mark ?? -1 }); }
  draw(ctx) { const { t } = this; drawSpace(ctx, 9, t, t); for (let i = 0; i < 26; i++) ctx.drawImage(art(i % 7 ? 'coin' : 'gem', t / 6 + i), (i * 73) % W, Math.round(((i * 57 + t * (0.8 + (i % 3) * 0.4)) % 300) - 20)); title(ctx, '¡CRÉDITOS RECUPERADOS!', 30, false); text(ctx, 'TERMINASTE OUT OF TOKENS', 240, 60, '#7df9ff', { align: 0.5 }); this.game.run.players.forEach((p, i, a) => { ctx.save(); ctx.translate(240 + (i - (a.length - 1) / 2) * 80, 128); const s = bodySprite(p.hero.id, 'jump', 0); ctx.drawImage(s, -26, -46 - Math.round(Math.abs(Math.sin(t / 12 + i)) * 10)); ctx.restore(); }); text(ctx, `PUNTAJE FINAL: ${this.score.toLocaleString('es-AR')}`, 240, 78, '#ffd75e', { align: 0.5 }); if (this.entry) this.entry.draw(ctx); else hint(ctx, 'PRESIONÁ CUALQUIER TECLA', 210); }
}
