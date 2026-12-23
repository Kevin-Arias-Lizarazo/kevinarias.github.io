import { W, clamp } from '../core/util.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { save, persist, topTen } from '../core/save.js';
import { HEROES, DIFFS } from '../sim/data.js';
import { LEVELS } from '../sim/levels.js';
import { drawSpace, planet, drawShip } from '../gfx/space.js';
import { drawRig } from '../gfx/heroes.js';
import { art, chip } from '../gfx/critters.js';
import { glow } from '../gfx/sculpt.js';
import { Menu, hint, title, text, panel } from './ui.js';

export class Title {
  constructor(game) {
    this.game = game; this.t = 0; audio.music('title'); input.coop = false;
    const go = (s, ...a) => () => game.go(s, ...a), items = [{ label: '1 JUGADOR', run: go('Select', false) }, { label: '2 JUGADORES (CO-OP)', run: go('Select', true) }];
    if (save.reached > 0) items.push({ label: 'MAPA ESTELAR', run: go('Select', false, true) });
    items.push({ label: 'CÓMO SE JUEGA', run: go('HowTo') }, { label: 'RANKING', run: go('Ranking') }, { label: 'OPCIONES', run: go('Options') });
    this.menu = new Menu(items, { y: 146, gap: 15, w: 170 });
  }
  update() { this.t++; if (this.t < 30) return; if (!this.open) { if (input.any) { this.open = true; audio.sfx('confirm'); this.t = 30; } else if (this.t > 60 * 24) this.game.go('Ranking', { demo: true }); return; } this.menu.update(); }
  draw(ctx) {
    const { t } = this; drawSpace(ctx, 10, t * 0.5, t); ctx.drawImage(planet(9, 34), 392, 4); ctx.drawImage(planet(0, 78), -78, 168);
    ctx.drawImage(planet(6, 13), 60, 40); const sx = 240 + Math.sin(t / 90) * 150, sy = 122 + Math.sin(t / 41) * 5; drawShip(ctx, sx, sy, t, { tilt: Math.cos(t / 90) * 0.4, scale: 1 }); logo(ctx, 240, 28, t);
    if (!this.open) { text(ctx, 'ERROR 402: AL DESARROLLADOR SE LE ACABARON LOS TOKENS', 240, 158, '#ff8fa0', { align: 0.5 }); if (t % 60 < 40) text(ctx, 'PRESIONÁ CUALQUIER TECLA', 240, 186, '#fff', { align: 0.5 }); } else { panel(ctx, 140, 136, 200, this.menu.items.length * 15 + 12, { alpha: 0.82 }); this.menu.draw(ctx, t); }
    HEROES.forEach((h, i) => drawRig(ctx, h.id, 356 + i * 32, 238, { pose: 'idle', f: t / 9 + i, face: -1 })); ctx.fillStyle = '#1c1636'; ctx.fillRect(330, 239, 150, 31); ctx.fillStyle = '#6d5cae'; ctx.fillRect(330, 238, 150, 2);
    text(ctx, 'GENTLEMAN GAME JAM', 472, 250, '#8a82b8', { align: 1 }); hint(ctx, `RÉCORD ${topTen()[0].score.toLocaleString('es-AR')}`, 255);
  }
}
export function logo(ctx, x, y, t) {
  const glitch = t % 170 < 7; const line = (s, yy, sc, grad) => { if (glitch) { text(ctx, s, x - 3, yy, '#38f0e0', { s: sc, align: 0.5, outline: null, alpha: 0.7 }); text(ctx, s, x + 3, yy, '#ff3a78', { s: sc, align: 0.5, outline: null, alpha: 0.7 }); } text(ctx, s, x + 2, yy + sc, '#1a0a2e', { s: sc, align: 0.5 }); text(ctx, s, x, yy, '#fff', { s: sc, align: 0.5, grad }); };
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(glow(120, '#7a3ad0'), x - 120, y - 80); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  line('OUT OF', y, 3, ['#ffffff', '#c8d8ff', '#8a9af0', '#5a5ad0']); line('TOKENS', y + 28, 6, ['#fff8d8', '#ffe88a', '#ffc83a', '#ff8a2a', '#e0424f', '#a02868']);
}

export class Select {
  constructor(game, coop, map = false) { this.game = game; this.coop = coop; this.map = map; this.t = 0; this.cur = [0, 1]; this.ok = [false, !coop]; input.coop = coop; audio.music('select'); this.lvl = map ? save.reached : 0; this.stage = map ? 'map' : 'hero'; }
  update() {
    this.t++; const m = input.menu, tap = input.tap;
    if (m.back) { audio.sfx('back'); if (this.stage === 'hero' && this.map) { this.stage = 'map'; this.ok = [false, true]; } else this.game.go('Title'); return; }
    if (this.stage === 'map') { this.pickLevel(m, tap); return; }
    const go = (k) => { this.ok[k] = true; audio.sfx('confirm'); };
    if (this.coop) {
      input.players.forEach((p, k) => { if (this.ok[k]) return; const d = this.edge(p, k); if (d) { this.cur[k] = (this.cur[k] + d + 4) % 4; audio.sfx('move'); } if (this.t > 15 && (p.fireP || p.jumpP)) go(k); });
      if (this.t > 15 && m.ok && !this.ok[0] && !input.players.some((p) => p.fireP || p.jumpP)) go(0);
    } else { if (m.left || m.right) { this.cur[0] = (this.cur[0] + (m.right ? 1 : 3)) % 4; audio.sfx('move'); } if (this.t > 15 && m.ok) go(0); }
    if (tap) { const n = Math.floor((tap.x - 14) / 114); if (n >= 0 && n < 4 && tap.y > 40 && tap.y < 236) { const k = this.ok[0] ? 1 : 0; if (this.cur[k] === n) go(k); else { this.cur[k] = n; audio.sfx('move'); } } }
    if (this.ok[0] && this.ok[1] && !this.leave) { this.leave = 1; } if (this.leave && ++this.leave > 34) { const heroes = this.coop ? [...this.cur] : [this.cur[0]]; this.game.newRun(heroes, this.lvl); }
  }
  edge(p, k) { this.held ??= [0, 0]; const d = (p.r ? 1 : 0) - (p.l ? 1 : 0), was = this.held[k]; this.held[k] = d; return d !== was ? d : 0; }
  pickLevel(m, tap) {
    const d = (m.right ? 1 : 0) - (m.left ? 1 : 0) + (m.down ? 5 : 0) - (m.up ? 5 : 0); if (d) { this.lvl = clamp(this.lvl + d, 0, save.reached); audio.sfx('move'); }
    let go = m.ok && this.t > 15; if (tap) { const n = Math.floor((tap.x - 20) / 88) + (tap.y > 142 ? 5 : 0); if (n >= 0 && n <= save.reached && tap.y > 44 && tap.y < 236) { if (n === this.lvl) go = true; this.lvl = n; } } if (go) { audio.sfx('confirm'); this.stage = 'hero'; this.t = 0; }
  }
  draw(ctx) {
    const { t } = this; drawSpace(ctx, 2, t * 0.4, t);
    if (this.stage === 'map') { this.drawMap(ctx); return; }
    title(ctx, 'ELEGÍ TU AGENTE');
    HEROES.forEach((h, i) => {
      const x = 14 + i * 114, on = this.cur[0] === i || (this.coop && this.cur[1] === i), picked = (this.ok[0] && this.cur[0] === i) || (this.coop && this.ok[1] && this.cur[1] === i), edge = picked ? '#7dff9a' : on ? '#ffd75e' : '#4a3f7a';
      panel(ctx, x, 40, 110, 212, { edge, fill: on ? '#2a2050' : '#161028' }); if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(glow(48, '#7a5aff'), x + 7, 50); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      ctx.fillStyle = on ? '#3e3270' : '#241c40'; ctx.fillRect(x + 14, 120, 82, 5); ctx.save(); ctx.translate(x + 53, 121); ctx.scale(1.5, 1.5); drawRig(ctx, h.id, 0, 0, { pose: picked ? 'jump' : on ? 'run' : 'idle', f: on ? t / 5 : t / 12 }); ctx.restore();
      text(ctx, h.name, x + 55, 130, on ? '#fff' : '#a8a0d0', { align: 0.5 }); text(ctx, h.role, x + 55, 141, '#8a82b8', { align: 0.5 });
      ['VEL', 'VIDA', 'SALTO', 'DAÑO'].forEach((s, k) => { const y = 154 + k * 10; text(ctx, s, x + 8, y, '#a8a0d0', { outline: null }); for (let n = 0; n < 5; n++) { ctx.fillStyle = n < h.stats[k] ? ['#7df9ff', '#7dff9a', '#ffd75e', '#ff8a6a'][k] : '#0c0818'; ctx.fillRect(x + 46 + n * 11, y, 9, 6); } });
      text(ctx, h.abilName, x + 55, 198, '#ffd75e', { align: 0.5 }); lines(ctx, h.desc, x + 55, 211, 104, '#c8c0e8');
      if (this.cur[0] === i) text(ctx, this.coop ? 'P1' : '▼', x + (this.coop ? 14 : 55), 47, '#7df9ff', { align: 0.5 }); if (this.coop && this.cur[1] === i) text(ctx, 'P2', x + 97, 47, '#7dff9a', { align: 0.5 });
    });
    hint(ctx, this.coop ? 'P1: A/D elige, F confirma · P2: ←/→ elige, K confirma'.replace('←/→', 'flechas') : '◄ ► elegir · ENTER confirmar · ESC volver', 258);
    if (this.leave) { ctx.globalAlpha = Math.min(1, this.leave / 30); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 270); ctx.globalAlpha = 1; }
  }
  drawMap(ctx) {
    title(ctx, 'MAPA ESTELAR'); LEVELS.forEach((l, i) => { const x = 20 + (i % 5) * 88, y = 44 + (i > 4 ? 98 : 0), open = i <= save.reached, on = i === this.lvl; panel(ctx, x, y, 84, 92, { edge: on ? '#ffd75e' : '#4a3f7a', fill: on ? '#2a2050' : '#120c24' }); const p = planet(i, 22); ctx.globalAlpha = open ? 1 : 0.18; ctx.drawImage(p, x + 42 - (p.width >> 1), y + 34 - (p.height >> 1)); ctx.globalAlpha = 1; text(ctx, open ? `${i + 1}. ${l.planet}` : '???', x + 42, y + 74, open ? '#fff' : '#5a5478', { align: 0.5, outline: null }); });
    hint(ctx, `${LEVELS[this.lvl].name} · Partida nueva con 3 vidas`, 246);
  }
}
/** Tiny wrapped paragraph centered on x. */
import { wrap } from '../gfx/font.js';
export function lines(ctx, s, x, y, w, col, o = {}) { wrap(s, w).forEach((l, i) => text(ctx, l, x, y + i * (o.lh || 9), col, { align: 0.5, outline: null, ...o })); }

export class HowTo {
  constructor(game, back) { this.game = game; this.back = back; this.t = 0; this.page = 0; }
  update() { this.t++; const m = input.menu; if (m.back) { audio.sfx('back'); this.quit(); return; } if (m.ok || m.right || input.tap) { audio.sfx('move'); if (++this.page > 2) this.quit(); } if (m.left) this.page = Math.max(0, this.page - 1); }
  quit() { if (this.back) this.back(); else this.game.go('Title'); }
  draw(ctx) {
    const { t } = this; drawSpace(ctx, 4, t * 0.4, t); title(ctx, ['CONTROLES', 'ARMAS Y OBJETOS', 'CONSEJOS'][this.page]); panel(ctx, 20, 40, 440, 206);
    if (this.page === 0) {
      [['', 'SOLO', 'CO-OP P1', 'CO-OP P2', 'JOYSTICK'], ['Mover y apuntar', 'Flechas / WASD', 'WASD', 'Flechas', 'Stick / Cruz'], ['Disparar', 'Z / J', 'F', 'K / Num 1', 'X / RT'], ['Saltar', 'X / K / Espacio', 'G', 'L / Num 2', 'A'], ['Habilidad', 'C / L', 'H', 'I / Num 3', 'B'], ['Cambiar arma', 'V / Q', 'R', 'O / Num 0', 'Y'], ['Apuntar quieto', 'Shift', 'Shift izq.', 'Shift der.', 'LB / RB'], ['Pausa / Silencio', 'ESC o P / M', '', '', 'Start']].forEach((r, j) => r.forEach((c, i) => text(ctx, c, [30, 130, 226, 300, 382][i], 54 + j * 17, j === 0 ? '#ffd75e' : i === 0 ? '#7df9ff' : '#e8e4ff', { outline: null })));
      text(ctx, 'Abajo: agacharse · Abajo + salto: bajar de una plataforma', 240, 200, '#c8c0e8', { align: 0.5 }); text(ctx, 'En el celular aparecen los controles táctiles en pantalla', 240, 214, '#c8c0e8', { align: 0.5 });
    } else if (this.page === 1) {
      [['P', 'PRINT()', 'Infinito, confiable', '#6a7090'], ['M', 'MULTI-HILO', 'Cinco balas en abanico', '#e0703a'], ['L', 'LÁSER REGEX', 'Atraviesa todo', '#e0405a'], ['F', 'LANZALLAMAS', 'Corto y brutal', '#e8a020'], ['R', 'GIT PUSH -F', 'Cohete con explosión', '#5e8a4a'], ['A', 'AUTOPILOTO', 'Persigue enemigos', '#8a5ae0']].forEach(([l, n, d, c], i) => { const y = 52 + i * 24; ctx.drawImage(chip(l, c), 32, y); text(ctx, l, 43, y + 5, '#fff', { align: 0.5, outline: null }); text(ctx, n, 62, y, '#ffd75e'); text(ctx, d, 62, y + 10, '#c8c0e8', { outline: null }); });
      [['speed', 'OVERCLOCK', 'Más velocidad'], ['shield', 'PROTECCIÓN', 'Absorbe 3 golpes'], ['life', 'VIDA EXTRA', 'Una vida más'], ['heal', 'CAFÉ', 'Recupera energía'], ['coin', 'CRÉDITO', '100 = una vida'], ['gem', 'DIAMANTE', 'Vale 10 créditos']].forEach(([k, n, d], i) => { const y = 52 + i * 24, s = art(k, t / 8); ctx.drawImage(s, 262 - (s.width >> 1), y - 1); text(ctx, n, 280, y, '#7dff9a'); text(ctx, d, 280, y + 10, '#c8c0e8', { outline: null }); });
      text(ctx, 'Las armas especiales gastan TOKENS. Si se acaban, volvés al PRINT().', 240, 212, '#ff9ab0', { align: 0.5 }); text(ctx, 'Al perder una vida, perdés el arma.', 240, 226, '#ff9ab0', { align: 0.5 });
    } else ['Tenés 3 vidas por partida. Las banderas verdes guardan tu posición.', 'Después de un golpe sos invulnerable unos segundos: usalos.', 'Agachate para esquivar balas altas y mantené Shift para apuntar quieto.', 'El guardia con escudo solo baja la defensa cuando dispara.', 'Las líneas rojas avisan dónde va a caer un ataque.', 'Entre planetas pilotás la nave: juntá créditos para ganar vidas.', 'Cada jefe tiene su patrón. Miralo una vez, castigalo la segunda.'].forEach((s, i) => { text(ctx, '►', 34, 58 + i * 25, '#ffd75e'); text(ctx, s, 46, 58 + i * 25, '#e8e4ff', { outline: null }); });
    hint(ctx, `ENTER: seguir (${this.page + 1}/3) · ESC: volver`, 254);
  }
}

export class Options {
  constructor(game, back) {
    this.game = game; this.t = 0; this.back = back || (() => game.go('Title')); const bar = (v) => '●'.repeat(Math.round(v * 10)) + '·'.repeat(10 - Math.round(v * 10)), vol = (k) => (d) => { save[k] = Math.round(clamp(save[k] + d * 0.1, 0, 1) * 10) / 10; audio.setVolumes(save.music, save.sfx); persist(); }, flip = (k) => () => { save[k] = !save[k]; persist(); }, yes = (k) => () => (save[k] ? 'SÍ' : 'NO');
    this.menu = new Menu([{ label: 'MÚSICA', value: () => bar(save.music), adjust: vol('music') }, { label: 'EFECTOS', value: () => bar(save.sfx), adjust: vol('sfx') }, { label: 'SILENCIAR TODO', value: yes('muted'), adjust: () => game.toggleMute() }, { label: 'DIFICULTAD', value: () => DIFFS[save.diff].name, adjust: (d) => { save.diff = (save.diff + d + 3) % 3; persist(); } }, { label: 'LÍNEAS CRT', value: yes('crt'), adjust: flip('crt') }, { label: 'TEMBLOR DE PANTALLA', value: yes('shake'), adjust: flip('shake') }, { label: 'PANTALLA COMPLETA', run: () => game.fullscreen() }, { label: 'VOLVER', run: () => this.back() }], { y: 66, gap: 20, w: 250 });
  }
  update() { this.t++; if (input.menu.back) { audio.sfx('back'); this.back(); return; } this.menu.update(); }
  draw(ctx) { drawSpace(ctx, 8, this.t * 0.4, this.t); title(ctx, 'OPCIONES'); panel(ctx, 90, 48, 300, 186); this.menu.draw(ctx, this.t); hint(ctx, this.menu.i === 3 ? DIFFS[save.diff].desc : '◄ ► ajustar · ESC volver', 246); }
}

export class Ranking {
  constructor(game, { mark = -1, demo } = {}) { this.game = game; this.mark = mark; this.demo = demo; this.t = 0; if (!demo) audio.music('select'); }
  update() { this.t++; if ((this.t > 20 && (input.any || input.menu.back)) || (this.demo && this.t > 600)) { audio.sfx('back'); this.game.go('Title'); } }
  draw(ctx) {
    drawSpace(ctx, 9, this.t * 0.4, this.t); title(ctx, 'RANKING DE CRÉDITOS'); panel(ctx, 70, 42, 340, 196);
    topTen().forEach((r, i) => { const y = 54 + i * 18, me = i === this.mark; if (this.t < i * 4) return; if (me && this.t % 20 < 12) { ctx.fillStyle = '#4a3a80'; ctx.fillRect(76, y - 5, 328, 16); } const c = me ? '#7dff9a' : ['#ffd75e', '#dfe6f2', '#e0a070'][i] || '#a8a0d0'; text(ctx, `${i + 1}`, 98, y, c, { align: 1 }); ctx.save(); ctx.beginPath(); ctx.rect(108, y - 7, 26, 17); ctx.clip(); drawRig(ctx, HEROES[r.hero].id, 120, y + 27, { pose: 'idle', noArm: true }); ctx.restore(); text(ctx, r.name, 146, y, c); text(ctx, `NIVEL ${r.level}`, 230, y, '#8a82b8'); text(ctx, r.score.toLocaleString('es-AR'), 394, y, c, { align: 1 }); });
    hint(ctx, 'Se guarda en este navegador · Presioná una tecla para volver', 250);
  }
}
