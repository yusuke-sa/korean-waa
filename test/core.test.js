import test from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, BY_ID } from '../js/words.js';
import { confusable, schedule, streak, makeQuestion, newWords, dueWords, dayNumber, dayToDate, xpLevel } from '../js/srs.js';
import { toKana } from '../js/kana.js';
import { sanitize } from '../js/store.js';

test('単語データがそろっている', () => {
  assert.equal(WORDS.length, 2000);
  assert.equal(BY_ID.size, WORDS.length);
  for (const w of WORDS) {
    assert.ok([5, 6, 8].includes(w.fields), w.ko);
    for (const k of ['ko', 'kana', 'pos', 'ja', 'cloze', 'exJa']) assert.ok(w[k], `${w.ko}.${k}`);
    assert.match(w.ko, /^[가-힣 ]+$/);
    assert.match(w.kana, /^[ァ-ヶー ]+$/, w.ko);
    assert.match(w.exPlain, /^[가-힣0-9 .,?!]+$/, w.ko);
    assert.equal(w.ex.split('[').length, 2, w.ko);
  }
});
test('間隔は 難しい < 普通 < 簡単', () => {
  for (const c of [undefined, { interval: 1, ease: 1.3, lapses: 0 }, { interval: 10, ease: 2.5, lapses: 0 }]) {
    const [h, g, e] = ['hard', 'good', 'easy'].map(r => schedule(c, r, 100).interval);
    assert.ok(h < g && g < e);
  }
  const a = schedule({ interval: 10, ease: 1.3, lapses: 0 }, 'again', 100);
  assert.deepEqual(a, { interval: 0, ease: 1.3, lapses: 1, due: 100 });
});
test('キュー・連続日数・日付・レベル', () => {
  const cards = { 약속: { due: 9 }, 준비: { due: 11 }, 시간: { due: 5 } };
  assert.deepEqual(dueWords(WORDS, cards, 10).map(w => w.id), ['시간', '약속']);
  assert.ok(newWords(WORDS, cards, [2], 5).every(w => w.level === 2));
  assert.equal(newWords(WORDS, cards, [1], -3).length, 0);
  assert.equal(streak({ 8: {}, 9: {} }, 10), 2);
  assert.equal(streak({ 8: {} }, 10), 0);
  const d = new Date(2027, 2, 14, 23, 59);
  assert.equal(dayToDate(dayNumber(d)).getDate(), 14);
  assert.equal(xpLevel(49).level, 1); assert.equal(xpLevel(50).level, 2);
});
test('クイズは選択肢4つで重複がなく正解を含む', () => {
  for (const type of ['meaning', 'korean', 'listen', 'cloze']) for (const w of WORDS) {
    const q = makeQuestion(w, WORDS, type);
    assert.equal(new Set(q.options.map(o => o.label)).size, 4);
    assert.ok(q.options.some(o => o.id === w.id));
    assert.ok(q.options.every(o => o.id === w.id || !confusable(w, BY_ID.get(o.id))));
  }
});
test('壊れたバックアップを無害化する', () => {
  const s = sanitize({ settings: { perDay: '<b>', levels: [9] }, cards: { 약속: { due: 1, ease: 'x' }, evil: { due: 1 } }, log: { '<i>': {} }, xp: '<b>', stars: ['evil', '약속'] }, BY_ID);
  assert.equal(s.settings.perDay, 10); assert.deepEqual(s.settings.levels, [1, 2, 3, 4]);
  assert.deepEqual(Object.keys(s.cards), ['약속']); assert.equal(s.cards.약속.ease, 2.5);
  assert.deepEqual(s.log, {}); assert.equal(s.xp, 0); assert.deepEqual(s.stars, ['약속']);
  assert.equal(sanitize(null, BY_ID).settings.onboarded, false);
});
test('読みの自動生成', () => {
  for (const [ko, kana, sino] of [['좋다', 'チョッタ'], ['협력', 'ヒョムニョク', true], ['발전', 'パルチョン', true], ['같이', 'カチ'], ['닫히다', 'タチダ'],
    ['밝히다', 'パルキダ'], ['많이', 'マニ'], ['신뢰', 'シルルェ', true], ['은행', 'ウネン', true], ['먹기', 'モッキ'], ['답답하다', 'タプタパダ'], ['남다', 'ナムタ']]) {
    assert.equal(toKana(ko, sino), kana);
  }
});
