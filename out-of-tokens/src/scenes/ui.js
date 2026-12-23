import { text, textWidth, panel } from '../gfx/font.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';

/** Vertical menu driven by keyboard, gamepad, mouse or touch. Items: {label, run, value?, adjust?, off?} */
export class Menu {
  constructor(items, { x = 240, y = 150, gap = 15, w = 150, align = 0.5 } = {}) { Object.assign(this, { items, x, y, gap, w, align, i: 0 }); if (items[0]?.off) this.move(1); }
  rect(n) { return [this.x - this.w * this.align - 8, this.y + n * this.gap - 4, this.w + 16, this.gap]; }
  at(p) { return p ? this.items.findIndex((it, n) => { const [x, y, w, h] = this.rect(n); return !it.off && p.x >= x && p.x < x + w && p.y >= y && p.y < y + h; }) : -1; }
  move(d) { do this.i = (this.i + d + this.items.length) % this.items.length; while (this.items[this.i].off); }
  update() {
    const m = input.menu, hover = this.at(input.pointer);
    if (input.pointer && (input.pointer.x !== this.px || input.pointer.y !== this.py)) { this.px = input.pointer.x; this.py = input.pointer.y; if (hover >= 0) this.i = hover; }
    if (m.up || m.down) { this.move(m.up ? -1 : 1); audio.sfx('move'); }
    const it = this.items[this.i], hit = this.at(input.tap);
    if (it.adjust && (m.left || m.right)) { it.adjust(m.left ? -1 : 1); audio.sfx('move'); }
    if (hit >= 0 || m.ok) { const go = hit >= 0 ? this.items[hit] : it; if (hit >= 0) this.i = hit; if (!input.tap || hit >= 0) { audio.sfx('confirm'); if (go.run) go.run(); else go.adjust?.(1); } }
  }
  draw(ctx, t, active = true) {
    this.items.forEach((it, n) => {
      const y = this.y + n * this.gap, on = active && n === this.i, label = it.value ? `${it.label}: ${it.value()}` : it.label, w = textWidth(label), x = this.x - w * this.align;
      if (on) { const b = Math.sin(t / 8) > 0 ? 1 : 0; text(ctx, '►', x - 11 - b, y, '#ffd75e'); if (this.align === 0.5) text(ctx, '◄', x + w + 7 + b, y, '#ffd75e'); }
      text(ctx, label, x, y, it.off ? '#5a5478' : on ? '#ffffff' : '#a8a0d0');
    });
  }
}
export const hint = (ctx, s, y = 257) => text(ctx, s, 240, y, '#8a82b8', { align: 0.5 });
export const title = (ctx, s, y = 14, back = true) => { if (back) text(ctx, '◄ VOLVER', 10, 10, '#8a82b8'); return text(ctx, s, 240, y, '#fff', { s: 2, align: 0.5, grad: ['#fff6d0', '#ffd75e', '#ff9a3a', '#e0506a'] }); };
/** The back label is tappable, since phones have no Escape key. */
export function tapBack() { const p = input.tap; if (p && p.x < 74 && p.y < 28) { input.tap = null; input.menu.back = true; } }
export { text, panel, textWidth };
