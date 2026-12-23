import { Builder } from './builder.js';

/**
 * Level catalogue. Jump budget for the slowest hero: 4 tiles across, 3 tiles up;
 * tests enforce that every level can be finished.
 */
export const LEVELS = [
  {
    id: 'jungle', name: 'SELVA DE LOS MERGE', planet: 'Kernel-9', hint: 'Lo básico: correr, saltar y disparar.', dust: '#8fae6a',
    build(L) {
      L.g(26, 13).coins(8, 12, 5).e('bug', 20).e('bug', 24);
      L.g(10, 11).box(5, 'spread').e('trooper', 8);
      L.gap(3).coins(0, 10, 3, 2);
      L.g(16, 12).p(4, 9, 4).coins(4, 8, 4).e('trooper', 6, 9).e('bug', 12).pod(2, 5, 'spread');
      L.g(8, 10).e('frog', 5);
      L.gap(4, true).coins(0, 9, 4, 2);
      L.g(20, 13).p(3, 10, 3).p(8, 8, 4).coins(8, 7, 4).box(9, 'heal', 8).e('trooper', 12).e('drone', 16, 6).e('bug', 17);
      L.g(12, 12).cp(2).barrel(7).e('trooper', 8).e('bug', 10);
      L.gap(3, true); L.g(4, 11).e('frog', 2); L.gap(3, true); L.g(4, 9).coins(0, 8, 4).e('grenadier', 2); L.gap(4, true);
      L.g(22, 13).p(5, 10, 3).p(10, 8, 3).item(11, 7, 'gem').e('drone', 8, 5).e('trooper', 14).e('trooper', 19).box(17, 'speed').spikes(8, 2);
      L.g(14, 11).pod(0, 4, 'laser').e('frog', 6).e('bug', 9).e('bug', 12);
      L.g(12, 9).e('grenadier', 9).coins(2, 8, 6);
      L.g(14, 12).cp(2).e('trooper', 9).e('drone', 11, 6);
      L.gap(4, true).coins(0, 10, 4, 2);
      L.g(18, 13).p(4, 10, 8).e('trooper', 8, 10).e('bug', 7).e('bug', 11).e('frog', 14).box(15, 'shield').barrel(9);
      return L.arena(13, [[4, 10, 4], [12, 9, 4]]);
    },
  },
  {
    id: 'city', name: 'LEGACY CITY', planet: 'Cobol Prime', hint: 'Francotiradores en las ventanas. Mirá para arriba.', dust: '#7d7a94', rain: true,
    build(L) {
      L.g(22, 13).e('trooper', 15).b(17, 11, 2, 2).e('sniper', 19, 8).coins(9, 12, 5);
      L.g(18, 13).barrel(4).e('trooper', 7).p(9, 10, 5).box(11, 'laser', 10).e('sniper', 14, 7).e('drone', 13, 5);
      L.gap(3); L.g(12, 12).e('shield', 7).coins(2, 11, 4);
      L.gap(4).p(0, 12, 1); L.g(18, 11).b(5, 8, 3, 3).e('sniper', 11, 6).e('trooper', 6, 8).e('grenadier', 14).pod(3, 4, 'spread');
      L.g(14, 13).cp(3).e('bug', 8).e('bug', 11).e('sniper', 10, 7);
      L.gap(3); L.g(6, 11).e('trooper', 3); L.gap(3); L.g(6, 9).e('sniper', 4, 4).coins(1, 8, 4); L.gap(4); L.g(6, 11).item(3, 10, 'gem'); L.gap(3);
      L.g(24, 13).barrel(6).barrel(7).e('shield', 9).e('diver', 14, 4).e('trooper', 17).p(12, 10, 4).p(17, 8, 4).box(18, 'rocket', 8).e('sniper', 20, 5);
      L.g(12, 13).cp(1).b(6, 10, 3, 3).e('grenadier', 7, 10).e('drone', 9, 5);
      L.gap(4); L.g(16, 12).e('shield', 6).e('trooper', 10).e('sniper', 8, 6).e('sniper', 13, 6).box(12, 'heal');
      L.g(12, 10).e('trooper', 6).e('diver', 9, 3).pod(1, 4, 'homing');
      L.gap(4); L.g(20, 13).p(3, 10, 4).e('trooper', 8).e('shield', 13).e('drone', 16, 5).e('grenadier', 17).barrel(12).box(18, 'shield');
      return L.arena(13, [[5, 10, 5], [20, 10, 5]]);
    },
  },
  {
    id: 'cave', name: 'CAVERNAS DEL STACK', planet: 'Heap Underworld', hint: 'Plataformas móviles. No mires el pozo.', dust: '#7a6fa8', dark: 0.55, rows: 22,
    build(L) {
      L.g(20, 18).ceil(0, 20, 7).e('bat', 12, 9).e('bat', 16, 9).e('bug', 15).stal(17, 7).coins(6, 17, 5);
      L.gap(9).ceil(0, 9, 6).mover(2, 17, 3, { ax: 1.5, per: 200 }).mover(6, 16, 3, { ax: 0, ay: 1, per: 170 }).coins(3, 14, 4);
      L.g(14, 16).ceil(0, 14, 5).e('frog', 7).e('bug', 11).box(9, 'flame').stal(5, 5);
      L.gap(5).ceil(0, 5, 4).mover(1, 15, 3, { ay: 1.5, per: 180 });
      L.g(8, 13).ceil(0, 8, 3).e('bat', 5, 5).e('trooper', 6);
      L.gap(12).ceil(0, 12, 3).mover(2, 13, 3, { ax: 2, per: 240 }).faller(6, 12).mover(10, 12, 2, { ay: 2, per: 200 }).coins(6, 11, 2).e('bat', 7, 5);
      L.g(16, 14).ceil(0, 16, 4).cp(3).e('grenadier', 11).p(6, 11, 3).item(7, 10, 'gem').stal(9, 4).e('bug', 13);
      L.g(14, 18).ceil(0, 14, 9).e('shield', 7).e('bat', 5, 11).stal(4, 9).stal(10, 9).box(12, 'heal');
      L.gap(10).ceil(0, 10, 8).faller(1, 17).faller(4, 16).faller(7, 16).coins(1, 15, 8);
      L.g(6, 16).ceil(0, 6, 7).e('frog', 4); L.gap(3); L.g(5, 14).e('trooper', 3); L.gap(3);
      L.g(18, 12).ceil(0, 18, 3).cp(2).e('bat', 8, 5).e('bat', 11, 5).e('bat', 13, 5).spikes(8, 3).box(14, 'laser').e('frog', 15);
      L.gap(13).ceil(0, 13, 3).mover(2, 12, 3, { ax: 1.5, per: 190 }).mover(6, 13, 3, { ay: 2, per: 210, ph: 0.3 }).mover(10, 14, 3, { ax: 1, per: 180, ph: 0.5 }).e('drone', 8, 6);
      L.g(18, 17).ceil(0, 18, 7).e('trooper', 7).e('shield', 11).e('bug', 14).box(15, 'shield').stal(6, 7).stal(13, 7).barrel(9);
      return L.arena(18, [[5, 15, 4], [21, 15, 4]]);
    },
  },
  {
    id: 'base', name: 'BASE FIREWALL', planet: 'Puerto 443', hint: 'Láseres, minas y torretas. Contá los tiempos.', dust: '#8c94a5',
    build(L) {
      L.g(22, 13).laser(12).e('turret', 18).e('trooper', 16).coins(5, 12, 5);
      L.g(14, 12).mine(5).mine(9).e('trooper', 11).box(3, 'spread');
      L.gap(3); L.g(16, 13).b(4, 11, 3, 2).e('turret', 5, 11).laser(9, 40).e('shield', 13);
      L.g(12, 10).laser(3).laser(6, 80).e('turret', 10).pod(1, 4, 'laser').coins(4, 9, 3);
      L.gap(4).coins(0, 9, 4, 2);
      L.g(18, 13).cp(2).p(6, 10, 4).e('turret', 8, 10).e('shield', 11).mine(13).e('drone', 15, 5).box(16, 'heal');
      L.g(6, 11).e('trooper', 4); L.gap(3); L.g(4, 9).e('turret', 2); L.gap(3); L.g(4, 9).laser(1, 20, 60, 100); L.gap(4);
      L.g(20, 12).e('trooper', 6).e('shield', 10).laser(8).laser(13, 80).e('grenadier', 17).barrel(16).box(12, 'rocket');
      L.g(14, 13).cp(1).mine(6).mine(8).mine(10).p(5, 10, 6).coins(5, 9, 6).e('drone', 9, 5).e('turret', 12);
      L.g(12, 11).b(4, 8, 2, 3).e('sniper', 8, 6).e('trooper', 9).laser(7, 30);
      L.gap(4); L.g(20, 13).laser(3).laser(5, 55).laser(7, 110).e('turret', 11).e('shield', 14).e('turret', 17).pod(6, 4, 'homing').box(18, 'shield');
      return L.arena(13, [[3, 10, 4], [10, 8, 4]]);
    },
  },
  {
    id: 'desert', name: 'DUNAS DEL DATA LAKE', planet: 'Big Sahara', hint: 'Vehículos y viento en contra.', dust: '#e0b070', windy: true,
    build(L) {
      L.g(28, 13).e('bug', 14).e('trooper', 18).e('buggy', 26).coins(6, 12, 6);
      L.g(12, 12).p(4, 9, 4).box(5, 'rocket', 9).e('frog', 9);
      L.g(12, 10).e('trooper', 8).coins(3, 9, 4);
      L.gap(3); L.g(24, 13).e('buggy', 18).e('buggy', 23).p(5, 10, 3).p(10, 8, 3).item(11, 7, 'gem').jet(14).e('diver', 12, 4);
      L.g(14, 12).cp(2).spikes(7, 2).e('grenadier', 11).pod(2, 4, 'spread');
      L.gap(4); L.g(5, 11).e('frog', 3); L.gap(3); L.g(5, 10).e('trooper', 3); L.gap(4);
      L.g(30, 13).e('tank', 18).p(6, 10, 4).box(7, 'laser', 10).b(12, 11, 2, 2).jet(15, 60).e('drone', 22, 5).box(26, 'heal');
      L.g(10, 11).e('trooper', 5).e('trooper', 8);
      L.g(20, 13).cp(3).e('buggy', 15).e('diver', 11, 4).e('diver', 14, 3).jet(8).jet(12, 80).coins(6, 9, 6);
      L.gap(3); L.g(10, 11).e('shield', 6); L.gap(3);
      L.g(26, 13).e('tank', 16).e('buggy', 24).p(5, 10, 4).e('grenadier', 7, 10).box(21, 'shield').box(20, 'speed');
      return L.arena(13, [[8, 10, 4], [18, 10, 4]]);
    },
  },
  {
    id: 'snow', name: 'MONTE FREEZE', planet: 'Deadlock IV', hint: 'Hielo: frená antes. Cuidado con las bolas de nieve.', dust: '#dfefff', ice: true, snow: true,
    build(L) {
      L.g(22, 13).e('frog', 14).e('trooper', 18).coins(6, 12, 6);
      L.g(8, 12); L.g(8, 11).e('trooper', 5); L.g(8, 10).gen(7, 9, 150).box(4, 'flame');
      L.g(8, 8).e('shield', 5).coins(2, 7, 4);
      L.gap(3); L.g(14, 11).spikes(7, 2).e('frog', 11).e('drone', 9, 5);
      L.gap(4).coins(0, 9, 4, 2); L.g(14, 13).cp(3).stal(8, 1).e('trooper', 10).box(12, 'homing');
      L.gap(8).mover(1, 12, 3, { ax: 1, per: 210 }).mover(5, 11, 3, { ay: 1, per: 180 }); L.g(8, 11).e('grenadier', 6);
      L.g(6, 9).e('frog', 4); L.gap(3); L.g(5, 9).spikes(4, 1); L.gap(3);
      L.g(22, 13).p(5, 10, 4).p(11, 8, 4).item(12, 7, 'life').e('shield', 9).e('sniper', 13, 8).e('bug', 15).e('bug', 18).pod(4, 4, 'laser');
      L.g(8, 12).cp(2); L.g(8, 11); L.g(8, 10).e('trooper', 4); L.g(8, 9).gen(7, 8, 110).e('trooper', 3); L.g(6, 7).box(3, 'heal').e('grenadier', 5);
      L.gap(4); L.g(12, 10).e('frog', 5).e('frog', 9).e('diver', 8, 3);
      L.gap(4); L.g(20, 13).p(4, 10, 3).e('shield', 9).e('trooper', 13).e('drone', 12, 5).spikes(15, 2).box(18, 'shield');
      return L.arena(13, [[4, 10, 4], [22, 10, 4]]);
    },
  },
  {
    id: 'factory', name: 'FÁBRICA CI/CD', planet: 'Pipeline XII', hint: 'Cintas transportadoras y prensas.', dust: '#a08070',
    build(L) {
      L.g(22, 13).conv(8, 10, -1).e('bug', 14).e('trooper', 19).coins(9, 11, 6);
      L.g(18, 13).crusher(4).crusher(10, 90).conv(3, 12, 1).box(16, 'spread').e('drone', 14, 5);
      L.gap(3); L.g(14, 12).conv(2, 10, -1).e('shield', 9).jet(5).coins(3, 9, 5);
      L.gap(9).p(0, 12, 1).mover(2, 11, 3, { ax: 1, per: 200 }).mover(6, 10, 3, { ay: 1.5, per: 170 });
      L.g(16, 11).cp(2).crusher(7).crusher(11, 60).conv(6, 8, -1).e('turret', 14).pod(3, 3, 'rocket');
      L.g(14, 13).e('grenadier', 7).barrel(9).e('trooper', 11).p(4, 10, 4).item(5, 9, 'gem');
      L.gap(3); L.g(5, 11, 6).e('bug', 3); L.gap(4); L.g(5, 10, 7).e('trooper', 3); L.gap(4); L.g(5, 11, 6); L.gap(3);
      L.g(18, 13).cp(2).jet(6).jet(9, 60).jet(12, 120).e('shield', 14).box(16, 'heal').e('drone', 10, 5);
      L.g(20, 12).conv(3, 14, 1).crusher(5).crusher(10, 50).crusher(15, 100).e('trooper', 18).coins(4, 11, 10);
      L.gap(3); L.g(14, 10).conv(2, 9, -1).e('turret', 12).e('trooper', 7).box(10, 'laser');
      L.gap(4); L.g(20, 13).conv(4, 6, 1).conv(11, 6, -1).e('shield', 8).e('grenadier', 13).jet(10).e('turret', 18).box(18, 'shield').crusher(14, 30);
      return L.arena(13, [[3, 10, 4], [23, 10, 4]]);
    },
  },
  {
    id: 'lab', name: 'LABORATORIO REGEX', planet: 'Mutagen-(.*)', hint: 'Mutantes que se dividen. Y ácido, mucho ácido.', dust: '#8fe0c0', dark: 0.35,
    build(L) {
      L.g(22, 13).tube(14).e('mutant', 19).coins(6, 12, 5);
      L.g(12, 13).e('trooper', 6).box(9, 'flame').e('drone', 8, 5);
      L.gap(4, true).coins(0, 10, 4, 2); L.g(14, 12).tube(6).tube(10).laser(3).e('mutant', 12);
      L.gap(6, true).faller(1, 11).faller(4, 10); L.g(12, 10).e('shield', 7).e('sniper', 9, 5).pod(2, 3, 'spread');
      L.g(16, 13).cp(2).p(5, 10, 4).e('mutant', 9).e('mutant', 13).e('bat', 11, 5).item(6, 9, 'gem');
      L.gap(3, true); L.g(4, 11).e('frog', 2); L.gap(3, true); L.g(4, 9).e('turret', 2); L.gap(3, true); L.g(4, 11); L.gap(4, true);
      L.g(20, 13).tube(6).tube(10).tube(14).e('grenadier', 17).jet(8).jet(12, 85).box(18, 'heal').coins(6, 9, 8);
      L.g(12, 11).cp(1).laser(5).laser(8, 80).e('trooper', 10).box(3, 'rocket');
      L.gap(9, true).mover(1, 11, 3, { ax: 1, per: 180 }).mover(5, 10, 3, { ay: 1.5, per: 200 }).e('diver', 6, 3);
      L.g(18, 13).e('mutant', 6).e('mutant', 9).e('shield', 12).p(5, 10, 5).e('sniper', 14, 6).barrel(8).barrel(13);
      L.gap(4, true); L.g(18, 12).tube(5).tube(9).e('mutant', 13).laser(7, 40).e('drone', 11, 4).box(15, 'shield').box(16, 'homing');
      return L.arena(13, [[5, 10, 4], [13, 8, 4], [21, 10, 4]]);
    },
  },
  {
    id: 'ship', name: 'NAVE OVERCLOCK', planet: 'Órbita del Banco', hint: 'Gravedad reducida: saltos largos, caídas lentas.', dust: '#9f8fd0', dark: 0.3, lowg: true, rows: 21,
    build(L) {
      L.g(20, 17).e('astro', 17, 12).coins(6, 16, 5).e('trooper', 14);
      L.gap(6).coins(0, 14, 6, 3); L.g(10, 14).e('turret', 7).box(4, 'homing');
      L.gap(6).p(2, 11, 2); L.g(12, 10).e('shield', 7).e('astro', 10, 6).coins(2, 7, 6, 2);
      L.gap(7).coins(1, 9, 5, 2); L.g(14, 15).cp(2).laser(6, 0, 70, 90, 6).laser(10, 80, 70, 90, 6).e('turret', 12).pod(3, 6, 'spread');
      L.gap(14).faller(3, 14).mover(6, 12, 3, { ay: 2, per: 220 }).faller(11, 11).e('astro', 8, 7).coins(5, 9, 5);
      L.g(12, 12).e('trooper', 6).e('sniper', 8, 7).box(10, 'laser').item(5, 6, 'gem');
      L.g(18, 17).cp(3).p(5, 12, 4).p(11, 9, 4).item(12, 8, 'life').e('astro', 11, 7).e('astro', 15, 10).e('shield', 13).mine(8).mine(10);
      L.gap(7); L.g(6, 14).e('turret', 4); L.gap(7).e('diver', 4, 5); L.g(6, 12).e('grenadier', 4); L.gap(6).p(2, 9, 2);
      L.g(16, 14).cp(2).jet(6, 0, 170, 6).jet(9, 85, 170, 6).e('astro', 12, 8).e('trooper', 11).e('shield', 14).box(13, 'heal');
      L.gap(12).mover(3, 13, 3, { ax: 2, per: 230 }).mover(8, 11, 3, { ay: 2, per: 210 }).e('drone', 6, 7);
      L.g(16, 16).e('astro', 8, 9).e('turret', 9).e('turret', 13).laser(6, 30, 70, 90, 6).box(14, 'shield').box(12, 'rocket');
      return L.arena(17, [[4, 13, 5], [21, 13, 5], [12, 10, 6]]);
    },
  },
  {
    id: 'bank', name: 'BANCO CENTRAL DE TOKENS', planet: 'Wall St. Nebula', hint: 'Todo junto. Recuperá los créditos.', dust: '#ffe0a0',
    build(L) {
      L.g(20, 13).e('shield', 13).e('shield', 17).coins(5, 12, 8);
      L.g(16, 13).laser(4).laser(8, 80).e('turret', 12).e('sniper', 10, 7).box(14, 'spread');
      L.gap(3); L.g(14, 11).conv(2, 10, -1).crusher(5).e('trooper', 9).e('grenadier', 12).coins(3, 10, 8);
      L.gap(9).mover(1, 11, 3, { ax: 1, per: 180 }).mover(5, 9, 3, { ay: 1.5, per: 190 }).e('diver', 6, 3);
      L.g(16, 10).cp(2).e('trooper', 7).e('sniper', 9, 5).mine(9).mine(11).e('shield', 13).pod(3, 3, 'laser');
      L.g(26, 13).e('tank', 17).p(6, 10, 4).box(7, 'rocket', 10).e('drone', 13, 4).box(23, 'heal').barrel(12);
      L.gap(3); L.g(4, 11).e('turret', 2); L.gap(3).e('astro', 2, 6); L.g(4, 9).e('trooper', 2); L.gap(4); L.g(4, 11).jet(1); L.gap(4);
      L.g(18, 13).cp(1).tube(6).tube(10).e('mutant', 14).laser(8, 0).jet(12, 40).box(16, 'homing');
      L.g(18, 12).conv(2, 14, 1).crusher(4).crusher(9, 60).crusher(14, 120).e('shield', 16).coins(3, 11, 12).e('astro', 12, 5);
      L.gap(3); L.g(12, 10).e('turret', 5).e('turret', 9).e('diver', 8, 3).item(7, 7, 'gem');
      L.gap(4); L.g(22, 13).e('buggy', 18).e('shield', 10).e('grenadier', 13).p(5, 10, 4).e('trooper', 7, 10).e('sniper', 14, 7).box(19, 'life').box(20, 'shield').box(17, 'rocket');
      return L.arena(13, [[3, 10, 4], [23, 10, 4], [12, 8, 6]]);
    },
  },
];

export function buildLevel(i) {
  const def = LEVELS[i], { build, ...meta } = def;
  return { ...meta, index: i, ...build(new Builder(def.rows)) };
}
