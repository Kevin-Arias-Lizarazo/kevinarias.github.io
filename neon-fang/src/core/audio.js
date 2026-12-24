// NEON FANG - WebAudio chip synth: original sequenced music and synthesised effects
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11], HAR = [0, 2, 3, 5, 7, 8, 11];

// Melodies are scale degrees ('.' rest, '-' hold), 16 steps per bar; prog = chord roots per bar
const LEAD = {
  a: ['0.2.4-..7.6.4-..', '5.4.2-..4.2.1-..', '0.2.4-..7.9.b-..', '9.7.6-4-7-----..'],
  b: ['7..7.6.7..4..2..', '5..5.4.5..2..0..', '7..7.9.b..9..7..', '6..4.6.7.......'],
  c: ['0-0.4.0.6-4.2...', '2-2.5.2.7-6.4...', '4-4.7.4.9-7.6...', '7.6.4.2.1.2.4...'],
  d: ['4---2-0-4---5-4-', '2---0-1-2-------', '4---5-7-9---7-5-', '6---4-2-7-------'],
  boss: ['0.0.1.0.4.0.1.3.', '0.0.1.0.6.5.4.1.', '3.3.4.3.7.3.4.6.', '7.6.4.3.1.3.4.6.'],
  end: ['7.7.7.4.7.9.b---', 'b.9.7.4.5.7.9---', '7.7.7.4.7.9.b---', 'c.b.9.7.b-7-----'],
};
const S = (o) => ({ bpm: 140, root: 45, scale: MIN, prog: [0, 5, 3, 4], lead: LEAD.a, bass: 'x.xxx.x.x.xxx.xx', wave: 'square', drum: 'k.h.s.h.k.k.s.hh', ...o });
export const SONGS = {
  title: S({ bpm: 118, root: 45, lead: LEAD.d, prog: [0, 5, 2, 6], bass: 'x...x.x.x...x.xx', drum: 'k...s...k.k.s..h' }),
  l0: S({ bpm: 138, root: 45, scale: DOR, lead: LEAD.b, prog: [0, 3, 0, 4] }),
  l1: S({ bpm: 146, root: 40, lead: LEAD.a, prog: [0, 5, 2, 6], wave: 'sawtooth' }),
  l2: S({ bpm: 122, root: 43, scale: PHR, lead: LEAD.d, prog: [0, 1, 0, 6], bass: 'x..x..x.x..x..x.' }),
  l3: S({ bpm: 142, root: 41, lead: LEAD.c, prog: [0, 0, 3, 4], bass: 'xxx.xxx.xxx.xxxx' }),
  l4: S({ bpm: 152, root: 40, scale: PHR, lead: LEAD.b, prog: [0, 1, 6, 0] }),
  l5: S({ bpm: 128, root: 48, scale: DOR, lead: LEAD.d, prog: [0, 6, 3, 4], bass: 'x.x.x.x.x.x.x.x.' }),
  l6: S({ bpm: 150, root: 38, lead: LEAD.c, prog: [0, 0, 5, 6], wave: 'sawtooth', drum: 'k.k.s.k.k.k.s.ks' }),
  l7: S({ bpm: 132, root: 42, scale: HAR, lead: LEAD.a, prog: [0, 1, 5, 4] }),
  l8: S({ bpm: 134, root: 47, scale: DOR, lead: LEAD.d, prog: [0, 2, 5, 3], bass: 'x..x..x...x.x...' }),
  l9: S({ bpm: 158, root: 38, scale: HAR, lead: LEAD.b, prog: [0, 5, 3, 4], wave: 'sawtooth' }),
  boss: S({ bpm: 168, root: 40, scale: PHR, lead: LEAD.boss, prog: [0, 0, 1, 6], bass: 'xxxxxxxxxxxxxxxx', drum: 'k.hks.hkk.hks.ss', wave: 'sawtooth' }),
  final: S({ bpm: 178, root: 38, scale: HAR, lead: LEAD.boss, prog: [0, 5, 4, 1], bass: 'xxxxxxxxxxxxxxxx', drum: 'k.kks.kkk.kks.ss', wave: 'sawtooth' }),
  finish: S({ bpm: 90, root: 38, scale: PHR, lead: ['0-------1-------'], prog: [0], bass: 'x.......x.......', drum: 'k.......k.......' }),
  clear: S({ bpm: 140, root: 48, scale: MAJ, lead: LEAD.end, prog: [0, 3, 0, 4] }),
  victory: S({ bpm: 126, root: 48, scale: MAJ, lead: LEAD.end, prog: [0, 5, 3, 4] }),
  gameover: S({ bpm: 76, root: 41, lead: ['4---2---1---0---', '0-------........'], prog: [5, 0], bass: 'x.......x.......', drum: '................' }),
};

for (let i = 0; i < 10; i++) { const a = SONGS['l' + i], b = SONGS['l' + ((i + 3) % 10)]; SONGS['l' + (10 + i)] = { ...a, bpm: a.bpm + 14, root: a.root + 2, lead: b.lead, drum: 'k.hks.hkk.hks.hh' }; }

export class AudioSys {
  constructor(muted = false) { this.ctx = null; this.muted = muted; this.song = null; this.name = ''; this.step = 0; this.next = 0; this.last = {}; }
  // must run inside a user gesture
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = (this.ctx = new AC()); this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.8;
      const comp = c.createDynamicsCompressor(); this.master.connect(comp); comp.connect(c.destination);
      this.mus = c.createGain(); this.mus.gain.value = 0.34; this.mus.connect(this.master); this.fx = c.createGain(); this.fx.gain.value = 0.6; this.fx.connect(this.master);
      const b = (this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  toggle() { this.muted = !this.muted; if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.02); return this.muted; }
  play(name) { if (this.name === name) return; this.name = name; this.song = SONGS[name]; this.step = 0; this.next = 0; }

  tone(t, f0, f1, dur, type, vol, out = this.fx) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(t, dur, vol, freq = 2000, type = 'lowpass', f1 = freq, out = this.fx) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5, dur + 0.02);
  }

  tick() { // look-ahead sequencer
    const c = this.ctx, s = this.song; if (!c || !s || c.state !== 'running') return;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.04;
    const dt = 60 / s.bpm / 4;
    while (this.next < c.currentTime + 0.14) {
      const i = this.step % 16, bar = Math.floor(this.step / 16), root = s.prog[bar % s.prog.length], t = this.next, deg = (d) => s.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
      if (s.bass[i] === 'x') { const n = s.root - 12 + deg(root) + (i % 8 === 6 ? 12 : 0); this.tone(t, midi(n), midi(n), dt * 1.5, 'triangle', 0.6, this.mus); this.tone(t, midi(n), midi(n), dt * 0.9, 'square', 0.1, this.mus); }
      const line = s.lead[bar % s.lead.length], ch = line[i] ?? '.';
      if (ch !== '.' && ch !== '-') { let len = 1; while (line[i + len] === '-') len++; const n = s.root + 12 + deg(parseInt(ch, 16)), f = midi(n); this.tone(t, f, f, dt * (len + 0.6), s.wave, 0.17, this.mus); this.tone(t + dt * 1.5, f, f, dt * (len + 0.4), s.wave, 0.05, this.mus); }
      if (bar % 8 >= 4 || s.bpm > 160) { const n = s.root + 12 + deg(root + [0, 2, 4, 7][i % 4]); this.tone(t, midi(n), midi(n), dt * 0.7, 'square', 0.05, this.mus); }
      const d = s.drum[i];
      if (d === 'k') { this.tone(t, 150, 42, 0.13, 'sine', 0.8, this.mus); } else if (d === 's') { this.noise(t, 0.12, 0.42, 2600, 'highpass', 1200, this.mus); this.tone(t, 220, 120, 0.07, 'triangle', 0.3, this.mus); } else if (d === 'h') this.noise(t, 0.035, 0.2, 8000, 'highpass', 8000, this.mus);
      this.next += dt; this.step++;
    }
  }

  sfx(n) {
    const c = this.ctx; if (!c || this.muted || c.state !== 'running') return; const t = c.currentTime;
    if (t - (this.last[n] ?? -1) < 0.035) return; this.last[n] = t; // no phasing pile-ups
    const T = (...a) => this.tone(t + a[0], ...a.slice(1)), N = (...a) => this.noise(t + a[0], ...a.slice(1)), arp = (ns, d, w = 'square', v = 0.2) => ns.forEach((k, i) => T(i * d, midi(k), midi(k), d * 2, w, v));
    switch (n) {
      case 'jump': T(0, 260, 620, 0.13, 'square', 0.16); break; case 'hop': T(0, 180, 380, 0.1, 'triangle', 0.24); break; case 'step': N(0, 0.05, 0.12, 700); break; case 'land': N(0, 0.14, 0.4, 500); T(0, 120, 50, 0.12, 'sine', 0.4); break;
      case 'dash': N(0, 0.18, 0.28, 900, 'bandpass', 4200); break; case 'blink': T(0, 1400, 180, 0.14, 'square', 0.16); T(0.05, 300, 1900, 0.16, 'sawtooth', 0.12); break;
      case 'swing': N(0, 0.09, 0.24, 1600, 'bandpass', 3400); break; case 'swing2': N(0, 0.16, 0.34, 700, 'bandpass', 2600); break;
      case 'hit': N(0, 0.08, 0.5, 2200, 'lowpass', 500); T(0, 210, 80, 0.09, 'square', 0.24); break; case 'hit2': N(0, 0.2, 0.7, 1800, 'lowpass', 200); T(0, 160, 40, 0.22, 'sawtooth', 0.4); break; case 'ehit': T(0, 520, 260, 0.06, 'square', 0.12); N(0, 0.04, 0.2, 3000); break;
      case 'shoot': T(0, 1200, 340, 0.09, 'square', 0.13); break; case 'shoot2': N(0, 0.13, 0.4, 1800, 'lowpass', 300); T(0, 320, 90, 0.12, 'square', 0.18); break; case 'eshoot': T(0, 620, 240, 0.09, 'sawtooth', 0.1); break; case 'laser': T(0, 1900, 260, 0.2, 'sawtooth', 0.17); T(0.01, 950, 130, 0.2, 'square', 0.1); break;
      case 'boom': N(0, 0.42, 0.85, 1400, 'lowpass', 70); T(0, 110, 28, 0.36, 'sine', 0.8); break; case 'break': N(0, 0.2, 0.45, 5200, 'highpass', 1800); T(0, 900, 300, 0.08, 'square', 0.1); break;
      case 'hurt': T(0, 340, 110, 0.2, 'sawtooth', 0.28); N(0, 0.1, 0.3, 1500); break; case 'death': T(0, 520, 50, 0.7, 'square', 0.28); T(0.08, 390, 40, 0.7, 'sawtooth', 0.2); break;
      case 'block': T(0, 900, 700, 0.07, 'square', 0.17); N(0, 0.05, 0.25, 4000, 'highpass'); break; case 'parry': arp([84, 91, 96], 0.04, 'square', 0.2); N(0, 0.2, 0.2, 7000, 'highpass'); break;
      case 'special': T(0, 110, 1300, 0.32, 'sawtooth', 0.24); N(0, 0.3, 0.2, 400, 'bandpass', 5000); break; case 'deny': T(0, 150, 130, 0.09, 'square', 0.13); break;
      case 'dizzy': arp([76, 79, 76, 79, 83], 0.05, 'triangle', 0.3); break; case 'fatality': T(0, 80, 40, 1.1, 'sawtooth', 0.42); N(0, 0.8, 0.3, 200, 'lowpass', 1500); break; case 'fatal2': [38, 41, 44, 50].forEach((k) => T(0, midi(k), midi(k - 1), 1.3, 'sawtooth', 0.19)); break;
      case 'power': arp([72, 76, 79, 84], 0.05); break; case 'life': arp([72, 76, 79, 84, 88, 91], 0.07); break; case 'checkpoint': arp([67, 74, 79], 0.08, 'triangle', 0.36); break; case 'spawn': T(0, 200, 1200, 0.4, 'triangle', 0.26); break; case 'coin': T(0, 1300, 1300, 0.05, 'square', 0.1); T(0.05, 1750, 1750, 0.09, 'square', 0.1); break;
      case 'roar': T(0, 130, 60, 0.6, 'sawtooth', 0.42); N(0, 0.55, 0.4, 900, 'lowpass', 180); break; case 'rev': T(0, 60, 190, 0.6, 'sawtooth', 0.32); break; case 'beam': T(0, 90, 95, 1.1, 'sawtooth', 0.26); T(0, 1500, 1200, 1, 'square', 0.05); break; case 'phase': T(0, 60, 1600, 0.7, 'sawtooth', 0.26); N(0.2, 0.7, 0.5, 3000, 'lowpass', 100); break;
      case 'warning': for (let i = 0; i < 4; i++) T(i * 0.36, 620, 440, 0.3, 'square', 0.19); break; case 'move': T(0, 660, 660, 0.04, 'square', 0.12); break; case 'ok': T(0, 660, 660, 0.05, 'square', 0.15); T(0.05, 990, 990, 0.1, 'square', 0.15); break; case 'back': T(0, 500, 300, 0.08, 'square', 0.13); break;
    }
  }
}
