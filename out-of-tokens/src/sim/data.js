/** Playable agents. Speeds are px/frame at 60 Hz. */
export const HEROES = [
  { id: 'prompt', name: 'SIR PROMPT', role: 'Agente gentleman', speed: 1.9, jump: 6.1, hp: 4, pow: 1, abil: 'dash', cd: 60, abilName: 'Dash elegante',
    desc: 'Equilibrado. Esquiva con estilo: es invulnerable durante el dash.', stats: [3, 3, 3, 3] },
  { id: 'semi', name: 'SEMI;', role: 'Ninja de sintaxis', speed: 2.25, jump: 6.0, hp: 3, pow: 0.9, abil: 'slash', cd: 45, abilName: 'Corte punto y coma', double: true,
    desc: 'Veloz y con doble salto. Su corte destruye balas enemigas.', stats: [5, 2, 5, 2] },
  { id: 'mono', name: 'MONOLITO', role: 'Robot legacy', speed: 1.7, jump: 6.1, hp: 6, pow: 1.3, abil: 'shield', cd: 420, abilName: 'Firewall personal',
    desc: 'Lento pero durísimo. Levanta un escudo que bloquea todo.', stats: [2, 5, 2, 5] },
  { id: 'patch', name: 'PATCH', role: 'Zorra ingeniera', speed: 1.95, jump: 6.2, hp: 4, pow: 0.95, abil: 'drone', cd: 720, abilName: 'Dron hotfix',
    desc: 'Despliega un dron que dispara solo. Las armas le rinden 50% más.', ammoMul: 1.5, stats: [3, 3, 4, 3] },
];

export const WEAPONS = {
  std: { name: 'PRINT()', cd: 9, dmg: 1, spd: 6.4, life: 60, sfx: 'shot', letter: 'P' },
  spread: { name: 'MULTI-HILO', cd: 17, dmg: 1, spd: 6, life: 42, ammo: 70, sfx: 'spread', letter: 'M' },
  laser: { name: 'LÁSER REGEX', cd: 19, dmg: 2.6, spd: 12, life: 40, ammo: 55, pierce: true, sfx: 'laser', letter: 'L' },
  flame: { name: 'LANZALLAMAS', cd: 2, dmg: 0.29, spd: 4.4, life: 21, ammo: 480, pierce: true, sfx: 'flame', letter: 'F' },
  rocket: { name: 'GIT PUSH -F', cd: 32, dmg: 4, spd: 3, life: 80, ammo: 26, splash: 42, sfx: 'rocket', letter: 'R' },
  homing: { name: 'AUTOPILOTO', cd: 13, dmg: 1.1, spd: 4.6, life: 90, ammo: 75, homing: true, sfx: 'homing', letter: 'A' },
};
export const WEAPON_ITEMS = ['spread', 'laser', 'flame', 'rocket', 'homing'];
export const POWERUPS = {
  speed: { name: '¡OVERCLOCK!' }, shield: { name: '¡PROTECCIÓN!' }, life: { name: '¡VIDA EXTRA!' }, heal: { name: '¡CAFÉ!' }, coin: { name: '' }, gem: { name: '+10 CRÉDITOS' },
};

export const DIFFS = [
  { id: 'junior', name: 'JUNIOR', hp: 2, foe: 0.8, rate: 1.35, desc: 'Más energía, enemigos distraídos' },
  { id: 'senior', name: 'SENIOR', hp: 0, foe: 1, rate: 1, desc: 'La experiencia recomendada' },
  { id: 'staff', name: 'STAFF+', hp: -1, foe: 1.2, rate: 0.78, desc: 'Producción, viernes, 18 hs' },
];
export const START_LIVES = 3;
export const COINS_PER_LIFE = 100;
