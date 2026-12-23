import { W, H } from './core/util.js';
import { audio } from './core/audio.js';
import { input } from './core/input.js';
import { save, persist } from './core/save.js';
import { Player } from './sim/player.js';
import { DIFFS } from './sim/data.js';
import { Title, Select, HowTo, Options, Ranking } from './scenes/menus.js';
import { Story } from './scenes/story.js';
import { Travel } from './scenes/travel.js';
import { Play, GameOver, Victory } from './scenes/play.js';
import { tapBack } from './scenes/ui.js';
import { text } from './gfx/font.js';

const SCENES = { Title, Select, HowTo, Options, Ranking, Story, Travel, Play, GameOver, Victory };
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d', { alpha: false });
canvas.width = W; canvas.height = H;

const game = {
  scene: null, run: null, note: 0,
  go(name, ...args) { input.setTouchVisible(false); this.pending = () => { this.scene = new SCENES[name](this, ...args); this.name = name; }; },
  /** Every run starts with three lives and no score, whatever the starting planet. */
  newRun(heroes, level = 0, retry = false) {
    this.run = { heroes, level, diff: save.diff, players: heroes.map((h, i) => new Player(h, i, DIFFS[save.diff])) }; input.coop = heroes.length > 1;
    if (level === 0 && !retry) this.go('Story', 'intro', () => this.go('Travel')); else if (retry) this.go('Play'); else this.go('Travel');
  },
  nextLevel() { if (this.run.level >= 9) this.go('Story', 'ending', () => this.go('Victory')); else { this.run.level++; this.go('Travel'); } },
  toggleMute() { save.muted = !save.muted; audio.setMuted(save.muted); persist(); this.note = 70; },
  fullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); },
};

function resize() {
  const s = Math.min(innerWidth / W, innerHeight / H), whole = Math.floor(s * devicePixelRatio) / devicePixelRatio, k = whole >= 1 && whole / s > 0.86 ? whole : s;
  canvas.style.width = `${Math.floor(W * k)}px`; canvas.style.height = `${Math.floor(H * k)}px`;
}
addEventListener('resize', resize); resize();
input.init(canvas); input.tapOk = false; audio.setVolumes(save.music, save.sfx); audio.setMuted(save.muted);
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => audio.unlock());
const autoPause = () => { if (game.name === 'Play') game.scene.pause(); };
addEventListener('blur', autoPause); document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });

let scan; const crt = () => { if (!scan) { scan = document.createElement('div'); scan.className = 'crt'; document.body.append(scan); } scan.hidden = !save.crt; const r = canvas.getBoundingClientRect(); Object.assign(scan.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, backgroundSize: `100% ${r.height / H}px` }); };

function tick() {
  if (game.pending) { const p = game.pending; game.pending = null; p(); }
  input.poll(); if (['Select', 'HowTo', 'Options', 'Ranking'].includes(game.name) || game.scene.sub) tapBack(); if (input.menu.mute) game.toggleMute(); game.scene.update(); if (game.note) game.note--;
}
const STEP = 1000 / 60; let last = performance.now(), acc = 0, n = 0;
function frame(now) {
  acc += Math.min(now - last, 100); last = now;
  // Snap near-60 Hz displays to one step per frame so motion stays even
  if (Math.abs(acc - STEP) < 1.2) acc = STEP;
  while (acc >= STEP) { tick(); acc -= STEP; }
  ctx.imageSmoothingEnabled = false; game.scene.draw(ctx); if (game.note) text(ctx, save.muted ? 'SONIDO: NO' : 'SONIDO: SÍ', 240, 60, '#fff', { align: 0.5 });
  if (n++ % 30 === 0) crt(); requestAnimationFrame(frame);
}
game.scene = new Title(game); game.name = 'Title';
// Development hook, e.g. ?level=3&hero=1&x=900 or ?level=3&boss
const q = new URLSearchParams(location.search);
if (q.has('level')) { game.newRun((q.get('hero') || '0').split(',').map(Number), Number(q.get('level')) - 1, true); }
if (q.has('scene')) game.go(q.get('scene'), ...(q.get('scene') === 'Story' ? ['intro', () => game.go('Title')] : []));
if (q.has('boss') || q.has('x')) { const go = game.pending; game.pending = () => { go(); const w = game.scene.world, A = w.level.arena, x = q.has('boss') ? A.x + 80 : Number(q.get('x')); w.to('play'); w.players.forEach((p) => { [p.x, p.y] = [x, q.has('boss') ? A.gy : w.floorAt(x)]; p.safeX = p.x; p.safeY = p.y; }); w.cam.x = Math.min(A.x, Math.max(0, x - 200)); w.cam.y = Math.max(0, Math.min(w.map.h - H, w.players[0].y - 178)); }; }
window.oot = game; requestAnimationFrame(frame);
