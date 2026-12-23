import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { save, persist } from '../core/save.js';
import { MASCOTS, mascot } from '../sim/mascots.js';
import { mascotSprite } from '../gfx/mascots.js';
import { tinted, glow } from '../gfx/sculpt.js';
import { text, panel } from './ui.js';
import { lines } from './menus.js';

const X = 24, Y = 52, CW = 42, CH = 38, COLS = 5, W = COLS * CW + 14;

/** Left side of the pause screen: pick which rescued mascot walks with each player. */
export class PetPicker {
  constructor(players) { this.players = players; this.focus = false; this.i = Math.max(0, MASCOTS.findIndex((m) => m.id === players[0].pet)); this.t = 0; this.msg = 0; }
  enter() { this.focus = true; audio.sfx('move'); }
  has(i) { return save.unlocked.includes(MASCOTS[i].id); }
  /** Choosing the mascot you already have sends it home. */
  equip(slot) {
    if (!this.has(this.i)) { this.msg = 70; audio.sfx('empty'); return; }
    const p = this.players[slot] || this.players[0], { id } = MASCOTS[this.i]; p.pet = p.pet === id ? null : id; save.pets[p.slot] = p.pet; persist(); audio.sfx(p.pet ? 'power' : 'back');
  }
  cellAt(q) { if (!q) return -1; const c = Math.floor((q.x - X - 7) / CW), r = Math.floor((q.y - Y - 18) / CH); return c >= 0 && c < COLS && (r === 0 || r === 1) ? r * COLS + c : -1; }
  /** Returns true while it owns the input. */
  update() {
    this.t++; if (this.msg) this.msg--;
    const hit = this.cellAt(input.tap); if (hit >= 0) { this.focus = true; this.i = hit; this.equip(0); return true; }
    if (!this.focus) return false; if (input.tap) { this.focus = false; return false; }
    const m = input.menu, c = this.i % COLS;
    if (m.back || m.start) { this.focus = false; audio.sfx('back'); return true; }
    if (m.right) { if (c === COLS - 1) this.focus = false; else this.i++; audio.sfx('move'); } else if (m.left && c) { this.i--; audio.sfx('move'); } else if (m.up || m.down) { this.i = (this.i + COLS) % (COLS * 2); audio.sfx('move'); }
    const two = this.players.length > 1 && (input.players[1].fireP || input.players[1].jumpP); if (two) this.equip(1); else if (m.ok || (this.players.length > 1 && (input.players[0].fireP || input.players[0].jumpP))) this.equip(0);
    return true;
  }
  draw(ctx) {
    const { t } = this, coop = this.players.length > 1, m = MASCOTS[this.i], open = this.has(this.i); panel(ctx, X, Y, W, 170, { edge: this.focus ? '#ffd75e' : '#6d5cae' });
    text(ctx, 'TU MASCOTA', X + 8, Y + 7, '#ffd75e'); text(ctx, `${save.unlocked.length}/${MASCOTS.length} LIBRES`, X + W - 8, Y + 7, '#7dff9a', { align: 1 });
    MASCOTS.forEach((q, i) => {
      const x = X + 7 + (i % COLS) * CW, y = Y + 18 + Math.floor(i / COLS) * CH, on = this.focus && i === this.i, free = this.has(i), mine = this.players.filter((p) => p.pet === q.id);
      ctx.fillStyle = mine.length ? '#2c5a48' : on ? '#3e3270' : '#120c24'; ctx.fillRect(x + 1, y + 1, CW - 2, CH - 2); if (on) { ctx.fillStyle = '#ffd75e'; for (const [a, b, w, h] of [[0, 0, CW, 1], [0, CH - 1, CW, 1], [0, 0, 1, CH], [CW - 1, 0, 1, CH]]) ctx.fillRect(x + a, y + b, w, h); }
      const s = mascotSprite(q.id, on ? t / 6 : t / 16 + i, mine.length ? 'happy' : 'idle'); if (free) ctx.drawImage(s, x + 4, y + 2); else { ctx.globalAlpha = 0.9; ctx.drawImage(tinted(s, '#2e2650'), x + 4, y + 2); ctx.globalAlpha = 1; text(ctx, '?', x + CW / 2, y + 15, '#6d5cae', { align: 0.5, outline: null }); }
      mine.forEach((p, k) => text(ctx, coop ? `P${p.slot + 1}` : '♥', x + 3 + k * 26, y + 4, p.slot ? '#7dff9a' : '#7df9ff'));
    });
    const cx = X + W / 2, by = Y + 99;
    if (this.focus) {
      text(ctx, open ? m.name : '???', cx, by, open ? '#fff' : '#8a82b8', { align: 0.5 }); lines(ctx, open ? m.trait : `Sigue prisionera. Vencé al jefe del nivel ${this.i + 1}.`, cx, by + 13, W - 16, '#c8c0e8'); if (open) text(ctx, `"${m.say}"`, cx, by + 36, '#7df9ff', { align: 0.5, outline: null });
      const mine = this.players.some((p) => p.pet === m.id); text(ctx, open ? (coop ? 'DISPARO: CADA JUGADOR ELIGE' : mine ? 'ENTER: MANDAR A DESCANSAR' : 'ENTER: LLEVAR CONMIGO') : 'BLOQUEADA', cx, by + 54, this.msg % 10 > 4 ? '#ff5d73' : open ? '#ffd75e' : '#6a6490', { align: 0.5 });
    } else {
      const p = this.players[0], own = mascot(p.pet); if (own) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(glow(32, '#7a5aff'), X + 8, by - 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(mascotSprite(own.id, t / 14), X + 16, by + 2, 51, 51); text(ctx, own.name, X + 80, by + 12, '#fff'); text(ctx, 'viaja con vos', X + 80, by + 24, '#c8c0e8', { outline: null }); } else lines(ctx, save.unlocked.length ? 'Ninguna viaja con vos ahora.' : 'Vencé a un jefe para liberar a tu primera mascota.', cx, by + 14, W - 30, '#c8c0e8');
      text(ctx, '◄ IZQUIERDA PARA ELEGIR', cx, by + 56, t % 60 < 42 ? '#ffd75e' : '#8a82b8', { align: 0.5 });
    }
  }
}
