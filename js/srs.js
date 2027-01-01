// 間隔反復(SM-2を簡略化)。日付はすべて「端末の現地日付の通し番号」で扱う。
export const RATINGS = ['again', 'hard', 'good', 'easy'];
const DAY = 864e5;

export const dayNumber = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY;
export const dayToDate = n => { const u = new Date(n * DAY); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };

export function schedule(card, rating, today) {
  const c = card ?? { interval: 0, ease: 2.5, lapses: 0 };
  if (rating === 'again') {
    return { interval: 0, ease: Math.max(1.3, c.ease - 0.2), lapses: c.lapses + (c.interval > 0 ? 1 : 0), due: today };
  }
  const i = c.interval;
  const hard = i ? Math.max(i + 1, Math.round(i * 1.2)) : 1;
  const good = i ? Math.max(hard + 1, Math.round(i * c.ease)) : 2;
  const easy = i ? Math.max(good + 1, Math.round(i * c.ease * 1.3)) : 4;
  const interval = Math.min(365, { hard, good, easy }[rating]);
  const ease = Math.max(1.3, c.ease + { hard: -0.15, good: 0, easy: 0.15 }[rating]);
  return { interval, ease, lapses: c.lapses, due: today + interval };
}

// 0:未学習 1:芽 2:花 3:実(定着)
export const stage = card => !card ? 0 : card.interval < 4 ? 1 : card.interval < 21 ? 2 : 3;

export function dueWords(words, cards, today) {
  return words.filter(w => cards[w.id] && cards[w.id].due <= today).sort((a, b) => cards[a.id].due - cards[b.id].due);
}
export function newWords(words, cards, levels, limit) {
  return words.filter(w => !cards[w.id] && levels.includes(w.level)).slice(0, Math.max(0, limit));
}
export function streak(log, today) {
  let d = log[today] ? today : today - 1, n = 0;
  while (log[d]) { n++; d--; }
  return n;
}
export const xpLevel = xp => {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  return { level, from: 50 * (level - 1) ** 2, to: 50 * level ** 2 };
};
export const shuffle = (list, rnd = Math.random) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
// 意味が重なる語や、解説で比べている類義語は、正解が2つに見えるので選択肢に並べない
const glosses = w => w.ja.replace(/\(.*?\)/g, '').split('、').map(s => s.trim());
export const confusable = (a, b) => a.note.includes(b.ko) || b.note.includes(a.ko) || glosses(a).some(g => glosses(b).includes(g));
// type: 'meaning' | 'korean' | 'listen' | 'cloze'
export function makeQuestion(word, pool, type, rnd = Math.random) {
  const label = w => (type === 'korean' ? w.ko : type === 'cloze' ? w.cloze : w.ja);
  const seen = new Set([label(word)]);
  const others = shuffle(pool.filter(w => w.id !== word.id && !confusable(w, word)), rnd);
  const ranked = [...others.filter(w => w.pos === word.pos), ...others.filter(w => w.pos !== word.pos)];
  const wrong = [];
  for (const w of ranked) {
    if (wrong.length === 3) break;
    if (!seen.has(label(w))) { seen.add(label(w)); wrong.push(w); }
  }
  return { word, type, options: shuffle([word, ...wrong], rnd).map(w => ({ id: w.id, label: label(w) })) };
}
