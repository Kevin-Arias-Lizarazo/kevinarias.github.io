// NEON FANG - one choreography per fighter. `stage` is a pure function of time shared by sim and renderer.
// hero: x = distance to the victim's centre along the facing, y = height. foe: offsets, spin and scale.
import { clamp } from './constants.js';

const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const IMPACT = { volt: 100, rin: 106, bruta: 96 };
export const CINE = 150;

export function stage(id, t, near) {
  const s = { hero: { x: -near, y: 0, anim: 'idle', at: t, face: 1, alpha: 1 }, foe: { x: 0, y: 0, rot: 0, sx: 1, sy: 1, split: 0, alpha: 1 }, hole: 0, crack: 0 };
  const H = s.hero, F = s.foe;
  if (id === 'volt') { // SOBRECARGA: six light-speed cuts, then the victim falls in two
    if (t < 24) { H.anim = 'wind'; return s; }
    if (t < 90) {
      const k = Math.floor((t - 24) / 11), p = ease(((t - 24) % 11) / 9), dir = k % 2 ? -1 : 1;
      H.x = dir * (-1 + 2 * p) * (near + 18); H.y = [0, -16, 4, -26, -8, 0][k]; H.face = dir; H.anim = k % 3 === 1 ? 'air' : 'rush'; H.at = 6; H.streak = true; F.x = (t % 4 < 2 ? 1 : -1) * 1.5;
    } else { H.x = -near - 18; H.face = -1; H.anim = t < IMPACT.volt ? 'land' : 'win'; }
    if (t >= IMPACT.volt) { F.split = Math.min(26, (t - IMPACT.volt) * 1.1); F.alpha = clamp(1.6 - (t - IMPACT.volt) / 32, 0, 1); }
  } else if (id === 'rin') { // COLAPSO: lifts the victim and folds it into a black hole
    H.anim = t < 14 ? 'wind' : t < 112 ? 'cast' : 'win'; H.y = -ease(t / 40) * 14 * (1 - ease((t - 112) / 20));
    const up = ease((t - 14) / 36), k = ease((t - 58) / 46);
    F.y = -up * 44; F.rot = t > 30 ? ((t - 30) / 26) ** 2 * 1.5 : 0; F.sx = F.sy = 1 - k; F.x = Math.sin(t * 0.5) * 3 * (1 - k); s.hole = t < IMPACT.rin ? ease((t - 40) / 50) : Math.max(0, 1 - (t - IMPACT.rin) / 6);
    if (t >= IMPACT.rin) F.alpha = 0;
  } else { // ROMPETIERRA: uppercut to the sky, catch, and piledriver through the floor
    if (t < 16) { H.anim = 'crouch'; return s; }
    if (t < 30) { H.anim = 'up'; H.at = t - 14; } else if (t < 48) { H.anim = 'jump'; H.y = -ease((t - 30) / 18) * 58; H.x = -near * (1 - ease((t - 30) / 18)); } else if (t < 82) { H.anim = 'raise'; H.x = 0; H.y = -58 - Math.sin((t - 48) / 10) * 4; H.face = Math.floor(t / 5) % 2 ? 1 : -1; } else if (t < 118) { H.anim = 'slam'; H.x = 0; H.y = -58 * (1 - clamp((t - 82) / (IMPACT.bruta - 82), 0, 1) ** 2); } else { H.anim = 'win'; H.x = -near * ease((t - 118) / 12); }
    if (t >= 20) { F.y = t < 48 ? -ease((t - 20) / 26) * 98 : t < 82 ? -98 - Math.sin((t - 48) / 10) * 4 : -98 * (1 - clamp((t - 82) / (IMPACT.bruta - 82), 0, 1) ** 2); F.rot = t < 48 ? (t - 20) * 0.34 : Math.PI; }
    if (t >= IMPACT.bruta) { F.y = 0; F.rot = 0; F.sy = 0.24; F.sx = 1.35; F.alpha = clamp(1.7 - (t - IMPACT.bruta) / 30, 0, 1); s.crack = clamp((t - IMPACT.bruta) / 6, 0, 1); }
  }
  return s;
}
