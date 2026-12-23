import { MASCOTS } from '../sim/mascots.js';

const KEY = 'out-of-tokens:v1';
const DEFAULTS = { ranking: [], reached: 0, diff: 1, music: 0.7, sfx: 0.8, muted: false, crt: false, shake: true, name: 'DEV', unlocked: [], pets: [null, null] };
const SEED = [['KERNEL', 60000], ['PROMPT', 45000], ['SEMI;', 32000], ['PATCH', 21000], ['LEGACY', 12000]].map(([name, score], i) => ({ name, score, level: 10 - i * 2, hero: i % 4, seed: true }));

const num = (v, lo, hi, d) => (Number.isFinite(v) && v >= lo && v <= hi ? v : d);
/** Stored data is validated field by field: a damaged save falls back to defaults. */
export function parseSave(raw) {
  let o; try { o = JSON.parse(raw); } catch { o = null; }
  if (!o || typeof o !== 'object') o = {};
  const ranking = (Array.isArray(o.ranking) ? o.ranking : []).filter((r) => r && typeof r.name === 'string' && Number.isFinite(r.score)).map((r) => ({ name: r.name.slice(0, 8), score: r.score, level: num(r.level, 1, 10, 1), hero: num(r.hero, 0, 3, 0) }));
  const reached = Math.floor(num(o.reached, 0, 9, 0)), ids = MASCOTS.map((m) => m.id);
  // Saves older than the mascots: whoever got past a boss already earned its captive
  const unlocked = Array.isArray(o.unlocked) ? ids.filter((id) => o.unlocked.includes(id)) : ids.slice(0, reached);
  const pets = [0, 1].map((i) => (Array.isArray(o.pets) && unlocked.includes(o.pets[i]) ? o.pets[i] : null));
  return { ranking, reached, unlocked, pets, diff: Math.floor(num(o.diff, 0, 2, 1)), music: num(o.music, 0, 1, 0.7), sfx: num(o.sfx, 0, 1, 0.8), muted: o.muted === true, crt: o.crt === true, shake: o.shake !== false, name: typeof o.name === 'string' && o.name ? o.name.slice(0, 8) : DEFAULTS.name };
}
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const save = { ...DEFAULTS, ...parseSave(typeof localStorage === 'undefined' ? null : read()) };
/** Private browsing may refuse storage; the game keeps working without it. */
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* not persisted */ } }

/** Frees a mascot. The very first one starts following player one right away. */
export function unlockMascot(id) {
  if (save.unlocked.includes(id)) return false;
  save.unlocked = MASCOTS.map((m) => m.id).filter((m) => m === id || save.unlocked.includes(m));
  if (save.unlocked.length === 1) save.pets[0] = id;
  persist(); return true;
}
export const topTen = (list = save.ranking) => [...list, ...SEED].sort((a, b) => b.score - a.score).slice(0, 10);
export const qualifies = (score) => score > 0 && (topTen().length < 10 || score > topTen()[9].score);
export function addScore(entry) { save.ranking = [...save.ranking, entry].sort((a, b) => b.score - a.score).slice(0, 10); save.name = entry.name; persist(); return topTen().indexOf(entry); }
