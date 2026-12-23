// NEON FANG - local ranking, unlocked level and preferences
const SLOT = 'neon-fang-v2';
const base = () => ({ ranking: [], muted: false, unlocked: 1, resume: 0, difficulty: 'normal', name: 'AAA' });
let mem = null;
function data() {
  if (mem) return mem;
  try { mem = { ...base(), ...JSON.parse(localStorage.getItem(SLOT) ?? '{}') }; } catch { mem = base(); }
  if (!Array.isArray(mem.ranking)) mem.ranking = [];
  return mem;
}
const flush = () => { try { localStorage.setItem(SLOT, JSON.stringify(mem)); } catch { /* private mode: keep in memory */ } };

export const Save = {
  get: (k) => data()[k],
  set(k, v) { data()[k] = v; flush(); },
  ranking: () => data().ranking,
  qualifies: (score) => score > 0 && (data().ranking.length < 8 || score > data().ranking[7].score),
  add(entry) { // returns the position reached, or -1
    const d = data(); d.ranking.push(entry); d.ranking.sort((a, b) => b.score - a.score); d.ranking = d.ranking.slice(0, 8); flush(); return d.ranking.indexOf(entry);
  },
};
