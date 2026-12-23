// Original chiptune score for OUT OF TOKENS. Every melody here was written for this game.
// Notation: a bar is a string of tokens "NOTE[:len]" where NOTE is C4, F#3, Bb5, a chord "C4+E4+G4" or a rest ".".
// len is in steps (16ths; 16 per 4/4 bar), default = voice.u. Drum bars are lane strings: k kick, s snare,
// h closed hat, o open hat, t tom, c crash ('x' hit, 'X' accent, '.' nothing).
// A song = { bpm, steps per bar, form (section letters), loop, voices:[{ role, inst, vol, u, delay, A:[bars], B:[bars] ... }] }.

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function midi(n) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
  if (!m) throw new Error(`bad note "${n}"`);
  return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

/** Parses a bar into [{ s: start step, len, notes: [midi] }]. */
export function parseBar(bar, u = 2) {
  const out = [];
  let s = 0;
  for (const tok of bar.trim().split(/\s+/)) {
    const [body, l] = tok.split(':');
    const len = l ? +l : u;
    out.push({ s, len, notes: body === '.' ? [] : body.split('+').map(midi) });
    s += len;
  }
  return out;
}

/** Bars per voice following the song form. */
export const expand = (song) => song.voices.map((v) => [...song.form].flatMap((sec) => v[sec]));

// Writing helpers: transpose a bar written on C, repeat bars, build chords.
const tr = (bar, k) => bar.replace(/[A-G][#b]?-?\d/g, (n) => noteName(midi(n) + k));
const on = (bar, ...roots) => roots.map((k) => tr(bar, k));
const rep = (x, n) => Array(n).fill(x);
const chord = (root, iv) => iv.map((i) => noteName(midi(root) + i)).join('+');
const maj = (r) => chord(r, [0, 4, 7]);
const min = (r) => chord(r, [0, 3, 7]);
const dr = (k, s, h, x = {}) => ({ k, s, h, ...x });
const crash = (d) => ({ ...d, c: 'x' + '.'.repeat(d.k.length - 1) });

// Reusable arpeggio shapes, written on C.
const ARP_MAJ = 'C4 E4 G4 C5 G4 E4 C4 E4';
const ARP_MIN = 'C4 Eb4 G4 C5 G4 Eb4 C4 Eb4';

export const MUSIC_IDS = ['title', 'story', 'select', 'travel', 'jungle', 'city', 'cave', 'base', 'desert', 'snow', 'factory', 'lab', 'ship', 'bank', 'boss', 'final', 'victory', 'gameover'];
export const SONGS = {};

// TITLE - D dorian anthem; its opening motif returns in the final level.
{
  const beat = dr('x.......x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.');
  const fill = dr('x.......x.x.....', '....x.......xxxx', 'x.x.x.x.x.x.....');
  const BASS = 'C2:4 C3 C2 . C2 G2 C3';
  SONGS.title = {
    bpm: 116, steps: 16, form: 'AB',
    voices: [
      { role: 'lead', inst: 'p25', vol: 0.3, delay: true, vib: 1,
        A: ['D5:3 A4:1 D5 F5 E5:4 D5 C5', 'D5 F5 A5:4 G5 F5 E5:4', 'F5:3 E5:1 D5 C5 D5:4 A4:4', 'B4 C5 D5 E5 F5:4 E5:4'],
        B: ['G5:4 F5 E5 F5:4 A5:4', 'G5 F5 E5 D5 C5:4 A4:4', 'B4:4 C5 D5 F5:4 E5 D5', 'E5:4 C#5:4 D5:8'] },
      { role: 'harmony', inst: 'p12', vol: 0.12,
        A: [tr(ARP_MIN, 2), tr(ARP_MAJ, 5), tr(ARP_MIN, -3), tr(ARP_MAJ, -5)],
        B: [ARP_MAJ, tr(ARP_MAJ, 5), tr(ARP_MAJ, -5), tr(ARP_MAJ, -3)] },
      { role: 'bass', inst: 'tri', vol: 0.34,
        A: on(BASS, 2, 5, 9, 7), B: [...on(BASS, 0, 5, 7), 'A2:4 A3 A2 E2 D2 D3 D2'] },
      { role: 'drums', vol: 0.5, A: [crash(beat), beat, beat, beat], B: [beat, beat, beat, fill] },
    ],
  };
}

// STORY - slow A minor music box under the narration.
{
  const soft = dr('x.........x.....', '........x.......', '..x...x...x...x.');
  const BASS = 'C2:6 C2:2 G2:8';
  SONGS.story = {
    bpm: 84, steps: 16, form: 'AB',
    voices: [
      { role: 'lead', inst: 'bell', vol: 0.3, delay: true,
        A: ['E5:6 D5 C5:4 B4:4', 'C5:4 A4:4 . G4 A4:4', 'F5:6 E5 D5:4 C5:4', 'B4:4 G4:4 E4:8'],
        B: ['A4 C5 E5:4 D5:4 C5:4', 'B4 D5 G5:4 F5:4 E5:4', 'F5:4 E5 D5 C5:4 B4:4', 'C5:4 B4:4 A4:8'] },
      { role: 'harmony', inst: 'pad', vol: 0.1, u: 16,
        A: [min('A3'), maj('F3'), min('D3'), min('E3')], B: [min('A3'), maj('G3'), min('D3'), min('A3')] },
      { role: 'bass', inst: 'sine', vol: 0.34, A: on(BASS, -3, 5, 2, 4), B: on(BASS, -3, -5, 2, -3) },
      { role: 'drums', vol: 0.28, A: rep(soft, 4), B: rep(soft, 4) },
    ],
  };
}

// SELECT - bouncy G mixolydian with offbeat stabs.
{
  const skank = (c) => `. ${c} . ${c} . ${c} . ${c}`;
  const BASS = 'C2:3 C2:1 G2 C2 C3 G2 C2 G1';
  const beat = dr('x.....x.x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.', { o: '..............x.' });
  SONGS.select = {
    bpm: 128, steps: 16, form: 'AB',
    voices: [
      { role: 'lead', inst: 'p25', vol: 0.28, delay: true,
        A: ['G4 B4 D5 . F5 E5 D5 B4', 'C5:4 D5 E5 D5:4 . G4', 'G4 B4 D5 . F5 E5 D5 G5', 'F5:4 E5 D5 C5:4 D5:4'],
        B: ['E5:3 D5:1 C5:4 E5:3 D5:1 C5:4', 'F5:3 E5:1 D5:4 C5 B4 A4 B4', 'C5:3 D5:1 E5:4 F5:3 G5:1 A5:4', 'G5:6 F5 D5:8'] },
      { role: 'harmony', inst: 'pluck', vol: 0.12,
        A: [skank(maj('G3')), skank(maj('C4')), skank(maj('G3')), skank(maj('F3'))],
        B: [skank(maj('C4')), skank(min('D4')), skank(maj('F3')), skank(maj('G3'))] },
      { role: 'bass', inst: 'tri', vol: 0.34, A: on(BASS, 7, 0, 7, 5), B: on(BASS, 0, 2, 5, 7) },
      { role: 'drums', vol: 0.45, A: [crash(beat), beat, beat, beat], B: [beat, beat, beat, dr('x.....x.x.......', '....x.....x.xxxx', 'x.x.x.x.x.x.....')] },
    ],
  };
}

// TRAVEL - heroic space cruise in E with a flat-seven lift.
{
  const BASS = 'C2 C2 C3 C2 C2 C2 C3 G2';
  const beat = dr('x.....x...x.....', '....x.......x...', 'x.xxx.xxx.xxx.xx');
  SONGS.travel = {
    bpm: 124, steps: 16, form: 'AB',
    voices: [
      { role: 'lead', inst: 'p25', vol: 0.28, delay: true, vib: 1,
        A: ['B4:4 E5:4 F#5 G#5 A5 G#5', 'F#5:6 E5 B4:8', 'C#5:4 E5:4 A5:4 G#5 F#5', 'G#5:6 F#5 E5:8'],
        B: ['D5:4 F#5:4 A5:6 F#5', 'E5:4 G#5:4 B5:8', 'C#6:4 B5 A5 G#5:4 F#5:4', 'E5:4 F#5:4 G#5:4 B5:4'] },
      { role: 'harmony', inst: 'p12', vol: 0.11,
        A: on('C4 G4 C5 E5 G5 E5 C5 G4', 4, -1, -3, 4), B: on('C4 G4 C5 E5 G5 E5 C5 G4', 2, 4, -3, -1) },
      { role: 'bass', inst: 'saw', vol: 0.2, A: on(BASS, 4, -1, -3, 4), B: on(BASS, 2, 4, -3, -1) },
      { role: 'drums', vol: 0.45, A: [crash(beat), beat, beat, beat], B: [beat, beat, beat, dr('x.....x...x.....', '....x.....xxx.xx', 'x.xxx.xxx.......')] },
    ],
  };
}

// JUNGLE - driving tribal E dorian pentatonic, 3-3-2 bass and toms.
{
  const BASS = 'C2:3 C2:3 C3:2 C2:3 C2:3 G2:2';
  const PM = 'C4 G4 . C4 Eb4 . G4 .', PJ = 'C4 G4 . C4 E4 . G4 .';
  const beat = dr('x..x..x.x..x..x.', '....x.......x...', 'x.x.x.x.x.x.x.x.', { t: '......x.......xx' });
  const toms = dr('x...............', '................', 'x.x.x.x.x.x.x.x.', { t: 'x..x..x.x..x.xxx' });
  SONGS.jungle = {
    bpm: 140, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'p50', vol: 0.26, delay: true, vib: 1,
        A: ['E5 . G5 A5 B5:4 A5 G5', 'A5 G5 E5 D5 E5:8', 'E5 . G5 A5 B5:4 D6 B5', 'A5:4 G5 A5 E5:8'],
        B: ['B5:3 A5:1 G5 A5 B5:4 D6:4', 'E6:4 D6 B5 A5:4 G5:4', 'G5:3 A5:1 B5 G5 A5:4 E5:4', 'D5 E5 G5 A5 B5:4 C#6 B5'],
        C: ['C6:4 B5 A5 G5:4 E5:4', 'D6:4 C6 B5 A5:4 F#5:4', 'G5 A5 B5 G5 E5:4 B4:4', 'D#5:4 F#5:4 B5:8'] },
      { role: 'harmony', inst: 'pluck', vol: 0.13,
        A: [tr(PM, 4), tr(PJ, 2), tr(PM, 4), tr(PJ, -3)], B: [tr(PJ, -5), tr(PM, 4), tr(PM, -3), tr(PJ, -3)],
        C: [PJ, tr(PJ, 2), tr(PM, 4), tr(PJ, -1)] },
      { role: 'bass', inst: 'tri', vol: 0.36, A: on(BASS, 4, 2, 4, 9), B: on(BASS, 7, 4, 9, 9), C: on(BASS, 0, 2, 4, 11) },
      { role: 'drums', vol: 0.55, A: [crash(beat), beat, beat, beat], B: [beat, beat, beat, toms], C: [toms, toms, beat, crash(toms)] },
    ],
  };
}

// CITY - rainy F minor synthwave, saw lead through the delay.
{
  const BASS = 'C2 C3 C2 C3 C2 C3 C2 C3';
  const beat = dr('x.......x.......', '....X.......X...', '..x...x...x...x.', { o: '..............x.' });
  const half = dr('x...............', '........X.......', '..x...x...x...x.');
  SONGS.city = {
    bpm: 100, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'saw', vol: 0.22, delay: true, vib: 1,
        A: ['C5:6 Ab4:2 F4:4 G4:2 Ab4:2', 'F4:4 Ab4:2 Db5:6 C5:2 Bb4:2', 'C5:6 Eb5:2 Ab5:4 G5:2 F5:2', 'G5:8 Eb5:4 Bb4:4'],
        B: ['Db5:4 F5:4 Bb5:6 Ab5:2', 'Ab5:4 F5:4 Db5:4 Eb5:2 F5:2', 'Ab5:6 G5:2 F5:4 C5:4', 'E5:8 G5:4 Bb5:4'],
        C: ['F5:2 Ab5:2 C6:8 Bb5:2 Ab5:2', 'G5:2 Bb5:2 Eb6:8 Db6:2 C6:2', 'C6:4 Bb5:2 Ab5:2 G5:4 Eb5:4', 'E5:4 G5:4 C6:4 Bb5:4'] },
      { role: 'harmony', inst: 'pad', vol: 0.1, u: 16,
        A: [min('F3'), maj('Db3'), maj('Ab3'), maj('Eb3')], B: [min('Bb3'), maj('Db4'), min('F3'), chord('C3', [0, 4, 7, 10])],
        C: [maj('Db3'), maj('Eb3'), min('C3'), chord('C3', [0, 4, 7, 10])] },
      { role: 'bass', inst: 'p50', vol: 0.2, A: on(BASS, 5, 1, -4, 3), B: on(BASS, -2, 1, 5, 0), C: on(BASS, 1, 3, 0, 0) },
      { role: 'drums', vol: 0.5, A: [crash(beat), beat, beat, beat], B: [beat, beat, beat, beat], C: [half, half, beat, beat] },
    ],
  };
}
// CAVE - sparse A minor bells echoing into the dark.
{
  const BASS = 'C2:12 G2:4';
  const drip = dr('x...............', '..........x.....', '........x.......', { t: '.....x.......x..' });
  const still = dr('x...............', '................', '..x.......x.....');
  SONGS.cave = {
    bpm: 88, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'bell', vol: 0.3, delay: true,
        A: ['E5:4 . A5:2 . G5:4 .', 'E5:8 .:8', 'C5:4 . F5:2 . E5:4 D5', 'B4:8 G#4:4 .:4'],
        B: ['A5:2 . C6:2 . B5:4 A5:4', 'G5:8 E5:8', 'F5:2 . A5:2 . E5:4 D5:4', 'E5:12 .:4'],
        C: ['D5:4 F5:4 A5:8', 'C5:4 E5:4 A4:8', 'Bb4:4 D5:4 F5:6 E5:2', 'G#4:8 B4:8'] },
      { role: 'harmony', inst: 'pad', vol: 0.09, u: 16,
        A: [min('A3'), min('A3'), maj('F3'), maj('E3')], B: [min('A3'), maj('C4'), min('D3'), maj('E3')],
        C: [min('D3'), min('A3'), maj('Bb3'), maj('E3')] },
      { role: 'bass', inst: 'sine', vol: 0.34, A: on(BASS, -3, -3, 5, 4), B: on(BASS, -3, 0, 2, 4), C: on(BASS, 2, -3, -2, 4) },
      { role: 'drums', vol: 0.32, A: [still, drip, still, drip], B: rep(drip, 4), C: [still, drip, drip, crash(drip)] },
    ],
  };
}

// BASE - Bb military march-funk: snare rolls, brassy pulse, slap-style bass.
{
  const STAB = '.:2 C4+E4+Bb4:1 .:3 C4+E4+Bb4:1 .:5 C4+E4+Bb4:2 .:2';
  const STABm = tr(STAB, 0).replace(/E4/g, 'Eb4');
  const FUNK = 'C2:2 .:1 C2:1 C3:2 C2:1 .:1 Bb1:2 G1:2 Bb1:1 B1:1 C2:2';
  const march = dr('x..x....x.x.....', '....x..x....x..x', 'x.xxx.xxx.xxx.xx');
  const roll = dr('x.......x.......', 'x.x.x.xxx.x.x.xx', 'x...x...x...x...');
  SONGS.base = {
    bpm: 112, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'p50', vol: 0.24, delay: true,
        A: ['Bb4:2 .:1 Bb4:1 D5:2 F5:4 Ab5:2 G5:2 F5:2', 'D5:4 C5:2 Bb4:2 C5:8', 'Eb5:2 .:1 Eb5:1 G5:2 Bb5:4 Db6:2 C6:2 Bb5:2', 'A5:4 F5:2 Eb5:2 C5:4 .:4'],
        B: ['F5:3 F5:3 F5:2 Ab5:4 F5:4', 'G5:2 F5:2 D5:2 Bb4:2 C5:8', 'Eb5:3 Eb5:3 Eb5:2 G5:4 Bb5:4', 'C6:4 A5:4 F5:2 G5:2 A5:2 C6:2'],
        C: ['D5:4 Bb4:4 G4:4 Bb4:4', 'Eb5:4 G5:4 Bb5:8', 'C5:4 Eb5:4 G5:4 F5:2 Eb5:2', 'F5:2 .:2 F5:2 .:2 F5:2 A5:2 C6:4'] },
      { role: 'harmony', inst: 'pluck', vol: 0.12,
        A: on(STAB, -2, -2, 3, 5), B: on(STAB, -2, -2, 3, 5), C: [tr(STABm, -5), tr(STAB, 3), STABm, tr(STAB, 5)] },
      { role: 'bass', inst: 'tri', vol: 0.38, u: 1, A: on(FUNK, -2, -2, 3, 5), B: on(FUNK, -2, -2, 3, 5), C: on(FUNK, -5, 3, 0, 5) },
      { role: 'drums', vol: 0.55, A: [crash(march), march, march, march], B: [march, march, march, roll], C: [roll, march, roll, crash(march)] },
    ],
  };
}

// DESERT - E phrygian dominant over a drone, darbuka-style groove.
{
  const BASS = 'C2:3 C2:1 .:2 C2:2 Db2:2 C2:2 .:2 G1:2';
  const darb = dr('x.....x...x.....', '....x..x.....x..', '..x.x...x.x.xx.x', { t: '...x.........x..' });
  const fill = dr('x.....x...x.....', '....x..x..x.xxxx', '..x.x...x.......');
  SONGS.desert = {
    bpm: 104, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'p12', vol: 0.24, delay: true, vib: 2,
        A: ['E5:2 F5:2 G#5:4 F5:2 E5:2 F5:4', 'E5:2 D5:2 C5:2 B4:2 C5:4 B4:4', 'E5:2 F5:2 G#5:2 A5:2 B5:4 A5:2 G#5:2', 'A5:2 G#5:2 F5:2 G#5:2 E5:8'],
        B: ['C6:4 B5:2 A5:2 B5:4 G#5:4', 'A5:4 G#5:2 F5:2 G#5:8', 'D6:4 C6:2 B5:2 C6:4 A5:4', 'B5:2 A5:2 G#5:2 F5:2 E5:8'],
        C: ['E4:2 G#4:2 B4:2 D5:2 F5:4 E5:4', 'F5:2 E5:2 D5:2 C5:2 D5:4 C5:4', 'B4:2 C5:2 D5:2 E5:2 F5:2 E5:2 D5:2 C5:2', 'B4:4 G#4:4 E4:8'] },
      { role: 'harmony', inst: 'pad', vol: 0.1, u: 16,
        A: ['E3+B3', 'A2+E3', 'E3+B3', 'E3+B3'], B: ['A2+E3', 'F3+C4', 'D3+A3', 'E3+B3'], C: ['E3+B3', 'D3+A3', 'F3+C4', 'E3+B3'] },
      { role: 'bass', inst: 'tri', vol: 0.36, A: on(BASS, 4, -3, 4, 4), B: on(BASS, -3, 5, 2, 4), C: on(BASS, 4, 2, 5, 4) },
      { role: 'drums', vol: 0.5, A: [crash(darb), darb, darb, darb], B: [darb, darb, darb, fill], C: [darb, darb, darb, fill] },
    ],
  };
}

// SNOW - bright D lydian bells and glittering arps.
{
  const ARP = 'C5 E5 G5 C6 G5 E5 C5 E5', ARPm = 'C5 Eb5 G5 C6 G5 Eb5 C5 Eb5';
  const BASS = 'C2:4 G2:4 C3:4 G2:4';
  const beat = dr('x.......x.......', '....x.......x...', 'xxx.xxx.xxx.xxx.');
  SONGS.snow = {
    bpm: 120, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'bell', vol: 0.3, delay: true,
        A: ['F#5:2 A5:2 D6:4 C#6:2 B5:2 A5:4', 'G#5:2 B5:2 E6:4 D6:2 C#6:2 B5:4', 'D6:4 C#6:2 B5:2 F#5:4 B5:4', 'A5:4 E5:2 C#5:2 E5:8'],
        B: ['G5:2 B5:2 D6:4 B5:4 G5:4', 'F#5:4 A5:4 D6:8', 'E5:2 G#5:2 B5:2 E6:2 D6:4 B5:4', 'C#6:4 B5:4 A5:2 G#5:2 A5:4'],
        C: ['B5:6 A5:2 F#5:8', 'G5:6 A5:2 B5:8', 'A5:4 F#5:2 D5:2 A5:4 D6:4', 'E6:4 D6:4 C#6:4 E6:4'] },
      { role: 'harmony', inst: 'p12', vol: 0.09,
        A: [tr(ARP, 2), tr(ARP, 4), tr(ARPm, -1), tr(ARP, -3)], B: [tr(ARP, -5), tr(ARP, 2), tr(ARP, 4), tr(ARP, -3)],
        C: [tr(ARPm, -1), tr(ARP, -5), tr(ARP, 2), tr(ARP, -3)] },
      { role: 'bass', inst: 'tri', vol: 0.32, A: on(BASS, 2, 4, -1, -3), B: on(BASS, -5, 2, 4, -3), C: on(BASS, -1, -5, 2, -3) },
      { role: 'drums', vol: 0.36, A: [crash(beat), beat, beat, beat], B: rep(beat, 4), C: [beat, beat, beat, crash(beat)] },
    ],
  };
}

// FACTORY - C minor in 7/8 (2+2+3), clanking machine groove.
{
  const AM = 'C4 G4 C5 G4 E4 G4 C5', Am = 'C4 G4 C5 G4 Eb4 G4 C5';
  const BASS = 'C2 C2 C3 C2 C2 G2 Bb2';
  const mech = dr('x...x...x..x..', '....x.......x.', 'x.x.x.x.x.x.x.', { t: '..x.....x.....' });
  const fill = dr('x...x...x..x..', '....x.....xxxx', 'x.x.x.x.x.....');
  SONGS.factory = {
    bpm: 130, steps: 14, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'p25', vol: 0.26, delay: true,
        A: ['C5:4 Eb5:4 G5:6', 'F5:2 Eb5:2 D5:4 C5:6', 'Eb5:4 Ab5:4 C6:6', 'B5:4 G5:4 D5:6'],
        B: ['F5:2 G5:2 Ab5:4 C6:6', 'Eb6:4 C6:4 Ab5:6', 'D6:4 Bb5:4 F5:6', 'G5:2 F5:2 D5:4 B4:6'],
        C: ['C6:2 .:2 C6:2 .:2 G5:2 .:4', 'Bb5:2 .:2 Bb5:2 .:2 F5:2 .:4', 'Ab5:2 .:2 Ab5:2 .:2 Eb5:2 F5:2 G5:2', 'B5:4 D6:4 G6:6'] },
      { role: 'harmony', inst: 'p12', vol: 0.1,
        A: [Am, Am, tr(AM, -4), tr(AM, -5)], B: [tr(Am, 5), tr(AM, -4), tr(AM, -2), tr(AM, -5)], C: [Am, tr(AM, -2), tr(AM, -4), tr(AM, -5)] },
      { role: 'bass', inst: 'p50', vol: 0.2, A: on(BASS, 0, 0, -4, -5), B: on(BASS, 5, -4, -2, -5), C: on(BASS, 0, -2, -4, -5) },
      { role: 'drums', vol: 0.55, A: [crash(mech), mech, mech, mech], B: [mech, mech, mech, fill], C: [mech, mech, mech, fill] },
    ],
  };
}

// LAB - creepy 3/4 waltz: lydian music box and a chromatic theremin.
{
  const BOX = 'C4 G4 E5 G4 C5 G4', BOXm = 'C4 G4 Eb5 G4 C5 G4';
  const BASS = 'C2:4 .:2 C2:2 G1:2 B1:2';
  const waltz = dr('x...........', '....x...x...', '..x...x...x.', { t: '..........x.' });
  const lurch = dr('x.....x.....', '....x.......', '..x...x...x.', { o: '..........x.' });
  SONGS.lab = {
    bpm: 96, steps: 12, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'theremin', vol: 0.26, delay: true,
        A: ['E5:4 F#5:4 B5:4', 'Ab5:4 F5:4 Db5:4', 'E5:2 F#5:2 G5:4 B5:4', 'D#5:6 F#5:6'],
        B: ['C6:6 B5:3 F#5:3', 'A5:6 G#5:3 E5:3', 'F5:4 Ab5:4 C6:4', 'B5:6 G5:6'],
        C: ['G5:3 F#5:3 F5:3 E5:3', 'Eb5:3 D5:3 Db5:3 C5:3', 'B4:4 D5:4 F#5:4', 'A#4:6 C#5:6'] },
      { role: 'harmony', inst: 'p12', vol: 0.1,
        A: ['C4 G4 E5 F#5 E5 G4', tr(BOX, 1), tr(BOXm, 4), tr(BOX, -1)], B: [BOX, tr(BOX, 4), tr(BOXm, 5), tr(BOX, 7)],
        C: [BOX, tr(BOX, -4), tr(BOXm, -1), tr(BOX, 6)] },
      { role: 'bass', inst: 'tri', vol: 0.34, A: on(BASS, 0, 1, 4, -1), B: on(BASS, 0, 4, 5, 7), C: on(BASS, 0, -4, -1, 6) },
      { role: 'drums', vol: 0.4, A: [waltz, waltz, waltz, lurch], B: [waltz, lurch, waltz, lurch], C: [lurch, lurch, waltz, crash(waltz)] },
    ],
  };
}
// SHIP - F# minor space station: slow lead over 16th arps.
{
  const SPm = 'C4 Eb4 G4 C5 Eb5 C5 G4 Eb4 C4 Eb4 G4 C5 Eb5 G5 Eb5 C5', SPM = SPm.replace(/Eb/g, 'E');
  const BASS = 'C2:6 C2:2 G1:8';
  const beat = dr('x.........x.....', '........x.......', '..x...x...x...x.', { o: '..............x.' });
  SONGS.ship = {
    bpm: 116, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'p25', vol: 0.26, delay: true, vib: 2,
        A: ['C#5:8 E5:4 F#5:4', 'F#5:8 A5:4 D5:4', 'E5:8 C#5:4 A4:4', 'B4:8 G#4:4 E4:4'],
        B: ['A5:6 G#5:2 F#5:8', 'F#5:4 D5:4 B4:8', 'C#5:4 F#5:4 A5:6 G#5:2', 'G#5:8 E#5:8'],
        C: ['B5:4 A5:4 F#5:8', 'G5:4 F#5:4 D5:8', 'E5:4 F#5:4 A5:8', 'G#5:4 B5:4 C#6:8'] },
      { role: 'harmony', inst: 'p12', vol: 0.08, u: 1,
        A: [tr(SPm, 6), tr(SPM, 2), tr(SPM, -3), tr(SPM, 4)], B: [tr(SPM, 2), tr(SPm, -1), tr(SPm, 6), tr(SPM, 1)],
        C: [tr(SPm, -1), tr(SPM, -5), tr(SPM, -3), tr(SPM, 1)] },
      { role: 'bass', inst: 'sine', vol: 0.36, A: on(BASS, 6, 2, -3, 4), B: on(BASS, 2, -1, 6, 1), C: on(BASS, -1, -5, -3, 1) },
      { role: 'drums', vol: 0.4, A: [crash(beat), beat, beat, beat], B: rep(beat, 4), C: [beat, beat, beat, crash(beat)] },
    ],
  };
}

// BANK - grand, tense C harmonic minor with organ hits and timpani.
{
  const HIT = 'C4+Eb4+G4:6 C4+Eb4+G4:2 .:4 C4+Eb4+G4:4', HITM = HIT.replace(/Eb4/g, 'E4');
  const BASS = 'C2:4 .:2 C2:2 C3:4 C2:4';
  const grand = dr('x.......x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.', { t: '..............xx' });
  const timp = dr('x..x..x.x.......', '............x...', 'x.x.x.x.x.x.x.x.', { t: 'x.....x.x...xxxx' });
  SONGS.bank = {
    bpm: 108, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'saw', vol: 0.22, delay: true, vib: 1,
        A: ['C5:4 Eb5:4 G5:6 F5:2', 'Eb5:4 C5:4 Ab4:8', 'F5:4 Ab5:4 C6:6 Bb5:2', 'B5:4 G5:2 F5:2 D5:8'],
        B: ['G5:2 G5:2 G5:2 Eb5:2 C6:8', 'Ab5:2 Ab5:2 Ab5:2 F5:2 C6:8', 'Db6:4 C6:2 Bb5:2 Ab5:4 F5:4', 'G5:4 F5:2 Eb5:2 D5:4 B4:4'],
        C: ['Bb5:4 G5:4 Eb5:8', 'D5:4 F5:4 Bb5:8', 'C6:4 Ab5:4 Eb5:4 C5:4', 'B4:4 D5:4 F5:4 G5:4'] },
      { role: 'harmony', inst: 'organ', vol: 0.1,
        A: [HIT, tr(HITM, -4), tr(HIT, 5), tr(HITM, -5)], B: [HIT, tr(HIT, 5), tr(HITM, 1), tr(HITM, -5)],
        C: [tr(HITM, 3), tr(HITM, -2), tr(HITM, -4), tr(HITM, -5)] },
      { role: 'bass', inst: 'tri', vol: 0.36, A: on(BASS, 0, -4, 5, -5), B: on(BASS, 0, 5, 1, -5), C: on(BASS, 3, -2, -4, -5) },
      { role: 'drums', vol: 0.5, A: [crash(grand), grand, grand, timp], B: [grand, grand, grand, timp], C: [timp, grand, timp, crash(timp)] },
    ],
  };
}

// BOSS - fast, aggressive E minor with tritone stabs and double kick.
{
  const PW = 'C3+G3:3 C3+G3:3 C3+G3:2 .:2 C3+G3:2 .:2 C3+G3:2';
  const CHUG = 'C2 C2 C2 C2 C3 C2 C2 C2 Bb1 C2 C2 C2 C3 C2 Db2 C2';
  const dbl = dr('x.x.x.x.x.x.x.x.', '....X.......X...', 'x.x.x.x.x.x.x.x.');
  const brk = dr('x...x...x...x...', '....X.......X...', 'x.x.x.x.x.x.x.x.', { t: '............xxxx' });
  SONGS.boss = {
    bpm: 160, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'p25', vol: 0.26, delay: true,
        A: ['E5:2 E5:2 G5:2 E5:2 A#5:4 B5:4', 'C6:2 B5:2 G5:2 E5:2 G5:4 F#5:4', 'D6:2 Bb5:2 F5:2 D5:2 F5:4 Bb5:4', 'B5:4 A5:2 G5:2 F#5:4 D#5:4'],
        B: ['A5:3 G5:3 E5:2 C5:4 E5:4', 'F5:3 E5:3 C5:2 A4:4 C5:4', 'E5:2 G5:2 B5:2 E6:2 D6:4 B5:4', 'D#6:4 B5:4 F#5:4 D#5:4'],
        C: ['G5:4 C6:4 B5:4 G5:4', 'A5:4 D6:4 C6:4 A5:4', 'B5:4 E6:4 D6:4 B5:4', 'D#6:4 F#6:4 B5:8'] },
      { role: 'harmony', inst: 'p12', vol: 0.12, A: on(PW, 4, 0, -2, -1), B: on(PW, -3, 5, 4, -1), C: on(PW, 0, 2, 4, -1) },
      { role: 'bass', inst: 'tri', vol: 0.38, u: 1, A: on(CHUG, 4, 0, -2, -1), B: on(CHUG, -3, 5, 4, -1), C: on(CHUG, 0, 2, 4, -1) },
      { role: 'drums', vol: 0.55, A: [crash(dbl), dbl, dbl, dbl], B: [dbl, dbl, dbl, brk], C: [brk, brk, brk, crash(dbl)] },
    ],
  };
}

// FINAL - the title motif returns, faster and epic, with a choir-like pad.
{
  const OCT = 'C2 C3 C2 C3 C2 C3 C2 C3';
  const drive = dr('x...x...x...x...', '....X.......X...', 'xxxxxxxxxxxxxxxx');
  const fill = dr('x...x...x...x...', '....X.....X.XXXX', 'xxxxxxxxxx......');
  SONGS.final = {
    bpm: 172, steps: 16, form: 'ABAC',
    voices: [
      { role: 'lead', inst: 'p25', vol: 0.26, delay: true, vib: 1,
        A: ['D5:3 A4:1 D5:2 F5:2 E5:4 D5:2 C5:2', 'D5:2 F5:2 Bb5:4 A5:2 G5:2 F5:4', 'E5:2 G5:2 C6:4 Bb5:2 A5:2 G5:4', 'A5:4 E5:2 C#5:2 A4:4 C#5:4'],
        B: ['Bb5:4 A5:2 G5:2 D6:8', 'A5:4 F5:2 D5:2 A5:8', 'G5:4 Bb5:4 Eb6:4 D6:2 C6:2', 'C#6:4 E6:4 A6:8'],
        C: ['F5:2 A5:2 C6:4 A5:4 F5:4', 'E5:2 G5:2 C6:4 G5:4 E5:4', 'D5:2 F5:2 Bb5:4 F5:4 D5:4', 'C#5:2 E5:2 A5:4 C#6:4 E6:4'] },
      { role: 'harmony', inst: 'p12', vol: 0.1,
        A: [tr(ARP_MIN, 2), tr(ARP_MAJ, -2), ARP_MAJ, tr(ARP_MAJ, -3)], B: [tr(ARP_MIN, -5), tr(ARP_MIN, 2), tr(ARP_MAJ, 3), tr(ARP_MAJ, -3)],
        C: [tr(ARP_MAJ, 5), ARP_MAJ, tr(ARP_MAJ, -2), tr(ARP_MAJ, -3)] },
      { role: 'harmony', inst: 'pad', vol: 0.08, u: 16,
        A: [min('D3'), maj('Bb2'), maj('C3'), maj('A2')], B: [min('G2'), min('D3'), maj('Eb3'), maj('A2')], C: [maj('F3'), maj('C3'), maj('Bb2'), maj('A2')] },
      { role: 'bass', inst: 'tri', vol: 0.38, A: on(OCT, 2, -2, 0, -3), B: on(OCT, -5, 2, 3, -3), C: on(OCT, 5, 0, -2, -3) },
      { role: 'drums', vol: 0.55, A: [crash(drive), drive, drive, drive], B: [drive, drive, drive, fill], C: [drive, drive, drive, fill] },
    ],
  };
}

// VICTORY - looping C major fanfare.
{
  const BASS = 'C2:3 C2:1 G2:2 C3:2 C2:3 C2:1 G2:2 E2:2';
  const fan = dr('x.......x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.');
  const roll = dr('x.......x.......', '....x...x.x.xxxx', 'x.x.x.x.........');
  SONGS.victory = {
    bpm: 132, steps: 16, form: 'AB',
    voices: [
      { role: 'lead', inst: 'p50', vol: 0.26, delay: true,
        A: ['G4:2 C5:2 E5:2 G5:6 E5:2 G5:2', 'A5:6 G5:2 F5:4 A5:4', 'G5:3 F5:1 E5:2 D5:2 B4:4 D5:4', 'C5:4 E5:4 G5:4 C6:4'],
        B: ['E5:4 A5:4 C6:6 B5:2', 'A5:4 F5:4 C5:6 D5:2', 'F5:4 D5:4 B4:4 G5:4', 'C6:8 G5:4 C6:4'] },
      { role: 'harmony', inst: 'p12', vol: 0.11,
        A: [ARP_MAJ, tr(ARP_MAJ, 5), tr(ARP_MAJ, -5), ARP_MAJ], B: [tr(ARP_MIN, -3), tr(ARP_MAJ, 5), tr(ARP_MAJ, -5), ARP_MAJ] },
      { role: 'bass', inst: 'tri', vol: 0.34, A: on(BASS, 0, 5, 7, 0), B: on(BASS, -3, 5, 7, 0) },
      { role: 'drums', vol: 0.5, A: [crash(fan), fan, fan, fan], B: [fan, fan, fan, roll] },
    ],
  };
}

// GAME OVER - short sad cadence, plays once.
{
  const thud = dr('x...............', '................', '................');
  SONGS.gameover = {
    bpm: 72, steps: 16, form: 'A', loop: false,
    voices: [
      { role: 'lead', inst: 'bell', vol: 0.32, delay: true, A: ['E5:4 D5:4 C5:4 B4:4', 'C5:4 A4:4 F4:8', 'E4:4 D5:4 C5:4 B4:4', 'A4:16'] },
      { role: 'harmony', inst: 'pad', vol: 0.1, u: 16, A: [min('A3'), maj('F3'), maj('E3'), min('A3')] },
      { role: 'bass', inst: 'sine', vol: 0.34, u: 16, A: ['A1', 'F1', 'E1', 'A1'] },
      { role: 'drums', vol: 0.3, A: rep(thud, 4) },
    ],
  };
}
