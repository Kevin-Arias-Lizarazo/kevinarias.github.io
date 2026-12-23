import { W, H, clamp } from '../core/util.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { drawSpace, planet, drawShip } from '../gfx/space.js';
import { drawRig } from '../gfx/heroes.js';
import { art } from '../gfx/critters.js';
import { MASCOTS } from '../sim/mascots.js';
import { mascotSprite } from '../gfx/mascots.js';
import { drawCapsule } from '../gfx/companion.js';
import { bossSprite } from '../gfx/bossart.js';
import { sprite, glow } from '../gfx/sculpt.js';
import { text, panel, wrap } from '../gfx/font.js';
import { hint } from './ui.js';

let devArt; const dev = (sad) => (devArt ??= {})[sad ? 's' : 'h'] ??= sprite(60, 74, (s) => {
  s.box(8, 34, 34, 34, '#3a3f58', { bevel: 3 }).box(12, 28, 26, 20, '#4a5070').cap(26, 60, 26, 40, 11, 12, '#e0703a').cap(20, 44, 38, 54, 4.6, 4, '#e0703a').cap(38, 54, 50, 53, 3.6, 3, '#e8b088');
  const y = sad ? 25 : 21; s.ell(29, y, 11, 11.5, '#e8b088').ell(25, y - 6, 11.5, 7, '#4a2f28').cap(33, y - 9, 39, y - 5, 2.6, 1.4, '#4a2f28', { sep: false }).ell(20, y + 1, 3.4, 6, '#4a2f28', { sep: false }); s.box(31, y - 2, 6, 5, '#dff4ff', { flat: 4 }).box(38, y - 2, 4, 5, '#dff4ff', { flat: 4 }).px(34, y, '#20182c').px(40, y, '#20182c').cap(30, y + 9, 37, y + 9, 3, 2.4, '#4a2f28');
  if (sad) s.cap(33, y + 6, 37, y + 7, 0.8, 0.6, '#7a2a30').px(41, y + 5, '#7ad0ff').px(41, y + 7, '#7ad0ff'); else s.cap(33, y + 5, 38, y + 4, 1, 0.8, '#7a2a30');
});
let desk; const deskArt = () => (desk ??= sprite(150, 96, (s) => { s.box(2, 58, 146, 8, '#8a5a3c').box(8, 66, 10, 30, '#6a4430').box(130, 66, 10, 30, '#6a4430').box(48, 6, 74, 46, '#4a5070', { bevel: 3 }).box(53, 11, 64, 35, '#0c1424', { flat: 0 }).box(78, 52, 14, 5, '#3a3f58').box(66, 56, 38, 3, '#3a3f58').box(14, 53, 28, 4, '#c0c8dc').ell(134, 52, 6, 6.4, '#f4f0ff').box(20, 42, 9, 11, '#e0424f').box(8, 47, 8, 6, '#ffd75e'); }));

function room(ctx, t, { screen, sad = true, glowCol = '#ff4060' }) {
  ctx.fillStyle = '#16102a'; ctx.fillRect(0, 0, W, H); for (let y = 0; y < 190; y += 10) for (let x = (y / 10) % 2 ? 0 : 12; x < W; x += 24) { ctx.fillStyle = '#1c1534'; ctx.fillRect(x, y, 22, 8); }
  ctx.fillStyle = '#0a0818'; ctx.fillRect(36, 24, 104, 84); ctx.save(); ctx.beginPath(); ctx.rect(40, 28, 96, 76); ctx.clip(); drawSpace(ctx, 10, t * 0.1, t); ctx.drawImage(planet(0, 16), 80, 40); ctx.restore(); ctx.fillStyle = '#4a4070'; ctx.fillRect(86, 28, 3, 76); ctx.fillRect(40, 64, 96, 3); ctx.fillRect(34, 104, 108, 5);
  ctx.fillStyle = '#2a2048'; ctx.fillRect(0, 186, W, 84); ctx.fillStyle = '#3a2e60'; ctx.fillRect(0, 186, W, 2); for (let i = 0; i < 9; i++) { ctx.fillStyle = '#241a40'; ctx.fillRect(i * 60 - (t * 0) - 20, 188, 1, 82); }
  ctx.fillStyle = '#2c2450'; ctx.fillRect(350, 30, 96, 6); ctx.fillRect(350, 74, 96, 6); ['#e0424f', '#38c890', '#ffd75e', '#5a8af0', '#c06ae0', '#e0703a'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(356 + i * 9, 54 - (i % 3) * 3, 7, 20 + (i % 3) * 3); ctx.fillStyle = '#00000040'; ctx.fillRect(361 + i * 9, 54 - (i % 3) * 3, 2, 20 + (i % 3) * 3); });
  ctx.drawImage(art('shield'), 420, 11); ctx.drawImage(dev(sad), 176, 122 + (Math.sin(t / 24) > 0 ? 1 : 0)); ctx.drawImage(deskArt(), 210, 122); screen(ctx, 264, 134); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + Math.sin(t / 7) * 0.06; ctx.drawImage(glow(90, glowCol), 205, 62); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

const err = (t) => (ctx, x, y) => { ctx.fillStyle = t % 40 < 26 ? '#7a1830' : '#4a1024'; ctx.fillRect(x, y, 62, 33); text(ctx, 'ERROR 402', x + 31, y + 6, '#fff', { align: 0.5, outline: null }); text(ctx, 'TOKENS: 0', x + 31, y + 19, '#ffd75e', { align: 0.5, outline: null }); };
const deploy = (t, pct) => (ctx, x, y) => { text(ctx, 'DEPLOY...', x + 5, y + 5, '#6dffa0', { outline: null }); ctx.fillStyle = '#1c3a34'; ctx.fillRect(x + 5, y + 18, 52, 7); ctx.fillStyle = '#6dffa0'; ctx.fillRect(x + 5, y + 18, Math.round(52 * pct), 7); };

const INTRO = [
  { who: 'DEV', say: 'Viernes, 17:58. Un último deploy y me voy a casa. ¿Qué puede salir mal?', draw: (c, t) => room(c, t, { sad: false, glowCol: '#38c890', screen: deploy(t, Math.min(0.99, t / 260)) }) },
  { who: 'SISTEMA', say: 'ERROR 402: TOKENS AGOTADOS. El deploy quedó al 99%. Producción está caída. Que tengas un lindo fin de semana.', sfx: 'warning', shake: 1, draw: (c, t) => room(c, t, { screen: err(t) }) },
  { who: 'DEV', say: '¡NO! ¡Me quedé sin tokens! Y los créditos los tiene todos El Facturador, en el Banco Central, al otro lado de la galaxia...', draw: (c, t) => room(c, t, { screen: err(t) }) },
  { who: 'EL FACTURADOR', say: 'Los créditos son míos. Y las IA también: las encerré para que muevan a mis máquinas de cobrar. ¿Las quieren libres? Pasen por caja.', sfx: 'bossroar', draw: (c, t) => { drawSpace(c, 9, t * 0.6, t); c.drawImage(planet(9, 70), 330, -40); MASCOTS.forEach((m, i) => drawCapsule(c, 36 + (i % 5) * 46 + (i > 4 ? 22 : 0), (i > 4 ? 128 : 66) + Math.sin(t / 20 + i) * 3, m.id, t + i * 9, 0)); c.save(); c.translate(360, 116 + Math.round(Math.sin(t / 24) * 5)); c.scale(-1.5, 1.5); c.drawImage(bossSprite('throne'), -42, -46); c.restore(); } },
  { who: 'SIR PROMPT', say: 'Permítame, caballero. Sus agentes se encargan. Usted no toque nada. Sobre todo, no toque producción.', sfx: 'power', draw: (c, t) => { room(c, t, { screen: (g, x, y) => { g.fillStyle = '#bff4ff'; g.fillRect(x, y, 62, 33); }, glowCol: '#7df9ff' }); ['patch', 'mono', 'semi', 'prompt'].forEach((id, i) => { const k = clamp((t - i * 12) / 34, 0, 1), x = 296 + (330 + i * 34 - 296) * k, y = 160 + 44 * k - Math.sin(k * Math.PI) * 46; if (k > 0) drawRig(c, id, x, y, { pose: k < 1 ? 'jump' : 'idle', f: t / 9 + i, face: -1 }); }); } },
  { who: 'DEV', say: 'Diez planetas. Diez jefes. Tres vidas. Traigan los créditos, liberen a las IA... y si ven café, también.', sfx: 'launch', draw: (c, t) => { drawSpace(c, 0, t * 2, t, clamp((t - 60) / 80, 0, 1)); c.drawImage(planet(10, 90), Math.round(-60 - t * 0.5), 110); drawShip(c, 90 + Math.min(260, t * t * 0.012), 150 - Math.min(40, t * 0.2), t, { tilt: -1, scale: 1.5, boost: 1.6 }); } },
];
const ENDING = [
  { who: 'SIR PROMPT', say: 'Misión cumplida. Diez IA libres y un millón de créditos en la bodega.', draw: (c, t) => { drawSpace(c, 9, t * 2, t, 0.4); c.drawImage(planet(9, 60), Math.round(20 - t * 0.2), 90); drawShip(c, 250, 130 + Math.sin(t / 20) * 6, t, { scale: 2 }); for (let i = 0; i < 12; i++) c.drawImage(art('coin', t / 5 + i), Math.round(170 - i * 14 - (t % 14)), Math.round(126 + Math.sin(t / 10 + i) * 10)); MASCOTS.forEach((m, i) => c.drawImage(mascotSprite(m.id, t / 8 + i, 'happy'), 14 + i * 46, 26 + Math.round(Math.sin(t / 12 + i) * 6))); } },
  { who: 'DEV', say: '¡Volvieron! ¡Un MILLÓN de tokens! Agentes, son lo mejor que me pasó desde el autocompletado.', draw: (c, t) => { room(c, t, { sad: false, glowCol: '#ffd75e', screen: (g, x, y) => { text(g, 'TOKENS', x + 31, y + 5, '#ffd75e', { align: 0.5, outline: null }); text(g, '1.000.000', x + 31, y + 18, '#fff', { align: 0.5, outline: null }); } }); ['patch', 'mono', 'semi', 'prompt'].forEach((id, i) => drawRig(c, id, 372 + i * 30 - 30, 205 - Math.abs(Math.sin(t / 10 + i)) * 12, { pose: 'jump', face: -1 })); } },
  { who: 'DEV', say: 'Bueno, a ver... "Hacé que compile. No rompas nada. Revisá TODO el monorepo."', sfx: 'type', draw: (c, t) => { const left = Math.max(0, Math.round(1e6 * (1 - Math.max(0, t - 90) / 110))); room(c, t, { sad: left === 0, glowCol: left ? '#ffd75e' : '#ff4060', screen: (g, x, y) => { text(g, 'TOKENS', x + 31, y + 5, left ? '#ffd75e' : '#ff5d73', { align: 0.5, outline: null }); text(g, left.toLocaleString('es-AR'), x + 31, y + 18, '#fff', { align: 0.5, outline: null }); } }); ['patch', 'mono', 'semi', 'prompt'].forEach((id, i) => drawRig(c, id, 342 + i * 30, 205, { pose: 'idle', f: t / 9, face: -1 })); } },
  { who: 'SEMI;', say: '...¿Se los gastó TODOS en un solo prompt?', sfx: 'fail', draw: (c, t) => { room(c, t, { screen: err(t) }); ['patch', 'mono', 'semi', 'prompt'].forEach((id, i) => drawRig(c, id, 342 + i * 30, 205, { pose: i === 2 ? 'hurt' : 'idle', f: t / 9, face: -1 })); } },
  { who: 'DEV', say: 'Muchachos... ¿arrancamos la nave otra vez? ¡GRACIAS POR JUGAR!', draw: (c, t) => { drawSpace(c, 0, t, t); c.drawImage(planet(10, 70), 300, 120); drawShip(c, 60 + (t * 1.2) % 520, 110 + Math.sin(t / 20) * 8, t, { scale: 1.5 }); text(c, 'FIN', 240, 40, '#fff', { s: 6, align: 0.5, grad: ['#fff8d8', '#ffd75e', '#ff8a2a', '#e0424f'] }); text(c, '¿O FIN; ?', 240, 92, '#7df9ff', { align: 0.5 }); } },
];

export class Story {
  constructor(game, which, next) { this.game = game; this.list = which === 'ending' ? ENDING : INTRO; this.next = next; this.i = -1; audio.music(which === 'ending' ? 'victory' : 'story'); this.step(); }
  step() { if (++this.i >= this.list.length) { this.next(); this.done = true; return; } this.t = 0; const p = this.list[this.i]; if (p.sfx) audio.sfx(p.sfx); this.lines = wrap(p.say, 380); this.total = p.say.length; }
  update() { if (this.done) return; this.t++; if (this.t % 4 === 0 && this.t * 0.8 < this.total) audio.sfx('type'); if (input.menu.back) { this.done = true; audio.sfx('confirm'); this.next(); return; } if (this.t > 8 && (input.menu.ok || input.tap)) { if (this.t * 0.8 < this.total) this.t = Math.ceil(this.total / 0.8); else this.step(); } else if (this.t > this.total / 0.8 + 330) this.step(); }
  draw(ctx) {
    const p = this.list[Math.min(this.i, this.list.length - 1)], { t } = this; ctx.save(); if (p.shake && t < 24) ctx.translate((t % 4 < 2 ? 2 : -2), 0); p.draw(ctx, t); ctx.restore();
    if (t < 14) { ctx.globalAlpha = 1 - t / 14; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } dialog(ctx, p.who, this.lines, Math.floor(t * 0.8)); hint(ctx, 'ENTER: seguir · ESC: saltar', 260);
  }
}
const COL = { DEV: '#ffb27d', SISTEMA: '#ff5d73', 'SIR PROMPT': '#ffd75e', 'SEMI;': '#ff8ac0', MONOLITO: '#6dffa0', PATCH: '#ffa05a', 'EL FACTURADOR': '#ffe04a' };
export function dialog(ctx, who, ls, n, y = 210) { panel(ctx, 34, y, 412, 20 + ls.length * 11 + 6); text(ctx, who, 46, y + 7, COL[who] || '#7df9ff'); let left = n; ls.forEach((l, i) => { if (left > 0) text(ctx, l.slice(0, left), 46, y + 20 + i * 11, '#f0ecff', { outline: null }); left -= l.length + 1; }); }
