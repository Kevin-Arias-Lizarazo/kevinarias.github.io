// NEON FANG - scenes, menus and the fixed 60 Hz loop
import { VIEW_W as W, VIEW_H as H, clamp } from './sim/constants.js';
import { Game } from './sim/game.js';
import { HEROES } from './sim/hero.js';
import { LEVELS } from './sim/levels.js';
import { Input } from './core/input.js';
import { AudioSys } from './core/audio.js';
import { Save } from './core/save.js';
import { Renderer } from './gfx/render.js';
import { makeBackdrop, drawWeather } from './gfx/scenery.js';
import { figure, namedPose, OX, OY } from './gfx/rig.js';
import { text } from './gfx/font.js';
import { silhouette, mix } from './gfx/pix.js';

const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const input = new Input(document.getElementById('touch')), audio = new AudioSys(Save.get('muted')), view = new Renderer(ctx);
input.onFirst = () => audio.unlock();

let scene = 'title', t = 0, idx = 0, game = null, frame = 0, players = 1, picks = [0, 1], picking = 0, startLevel = 0, entry = null, rankPos = -1, page = 0, wipe = 0, paused = 0;
const backs = {}, back = (n) => (backs[n] ??= makeBackdrop(n));
const go = (s) => { scene = s; t = 0; idx = 0; wipe = 14; };
const T = (s, x, y, o) => text(ctx, s, x, y, o), C = (s, y, o) => text(ctx, s, W / 2, y, { al: 'c', ...o });
const rect = (x, y, w, h, c, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); ctx.globalAlpha = 1; };
const DIFF = ['facil', 'normal', 'dificil'];
const touch = matchMedia('(pointer:coarse)').matches;

function start(level) {
  const ids = picks.slice(0, players).map((i) => HEROES[i].id);
  game = new Game({
    heroes: ids, level, tutorial: true, difficulty: Save.get('difficulty'), seed: (Date.now() & 0xffff) | 1,
    on(type, d) {
      if (type === 'sfx') audio.sfx(d);
      else if (type === 'music') audio.play(d);
      else if (type === 'level') { audio.play('l' + d); Save.set('resume', d); if (d + 1 > Save.get('unlocked')) Save.set('unlocked', d + 1); }
      else if (type === 'fatality') audio.play('finish');
      else if (type === 'gameover' || type === 'victory') finish(type);
    },
  });
  go('play');
}
function finish(kind) {
  const score = game.score(); audio.play(kind); if (kind === 'victory') Save.set('resume', 0);
  entry = { score, hero: game.heroes.map((h) => h.def.name).join('+'), level: game.levelIndex + 1, won: kind === 'victory', name: [...Save.get('name')] };
  rankPos = -1; go(kind);
}
const menu = (m, n) => { if (m.up) { idx = (idx + n - 1) % n; audio.sfx('move'); } if (m.down) { idx = (idx + 1) % n; audio.sfx('move'); } };
const toggleMute = () => Save.set('muted', audio.toggle());
function options(items, x, y, step = 13) {
  items.forEach((s, i) => { const on = i === idx; if (on) { rect(x - 74, y + i * step - 4, 148, 12, '#ff2a7a', 0.32 + Math.sin(frame * 0.12) * 0.1); T('>', x - 68 + Math.sin(frame * 0.2) * 1.5, y + i * step, { c: '#ffe14d' }); } T(s, x, y + i * step, { al: 'c', c: on ? '#ffffff' : '#a8a0d0' }); });
}
function portrait(id, x, y, sc, pose = 'idle', face = 1, tint = null, clock = frame) {
  const im = figure(id, namedPose(pose, clock, { def: { id }, flip: 0 }), clock); ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(sc * face, sc); ctx.drawImage(tint ? silhouette(im, tint) : im, -OX, -OY); ctx.restore();
}

// ------------------------------------------------------------------ scenes
const SCENES = {
  title(m) {
    const items = ['1 JUGADOR', '2 JUGADORES CO-OP', 'CONTROLES Y COMBOS', 'RANKING', 'DIFICULTAD: ' + Save.get('difficulty'), 'SONIDO: ' + (audio.muted ? 'NO' : 'SI')];
    menu(m, items.length);
    const cycle = (d) => { Save.set('difficulty', DIFF[(DIFF.indexOf(Save.get('difficulty')) + d + 3) % 3]); audio.sfx('move'); };
    if (idx === 4 && (m.left || m.right)) cycle(m.left ? -1 : 1);
    if (m.ok) {
      audio.sfx('ok');
      if (idx < 2) { players = idx + 1; picking = 0; startLevel = Save.get('resume'); go('select'); return; }
      if (idx === 2) { page = 0; go('help'); return; } if (idx === 3) { go('ranking'); return; } if (idx === 4) cycle(1); if (idx === 5) toggleMute();
    }
    back('city')(ctx, frame * 0.7, 24); drawWeather(ctx, 'city', frame, frame * 0.7);
    rect(0, 186, W, 30, '#0a0420'); rect(0, 185, W, 1, '#ff2a7a'); for (let i = 0; i < 12; i++) rect(((i * 40 - frame * 1.6) % 480 + 480) % 480 - 40, 191 + (i % 3) * 7, 26, 1, '#5a2a8a');
    portrait('bruta', 34, 186, 1.5, 'run'); portrait('volt', 78, 186, 1.5, 'sprint'); portrait('rin', 344, 186, 1.5, 'run', -1);
    const sl = Math.min(1, t / 26), e = 1 - (1 - sl) ** 3, gl = frame % 190 < 7 ? (Math.random() - 0.5) * 7 : 0;
    T('NEON', W / 2 - 6 - (1 - e) * 260 + gl, 20, { al: 'r', sc: 6, grad: ['#8af4ff', '#1a8aff'], o: '#0a0430' }); T('FANG', W / 2 + 8 + (1 - e) * 260 - gl, 20, { sc: 6, grad: ['#ffb0e0', '#ff1a6a'], o: '#0a0430' });
    if (sl === 1) { const q = (frame * 4) % 700; for (let y = 0; y < 32; y++) rect(q - y * 0.7, 18 + y, 9, 1, '#ffffff', 0.35); }
    C('CORRE. GOLPEA. REMATA.', 62, { c: '#ffe14d' });
    rect(W / 2 - 80, 80, 160, 86, '#0c0420', 0.72); options(items, W / 2, 88);
    C(touch ? 'PAD: MOVER   A: OK' : 'FLECHAS / WASD + ENTER    F: PANTALLA COMPLETA    M: SONIDO', 196, { c: '#c8b8f0' }); C('GENTLEMAN GAME JAM', 206, { c: '#7a6aa8' });
  },

  select(m) {
    const cur = picks[picking], n = HEROES.length, max = Save.get('unlocked');
    if (m.left || m.right) { picks[picking] = (cur + (m.left ? n - 1 : 1)) % n; audio.sfx('move'); }
    if ((m.up || m.down) && max > 1) { startLevel = (startLevel + (m.up ? 1 : max - 1)) % max; audio.sfx('move'); }
    if (m.back) { audio.sfx('back'); if (picking) picking = 0; else { go('title'); return; } }
    if (m.ok && t > 8) { audio.sfx('ok'); if (picking + 1 < players) picking++; else { start(startLevel); return; } }
    back('fortress')(ctx, frame * 0.3, 24, 0.35);
    HEROES.forEach((h, i) => {
      const x = 8 + i * 125, on = picks[picking] === i, taken = players > 1 && picking === 1 && picks[0] === i; rect(x, 20, 118, 140, on ? mix(h.color, '#0a0420', 0.72) : '#120828', 0.9); const b = on ? h.color : '#3a2c5c'; rect(x, 20, 118, 1, b); rect(x, 159, 118, 1, b); rect(x, 20, 1, 140, b); rect(x + 117, 20, 1, 140, b);
      if (on) { const p = ['idle', 'p1', 'p2', 'p3', 'win'][Math.floor(frame / 26) % 5]; rect(x + 20, 96, 78, 2, h.color, 0.5); portrait(h.id, x + 59, 97, 1.8, p, 1, null, p === 'idle' || p === 'win' ? frame : (frame % 26) * 0.7); } else portrait(h.id, x + 59, 97, 1.8, 'idle', 1, '#3a2c5c', 0);
      T(h.name, x + 59, 104, { al: 'c', sc: 2, c: on ? h.color : '#7a6aa8' }); T(h.title, x + 59, 118, { al: 'c', c: on ? '#ffffff' : '#5a4a80' });
      Object.entries(h.stats).forEach(([k, v], j) => { T(k, x + 6, 129 + j * 10, { c: on ? '#c8d8ff' : '#5a4a80' }); for (let q = 0; q < 5; q++) rect(x + 68 + q * 9, 129 + j * 10, 7, 5, q < v ? (on ? h.color : '#5a4a80') : '#241640'); });
      if (taken) T('P1', x + 5, 25, { c: '#8af4ff' });
    });
    C(players > 1 ? `JUGADOR ${picking + 1}: ELIGE TU LUCHADOR` : 'ELIGE TU LUCHADOR', 6, { c: picking ? '#ffb03a' : '#8af4ff' });
    const h = HEROES[picks[picking]]; C(`${h.passive.name}: ${h.passive.text}`, 166, { c: '#ffe14d' }); C(`ESPECIAL: ${h.special.name}   TECNICA: ${h.cmd.name}`, 177, { c: '#c8d8ff' });
    C(max > 1 ? `↑↓ NIVEL INICIAL: ${startLevel + 1} - ${LEVELS[startLevel].name}` : 'CADA ZONA LIBERADA QUEDA GUARDADA', 190, { c: '#5affb0' }); C(touch ? '← → ELEGIR   A: OK   B: VOLVER' : '← → ELEGIR    ENTER: PELEAR    ESC: VOLVER', 203, { c: '#a8a0d0' });
  },

  help(m) {
    if (m.left || m.right || m.ok) { page = (page + (m.left ? 3 : 1)) % 4; audio.sfx('move'); } if (m.back) { audio.sfx('back'); go('title'); return; }
    back('lab')(ctx, frame * 0.4, 24, 0.55); C(['CONTROLES', 'COMBOS Y TECNICAS', 'POTENCIADORES', 'PUNTOS FUERTES'][page], 10, { sc: 2, grad: ['#ffffff', '#5affb0'] });
    const row = (a, b, i, c = '#ffe14d') => { T(a, 18, 32 + i * 12, { c }); T(b, 166, 32 + i * 12); };
    if (page === 0) { T('ACCION', 18, 32, { c: '#8a7ab8' }); T('1P', 108, 32, { c: '#8af4ff' }); T('P1 CO-OP', 180, 32, { c: '#8af4ff' }); T('P2 CO-OP', 246, 32, { c: '#ffb03a' }); T('MANDO', 330, 32, { c: '#ff8ad8' });
      [['MOVER', 'FLECHAS/WASD', 'WASD', 'FLECHAS', 'STICK'], ['SALTAR', 'ESPACIO', 'ESPACIO', '0 / O', 'A'], ['GOLPE', 'J / Z', 'F', '1 / J', 'X'], ['G. FUERTE', 'K / X', 'G', '2 / K', 'Y'], ['ESPECIAL', 'L / C', 'H', '3 / L', 'B'], ['BLOQUEO', 'I / SHIFT', 'R', '4 / I', 'LB RB'], ['FATALITY', 'U / V', 'T', '5 / U', 'LT RT'], ['PAUSA', 'ESC / P', '', '', 'START'], ['SONIDO', 'M', '', '', '']].forEach((r, i) => { const y = 46 + i * 13; if (i % 2) rect(12, y - 4, 360, 12, '#ffffff', 0.05); [18, 90, 180, 246, 330].forEach((x, j) => T(r[j], x, y, { c: j ? '#ffffff' : '#ffe14d' })); }); C('P2: TECLADO NUMERICO O LETRAS. MANTEN → PARA CORRER', 170, { c: '#c8d8ff' }); }
    if (page === 1) [['BLOQUEO + → →', 'TELETRANSPORTE DETRAS DEL RIVAL'], ['...Y GOLPE', 'CRITICO: EL DOBLE DE DAÑO'], ['GOLPE x3', 'COMBO: DEJA MAREADO AL RIVAL'], ['FATALITY', 'PIDE LA BARRA LLENA (VER PAGINA 4)'], ['GOLPE x1-2 + FUERTE', 'CIERRA EL COMBO CON UN MAZAZO'], ['↓ → + GOLPE', 'TECNICA PROPIA (25 DE ENERGIA)'], ['CORRIENDO + GOLPE', 'EMBESTIDA QUE SIGUE EN COMBO'], ['CORRIENDO + FUERTE', 'DESLIZAMIENTO QUE ELEVA'], ['↑ + GOLPE, SALTO', 'GANCHO Y COMBO EN EL AIRE'], ['EN EL AIRE + FUERTE', 'PICADA CON ONDA DE CHOQUE'], ['↓ + GOLPE', 'BARRIDA    (↓ + SALTAR: BAJAR)'], ['BLOQUEO JUSTO', 'PARRY: DEVUELVE PROYECTILES']].forEach(([a, b], i) => row(a, b, i));
    if (page === 2) [['♥ SALUD', '+40 DE VIDA', '#ff6a8a'], ['+ VIDA', 'UNA VIDA EXTRA', '#5aff7a'], ['> VELOCIDAD', '12 SEGUNDOS MAS RAPIDO', '#ffe14d'], ['# ESCUDO', '12 SEGUNDOS CON 60% MENOS DAÑO', '#7fffd0'], ['E ENERGIA', 'LLENA LA BARRA DE ESPECIAL', '#5ad0ff'], ['K L M ARMAS', 'KATANA, LANZA Y MAZO. SE ROMPEN CON EL USO', '#ffb03a'], ['GUARDIAN CON ESCUDO', 'TELETRANSPORTATE A SU ESPALDA', '#7fe8ff'], ['MAS DE 9 GOLPES', 'LOS ENEMIGOS VALEN EL DOBLE', '#ffffff']].forEach(([a, b, c], i) => row(a, b, i, c));
    if (page === 3) { HEROES.forEach((h, i) => { T(h.name, 18, 32 + i * 21, { c: h.color }); T(`${h.passive.name}: FATALITY ${h.fatality}`, 60, 32 + i * 21); T(h.passive.text, 60, 41 + i * 21, { c: '#a8c8e8' }); }); [['KATANA', 'LA MAS RAPIDA. CADA CORTE DEJA SANGRANDO', 'DAÑO MODERADO', '#dfe8f8'], ['LANZA', 'EL MAYOR ALCANCE. PEGA FUERTE CON LA PUNTA', 'A CORTA DISTANCIA HACE MUCHO MENOS DAÑO', '#ffb03a'], ['MAZO', 'EL DOBLE DE DAÑO. DESTROZA GUARDIAS', 'LENTO Y DE POCO ALCANCE', '#ff7a4a']].forEach(([a, b, d, c], i) => { const y = 102 + i * 23; T(a, 18, y, { c }); T('+ ' + b, 60, y, { c: '#5affb0' }); T('- ' + d, 60, y + 9, { c: '#ff8a8a' }); }); C('LA FATALITY GASTA TODA LA BARRA. JEFES: CON 8% DE VIDA', 178, { c: '#ffe14d' }); }
    C(`← PAGINA ${page + 1}/4 →      ESC: VOLVER`, 202, { c: '#a8a0d0' });
  },

  ranking(m) {
    if (m.back || (m.ok && t > 8)) { audio.sfx('back'); go('title'); return; }
    back('space')(ctx, frame * 0.4, 24, 0.3); C('SALON DE LA RESISTENCIA', 14, { sc: 2, grad: ['#fff0a0', '#ff8a2a'] }); const r = Save.ranking();
    if (!r.length) C('AUN NO HAY PUNTAJES. SE EL PRIMERO.', 96, { c: '#c8d8ff' });
    r.forEach((e, i) => { const y = 48 + i * 17, c = i === rankPos && frame % 20 < 10 ? '#ffffff' : ['#ffe14d', '#d8e4f4', '#e8a06a'][i] ?? '#a8a0d0'; rect(30, y - 5, W - 60, 14, '#ffffff', i % 2 ? 0.04 : 0.09); T(`${i + 1}`, 40, y, { c }); T(e.name, 60, y, { c }); T(String(e.score).padStart(7, '0'), 150, y, { al: 'r', c }); T(e.hero, 166, y, { c }); T(e.won ? '¡VICTORIA!' : 'NIVEL ' + e.level, W - 40, y, { al: 'r', c: e.won ? '#5affb0' : c }); });
    C('ENTER: VOLVER', 200, { c: '#a8a0d0' });
  },

  play(m) {
    if (m.pause && !game.cine) { audio.sfx('back'); go('pause'); wipe = 0; return; }
    if (!game.cine && audio.name === 'finish' && game.phase === 'play' && !game.foes.some((e) => e.isBoss && e.dizzy > 0)) audio.play(game.boss && !game.boss.dead ? (game.level.boss === 'devorador' ? 'final' : 'boss') : 'l' + game.levelIndex);
    if (m.skip && game.tut && game.phase === 'play' && !game.cine) { audio.sfx('ok'); game.tut.finish(false); }
    view.device = input.device === 'keyboard' && players > 1 ? 'coop' : input.device;
    game.update(input.players(players)); if (scene === 'play') view.draw(game, frame);
  },
  pause(m) {
    const items = ['CONTINUAR', 'REINICIAR NIVEL', 'SONIDO: ' + (audio.muted ? 'NO' : 'SI'), 'SALIR AL MENU']; if (game.tut) items.push('OMITIR ENTRENAMIENTO'); menu(m, items.length);
    if (m.back || (m.pause && !m.ok)) { scene = 'play'; return; }
    if (m.ok && t > 6) { audio.sfx('ok'); if (idx === 0) { scene = 'play'; return; } if (idx === 1) { start(game.levelIndex); return; } if (idx === 2) toggleMute(); if (idx === 4) { game.phase = 'play'; game.tut.finish(false); scene = 'play'; return; } if (idx === 3) { game = null; audio.play('title'); go('title'); return; } }
    view.draw(game, frame); rect(0, 0, W, H, '#0a0420', 0.7); C('PAUSA', 46, { sc: 3, grad: ['#ffffff', '#5ae0ff'] }); options(items, W / 2, 84, 15);
    const h = game.heroes[0].def; C(`TECNICA (↓ → GOLPE): ${h.cmd.name}`, 160, { c: h.color }); C('BLOQUEO + → → : TELETRANSPORTE', 172, { c: '#c8d8ff' }); C('REINICIAR EMPIEZA EL NIVEL CON 3 VIDAS Y PUNTAJE EN CERO', 192, { c: '#8a7ab8' });
  },

  gameover(m) { endScreen(m, false); },
  victory(m) { endScreen(m, true); },
};

const END = ['EL DEVORADOR CAYO Y SU BOVEDA SE ABRIO.', 'LA CHISPA ROBADA VOLVIO A TODAS LAS ZONAS:', 'A LOS TALLERES, A LAS CALLES, A LA SELVA.', 'EN FANGEA YA NADIE LE COBRA A NADIE', 'POR IMAGINAR.'];
function endScreen(m, won) {
  const q = Save.qualifies(entry.score) && rankPos < 0, show = t > (won ? 330 : 80);
  if (q && show) { // arcade initials
    const L = entry.name, A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; if (m.up || m.down) { L[idx] = A[(A.indexOf(L[idx]) + (m.up ? 1 : A.length - 1)) % A.length]; audio.sfx('move'); } if (m.left || m.right) { idx = clamp(idx + (m.left ? -1 : 1), 0, 2); audio.sfx('move'); }
    if (m.ok) { audio.sfx('ok'); if (idx < 2) idx++; else { const name = L.join(''); Save.set('name', name); rankPos = Save.add({ ...entry, name }); go('ranking'); audio.play('title'); return; } }
  } else if (m.ok && !q && t > 60) { go('title'); audio.play('title'); return; } else if (m.ok && t > 20 && !show) t = 330;
  if (won) {
    back('jungle')(ctx, frame * 0.4, 24, 0.12); drawWeather(ctx, 'jungle', frame, 0); rect(0, 188, W, 28, '#0a1c24'); HEROES.forEach((h, i) => portrait(h.id, 118 + i * 74, 189, 1.6, game.heroes.some((q2) => q2.def.id === h.id) ? 'win' : 'idle'));
    C('¡VICTORIA!', 14, { sc: 4, grad: ['#fff8c0', '#ff9a2a'] }); if (!show) { END.forEach((s, i) => { ctx.globalAlpha = clamp((t - 30 - i * 48) / 24, 0, 1); C(s, 54 + i * 13); }); ctx.globalAlpha = 1; }
  } else { back('fortress')(ctx, frame * 0.2, 24, 0.5); C('GAME OVER', 38, { sc: 4, grad: ['#ff8a8a', '#a80a2a'] }); portrait(game.heroes[0].def.id, W / 2, 196, 2, 'down', 1, null, 40); }
  if (won && !show) return;
  const y = won ? 52 : 78; rect(W / 2 - 124, y - 6, 248, 74, '#0a0420', 0.8); C(`PUNTAJE ${String(entry.score).padStart(7, '0')}`, y, { sc: 2, c: '#ffe14d' }); C(`FATALITIES ${game.heroes.reduce((a, h) => a + h.fatalities, 0)}   MEJOR COMBO ${Math.max(...game.heroes.map((h) => h.bestCombo))}   NIVEL ${entry.level}`, y + 18, { c: '#c8d8ff' });
  if (q) { C('¡NUEVO RECORD! TUS INICIALES:', y + 31, { c: '#5affb0' }); entry.name.forEach((c, i) => { T(c, W / 2 - 36 + i * 28, y + 44, { sc: 3, c: i === idx ? (frame % 20 < 12 ? '#ffffff' : '#ff2a7a') : '#8a7ab8' }); }); } else C('ENTER: VOLVER AL MENU', y + 44, { c: '#a8a0d0' });
}

// ------------------------------------------------------------------ loop
function step() {
  frame++; t++; const m = input.menu(); if (m.mute) toggleMute();
  if (m.full && scene === 'title') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
  ctx.imageSmoothingEnabled = false; SCENES[scene](m); input.endFrame(); audio.tick();
  if (wipe > 0) { wipe--; const k = wipe / 14; for (let i = 0; i < 12; i++) rect(0, i * 18, W * clamp(k * 1.6 - i * 0.05, 0, 1), 18, '#0a0420'); }
}
input.onBlur = () => { if (scene === 'play') { scene = 'pause'; t = 0; idx = 0; } };
let last = 0, acc = 0;
function loop(now) {
  requestAnimationFrame(loop); acc += Math.min(100, now - last); last = now; let n = 0;
  while (acc >= 1000 / 60 && n < 4) { acc -= 1000 / 60; n++; step(); } if (n === 4) acc = 0;
}
audio.play('title');
const q = new URLSearchParams(location.search); // ?level=3&hero=rin jumps straight into a zone
if (q.has('level')) { picks[0] = Math.max(0, HEROES.findIndex((h) => h.id === q.get('hero'))); start(clamp(Number(q.get('level')) - 1 || 0, 0, LEVELS.length - 1)); }
if (q.has('debug')) window.__nf = { get game() { return game; }, get scene() { return scene; }, step, input };
requestAnimationFrame(loop);
