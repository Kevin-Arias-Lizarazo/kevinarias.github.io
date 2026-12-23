import test from 'node:test';
import assert from 'node:assert/strict';

const MUSIC = 'title story select travel jungle city cave base desert snow factory lab ship bank boss final victory gameover'.split(' ');
const SFX_NAMES = ('shot spread laser flame rocket homing mini jump jump2 land dash slash shield power weapon empty select life heal coin gem hurt die respawn ' +
  'block hit clank boom bigboom cannon throw drop dive bat foeshot zap jet slam crumble beep glass splash wind warning checkpoint bossroar charge ' +
  'move confirm back type launch pickup fail tally').split(' ');

test('importing audio in Node touches no DOM/AudioContext and every call is a safe no-op', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  const { audio } = await import('../src/core/audio.js');
  for (const k of ['unlock', 'sfx', 'music', 'setMuted', 'setVolumes', 'pause']) assert.equal(typeof audio[k], 'function', k);
  assert.doesNotThrow(() => { audio.sfx('shot'); audio.sfx('nope-unknown'); audio.music('jungle'); audio.music(null); audio.pause(true); audio.pause(false); audio.unlock(); });
  audio.setMuted(true); assert.equal(audio.muted, true);
  audio.setMuted(false); assert.equal(audio.muted, false);
  audio.setVolumes(2, -1); assert.equal(audio.musicVol, 1); assert.equal(audio.sfxVol, 0);
  audio.setVolumes(0.6, 0.8); assert.equal(audio.musicVol, 0.6); assert.equal(audio.sfxVol, 0.8);
});

test('every music id exists with 4+ voices, an A/B form and coherent bar lengths', async () => {
  const { SONGS, MUSIC_IDS, parseBar, expand } = await import('../src/core/songs.js');
  assert.deepEqual([...MUSIC_IDS].sort(), [...MUSIC].sort());
  assert.deepEqual(Object.keys(SONGS).sort(), [...MUSIC].sort());
  for (const id of MUSIC) {
    const s = SONGS[id];
    assert.ok(s.bpm >= 60 && s.bpm <= 200, `${id} bpm`);
    assert.ok(s.voices.length >= 4, `${id} voices`);
    const roles = new Set(s.voices.map((v) => v.role));
    for (const r of ['lead', 'harmony', 'bass', 'drums']) assert.ok(roles.has(r), `${id} lacks ${r}`);
    const sections = [...new Set(s.form)];
    if (s.loop !== false) {
      assert.ok(s.form.includes('A') && s.form.includes('B'), `${id} form ${s.form}`);
    }
    const bars = expand(s);
    const total = bars[0].length;
    if (s.loop !== false) assert.ok(total >= 8 && total <= 16, `${id} has ${total} bars`);
    else assert.ok(total >= 2 && total <= 8, `${id} jingle has ${total} bars`);
    s.voices.forEach((v, vi) => {
      for (const sec of sections) assert.ok(Array.isArray(v[sec]), `${id} voice ${vi} lacks section ${sec}`);
      for (const sec of sections) assert.equal(v[sec].length, s.voices[0][sec].length, `${id} voice ${vi} section ${sec} length`);
      assert.equal(bars[vi].length, total);
      bars[vi].forEach((bar, bi) => {
        if (v.role === 'drums') {
          for (const [lane, pat] of Object.entries(bar)) assert.equal(pat.length, s.steps, `${id} drums bar ${bi} lane ${lane}`);
          return;
        }
        const ev = parseBar(bar, v.u ?? 2);
        const len = ev.reduce((a, e) => a + e.len, 0);
        assert.equal(len, s.steps, `${id} voice ${v.role} bar ${bi} "${bar}" = ${len} steps`);
        for (const e of ev) for (const m of e.notes) assert.ok(Number.isInteger(m) && m >= 24 && m <= 100, `${id} note ${m} in "${bar}"`);
      });
    });
    const leadNotes = bars[s.voices.findIndex((v) => v.role === 'lead')].flatMap((b) => parseBar(b, 2).filter((e) => e.notes.length));
    assert.ok(leadNotes.length >= 8, `${id} lead has a melody`);
  }
  assert.equal(SONGS.gameover.loop, false);
  assert.equal(SONGS.factory.steps, 14, 'factory in 7/8');
});

test('parseBar reads notes, rests, chords and lengths', async () => {
  const { parseBar } = await import('../src/core/songs.js');
  assert.deepEqual(parseBar('C4:3 . Eb4+G4 A#3:1', 2), [
    { s: 0, len: 3, notes: [60] }, { s: 3, len: 2, notes: [] }, { s: 5, len: 2, notes: [63, 67] }, { s: 7, len: 1, notes: [58] },
  ]);
});

test('every sfx name exists; frequent ones are short and soft', async () => {
  const { SFX } = await import('../src/core/sfx.js');
  for (const n of SFX_NAMES) {
    assert.ok(SFX[n], `missing sfx ${n}`);
    assert.ok(SFX[n].l.length >= 1, n);
    for (const l of SFX[n].l) assert.ok(l.d > 0 && l.d < 3 && l.v > 0 && l.v <= 1, `${n} layer`);
  }
  const end = (n) => Math.max(...SFX[n].l.map((l) => (l.t || 0) + l.d));
  for (const n of ['shot', 'coin', 'hit', 'foeshot', 'flame', 'type']) {
    assert.ok(end(n) <= 0.16, `${n} too long: ${end(n)}`);
    assert.ok(SFX[n].v <= 0.6, `${n} too loud`);
  }
  const sig = (n) => JSON.stringify(SFX[n].l);
  assert.equal(new Set(SFX_NAMES.map(sig)).size, SFX_NAMES.length, 'every sfx sounds distinct');
});

function fakeCtx() {
  const made = { osc: 0, src: 0 };
  const param = (v = 0) => ({ value: v, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = (extra = {}) => ({ connect() {}, disconnect() {}, ...extra });
  class Ctx {
    constructor() { this.currentTime = 0; this.state = 'suspended'; this.sampleRate = 44100; this.destination = node(); Ctx.last = this; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createGain() { return node({ gain: param(1) }); }
    createOscillator() { made.osc++; return node({ frequency: param(440), detune: param(0), type: 'sine', setPeriodicWave() {}, start() {}, stop() {} }); }
    createBiquadFilter() { return node({ type: 'lowpass', frequency: param(1000), Q: param(1) }); }
    createDelay() { return node({ delayTime: param(0) }); }
    createDynamicsCompressor() { return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); }
    createBuffer(c, len) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() { made.src++; return node({ buffer: null, loop: false, playbackRate: param(1), start() {}, stop() {} }); }
    createPeriodicWave() { return {}; }
  }
  return { Ctx, made };
}

test('music requested before unlock starts on unlock; same id is a no-op; sfx throttled', async () => {
  const { audio } = await import('../src/core/audio.js');
  const { Ctx, made } = fakeCtx();
  globalThis.AudioContext = Ctx;
  try {
    audio.music('title');
    assert.equal(made.osc, 0);
    audio.unlock();
    assert.equal(audio.current, 'title');
    assert.ok(made.osc > 0, 'title notes scheduled on unlock');
    audio.music('title');
    assert.equal(audio.current, 'title');
    const before = made.osc + made.src;
    audio.sfx('shot');
    const one = made.osc + made.src;
    assert.ok(one > before, 'shot plays');
    audio.sfx('shot');
    assert.equal(made.osc + made.src, one, 'same sfx within 35 ms is throttled');
    Ctx.last.currentTime += 0.05;
    audio.sfx('shot');
    assert.ok(made.osc + made.src > one, 'plays again after 35 ms');
    const n = made.osc + made.src;
    audio.sfx('not-a-sound');
    assert.equal(made.osc + made.src, n);
    audio.music('boss');
    assert.equal(audio.current, 'boss');
    audio.music(null);
    assert.equal(audio.current, null);
  } finally {
    audio.dispose();
    delete globalThis.AudioContext;
  }
});
