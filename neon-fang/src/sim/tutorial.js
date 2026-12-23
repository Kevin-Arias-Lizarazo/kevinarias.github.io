// NEON FANG - guided start of level 1: lessons that wait until the move is really performed.
// `keys` are action names; the renderer turns them into the labels of the device in use.
import { clamp, sign, cx } from './constants.js';

const ROOM = 22 * 16; // training room width, closed by an energy gate
const move = (...n) => (h) => h.st === 'atk' && n.includes(h.move) && h.hitSet.size > 0;

export const LESSONS = [
  { id: 'walk', name: 'MOVERSE', keys: ['left', '/', 'right'], text: 'CAMINA HACIA LOS LADOS', pose: 'run', done: (h, m) => { m.d = (m.d ?? 0) + (h.st === 'free' ? Math.abs(h.vx) : 0); return m.d > 70; } },
  { id: 'run', name: 'CORRER', keys: ['hold', 'right'], text: 'MANTEN LA DIRECCION Y ARRANCAS A CORRER', pose: 'sprint', done: (h, m) => { m.n = h.dash ? (m.n ?? 0) + 1 : m.n ?? 0; return m.n > 22; } },
  { id: 'jump', name: 'SALTAR', keys: ['jump'], text: 'MANTEN PARA SALTAR MAS ALTO', pose: 'jump', done: (h) => !h.onGround && h.vy < 0 && h.st === 'free' },
  { id: 'crouch', name: 'AGACHARSE', keys: ['down'], text: 'ESQUIVA LOS ATAQUES ALTOS', pose: 'crouch', done: (h, m) => { m.n = h.anim === 'crouch' ? (m.n ?? 0) + 1 : 0; return m.n > 14; } },
  { id: 'combo', name: 'COMBO DE 3 GOLPES', keys: ['punch', 'punch', 'punch'], text: 'GOLPEA SEGUIDO AL MUÑECO. EL TERCERO LO MAREA', pose: ['p1', 'p2', 'p3'], done: move('p3') },
  { id: 'heavy', name: 'GOLPE FUERTE', keys: ['heavy'], text: 'LENTO PERO ROMPE LA GUARDIA', pose: 'hv', done: move('hv') },
  { id: 'upper', name: 'GANCHO', keys: ['up', '+', 'punch'], text: 'LANZA AL RIVAL POR EL AIRE', pose: 'up', done: move('up') },
  { id: 'block', name: 'BLOQUEAR', keys: ['hold', 'block'], text: 'MIRA AL RIVAL Y AGUANTA SU GOLPE. JUSTO A TIEMPO: PARRY', pose: 'block', attack: true, done: (h, m) => h.blocks > m.blocks },
  { id: 'blink', name: 'TELETRANSPORTE', keys: ['hold', 'block', '+', 'fwd', 'fwd'], text: 'APARECES DETRAS. EL PROXIMO GOLPE HACE DOBLE DAÑO', pose: 'blink', done: (h) => h.st === 'blink' },
  { id: 'special', name: 'ATAQUE ESPECIAL', keys: ['special'], text: 'GASTA MEDIA BARRA DE ENERGIA (SP)', pose: 'special', done: (h) => h.st === 'special' },
  { id: 'cmd', name: 'TECNICA SECRETA', keys: ['down', '>', 'fwd', '>', 'punch'], text: 'UNA TECLA TRAS OTRA, EN ORDEN Y RAPIDO', pose: 'cmd', done: (h) => h.st === 'cmd' },
  { id: 'fatality', name: 'FATALITY', keys: ['fatality'], text: 'MAREADO O CON -20 DE VIDA. PIDE LA BARRA LLENA', pose: 'fatal', dizzy: true, done: (h, m) => h.fatalities > m.fatalities },
];
const byId = (id) => LESSONS.find((l) => l.id === id);

// reminders shown after the training room, chosen by what is happening on screen
const TIPS = {
  weapon: { id: 'weapon', name: 'ARMAS', keys: ['punch'], text: 'KATANA: SANGRADO. LANZA: ALCANCE. MAZO: DAÑO', pose: 'p1' },
  slide: { id: 'slide', name: 'DESLIZAMIENTO', keys: ['hold', 'right', '+', 'heavy'], text: 'CORRIENDO, GOLPE FUERTE PASA POR ABAJO Y LEVANTA', pose: 'slide' },
  dive: { id: 'dive', name: 'PICADA', keys: ['jump', '>', 'heavy'], text: 'EN EL AIRE, CAE CON ONDA DE CHOQUE', pose: 'dive' },
  guard: { ...byId('blink'), id: 'guard', name: '¡ESTA BLOQUEANDO!', text: 'APARECE A SU ESPALDA O USA GOLPE FUERTE' },
  finish: { ...byId('fatality'), id: 'finish', name: '¡REMATALO!', text: 'SIN DEFENSA: ACERCATE Y EJECUTALO' },
};
export function tipFor(g) {
  const h = g.living()[0]; if (!h || g.phase !== 'play') return null;
  if (h.energy >= 100 && g.foes.some((e) => g.executable(e) && Math.abs(cx(e) - cx(h)) < 130)) return TIPS.finish;
  if (g.boss) return g.boss.s === 'guard' ? TIPS.guard : null;
  const c = cx(h) / 16;
  return c < 23 ? null : c < 37 ? TIPS.slide : c < 50 ? TIPS.weapon : c > 62 && c < 74 ? TIPS.dive : null;
}

export class Tutorial {
  constructor(g) { this.g = g; this.i = 0; this.okT = 0; this.t = 0; this.gate = ROOM; g.world.lock = { x0: 0, x1: ROOM }; this.enter(); }
  get total() { return LESSONS.length; }
  get lesson() { return LESSONS[this.i]; }
  enter() { this.t = 0; this.okT = 0; this.memo = this.g.heroes.map((h) => ({ blocks: h.blocks, fatalities: h.fatalities })); }

  update() {
    const g = this.g, L = this.lesson, heroes = g.living(); this.t++;
    for (const h of heroes) { if (h.st === 'dead') continue; h.hp = h.maxHp; h.lives = Math.max(h.lives, 3); if (h.st !== 'special' && h.st !== 'cmd') h.energy = 100; }
    this.dummy(L);
    if (this.okT > 0) { // short celebration, then the next lesson once everybody is back on guard
      if (++this.okT > 44 && heroes.every((h) => h.st === 'free')) { if (this.i === LESSONS.length - 1) { this.finish(true); return; } this.i++; this.enter(); }
    } else if (g.heroes.some((h, k) => !h.out && L.done(h, this.memo[k]))) { this.okT = 1; g.sfx('checkpoint'); }
  }

  dummy(L) {
    const g = this.g, h = g.living()[0]; let d = this.d;
    if (!d || d.dead) {
      if (this.okT > 0 || !h) return;
      d = this.d = g.addFoe('dummy', cx(h) < ROOM / 2 ? ROOM - 90 : 90, 12 * 16); g.fx({ k: 'spawn', x: cx(d), y: 12 * 16, color: '#ffc83a', life: 30 });
    }
    d.x = clamp(d.x, 8, ROOM - 26); d.attack = !!L.attack && !this.okT;
    if (L.dizzy && !this.okT) { d.hp = 1; d.dizzy = 60; } else if (!g.cine && !d.dizzy) d.hp = d.maxHp;
  }

  finish(done) {
    const g = this.g; g.tut = null; g.world.lock = null;
    if (this.d && !this.d.dead) { this.d.dead = true; g.explode(cx(this.d), this.d.y + 14, 0, 0, true); }
    for (const h of g.heroes) Object.assign(h, { score: 0, fatalities: 0, combo: 0, comboT: 0, bestCombo: 0, energy: 50, hp: h.maxHp });
    g.levelFat = 0; g.time = 0; g.burst(ROOM, 160, '#5ae0ff', 40, 4); g.sfx('break');
    if (done) { g.sfx('life'); g.banner('¡A PELEAR!', 'LA BARRERA SE ABRIO. AVANZA A LA DERECHA'); }
  }
}

// training partner: stands still, and throws slow readable swings only in the guard lesson
export function dummyAI(e, g, hero, dx, adx) {
  if (e.s === 'swing') {
    e.vx *= 0.8;
    if (e.t === 26) { e.vx = e.face * 2.4; g.sfx('swing'); }
    if (e.t >= 26 && e.t < 33) g.enemyMelee(e, { x: e.face > 0 ? e.x + e.w - 4 : e.x - 16, y: e.y + 4, w: 20, h: 22 }, 4);
    if (e.t > 60) { e.s = 'idle'; e.t = 0; }
    return;
  }
  e.face = sign(dx) || e.face;
  if (e.attack && adx > 26) e.vx = e.face * 1.2; else e.vx *= 0.7;
  if (e.attack && adx < 32 && e.t > 34) { e.s = 'swing'; e.t = 0; }
}
