import { T } from '../core/util.js';

export const TILE = { AIR: 0, SOLID: 1, ONEWAY: 2, SPIKE: 3, LIQUID: 4, METAL: 5, CONV_R: 6, CONV_L: 7 };
const isSolid = (t) => t === 1 || t >= 5;

export class TileMap {
  constructor(cols, rows, data) { this.cols = cols; this.rows = rows; this.data = data; this.w = cols * T; this.h = rows * T; }
  at(tx, ty) {
    if (tx < 0 || tx >= this.cols) return ty >= 0 ? 1 : 0;
    if (ty < 0 || ty >= this.rows) return 0;
    return this.data[ty * this.cols + tx];
  }
  solid(tx, ty) { return isSolid(this.at(tx, ty)); }
  solidPx(x, y) { return this.solid(Math.floor(x / T), Math.floor(y / T)); }
  atPx(x, y) { return this.at(Math.floor(x / T), Math.floor(y / T)); }
  /** First standable row in a column, scanning down from ty. */
  floorRow(tx, ty = 0) {
    for (let y = Math.max(0, ty); y < this.rows; y++) if (this.solid(tx, y)) return y;
    return this.rows;
  }
  /**
   * Moves a body whose x is its center and y its feet. Speeds must stay below one tile
   * per frame. Sets ground, ceil and wall (-1/0/1) on the body.
   */
  move(e) {
    const hw = e.w / 2;
    e.wall = 0; e.ceil = false;
    if (e.vx) {
      const dir = Math.sign(e.vx), nx = e.x + e.vx, tx = Math.floor((nx + dir * hw) / T);
      const y0 = Math.floor((e.y - e.h) / T), y1 = Math.floor((e.y - 0.01) / T);
      let hit = false;
      for (let ty = y0; ty <= y1; ty++) if (this.solid(tx, ty)) { hit = true; break; }
      if (hit) { e.x = dir > 0 ? tx * T - hw - 0.01 : (tx + 1) * T + hw + 0.01; e.wall = dir; e.vx = 0; } else e.x = nx;
    }
    const was = e.y, ny = e.y + e.vy;
    const x0 = Math.floor((e.x - hw) / T), x1 = Math.floor((e.x + hw) / T);
    e.ground = false;
    if (e.vy >= 0) {
      const ty = Math.floor(ny / T);
      for (let tx = x0; tx <= x1; tx++) {
        const t = this.at(tx, ty);
        if ((isSolid(t) && was <= ty * T + 8) || (t === 2 && !(e.drop > 0) && was <= ty * T + 0.01)) { e.y = ty * T; e.vy = 0; e.ground = true; return; }
      }
      e.y = ny;
    } else {
      const ty = Math.floor((ny - e.h) / T);
      for (let tx = x0; tx <= x1; tx++) if (this.solid(tx, ty)) { e.y = (ty + 1) * T + e.h + 0.01; e.vy = 0; e.ceil = true; return; }
      e.y = ny;
    }
  }
}
