import { C, bands } from './kit.js';
import { prop, text } from './props-a.js';
import { pine } from './layers-b.js';

export const PB = {
  base: {
    antenna: { w: 16, h: 60, make: (r) => prop(16, 60, (s) => { s.cap(8, 59, 8, 4, 1, 0.6, '#5a6478'); for (let y = 12; y < 58; y += 8) { s.line(4, y + 4, 8, y, '#46506a'); s.line(12, y + 4, 8, y, '#46506a'); } s.box(4, 54, 9, 6, '#3a4458'); return [{ x: 7, y: 2, w: 3, h: 2, c: '#ff3020', per: 70, ph: Math.floor(r() * 70), glow: true }]; }, r) },
    radar: { w: 30, h: 34, make: (r) => prop(30, 34, (s) => { s.box(11, 24, 8, 10, '#3a4458'); s.cap(15, 24, 15, 14, 1.5, 1.5, '#5a6478'); s.ell(14, 11, 12, 6, '#8a96aa'); s.ell(16, 10, 8, 3.5, '#4a5468', { sep: false }); s.cap(15, 11, 22, 4, 0.8, 0.8, '#aab4c4'); return [{ x: 22, y: 3, w: 2, h: 2, c: '#ffa030', per: 40, ph: 0 }]; }, r) },
    sandbags: { w: 36, h: 14, low: true, make: (r) => prop(36, 14, (s) => { for (let k = 0; k < 5; k++) s.ell(4 + k * 7, 10, 4.5, 3.5, '#8a7a58'); for (let k = 0; k < 4; k++) s.ell(8 + k * 7, 5, 4.5, 3.5, '#9a8a64'); }, r) },
    flood: { w: 22, h: 30, make: (r) => prop(22, 30, (s) => { s.line(11, 14, 3, 29, '#4a5468'); s.line(11, 14, 19, 29, '#4a5468'); s.line(11, 14, 11, 29, '#3a4458'); s.box(5, 5, 12, 10, '#5a6478', { bevel: 1 }); s.rect(7, 7, 8, 6, '#fff0c0'); return [{ x: 8, y: 7, w: 6, h: 6, c: '#ffd080', per: 999, ph: 0, soft: true, r: 16 }]; }, r) },
    console: { w: 24, h: 22, low: true, make: (r) => prop(24, 22, (s) => { s.box(2, 8, 20, 14, '#3a4458', { bevel: 1 }); s.poly([[2, 9], [6, 1], [18, 1], [22, 9]], '#4a5468'); s.rect(7, 2, 10, 5, '#0a1a10'); for (let k = 0; k < 4; k++) s.px(5 + k * 4, 12, ['#ff4040', '#40ff60', '#ffd040', '#40c0ff'][k]); return [{ x: 8, y: 3, c: '#50ff90', screen: true, ph: Math.floor(r() * 9) }]; }, r) },
    flag: { w: 22, h: 50, make: (r) => prop(22, 50, (s) => { s.cap(3, 49, 3, 2, 1, 0.8, '#8a96aa'); for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) s.set(5 + x, 3 + y + Math.round(Math.sin(x * 0.4) * 1.2), C(y < 4 ? '#e8e0d0' : y < 8 ? '#c03030' : '#e8e0d0')); s.ell(12, 9, 2, 2, '#ffd040'); }, r) },
    missile: { w: 44, h: 22, low: true, make: (r) => prop(44, 22, (s) => { s.box(4, 15, 36, 3, '#3a4458'); s.box(8, 17, 3, 5, '#3a4458'); s.box(33, 17, 3, 5, '#3a4458'); s.cap(4, 9, 36, 9, 4, 4, '#8a96aa'); s.ell(38, 9, 5, 4, '#c03030'); s.poly([[4, 5], [9, 9], [4, 13], [1, 9]], '#5a6478'); s.rect(16, 7, 2, 5, '#ffd040'); }, r) },
  },
  desert: {
    cactus: { w: 26, h: 44, make: (r) => prop(26, 44, (s) => { const h = 30 + r() * 12; s.cap(13, 43, 13, 44 - h, 4, 3.5, '#3a8a6a'); s.cap(13, 30, 5, 28, 2.5, 2.5, '#3a8a6a'); s.cap(5, 28, 5, 18, 2.5, 2, '#3a8a6a'); s.cap(13, 26, 21, 24, 2.5, 2.5, '#3a8a6a'); s.cap(21, 24, 21, 14, 2.5, 2, '#3a8a6a'); for (let y = 44 - h + 3; y < 42; y += 3) s.px(12, y, '#9ae0b0'); s.ell(13, 44 - h - 1, 2.5, 2, '#ff6aa0'); }, r) },
    ribs: { w: 52, h: 34, make: (r) => prop(52, 34, (s) => { s.cap(2, 30, 50, 26, 2, 1.5, '#d8c8a8'); for (let k = 0; k < 6; k++) { const x = 8 + k * 7; s.cap(x, 29, x - 4 + k, 4 + Math.abs(k - 2.5) * 3, 2, 1, '#e8dcc0'); } }, r) },
    rack: { w: 22, h: 30, make: (r) => prop(22, 30, (s) => { s.poly([[3, 29], [5, 2], [21, 5], [19, 29]], '#3a3440'); for (let y = 7; y < 28; y += 4) s.line(6, y, 18, y + 1, '#1a161e'); s.ell(11, 28, 12, 3, '#d08450'); return [{ x: 7, y: 9, w: 1, h: 1, c: '#40ff80', per: 40, ph: 0 }, { x: 9, y: 13, w: 1, h: 1, c: '#ff4040', per: 70, ph: 20 }, { x: 7, y: 17, w: 1, h: 1, c: '#40c0ff', per: 55, ph: 10 }]; }, r) },
    dish: { w: 34, h: 26, low: true, make: (r) => prop(34, 26, (s) => { s.ell(16, 14, 14, 9, '#a8a0a0'); s.ell(18, 12, 10, 6, '#6a6068', { sep: false }); s.cap(16, 14, 26, 4, 1, 1, '#c8c0c0'); s.ell(17, 24, 16, 3, '#e0a060'); }, r) },
    rocks: { w: 30, h: 16, low: true, make: (r) => prop(30, 16, (s) => { s.ell(11, 10, 10, 6, '#9a5a42'); s.ell(22, 12, 7, 4, '#7a4434'); s.ell(10, 7, 6, 2, '#c87a50', { sep: false }); }, r) },
    bush: { w: 22, h: 16, low: true, make: (r) => prop(22, 16, (s) => { for (let k = 0; k < 14; k++) { const a = -Math.PI * (0.1 + r() * 0.8), l = 5 + r() * 7; s.line(11, 15, 11 + Math.cos(a) * l * 1.3, 15 + Math.sin(a) * l, '#8a5a30'); } }, r) },
    probe: { w: 36, h: 28, make: (r) => prop(36, 28, (s) => { s.ell(16, 18, 10, 8, '#8a8a9a'); s.box(10, 12, 12, 6, '#4a4a5a'); s.poly([[22, 14], [35, 6], [35, 10], [24, 17]], '#3a4a8a'); s.poly([[10, 16], [1, 24], [3, 26], [12, 19]], '#3a4a8a'); s.ell(17, 27, 15, 3, '#e0a060'); return [{ x: 14, y: 13, w: 2, h: 1, c: '#ff3030', per: 60, ph: 0, glow: true }]; }, r) },
  },
  snow: {
    pine: { w: 30, h: 50, make: (r) => prop(30, 50, (s) => { pine(s, 15, 49, 40 + r() * 8, bands(['#0a2a2a', '#164a40', '#246a50', '#3a8a60'], 5), C('#e8f6ff')); }, r) },
    ice: { w: 30, h: 24, low: true, make: (r) => prop(30, 24, (s) => { s.ell(12, 15, 11, 9, '#6ab8e8'); s.ell(22, 17, 7, 7, '#5aa8d8'); s.ell(10, 11, 4, 3, '#d8f8ff', { sep: false }); s.line(6, 18, 14, 8, C('#e8ffff')); s.ell(13, 7, 9, 2.5, '#ffffff'); s.px(20, 14, '#ffffff'); return [{ x: 12, y: 14, w: 2, h: 2, c: '#80e0ff', per: 200, ph: 0, soft: true, r: 12 }]; }, r) },
    rock: { w: 32, h: 20, low: true, make: (r) => prop(32, 20, (s) => { s.ell(16, 13, 14, 7, '#4a5a78'); s.ell(14, 7, 11, 3.5, '#f0f8ff'); }, r) },
    server: { w: 20, h: 30, make: (r) => prop(20, 30, (s) => { s.box(2, 4, 16, 26, '#3a4a68', { bevel: 1 }); for (let y = 8; y < 28; y += 4) s.rect(4, y, 12, 1, '#1a2238'); s.ell(10, 4, 9, 2.5, '#f0f8ff'); s.poly([[3, 12], [5, 12], [4, 17]], '#c8ecff'); s.poly([[14, 16], [16, 16], [15, 20]], '#c8ecff'); return [{ x: 13, y: 9, w: 1, h: 1, c: '#40ff80', per: 90, ph: 0 }, { x: 5, y: 21, w: 1, h: 1, c: '#40c0ff', per: 50, ph: 12 }]; }, r) },
    sign: { w: 26, h: 34, make: (r) => prop(26, 34, (s) => { s.cap(12, 33, 12, 10, 1.4, 1.4, '#5a3a2a'); s.box(1, 3, 24, 11, '#7a5232', { bevel: 1 }); text(s, 3, 6, r() < 0.5 ? 'BRR' : '-40', '#f0e0c0'); s.rect(1, 2, 24, 2, '#ffffff'); }, r) },
    snowman: { w: 22, h: 32, make: (r) => prop(22, 32, (s) => { s.ell(11, 24, 8, 7, '#e8f4ff'); s.ell(11, 13, 6, 5, '#f0f8ff'); s.ell(11, 5, 4.5, 4, '#ffffff'); s.px(9, 4, '#120c1e'); s.px(13, 4, '#120c1e'); s.rect(11, 6, 3, 1, '#ff8a20'); s.line(5, 13, 0, 9, '#5a3a2a'); s.line(17, 13, 21, 8, '#5a3a2a'); s.rect(7, 9, 9, 2, '#c03040'); s.px(11, 15, '#120c1e'); s.px(11, 18, '#120c1e'); }, r) },
  },
};
