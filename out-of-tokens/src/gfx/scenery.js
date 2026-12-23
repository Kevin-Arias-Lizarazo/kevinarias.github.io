/**
 * Level scenery: sky and parallax backdrop, autotiled chunked tiles with decorations,
 * and weather/foreground. Everything static is pre-rendered (seeded) into canvases.
 */
import { makeSkyArt } from './scenery/sky.js';
import { LAYERS } from './scenery/layers.js';
import { makeTiles } from './scenery/tiles.js';
import { makeFront } from './scenery/front.js';
import { Pix, drawWrap, wx, SH } from './scenery/kit.js';

function buildLayers(id) {
  return (LAYERS[id] || []).map((spec) => {
    const s = new Pix(spec.w, spec.h), anims = [];
    spec.build(s, anims);
    return { ...spec, img: s.canvas(), anims };
  });
}

/** Sky plus parallax layers; refY is the camera y where layers sit at their design height. */
function makeBackdrop(id, refY) {
  const sky = makeSkyArt(id);
  let layers = null;
  return (ctx, camX, camY, t) => {
    layers ??= buildLayers(id);
    sky.draw(ctx, camX, t);
    for (const L of layers) {
      const ox = Math.round(camX * L.f + (L.drift ? t * L.drift : 0)), y = L.y + Math.round((refY - camY) * L.f * 0.8);
      if (y >= SH) continue;
      drawWrap(ctx, L.img, ox, y);
      for (const a of L.anims) { const sx = wx(a.x, ox, L.w, a.r ?? 24); if (sx !== null) a.draw(ctx, Math.round(sx), y + a.y, t); }
    }
  };
}

/** Planet backdrop for menus and travel screens. */
export function makeSky(id) {
  const d = makeBackdrop(id, 0);
  return { draw: (ctx, scroll, t) => d(ctx, Math.round(scroll), 0, t) };
}

export function makeScenery(level) {
  const refY = Math.max(0, level.map.h - SH), back = makeBackdrop(level.id, refY), tl = makeTiles(level), fr = makeFront(level);
  return { back, tiles: tl.draw, front: fr.draw };
}
