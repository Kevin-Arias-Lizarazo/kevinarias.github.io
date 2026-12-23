// NEON FANG - the ten zones, written with a small column-based builder
import { TILE, ROWS } from './constants.js';

class Build {
  constructor() { this.c = []; this.ents = []; this.movers = []; this.hazards = []; this.s = 0; this.g = 12; }
  floor(n, g = this.g, ch = '#') {
    this.s = this.c.length; this.g = g;
    for (let i = 0; i < n; i++) {
      const col = Array(ROWS).fill('.');
      for (let r = g; r < ROWS; r++) col[r] = r === g ? ch : '#';
      this.c.push(col);
    }
    return this;
  }
  gap(n, liquid = false) {
    this.s = this.c.length;
    for (let i = 0; i < n; i++) {
      const col = Array(ROWS).fill('.');
      if (liquid) { col[13] = '~'; col[14] = '~'; }
      this.c.push(col);
    }
    return this;
  }
  put(dx, row, str) {
    [...str].forEach((ch, i) => {
      const col = this.c[this.s + dx + i];
      if (!col) throw new Error('tile outside section');
      col[row] = ch;
    });
    return this;
  }
  plat(dx, row, n) { return this.put(dx, row, '='.repeat(n)); }
  block(dx, row, w, h) { for (let r = 0; r < h; r++) this.put(dx, row + r, '#'.repeat(w)); return this; }
  spikes(dx, n) { return this.put(dx, this.g - 1, '^'.repeat(n)); }
  // entity standing on `row` (its feet touch the top of that row)
  e(k, dx, row = this.g, o = {}) { this.ents.push({ k, x: (this.s + dx) * TILE + 8, y: row * TILE, ...o }); return this; }
  item(kind, dx, row = this.g - 1) { return this.e('item', dx, row, { kind }); }
  crate(dx, drop = null, row = this.g) { return this.e('crate', dx, row, { drop }); }
  mover(dx, row, w, axis, range, speed, phase = 0) {
    this.movers.push({ kind: 'move', x: (this.s + dx) * TILE, y: row * TILE, w: w * TILE, axis, range, speed, phase }); return this;
  }
  fall(dx, row, w = 2) { this.movers.push({ kind: 'fall', x: (this.s + dx) * TILE, y: row * TILE, w: w * TILE }); return this; }
  hz(k, dx, o = {}) {
    this.hazards.push({ k, x: (this.s + dx) * TILE + 8, y: (o.row ?? this.g) * TILE, cycle: 150, duty: 60, phase: 0, h: 80, ...o }); return this;
  }
  check(dx) { return this.e('check', dx); }
  arena(plats = []) {
    this.floor(6, 12).check(2).item('heart', 4);
    this.floor(24, 12);
    const x0 = this.s * TILE;
    for (const [dx, row, n] of plats) this.plat(dx, row, n);
    this.arenaBox = { x0, x1: x0 + 24 * TILE, floor: 12 * TILE };
    return this;
  }
}

function level(meta, fn) {
  const b = new Build(); fn(b);
  return { gravity: 1, ice: false, ...meta, map: b.c, ents: b.ents, movers: b.movers, hazards: b.hazards, arena: b.arenaBox, spawn: { x: 40, y: 12 * TILE } };
}

export const LEVELS = [
  level({ name: 'SELVA DE CABLES', theme: 'jungle', twist: 'intro', boss: 'tallo', hint: 'GOLPEA x3 Y REMATA CON FATALITY' }, (b) => {
    b.floor(22) // training room, see tutorial.js
      .floor(16).crate(11, 'energy').e('grunt', 14)
      .floor(12, 11).e('grunt', 6).plat(3, 8, 4).item('katana', 4, 7)
      .gap(3, true).floor(14).e('hopper', 6).crate(9).crate(10, 'heart')
      .floor(8, 10).e('grunt', 3).e('ninja', 6)
      .floor(12, 12).check(2).e('hopper', 7).plat(6, 9, 4).e('thrower', 8, 9)
      .gap(3, true).floor(5, 11).gap(3, true)
      .floor(16, 12).e('grunt', 5).e("grunt", 8).e('ninja', 12);
    b.floor(16, 12).e('barrel', 2).e('grunt', 6).e('hopper', 9).plat(4, 8, 3).item('life', 5, 7).crate(13, 'speed')
      .floor(10, 11).e('grunt', 3).e('lobber', 7)
      .arena();
  }),
  level({ name: 'CIUDAD CENIZA', theme: 'city', twist: 'windows', boss: 'oxido', hint: 'OJO CON LAS VENTANAS: SALEN ENEMIGOS' }, (b) => {
    b.floor(18).e('window', 11, 8).e('grunt', 15).e('barrel', 14)
      .floor(14).e('drone', 6, 7).plat(4, 9, 5).e('ninja', 7, 9).crate(11, 'energy')
      .gap(3).floor(12, 11).e('window', 4, 7).e('window', 8, 7).e('thrower', 10)
      .floor(10, 9).e('grunt', 4).crate(7, 'lanza')
      .floor(16, 12).check(3).e('drone', 7, 7).e('drone', 12, 7).e('window', 9, 8).e('barrel', 11)
      .gap(3).floor(4, 10).gap(3)
      .floor(20, 12).plat(3, 9, 4).plat(8, 6, 4).e('grunt', 10, 6).item('life', 9, 5).e('window', 12, 8).e('window', 16, 8).e('grunt', 14).e('brute', 17)
      .floor(12, 11).e('lobber', 8).e('grunt', 5).crate(3, 'armor')
      .arena();
  }),
  level({ name: 'CAVERNAS DEL ECO', theme: 'cave', twist: 'movers', boss: 'excavador', hint: 'PLATAFORMAS MOVILES SOBRE LAVA' }, (b) => {
    b.floor(16).e('hopper', 10).hz('icicle', 13, { row: 4 })
      .gap(8, true).mover(2.5, 11, 3, 'x', 32, 0.02)
      .floor(12, 11).e('drone', 5, 7).e('grunt', 8).crate(10, 'heart')
      .gap(9, true).fall(1, 11).fall(4, 10).fall(7, 10)
      .floor(12, 11).check(2).e('hopper', 6).e('lobber', 10).hz('icicle', 5, { row: 3 }).hz('icicle', 8, { row: 3 })
      .gap(10, true).mover(1, 10, 3, 'y', 26, 0.025).mover(6, 10, 3, 'y', 26, 0.025, 3.1)
      .floor(14, 10).e('grunt', 4).e('grunt', 8).e('ninja', 10).e('drone', 9, 7).crate(12, 'mazo')
      .gap(9, true).mover(3, 11, 3, 'x', 42, 0.022).item('life', 4, 6)
      .floor(14, 12).check(1).e('hopper', 5).e('hopper', 9).e('ninja', 12).hz('icicle', 7, { row: 4 })
      .arena();
  }),
  level({ name: 'BASE CENTINELA', theme: 'base', twist: 'traps', boss: 'centinela', hint: 'BLOQUEA JUSTO A TIEMPO Y DEVUELVE EL ATAQUE' }, (b) => {
    b.floor(16).e('thrower', 10).e('turret', 14, 12)
      .floor(16).hz('laser', 3).e('turret', 8, 7, { up: true }).e('ninja', 8).hz('laser', 11, { phase: 75 }).crate(14, 'energy')
      .floor(10, 11).e('shield', 5).spikes(8, 2)
      .floor(6, 11).gap(3).floor(12, 12).check(2).e('turret', 9, 9).block(9, 9, 2, 3).e('grunt', 6)
      .floor(18, 12).hz('laser', 2).hz('laser', 5, { phase: 40 }).hz('laser', 8, { phase: 80 }).e('shield', 12).crate(15, 'katana')
      .gap(4).mover(0.5, 11, 3, 'y', 18, 0.03)
      .floor(16, 11).e('turret', 5, 7, { up: true }).e('turret', 10, 7, { up: true }).spikes(7, 2).e('ninja', 13).item('armor', 3, 10)
      .floor(14, 12).check(1).e('shield', 6).e('thrower', 9).e('drone', 8, 7).crate(11, 'heart')
      .arena([[3, 9, 4], [17, 9, 4]]);
  }),
  level({ name: 'MAR DE DUNAS', theme: 'desert', twist: 'vehicles', boss: 'caravana', hint: 'SALTA LOS VEHICULOS O FRENALOS A GOLPES' }, (b) => {
    b.floor(26).e('buggy', 18).e('grunt', 22)
      .floor(10, 11).e('lobber', 6).crate(3, 'speed')
      .gap(3).floor(28, 12).plat(6, 9, 4).item('lanza', 7, 8).e('buggy', 14).e('buggy', 24).e('wasp', 18, 6)
      .floor(8, 10).check(2).e('grunt', 6)
      .gap(3).floor(5, 10).gap(3)
      .floor(30, 12).e('buggy', 10).plat(12, 9, 3).e('lobber', 13, 9).e('buggy', 20).e('brute', 23).e('hopper', 24).crate(27, 'heart')
      .floor(10, 11).check(1).e('ninja', 5).e('lobber', 8).item('life', 3, 8).plat(2, 8, 3)
      .floor(20, 12).e('buggy', 12).e('buggy', 18).e('wasp', 10, 6)
      .arena();
  }),
  level({ name: 'COLMILLO BLANCO', theme: 'snow', twist: 'ice', ice: true, boss: 'yeti', hint: 'EL HIELO RESBALA: FRENA ANTES DEL BORDE' }, (b) => {
    b.floor(16, 12, 'I').e('hopper', 9).e('grunt', 13)
      .floor(12, 11, 'I').e('thrower', 8).hz('icicle', 4, { row: 3 })
      .gap(3).floor(14, 11, 'I').spikes(6, 1).e('wasp', 8, 5).crate(11, 'energy')
      .floor(8, 9, 'I').e('shield', 5)
      .gap(3).floor(12, 11, 'I').check(3).hz('icicle', 6, { row: 3 }).hz('icicle', 8, { row: 3 }).hz('icicle', 10, { row: 3 })
      .gap(7).mover(1, 11, 2, 'x', 14, 0.03).mover(5, 10, 2, 'y', 20, 0.03)
      .floor(18, 12, 'I').e('hopper', 5).e('ninja', 10).e('brute', 13).e('hopper', 8).e('wasp', 12, 5).plat(7, 9, 4).item('mazo', 9, 8).spikes(14, 2)
      .gap(3).floor(16, 11, 'I').check(1).e('grunt', 6).e('shield', 10).e('lobber', 14).item('life', 12, 10).crate(3, 'armor')
      .arena();
    for (let i = b.arenaBox.x0 / 16; i < b.c.length; i++) b.c[i][12] = 'I';
  }),
  level({ name: 'LINEA DE MONTAJE', theme: 'factory', twist: 'belts', boss: 'prensa', hint: 'LAS CINTAS TE ARRASTRAN HACIA LAS PRENSAS' }, (b) => {
    b.floor(12).e('grunt', 9)
      .floor(12, 12, '>').hz('crusher', 6, { h: 112, cycle: 160 }).e('ninja', 10)
      .floor(12, 12, '<').hz('crusher', 3, { h: 112, cycle: 160, phase: 40 }).hz('crusher', 8, { h: 112, cycle: 160, phase: 110 }).crate(10, 'energy')
      .floor(8, 11).check(2).e('shield', 6)
      .gap(3, true).floor(12, 11, '<').e('lobber', 9).e('drone', 6, 7)
      .gap(3, true).floor(12, 11, '>').hz('flame', 4, { phase: 0 }).hz('flame', 8, { phase: 70 })
      .floor(10, 12).crate(3, 'katana').e('shield', 7).e('thrower', 9)
      .gap(6, true).mover(1.5, 11, 3, 'x', 26, 0.025)
      .floor(16, 12, '>').check(1).hz('crusher', 6, { h: 112, cycle: 150 }).hz('crusher', 11, { h: 112, cycle: 150, phase: 75 }).e('grunt', 8).e('grunt', 14).e('brute', 13)
      .floor(12, 11).item('life', 3, 7).plat(2, 8, 3).e('lobber', 6).e('shield', 10).crate(8, 'heart')
      .arena();
  }),
  level({ name: 'VITRINA MUTANTE', theme: 'lab', twist: 'mutants', boss: 'especimen', hint: 'LOS MUTANTES SE REGENERAN: NO LOS DEJES' }, (b) => {
    b.floor(16).e('tank', 9).e('mutant', 13)
      .floor(14).hz('geyser', 4).e('mutant', 8).hz('geyser', 11, { phase: 75 }).crate(12, 'energy')
      .gap(3, true).floor(12, 11).e('shield', 5).e('tank', 9)
      .floor(8, 9).e('wasp', 4, 4).crate(5, 'lanza')
      .floor(14, 12).check(2).e('mutant', 6).e('mutant', 10).hz('laser', 12)
      .gap(8, true).fall(1, 11).fall(5, 10)
      .floor(16, 11).e('tank', 5).e('mutant', 4).e('tank', 10).hz('geyser', 7).e('grunt', 13).item('armor', 3, 10)
      .gap(3, true).floor(16, 12).check(1).plat(4, 9, 4).item('life', 5, 8).e('mutant', 7).e('lobber', 11).e('mutant', 14).crate(9, 'heart')
      .arena([[4, 9, 3], [17, 9, 3]]);
  }),
  level({ name: 'CORAZA ORBITAL', theme: 'space', twist: 'lowgrav', gravity: 0.45, boss: 'serpiente', hint: 'GRAVEDAD REDUCIDA: SALTOS GIGANTES' }, (b) => {
    b.floor(14).e('ninja', 10)
      .gap(5).floor(9, 10).e('shield', 6)
      .gap(6).floor(6, 7).item('mazo', 3, 6).e('wasp', 4, 3)
      .gap(6).floor(12, 11).check(2).hz('laser', 5, { h: 112 }).e('ninja', 10).e('thrower', 9).e('drone', 7, 7)
      .gap(10).mover(3.5, 9, 3, 'y', 40, 0.02)
      .floor(12, 10).e('turret', 6, 6, { up: true }).e('mutant', 9).crate(4, 'energy')
      .gap(6).floor(4, 8).item('life', 1, 4).gap(6)
      .floor(16, 12).check(1).e('wasp', 5, 5).e('wasp', 10, 6).hz('laser', 7, { h: 112 }).hz('laser', 12, { h: 112, phase: 75 }).e('shield', 14)
      .gap(8).mover(2.5, 10, 3, 'x', 30, 0.02)
      .floor(12, 11).e('grunt', 5).e('buggy', 9).crate(3, 'heart')
      .arena([[3, 9, 4], [17, 9, 4]]);
  }),
  level({ name: 'TRONO HUECO', theme: 'fortress', twist: 'final', boss: 'devorador', hint: 'DEVUELVE LA CHISPA A FANGEA' }, (b) => {
    b.floor(16).e('shield', 9).e('ninja', 13)
      .floor(12, 12, '>').hz('crusher', 5, { h: 112, cycle: 150 }).e('mutant', 9)
      .gap(3, true).floor(12, 11).e('turret', 5, 7, { up: true }).hz('laser', 8).e('grunt', 10).crate(3, 'katana')
      .gap(8, true).mover(2.5, 10, 3, 'x', 34, 0.024)
      .floor(16, 11).check(2).e('buggy', 10).e('buggy', 15).e('wasp', 8, 5)
      .floor(10, 9).spikes(3, 1).e('shield', 6).item('armor', 8, 8)
      .gap(8, true).fall(1, 10).fall(4.5, 10)
      .floor(18, 12).check(1).hz('flame', 4).hz('flame', 7, { phase: 75 }).e('mutant', 10).e('mutant', 13).e('lobber', 16).crate(15, 'heart')
      .floor(14, 11).item('life', 3, 7).plat(2, 8, 3).e('shield', 6).e('thrower', 9).e('grunt', 12)
      .floor(8, 12).crate(3, 'mazo').e('ninja', 5).e('brute', 7).crate(5, 'heart')
      .arena([[4, 9, 3], [17, 9, 3]]);
  }),
];
