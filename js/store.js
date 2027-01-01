const KEY = 'malssi.v1';
const defaults = () => ({ settings: { onboarded: false, perDay: 10, levels: [1, 2, 3, 4], kana: true, autoplay: true, rate: 0.9 }, cards: {}, log: {}, xp: 0, stars: [] });
const num = (v, lo, hi, d) => (Number.isFinite(v) && v >= lo && v <= hi ? v : d);

// 読み込んだデータ(バックアップ含む)は信用せず、型と範囲をそろえる
export function sanitize(raw, known) {
  const out = defaults();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const s = raw.settings ?? {};
  out.settings.onboarded = s.onboarded === true;
  out.settings.perDay = num(s.perDay, 1, 50, 10);
  const lv = Array.isArray(s.levels) ? [1, 2, 3, 4].filter(l => s.levels.includes(l)) : [];
  if (lv.length) out.settings.levels = lv;
  out.settings.kana = s.kana !== false;
  out.settings.autoplay = s.autoplay !== false;
  out.settings.rate = num(s.rate, 0.5, 1.2, 0.9);
  for (const [id, c] of Object.entries(raw.cards ?? {})) {
    if (!known.has(id) || !c || !Number.isFinite(c.due)) continue;
    out.cards[id] = { interval: num(c.interval, 0, 365, 0), ease: num(c.ease, 1.3, 9, 2.5), lapses: num(c.lapses, 0, 1e6, 0), due: c.due };
  }
  for (const [d, l] of Object.entries(raw.log ?? {})) {
    if (!/^\d+$/.test(d) || !l) continue;
    out.log[d] = { fresh: num(l.fresh, 0, 1e6, 0), reviews: num(l.reviews, 0, 1e6, 0), quiz: num(l.quiz, 0, 1e6, 0) };
  }
  out.xp = num(raw.xp, 0, 1e9, 0);
  out.stars = Array.isArray(raw.stars) ? [...new Set(raw.stars.filter(id => known.has(id)))] : [];
  return out;
}
export function load(known) {
  try { return sanitize(JSON.parse(localStorage.getItem(KEY)), known); } catch { return defaults(); }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
