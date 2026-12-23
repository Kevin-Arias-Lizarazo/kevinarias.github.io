import { A } from './layers-a.js';
import { B } from './layers-b.js';
import { Cc } from './layers-c.js';

/** Parallax layer specs per planet: f = scroll factor, y = top on screen, w x h = tileable strip. */
export const LAYERS = { ...A, ...B, ...Cc };
