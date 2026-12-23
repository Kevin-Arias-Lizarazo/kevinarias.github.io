import { bands } from './kit.js';

/**
 * Per-planet tile materials. organic: cap + body that darkens with depth; tech: panels.
 * Palettes go dark to light. liquid: water | acid | lava.
 */
const B = bands;
export const MATS = {
  jungle: {
    kind: 'organic', cap: B(['#163a26', '#25672f', '#3f9636', '#78c446', '#bfee6a'], 6), rim: '#eaffa8', capH: 4, capVar: 3,
    body: B(['#160a18', '#24101f', '#371a2c', '#4c2536', '#633240', '#7c434a'], 7), fade: 56, strata: 0.06, tuft: 'grass', under: 'roots',
    details: ['stone', 'root', 'root', 'fossil', 'glow'], stone: '#6a5a7a', glow: ['#40f0ff', '#ff70d0'],
    oneway: 'wood', wood: B(['#2a140e', '#4a2616', '#6e3e22', '#9a6034', '#c8904c'], 6), spike: B(['#2a0e1e', '#5e2440', '#a8506a', '#f0a0b0', '#fff0f0'], 6),
    metal: B(['#141a1e', '#22302e', '#34463e', '#4a604e', '#68806a'], 6), liquid: 'water',
  },
  city: {
    kind: 'organic', cap: B(['#25232f', '#363445', '#4b4960', '#68667e'], 5), rim: '#b4b2d0', capH: 3, capVar: 1,
    body: B(['#100e17', '#1a1823', '#25222f', '#312e3d', '#3f3b4d', '#524d62'], 7), fade: 70, strata: 0.02, tuft: 'rubble', under: 'rebar',
    details: ['rebar', 'crack', 'crack', 'pipe', 'stone'], stone: '#5a5468',
    oneway: 'girder', girder: B(['#1a1622', '#2e2838', '#4a4058', '#706488', '#a89cc0'], 6), spike: B(['#1a1820', '#3a3844', '#6e6c7c', '#b4b2c4', '#ffffff'], 6),
    metal: B(['#14121c', '#221f2c', '#332e3e', '#463f54', '#5e566e', '#7c7290'], 7), liquid: 'lava', facades: true,
  },
  cave: {
    kind: 'organic', cap: B(['#241a52', '#352a72', '#4c3e96', '#6e60c0', '#a092ea'], 6), rim: '#d0c8ff', capH: 3, capVar: 2,
    body: B(['#0a0718', '#110c26', '#191234', '#221a44', '#2c2256', '#3a2e6a'], 7), fade: 60, strata: 0.05, tuft: 'moss', under: 'stalactite',
    details: ['crystal', 'stone', 'stone', 'stone'], density: 0.22, stone: '#241c4a', cryst: [['#0a3a5a', '#1a9ab0', '#5af0ff', '#e0ffff'], ['#3a0a4a', '#a02aa0', '#ff60f0', '#ffe0ff']],
    oneway: 'stone', stoneP: B(['#120c26', '#241a48', '#3a2e6c', '#5a4c96', '#9688d8'], 6), spike: B(['#2a0838', '#6a1a7a', '#c040d0', '#ff90ff', '#fff0ff'], 6),
    metal: B(['#0e0a20', '#1a1436', '#28204c', '#382e64', '#4c4080'], 6), liquid: 'lava',
  },
  base: {
    kind: 'tech', body: B(['#0c1018', '#151b27', '#202836', '#2c3646', '#3c4858', '#52606e', '#74828e'], 8), rim: '#d0dcea', paint: '#ff9a30',
    panel: [32, 16], details: ['vent', 'light', 'none', 'none', 'bolt'], light: '#ffa030', hazard: true,
    oneway: 'grate', girder: B(['#10141c', '#202836', '#3a4658', '#64728a', '#a8b6c8'], 6), spike: B(['#1a1c24', '#3c404c', '#787c8c', '#c4c8d4', '#ffffff'], 6),
    metal: B(['#12161e', '#1e2430', '#2c3442', '#3e4858', '#56627a', '#76849a'], 7), liquid: 'lava',
  },
  desert: {
    kind: 'organic', cap: B(['#a2502e', '#c87444', '#e29a58', '#f6c27a', '#fff0b8'], 6), rim: '#fff6d0', capH: 5, capVar: 3,
    body: B(['#3e161c', '#5a2424', '#78362c', '#964a34', '#b2623e', '#cc7e4c'], 7), fade: 64, strata: 0.09, tuft: 'sand', under: 'none',
    details: ['fossil', 'bone', 'chip', 'stone', 'stone'], density: 0.18, stone: '#7a4a3a',
    oneway: 'stone', stoneP: B(['#4a1e1e', '#7a3a2a', '#a85a3a', '#d08450', '#f6c07a'], 6), spike: B(['#3a2418', '#7a5a40', '#c0a080', '#f0e0c8', '#ffffff'], 6),
    metal: B(['#3a1c18', '#5a2e24', '#7a4430', '#9a5c3c', '#ba7c50', '#d89c68'], 7), liquid: 'lava',
  },
  snow: {
    kind: 'organic', cap: B(['#5a7ca2', '#86aed2', '#b2d6f0', '#dcf2ff', '#ffffff'], 6), rim: '#ffffff', capH: 5, capVar: 3,
    body: B(['#0a1224', '#101c34', '#192a48', '#233a5c', '#304c72', '#44648a'], 7), fade: 60, strata: 0.05, tuft: 'snow', under: 'icicles',
    details: ['ice', 'stone', 'stone'], density: 0.16, stone: '#4a6488',
    oneway: 'ice', ice: B(['#1a3a6a', '#3a74a8', '#6eb0dc', '#b4e4fa', '#ffffff'], 6), spike: B(['#163c6a', '#3a80c0', '#88d0f8', '#d8f6ff', '#ffffff'], 6),
    metal: B(['#1a3460', '#2e5488', '#4a7cb0', '#78acd4', '#b8e0f4'], 6), liquid: 'lava',
  },
  factory: {
    kind: 'tech', body: B(['#120806', '#1e0e0a', '#2e1810', '#402418', '#563222', '#6e442e', '#8a5a3c'], 8), rim: '#f0c898', paint: '#ffc040',
    panel: [32, 16], details: ['vent', 'pipe', 'bolt', 'rust', 'rust'], rust: '#a8461e', light: '#ff7020', hazard: true,
    oneway: 'grate', girder: B(['#1a0c08', '#3a2014', '#5e3a22', '#8a5e3a', '#c89a68'], 6), spike: B(['#1e1410', '#4a3a30', '#8a7a6a', '#d0c4b4', '#ffffff'], 6),
    metal: B(['#140a08', '#24140e', '#382218', '#4e3222', '#684830', '#866244', '#a88060'], 8), liquid: 'lava', conveyor: true,
  },
  lab: {
    kind: 'tech', body: B(['#0a1416', '#142428', '#1e363a', '#2c4c4e', '#406866', '#5c8a84', '#86b4aa'], 8), rim: '#e0fff4', paint: '#40ff90',
    panel: [32, 32], details: ['vent', 'light', 'screen', 'none'], light: '#40ff90',
    oneway: 'glass', glass: B(['#0a2a2a', '#1a5a56', '#3aa094', '#8ae8d0', '#e8fff8'], 6), spike: B(['#0c1c1a', '#2a4a44', '#5a8a80', '#a8dcd0', '#ffffff'], 6),
    metal: B(['#0c1a1c', '#18302f', '#264844', '#38625c', '#528478', '#7aaa9c'], 7), liquid: 'acid',
  },
  ship: {
    kind: 'tech', body: B(['#0c0a16', '#151124', '#1f1a34', '#2b2446', '#3a3158', '#4e4370', '#6c5f90'], 8), rim: '#e0d4ff', paint: '#b070ff',
    panel: [48, 16], details: ['vent', 'light', 'pipe', 'none'], light: '#b070ff',
    oneway: 'grate', girder: B(['#100c1e', '#241c3e', '#40346a', '#6a5aa0', '#b0a0e0'], 6), spike: B(['#16121e', '#3a3448', '#7a7290', '#c4bcda', '#ffffff'], 6),
    metal: B(['#100c1c', '#1c1730', '#2a2346', '#3b325e', '#524780', '#7064a4'], 7), liquid: 'lava',
  },
  bank: {
    kind: 'tech', body: B(['#060408', '#0d0a12', '#16111c', '#201828', '#2c2236', '#3a2e46'], 7), rim: '#fff0a0', paint: '#e8b030', marble: true,
    panel: [32, 32], details: ['coin', 'none', 'none', 'none', 'none'], light: '#ffc040', gold: B(['#4a2a06', '#8a5a10', '#d09a28', '#ffd860', '#fff6c0'], 6),
    oneway: 'gold', spike: B(['#2a1a06', '#6a4a10', '#c09030', '#ffe080', '#ffffff'], 6),
    metal: B(['#1a0408', '#36080e', '#560e18', '#7a1a22', '#a02a2e', '#c8463e'], 7), liquid: 'lava', conveyor: true,
  },
};
export const LIQ = {
  water: { p: B(['#081430', '#0e2550', '#163a72', '#22588e', '#3a80ac', '#7ac4d8'], 7), top: '#c8f8ff', hi: '#7ad0e8', glow: null },
  acid: { p: B(['#042010', '#083a1a', '#0e5a26', '#1a8a34', '#38c048', '#8af070'], 7), top: '#e8ffb0', hi: '#9aff70', glow: '#40ff60' },
  lava: { p: B(['#3a0606', '#6a0e08', '#a8200a', '#e04a10', '#ff8a20', '#ffd050'], 7), top: '#fff4a0', hi: '#ffb030', glow: '#ff6a10' },
};
