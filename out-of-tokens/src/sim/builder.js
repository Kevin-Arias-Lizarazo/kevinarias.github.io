import { T } from '../core/util.js';
import { TileMap, TILE } from './map.js';

/**
 * Left-to-right level builder. `g` lays ground and becomes the reference segment: every
 * other call takes dx in tiles relative to it. Rows count from the top.
 */
export class Builder {
  constructor(rows = 17) { this.rows = rows; this.cols = []; this.seg = 0; this.gy = rows - 4; this.spawns = []; this.props = []; this.items = []; this.start = null; }
  col(x) { while (this.cols.length <= x) this.cols.push(new Uint8Array(this.rows)); return this.cols[x]; }
  set(x, y, t) { if (x >= 0 && y >= 0 && y < this.rows) this.col(x)[y] = t; }
  /** Surface of the solid stack that rises from the bottom, so ceilings never count as floor. */
  floor(x) { const c = this.col(x); let y = this.rows; while (y > 0 && (c[y - 1] === 1 || c[y - 1] >= 5)) y--; return y; }

  g(len, y = this.gy, tile = TILE.SOLID) {
    this.seg = this.cols.length; this.gy = y; this.start ??= y;
    for (let x = 0; x < len; x++) for (let r = y; r < this.rows; r++) this.set(this.seg + x, r, r === y ? tile : tile === TILE.SOLID ? tile : TILE.METAL);
    return this;
  }
  /** Hole of n tiles; with liquid, its surface sits two rows above the bottom. */
  gap(n, liquid = false) {
    this.seg = this.cols.length;
    for (let x = 0; x < n; x++) { this.col(this.seg + x); if (liquid) for (let r = this.rows - 2; r < this.rows; r++) this.set(this.seg + x, r, TILE.LIQUID); }
    return this;
  }
  p(dx, y, w) { for (let x = 0; x < w; x++) this.set(this.seg + dx + x, y, TILE.ONEWAY); return this; }
  b(dx, y, w, h, t = TILE.METAL) { for (let x = 0; x < w; x++) for (let r = 0; r < h; r++) this.set(this.seg + dx + x, y + r, t); return this; }
  ceil(dx, w, h) { return this.b(dx, 0, w, h, TILE.SOLID); }
  spikes(dx, w) { for (let x = 0; x < w; x++) { const c = this.seg + dx + x; this.set(c, this.floor(c) - 1, TILE.SPIKE); } return this; }
  conv(dx, w, dir) { for (let x = 0; x < w; x++) { const c = this.seg + dx + x; this.set(c, this.floor(c), dir > 0 ? TILE.CONV_R : TILE.CONV_L); } return this; }

  px(dx) { return (this.seg + dx) * T + T / 2; }
  e(type, dx, y, opts = {}) { const row = y ?? this.floor(Math.floor(this.seg + dx)); this.spawns.push({ type, x: this.px(dx), y: row * T, opts }); return this; }
  prop(t, x, y, o = {}) { this.props.push({ t, id: this.props.length, x, y, ...o }); return this; }
  onFloor(dx, y) { return (y ?? this.floor(Math.floor(this.seg + dx))) * T; }

  cp(dx) { return this.prop('cp', this.px(dx) - 8, this.onFloor(dx) - 32, { w: 16, h: 32 }); }
  mover(dx, y, w, { ax = 0, ay = 0, per = 200, ph = 0 }) { const x = (this.seg + dx) * T; return this.prop('mover', x, y * T, { plat: true, w: w * T, h: 10, x0: x, y0: y * T, ax: ax * T, ay: ay * T, per, ph }); }
  faller(dx, y, w = 2) { return this.prop('faller', (this.seg + dx) * T, y * T, { plat: true, w: w * T, h: 10 }); }
  crusher(dx, ph = 0, per = 190, top = 0) { const y = top * T; return this.prop('crusher', (this.seg + dx) * T, y, { w: 32, len: this.onFloor(dx) - y, per, ph }); }
  laser(dx, ph = 0, on = 70, off = 90, top = 3) { return this.prop('laser', (this.seg + dx) * T, top * T, { w: 16, h: this.onFloor(dx) - top * T, on, off, ph }); }
  jet(dx, ph = 0, per = 170, rows = 4) { return this.prop('jet', (this.seg + dx) * T, this.onFloor(dx) - rows * T, { w: 16, h: rows * T, per, ph }); }
  barrel(dx, y) { return this.prop('barrel', this.px(dx) - 7, this.onFloor(dx, y) - 18, { w: 14, h: 18, hp: 1 }); }
  box(dx, item, y) { return this.prop('crate', this.px(dx) - 8, this.onFloor(dx, y) - 16, { w: 16, h: 16, hp: 2, item }); }
  mine(dx) { return this.prop('mine', this.px(dx) - 6, this.onFloor(dx) - 4, { w: 12, h: 4 }); }
  pod(dx, y, item) { return this.prop('pod', this.px(dx), y * T, { w: 24, h: 14, hp: 1, item }); }
  tube(dx) { return this.prop('tube', this.px(dx) - 13, this.onFloor(dx) - 44, { w: 26, h: 44 }); }
  gen(dx, y, per = 130) { return this.prop('gen', this.px(dx), y * T, { w: 8, h: 8, per }); }
  stal(dx, y) { return this.prop('stal', this.px(dx) - 7, y * T, { w: 14, h: 22 }); }
  /** Credits laid in a line, or along a jump arc when `arc` is given (tiles of height). */
  coins(dx, y, n, arc = 0) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; this.items.push({ kind: 'coin', x: this.px(dx + i), y: y * T - Math.sin(k * Math.PI) * arc * T, vx: 0, vy: 0, w: 12, h: 12, t: 20, life: 1e9, fixed: true }); } return this; }
  item(dx, y, kind) { this.items.push({ kind, x: this.px(dx), y: y * T, vx: 0, vy: 0, w: 12, h: 12, t: 20, life: 1e9, fixed: true }); return this; }

  /** Closes the level with the boss arena: exactly one screen wide. */
  arena(y = this.gy, plats = []) {
    this.g(4, y).cp(1); this.g(30, y); const x = this.seg;
    for (const [dx, r, w] of plats) this.p(dx, r, w);
    const cols = this.cols.length, data = new Uint8Array(cols * this.rows);
    for (let cx = 0; cx < cols; cx++) for (let r = 0; r < this.rows; r++) data[r * cols + cx] = this.cols[cx][r];
    return { map: new TileMap(cols, this.rows, data), spawns: this.spawns, props: this.props, items: this.items, startRow: Math.max(0, this.start - 3), arena: { x: x * T, y: this.rows * T - 270, gy: y * T, w: 480 } };
  }
}
