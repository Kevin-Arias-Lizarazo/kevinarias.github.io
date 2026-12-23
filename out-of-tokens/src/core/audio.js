// WebAudio chiptune engine: look-ahead music scheduler + layered SFX. Nothing touches the DOM or
// AudioContext until unlock(), so the module is safe to import in Node.
import { SONGS, expand, parseBar } from './songs.js';
import { SFX } from './sfx.js';

const MUSIC_LEVEL = 0.5, SFX_LEVEL = 0.85, MASTER = 0.9;
const LOOKAHEAD = 0.12, TICK_MS = 25, THROTTLE = 0.035, MAX_SFX = 14;
const clamp01 = (v) => Math.max(0, Math.min(1, +v || 0));
const mhz = (m) => 440 * 2 ** ((m - 69) / 12);

// Oscillator stack per instrument: [wave, freq multiplier, detune cents, gain]; env = [attack, decay, sustain, release].
const INST = {
  p12: { o: [['p12', 1, 0, 1]], env: [0.004, 0.08, 0.5, 0.06], cut: 5000 },
  p25: { o: [['p25', 1, 0, 1]], env: [0.005, 0.1, 0.6, 0.08], cut: 5000 },
  p50: { o: [['p50', 1, 0, 1]], env: [0.006, 0.12, 0.65, 0.08], cut: 3500 },
  pluck: { o: [['p25', 1, 0, 1]], env: [0.002, 0.09, 0.05, 0.05], cut: 3000 },
  tri: { o: [['tri', 1, 0, 1]], env: [0.004, 0.06, 0.85, 0.05] },
  sine: { o: [['sine', 1, 0, 1]], env: [0.02, 0.2, 0.9, 0.15] },
  saw: { o: [['saw', 1, -6, 0.6], ['saw', 1, 6, 0.6]], env: [0.01, 0.25, 0.6, 0.15], cut: 2000 },
  pad: { o: [['p50', 1, -8, 0.6], ['p50', 1, 8, 0.6]], env: [0.35, 0.5, 0.75, 0.6], cut: 1400, legato: true },
  bell: { o: [['sine', 1, 0, 1], ['sine', 3.01, 0, 0.3], ['tri', 2, 0, 0.2]], env: [0.002, 0.45, 0.2, 0.5] },
  organ: { o: [['p50', 1, 0, 0.7], ['sine', 2, 0, 0.4]], env: [0.005, 0.1, 0.8, 0.06], cut: 2600 },
  theremin: { o: [['tri', 1, 0, 1], ['sine', 2, 0, 0.25]], env: [0.06, 0.2, 0.85, 0.2], vib: [5, 28] },
};

let ctx = null, timer = null, noiseBuf = null;
let master, musicBus, duckBus, sfxBus, delayIn, delayNode;
const waves = {};
let cur = null; // playing song state
let paused = false;
const lastSfx = {};
let active = [];
const compiled = {};

function param(p, v, t) { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, 0.03); }

function setup() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = audio.muted ? 0 : MASTER; master.connect(comp);
  duckBus = ctx.createGain(); duckBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = paused ? 0 : audio.musicVol * MUSIC_LEVEL; musicBus.connect(duckBus);
  sfxBus = ctx.createGain(); sfxBus.gain.value = audio.sfxVol * SFX_LEVEL; sfxBus.connect(master);
  // Lead delay: send -> delay -> lowpass -> feedback, output into the music bus.
  delayIn = ctx.createGain(); delayIn.gain.value = 0.22;
  delayNode = ctx.createDelay(1.5); delayNode.delayTime.value = 0.35;
  const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 2400;
  const fb = ctx.createGain(); fb.gain.value = 0.33;
  delayIn.connect(delayNode); delayNode.connect(damp); damp.connect(fb); fb.connect(delayNode); damp.connect(musicBus);
  const len = ctx.sampleRate | 0;
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  for (const [k, d] of [['p12', 0.125], ['p25', 0.25], ['p50', 0.5]]) {
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * d);
    waves[k] = ctx.createPeriodicWave(re, im);
  }
  timer = setInterval(tick, TICK_MS);
  timer?.unref?.();
  return true;
}

function osc(w, t) {
  const o = ctx.createOscillator();
  if (waves[w]) o.setPeriodicWave(waves[w]);
  else o.type = w === 'tri' ? 'triangle' : w === 'saw' ? 'sawtooth' : w === 'sq' ? 'square' : 'sine';
  return o;
}
function vibrato(target, t, rate, cents, delay = 0.12) {
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = rate; lg.gain.value = 0; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(cents, t + delay + 0.1);
  lfo.connect(lg); lg.connect(target.detune);
  return lfo;
}

// ---------- music ----------
function compile(id) {
  if (compiled[id]) return compiled[id];
  const s = SONGS[id], bars = expand(s), total = bars[0].length * s.steps;
  const steps = Array.from({ length: total }, () => []);
  s.voices.forEach((v, vi) => bars[vi].forEach((bar, bi) => {
    const base = bi * s.steps;
    if (v.role === 'drums') {
      for (const [lane, pat] of Object.entries(bar)) for (let i = 0; i < pat.length; i++) if (pat[i] !== '.') steps[base + i].push({ drum: lane, acc: pat[i] === 'X', v });
    } else for (const e of parseBar(bar, v.u ?? 2)) if (e.notes.length) steps[base + e.s].push({ notes: e.notes, len: e.len, v });
  }));
  return (compiled[id] = { s, steps, total });
}

function playNote(song, ev, t, stepDur) {
  const v = ev.v, I = INST[v.inst] || INST.p25;
  const [a, d, s, r] = I.env;
  const dur = ev.len * stepDur * (I.legato ? 1 : 0.9);
  const vol = v.vol / Math.sqrt(ev.notes.length);
  const end = t + Math.max(dur, a), stop = end + r * 2 + 0.03;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.setTargetAtTime(vol * s, t + a, d / 3);
  g.gain.setTargetAtTime(0, end, r / 3);
  let out = g;
  if (I.cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = I.cut; g.connect(f); out = f; }
  out.connect(song.gain);
  if (v.delay) out.connect(song.send);
  const vib = I.vib || (v.vib ? [5.5, 9 * v.vib] : null);
  for (const m of ev.notes) for (const [w, mul, det, lv] of I.o) {
    const o = osc(w, t), og = ctx.createGain();
    o.frequency.value = mhz(m) * mul; o.detune.value = det; og.gain.value = lv;
    o.connect(og); og.connect(g);
    o.start(t); o.stop(stop);
    if (vib && dur > 0.2) { const l = vibrato(o, t, vib[0], vib[1]); l.start(t); l.stop(stop); }
  }
}

function playDrum(song, ev, t) {
  const vol = ev.v.vol * (ev.acc ? 1.25 : 1);
  const g = ctx.createGain(); g.connect(song.gain);
  const env = (node, peak, dec) => { node.gain.setValueAtTime(0, t); node.gain.linearRampToValueAtTime(peak, t + 0.002); node.gain.exponentialRampToValueAtTime(0.0005, t + dec); };
  const tone = (f0, f1, dec, peak, w = 'sine') => {
    const o = osc(w, t), og = ctx.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dec);
    env(og, peak * vol, dec); o.connect(og); og.connect(g); o.start(t); o.stop(t + dec + 0.02);
  };
  const noise = (type, f, dec, peak, q = 0.8) => {
    const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = noiseBuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    env(ng, peak * vol, dec); n.connect(fl); fl.connect(ng); ng.connect(g); n.start(t, Math.random() * Math.max(0, 0.95 - dec)); n.stop(t + dec + 0.02);
  };
  switch (ev.drum) {
    case 'k': tone(150, 42, 0.22, 1); break;
    case 's': noise('bandpass', 1800, 0.15, 0.7); tone(200, 140, 0.08, 0.35, 'tri'); break;
    case 'h': noise('highpass', 7500, 0.035, 0.3); break;
    case 'o': noise('highpass', 6500, 0.2, 0.25); break;
    case 't': tone(230, 90, 0.22, 0.7); break;
    case 'c': noise('highpass', 4500, 1.0, 0.32); break;
  }
}

function tick() {
  if (!ctx || !cur || cur.done || paused) return;
  const now = ctx.currentTime;
  if (cur.next < now - 0.05) cur.next = now + 0.02; // resync after a throttled timer (background tab)
  while (cur.next < now + LOOKAHEAD) {
    for (const ev of cur.c.steps[cur.pos]) ev.drum ? playDrum(cur, ev, cur.next) : playNote(cur, ev, cur.next, cur.stepDur);
    cur.next += cur.stepDur;
    if (++cur.pos >= cur.c.total) {
      if (cur.c.s.loop === false) { cur.done = true; return; }
      cur.pos = 0;
    }
  }
}

function fadeOut(song) {
  if (!song) return;
  const t = ctx.currentTime;
  for (const g of [song.gain, song.send]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.07); }
  song.done = true;
  setTimeout(() => { song.gain.disconnect(); song.send.disconnect(); }, 1200)?.unref?.();
}

function startSong(id) {
  const switching = !!cur && !cur.done;
  fadeOut(cur);
  cur = null;
  if (!id) return;
  const c = compile(id), t = ctx.currentTime;
  const gain = ctx.createGain(), send = ctx.createGain();
  gain.connect(musicBus); send.connect(delayIn);
  const stepDur = 60 / c.s.bpm / 4;
  delayNode.delayTime.setValueAtTime(Math.min(stepDur * 3, 1.2), t);
  cur = { id, c, gain, send, stepDur, pos: 0, next: t + (switching ? 0.2 : 0.06), done: false };
  tick();
}

// ---------- sfx ----------
function layer(L, t0, vol, k) {
  const t = t0 + (L.t || 0), d = L.d, a = L.a ?? 0.003, peak = L.v * vol;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  if (L.h) g.gain.setValueAtTime(peak, t + a + (d - a) * L.h);
  g.gain.exponentialRampToValueAtTime(0.0005, t + d);
  let src;
  if (L.w === 'noise') {
    src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    src.start(t, Math.random() * 0.5);
  } else {
    src = osc(L.w, t);
    const [f0, f1] = L.f;
    src.frequency.setValueAtTime(f0 * k, t);
    if (f1 !== f0) L.lin ? src.frequency.linearRampToValueAtTime(f1 * k, t + d) : src.frequency.exponentialRampToValueAtTime(Math.max(1, f1 * k), t + d);
    if (L.vib) { const l = vibrato(src, t, L.vib[0], L.vib[1], 0); l.start(t); l.stop(t + d + 0.05); }
    src.start(t);
  }
  let out = src;
  if (L.fl) {
    const [type, f0, f1, q] = L.fl, f = ctx.createBiquadFilter();
    f.type = type; f.Q.value = q ?? 1;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + d);
    src.connect(f); out = f;
  }
  out.connect(g); g.connect(sfxBus);
  src.stop(t + d + 0.03);
  return t + d;
}

function duck(level, dur) {
  const p = duckBus.gain, t = ctx.currentTime;
  p.cancelScheduledValues(t);
  p.setTargetAtTime(level, t, 0.02);
  p.setTargetAtTime(1, t + Math.min(dur, 0.8) * 0.5 + 0.1, 0.3);
}

export const audio = {
  muted: false,
  musicVol: 0.7,
  sfxVol: 0.8,
  /** Music id requested last (null = silence); it starts on unlock if requested earlier. */
  current: null,
  get unlocked() { return !!ctx; },

  /** Call from every user gesture; creates/resumes the AudioContext. */
  unlock() {
    if (!ctx && !setup()) return;
    if (ctx.state !== 'running') ctx.resume?.()?.catch?.(() => {});
    if (audio.current && !cur) startSong(audio.current);
  },

  sfx(name) {
    const def = SFX[name];
    if (!ctx || !def || audio.muted || audio.sfxVol <= 0) return;
    const now = ctx.currentTime;
    if (now - (lastSfx[name] ?? -1) < THROTTLE) return;
    active = active.filter((e) => e > now);
    if (active.length >= MAX_SFX && !def.pri) return;
    lastSfx[name] = now;
    const k = def.vary ? 1 + (Math.random() * 2 - 1) * def.vary : 1, t0 = now + 0.005;
    let end = t0;
    for (const L of def.l) end = Math.max(end, layer(L, t0, def.v, k));
    active.push(end);
    if (def.duck) duck(def.duck, end - t0);
  },

  /** Switches the music with a short fade; the same id is a no-op, unknown ids are ignored. */
  music(id) {
    if (id === undefined || (id !== null && !SONGS[id]) || id === audio.current) return;
    audio.current = id;
    if (ctx) startSong(id);
  },

  setMuted(b) {
    audio.muted = !!b;
    if (ctx) param(master.gain, audio.muted ? 0 : MASTER, ctx.currentTime);
  },

  setVolumes(m, s) {
    audio.musicVol = clamp01(m); audio.sfxVol = clamp01(s);
    if (!ctx) return;
    if (!paused) param(musicBus.gain, audio.musicVol * MUSIC_LEVEL, ctx.currentTime);
    param(sfxBus.gain, audio.sfxVol * SFX_LEVEL, ctx.currentTime);
  },

  /** Pauses the music (SFX keep working for pause menus). */
  pause(b) {
    b = !!b;
    if (b === paused) return;
    paused = b;
    if (!ctx) return;
    param(musicBus.gain, paused ? 0 : audio.musicVol * MUSIC_LEVEL, ctx.currentTime);
    if (!paused && cur) cur.next = Math.max(cur.next, ctx.currentTime + 0.06);
  },

  /** Stops everything and releases the context (tests / teardown). */
  dispose() {
    if (timer) clearInterval(timer);
    timer = null;
    try { ctx?.close?.(); } catch { /* already closed */ }
    ctx = null; cur = null; paused = false; active = []; audio.current = null;
    for (const k of Object.keys(lastSfx)) delete lastSfx[k];
  },
};
