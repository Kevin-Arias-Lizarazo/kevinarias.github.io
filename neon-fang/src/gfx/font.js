// NEON FANG - original 5x5 bitmap font. Each glyph is five base-32 rows.
const G = {
  A: 'ehvhh', B: 'uhuhu', C: 'fgggf', D: 'uhhhu', E: 'vgugv', F: 'vgugg', G: 'fgjhf', H: 'hhvhh', I: 'e444e', J: '722ic', K: 'hisih', L: 'ggggv', M: 'hrlhh',
  N: 'hpljh', O: 'ehhhe', P: 'uhugg', Q: 'ehlid', R: 'uhuih', S: 'fge1u', T: 'v4444', U: 'hhhhe', V: 'hhha4', W: 'hhlrh', X: 'ha4ah', Y: 'ha444', Z: 'v248v',
  0: 'ejlpe', 1: '4c44e', 2: 'u1egv', 3: 'u161u', 4: 'iiv22', 5: 'vgu1u', 6: 'eguhe', 7: 'v1244', 8: 'ehehe', 9: 'ehf1e',
  '.': '00004', ',': '00048', ':': '04040', '!': '44404', '?': 'e1604', '-': '00e00', '+': '04e40', '/': '1248g', '(': '24442', ')': '84448', "'": '44000',
  '>': '84248', '<': '24842', '%': 'p248j', '=': '0e0e0', '*': '0a4a0', '¡': '40444', '¿': '40cge', '#': 'avava', _: '0000v', '→': '42v24', '←': '48v84', '↓': '44le4', '↑': '4el44', '♥': 'avve4', '|': '44444',
};
const cache = new Map();
export const textW = (s, sc = 1) => (s.length * 6 - 1) * sc;

// opt: c colour | grad [top,bottom], o outline colour, al 'l'|'c'|'r', sc integer scale
export function text(ctx, str, x, y, opt = {}) {
  str = String(str).toUpperCase();
  const { c = '#ffffff', grad, o = '#0a0618', al = 'l', sc = 1 } = opt;
  const id = str + '|' + c + '|' + (grad ?? '') + '|' + o + '|' + sc;
  let cv = cache.get(id);
  if (!cv) {
    if (cache.size > 700) cache.clear();
    cv = document.createElement('canvas'); cv.width = str.length * 6 * sc + 2 * sc; cv.height = 10 * sc;
    const g = cv.getContext('2d'), bits = [];
    [...str].forEach((ch, i) => {
      const n = ch.normalize('NFD'), rows = G[ch] ?? G[n[0]]; if (!rows) return;
      [...rows].forEach((r, j) => { const v = parseInt(r, 32); for (let b = 0; b < 5; b++) if (v & (16 >> b)) bits.push([i * 6 + b, j + 2]); });
      if (n[1] === '\u0301') bits.push([i * 6 + 3, 0], [i * 6 + 2, 1]);
      if (n[1] === '\u0303') bits.push([i * 6 + 1, 0], [i * 6 + 2, 0], [i * 6 + 3, 0]);
    });
    if (o) { g.fillStyle = o; const w = Math.min(2, sc); for (const [a, b] of bits) g.fillRect((a + 1) * sc - w, (b + 1) * sc - w, sc + w * 2, sc + w * 2 + (sc > 2 ? 2 : 0)); }
    let f = c;
    if (grad) { f = g.createLinearGradient(0, 3 * sc, 0, 8 * sc); f.addColorStop(0, grad[0]); f.addColorStop(0.5, grad[0]); f.addColorStop(0.5, grad[1]); f.addColorStop(1, grad[1]); }
    g.fillStyle = f; for (const [a, b] of bits) g.fillRect((a + 1) * sc, (b + 1) * sc, sc, sc);
    cache.set(id, cv);
  }
  const w = textW(str, sc);
  ctx.drawImage(cv, Math.round(x - (al === 'c' ? w / 2 : al === 'r' ? w : 0)) - sc, Math.round(y) - 3 * sc);
}
