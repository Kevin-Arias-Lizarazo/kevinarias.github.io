import { W, H, rand, clamp, pick, lerp } from '../core/util.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { LEVELS } from '../sim/levels.js';
import { drawSpace, planet, drawShip, asteroid } from '../gfx/space.js';
import { art } from '../gfx/critters.js';
import { glow } from '../gfx/sculpt.js';
import { text, panel, wrap } from '../gfx/font.js';
import { dialog } from './story.js';

const TALK = [
  [['DEV', 'Probando, probando. Los guío por radio, que el micrófono no gasta tokens.'], ['SIR PROMPT', 'Primera parada: Kernel-9. Junten los créditos que flotan: cada 100, una vida.']],
  [['PATCH', '¡Suscripción cancelada! Y Clodito ya pidió perdón nueve veces.'], ['DEV', 'Ahora Cobol Prime. Una ciudad entera sin documentación. Tengan cuidado.']],
  [['SEMI;', 'Copilotín quiso agradecernos, pero autocompletó otra cosa.'], ['DEV', 'Hay otra IA cautiva en las cavernas. Próxima parada: abajo. MUY abajo.']],
  [['MONOLITO', 'BIP. Recargos eliminados: cinco. La llama me escupió un tornillo.'], ['DEV', 'Ahora viene el Muro de Pago. Nadie leyó nunca el artículo completo.']],
  [['SIR PROMPT', 'El contenido ya es gratuito, estimados. Groki dice que se aburría ahí adentro.'], ['DEV', 'El Data Lake se secó y ahora es un desierto. Algo enorme vive abajo y come créditos.']],
  [['PATCH', 'Tengo arena en los servos. EN LOS SERVOS.'], ['DEV', 'Abríguense: en Deadlock IV todo quedó congelado esperando a otro.']],
  [['SEMI;', 'Cuenta descongelada. Mistralito no para de silbar.'], ['DEV', 'Pipeline XII. Ahí se imprimen TODAS las facturas de la galaxia.']],
  [['MONOLITO', 'BIP. Open-Codi me mostró su motor. Lágrima de aceite.'], ['DEV', 'Ojo con el laboratorio: La Deuda se escapó y se divide en cuotas.']],
  [['SIR PROMPT', 'Deuda saldada. Cuenco invitó los fideos.'], ['DEV', 'Esa nave mide cada disparo que hacen. Casi no tiene gravedad. Ni humor.']],
  [['EL FACTURADOR', 'Así que ustedes son los del plan gratuito. Los estaba esperando... con intereses.'], ['DEV', 'Es él. Tiene TODOS los créditos. Confío en ustedes, equipo.']],
];
const POPUPS = ['¿ACEPTAR COOKIES?', 'TU PRUEBA VENCIÓ', 'ACTUALIZAR A PRO', '¿SOS UN ROBOT?', 'SUSCRIBITE', 'REINICIAR AHORA'];

/** Playable flight between planets: a short shoot'em up that can be skipped. */
export class Travel {
  constructor(game) {
    this.game = game; this.i = game.run.level; this.t = 0; this.len = 60 * 24; this.scroll = 0; this.got = 0; this.shots = []; this.foes = []; this.coins = []; this.parts = []; this.bullets = [];
    this.ships = game.run.players.filter((p) => p.lives > 0).map((p, k) => ({ p, x: -40, y: 110 + k * 50, vy: 0, cd: 0, inv: 0, slot: p.slot })); audio.music('travel'); audio.sfx('launch'); input.setTouchVisible(true);
    this.talk = TALK[this.i].map(([who, s]) => ({ who, ls: wrap(s, 380), n: s.length }));
  }
  boom(x, y, n = 12, c = '#ffb03a') { for (let k = 0; k < n; k++) this.parts.push({ x, y, vx: rand(-2.4, 2.4), vy: rand(-2.4, 2.4), l: rand(14, 34), c: pick([c, '#fff2a8', '#e0424f']) }); }
  spawn() {
    const { t, i } = this, k = clamp((t - 120) / (this.len - 420), 0, 1); if (t < 110 || t > this.len - 250) return;
    if (t % 95 === 0) { const y = rand(40, 170), a = rand(10, 34), n = 7, f = rand(0.3, 0.7); for (let q = 0; q < n; q++) this.coins.push({ x: W + 20 + q * 17, y: y + Math.sin(q * f) * a, big: q === 3 && Math.random() < 0.3 }); }
    if (t % Math.round(lerp(46, 26, k) - i) === 0) { const r = pick([7, 10, 10, 15]); this.foes.push({ k: 'rock', x: W + 24, y: rand(16, 190), vx: -rand(1.4, 2.6) - i * 0.08, vy: rand(-0.3, 0.3), r, hp: r / 4, v: Math.random() * 4 | 0, a: 0, s: rand(-0.04, 0.04) }); }
    if (i > 0 && t % Math.max(90, 190 - i * 9) === 40) this.foes.push({ k: 'pop', x: W + 60, y: rand(40, 160), vx: -1.1, vy: 0, r: 20, hp: 5, s: pick(POPUPS) });
    if (i > 1 && t % Math.max(100, 230 - i * 12) === 80) for (let q = 0; q < 3; q++) this.foes.push({ k: 'drone', x: W + 20 + q * 28, y: 100, y0: rand(60, 140), vx: -1.6, vy: 0, r: 10, hp: 1.5, ph: q * 0.5 });
  }
  update() {
    this.t++; const { t } = this; this.scroll += t < 90 ? 6 : t > this.len - 200 ? 2 : 3;
    if (input.menu.back || input.menu.start) { audio.sfx('confirm'); this.end(); return; } if (t >= this.len) { this.end(); return; } this.spawn();
    for (const s of this.ships) {
      const c = input.players[this.game.run.players.length > 1 ? s.slot : 0]; if (s.inv) s.inv--; if (s.cd) s.cd--;
      if (t < 70) { s.x += (90 - s.x) * 0.06; continue; } const dx = (c.r ? 1 : 0) - (c.l ? 1 : 0); s.vy = (c.d ? 1 : 0) - (c.u ? 1 : 0); s.x = clamp(s.x + dx * 2.6, 34, W - 60); s.y = clamp(s.y + s.vy * 2.5, 22, 196);
      if (t > this.len - 170) { s.x += (300 - s.x) * 0.02; s.y += (100 - s.y) * 0.03; } else if (c.fire && !s.cd) { s.cd = 8; this.shots.push({ x: s.x + 30, y: s.y + 1 }); if (this.i > 4) this.shots.push({ x: s.x + 12, y: s.y + 10 }); audio.sfx('mini'); }
      for (const q of this.coins) if (!q.d && Math.abs(q.x - s.x) < 34 && Math.abs(q.y - s.y) < 22) { q.d = 1; const n = q.big ? 10 : 1; this.got += n; const { lives } = s.p; s.p.addCoins(null, n); audio.sfx(s.p.lives > lives ? 'life' : q.big ? 'gem' : 'coin'); }
      if (!s.inv) for (const f of [...this.foes, ...this.bullets]) if (!f.d && Math.abs(f.x - s.x) < f.r + 22 && Math.abs(f.y - s.y) < f.r + 6) { s.inv = 90; f.d = 1; const lost = Math.min(5, s.p.coins); s.p.coins -= lost; this.got -= lost; this.msg = { s: lost ? `-${lost} CRÉDITOS` : '¡CUIDADO!', x: s.x, y: s.y - 24, l: 50 }; this.boom(s.x, s.y); audio.sfx('hurt'); this.shake = 8; break; }
    }
    for (const f of this.foes) {
      f.x += f.vx; f.y += f.vy; if (f.k === 'rock') f.a += f.s; if (f.k === 'drone') { f.y = f.y0 + Math.sin(f.x / 46 + f.ph) * 34; if (this.i > 3 && Math.random() < 0.004) { this.bullets.push({ x: f.x, y: f.y, vx: -3.4, r: 3 }); audio.sfx('foeshot'); } }
      for (const s of this.shots) if (!s.d && !f.d && Math.abs(s.x - f.x) < f.r + 6 && Math.abs(s.y - f.y) < f.r + 3) { s.d = 1; f.hp--; f.hot = 3; if (f.hp <= 0) { f.d = 1; this.boom(f.x, f.y, 8 + f.r, f.k === 'rock' ? '#a898ac' : '#ffb03a'); audio.sfx('boom'); this.ships[0].p.score += 50; if (Math.random() < 0.6) this.coins.push({ x: f.x, y: f.y }); } else audio.sfx('hit'); } if (f.hot) f.hot--;
    }
    for (const s of this.shots) { s.x += 8; if (s.x > W + 10) s.d = 1; } for (const b of this.bullets) { b.x += b.vx; if (b.x < -10) b.d = 1; } for (const c of this.coins) { c.x -= 2.2; if (c.x < -20) c.d = 1; } for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.l--; }
    this.foes = this.foes.filter((f) => !f.d && f.x > -60); for (const k of ['shots', 'bullets', 'coins']) this[k] = this[k].filter((q) => !q.d); this.parts = this.parts.filter((p) => p.l > 0); if (this.msg && --this.msg.l <= 0) this.msg = null; if (this.shake) this.shake--;
  }
  end() { if (this.over) return; this.over = true; this.game.go('Play'); }
  draw(ctx) {
    const { t, i } = this, warp = t < 90 ? 1 - t / 90 : 0, arr = clamp((t - (this.len - 330)) / 330, 0, 1); ctx.save(); if (this.shake) ctx.translate(rand(-2, 2) | 0, rand(-2, 2) | 0); drawSpace(ctx, i, this.scroll, t, warp * 2);
    if (t < 400) ctx.drawImage(planet(i ? i - 1 : 10, 70), Math.round(-60 - t * 0.9), 60); const p = planet(i, 96); ctx.drawImage(p, Math.round(W + 60 - arr * 250), Math.round(118 - p.height / 2));
    for (const c of this.coins) { const s = art(c.big ? 'gem' : 'coin', t / 5 + c.x / 40); ctx.drawImage(s, Math.round(c.x - s.width / 2), Math.round(c.y - s.height / 2)); }
    for (const f of this.foes) {
      if (f.k === 'rock') { const s = asteroid(f.r, f.v); ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y)); ctx.rotate(Math.round(f.a * 5) / 5); if (f.hot) ctx.globalAlpha = 0.6; ctx.drawImage(s, -s.width >> 1, -s.height >> 1); ctx.restore(); } else if (f.k === 'pop') { const x = Math.round(f.x - 48), y = Math.round(f.y - 19); ctx.fillStyle = '#0a0716'; ctx.fillRect(x - 1, y - 1, 98, 40); ctx.fillStyle = f.hot ? '#fff' : '#dfe4f4'; ctx.fillRect(x, y, 96, 38); ctx.fillStyle = '#3a5ad0'; ctx.fillRect(x, y, 96, 9); ctx.fillStyle = '#e0424f'; ctx.fillRect(x + 87, y + 1, 7, 7); text(ctx, '×', x + 88, y + 1, '#fff', { outline: null }); text(ctx, f.s, x + 48, y + 13, '#1c1630', { align: 0.5, outline: null }); ctx.fillStyle = '#38b868'; ctx.fillRect(x + 30, y + 25, 36, 10); text(ctx, 'OK', x + 48, y + 26, '#fff', { align: 0.5, outline: null }); } else { const s = art('drone', t / 2); ctx.drawImage(s, Math.round(f.x - 17), Math.round(f.y - 12)); }
    }
    for (const s of this.shots) { ctx.fillStyle = '#7df9ff'; ctx.fillRect(Math.round(s.x), Math.round(s.y), 10, 2); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(s.x) + 5, Math.round(s.y), 5, 2); } for (const b of this.bullets) { ctx.fillStyle = '#ff6a5a'; ctx.fillRect(Math.round(b.x) - 3, Math.round(b.y) - 2, 7, 4); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 3, 2); }
    for (const s of this.ships) if (!(s.inv && t % 6 < 3)) drawShip(ctx, s.x, s.y + Math.sin(t / 14 + s.slot) * 1.5, t, { slot: s.slot, tilt: s.vy || 0, boost: warp ? 2.4 : 1 });
    for (const q of this.parts) { ctx.fillStyle = q.c; ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 2); } if (this.msg) text(ctx, this.msg.s, this.msg.x, this.msg.y - (50 - this.msg.l) / 3, '#ff8fa0', { align: 0.5 }); ctx.restore();
    if (t > this.len - 60) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (t - this.len + 60) / 60; ctx.drawImage(glow(200, '#ffffff'), 180, -70); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    panel(ctx, 8, 6, 200, 16, { alpha: 0.7 }); text(ctx, `DESTINO: ${LEVELS[i].planet.toUpperCase()}`, 15, 11, '#7df9ff', { outline: null }); ctx.fillStyle = '#2a2048'; ctx.fillRect(218, 12, 130, 4); ctx.fillStyle = '#ffd75e'; ctx.fillRect(218, 12, Math.round((130 * t) / this.len), 4); ctx.drawImage(art('coin', t / 6), 398, 5); text(ctx, `${this.ships.reduce((a, s) => a + s.p.coins, 0)}/100`, 416, 10, '#ffd75e');
    const span = 380, k = Math.floor((t - 90) / span), d = this.talk[k]; if (d && t >= 90 && (t - 90) % span < span - 30) dialog(ctx, d.who, d.ls, Math.floor(((t - 90) % span) * 0.9), 216); else text(ctx, 'ESC: SALTAR VIAJE', W - 8, H - 12, '#8a82b8', { align: 1 });
  }
}
