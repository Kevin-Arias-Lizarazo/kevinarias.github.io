import { World } from '../src/sim/world.js';
import { T } from '../src/core/util.js';

/** Simple automatic player: runs right, jumps walls and pits, aims at the closest foe. */
export function makeBot() {
  let prevJump = false, stuck = 0, lastX = 0, back = 0;
  return (w, p) => {
    const i = { fire: true }, m = w.map, f = w.nearestFoe(p.x, p.y, 300);
    let dir = 1, jump = false;
    if (w.camLock !== null) {
      const b = w.boss, close = Math.abs(b.x - p.x) < 100;
      dir = close ? (p.x < b.x ? -1 : 1) : (p.x < b.x ? 1 : -1);
      if (p.x < w.camLock + 30) dir = 1; if (p.x > w.camLock + 450) dir = -1;
      jump = w.t % 70 < 22;
      if (!close && w.t % 60 < 40) dir = 0;
      if (f) { const dy = f.cy - (p.y - 20), dx = f.cx - p.x; if (dy < -30) i.u = true; if (Math.abs(dx) > Math.abs(dy) * 0.45) dir ||= Math.sign(dx); }
    } else {
      const tx = Math.floor((p.x + 10) / T), ty = Math.floor((p.y - 2) / T);
      const wall = m.solid(tx, ty) || m.solid(tx + 1, ty) || m.at(tx + 1, ty) === 3;
      let pit = true; for (let r = ty; r < m.rows; r++) if (m.solid(Math.floor((p.x - 3) / T), r) || m.at(Math.floor((p.x - 3) / T), r) === 2) { pit = false; break; }
      stuck = Math.abs(p.x - lastX) < 0.3 ? stuck + 1 : 0; lastX = p.x;
      if (p.ground && (wall || pit || stuck > 40)) {
        const plat = w.props.find((q) => q.plat && !q.gone && q !== p.ride && q.x + q.w > p.x + 6 && q.x - p.x < 100);
        const reach = !pit || !plat || (plat.x - p.x < 56 && plat.y - p.y > -44);
        if (reach) jump = true; else dir = p.ride ? 0 : 0;
      }
      if (!p.ground) jump = prevJump && p.vy < 0;
      if (stuck > 160) { back = 24; stuck = 0; }
      if (back > 0) { back--; dir = -1; if (back === 1) jump = true; }
    }
    if (dir > 0) i.r = true; else if (dir < 0) i.l = true;
    i.jump = jump; i.jumpP = jump && !prevJump; prevJump = jump;
    return i;
  };
}
/** Plays until the state is reached or time runs out. */
export function play(opts, { until, max, setup }) {
  const w = new World(opts), bots = w.players.map(() => makeBot()); setup?.(w);
  let n = 0; for (; n < max && !until(w); n++) w.step(w.players.map((p, k) => bots[k](w, p)));
  return { w, n };
}
