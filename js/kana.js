// ハングルの綴りから、発音変化(連音・鼻音化・流音化・激音化・口蓋音化・有声化)を反映したカナの目安を作る
const L = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const T = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
// 母音: ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ → カナ表の列
const COL = ['a', 'e', 'ya', 'ye', 'o', 'e', 'yo', 'ye', 'o', 'wa', 'we', 'we', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'u', 'ui', 'i'];
const COLS = ['a', 'i', 'u', 'e', 'o', 'ya', 'yu', 'yo', 'ye', 'wa', 'wi', 'we', 'wo', 'ui'];
const table = (a, i, u, e, o) => {
  const s = i, w = u; // 拗音はイ段、合拗音はウ段を土台にする
  return Object.fromEntries(COLS.map((c, n) => [c, [a, i, u, e, o, s + 'ャ', s + 'ュ', s + 'ョ', e, w + 'ァ', w + 'ィ', w + 'ェ', w + 'ォ', i][n]]));
};
const row = s => table(...s.split(' '));
const K = row('カ キ ク ケ コ'), G = row('ガ ギ グ ゲ ゴ'), N = row('ナ ニ ヌ ネ ノ'), R = row('ラ リ ル レ ロ'), M = row('マ ミ ム メ モ');
const TT = row('タ ティ トゥ テ ト'), D = row('ダ ディ ドゥ デ ド'), P = row('パ ピ プ ペ ポ'), B = row('バ ビ ブ ベ ボ'), S = row('サ シ ス セ ソ'), H = row('ハ ヒ フ ヘ ホ');
const C = row('チャ チ チュ チェ チョ'), J = row('ジャ ジ ジュ ジェ ジョ');
for (const r of [C, J]) { r.ya = r.a; r.yu = r.u; r.yo = r.o; }
for (const [r, a, i, e, o] of [[TT, 'トゥァ', 'トゥィ', 'トゥェ', 'トゥォ'], [D, 'ドゥァ', 'ドゥィ', 'ドゥェ', 'ドゥォ'], [S, 'スァ', 'スィ', 'スェ', 'スォ']]) Object.assign(r, { wa: a, wi: i, we: e, wo: o });
S.wi = 'シュィ'; C.we = 'チェ'; J.we = 'ジェ'; TT.we = 'トェ'; D.we = 'ドェ';
H.u = 'フ'; H.wa = 'ファ'; H.wi = 'フィ'; H.we = 'フェ'; H.wo = 'フォ';
const V = { a: 'ア', i: 'イ', u: 'ウ', e: 'エ', o: 'オ', ya: 'ヤ', yu: 'ユ', yo: 'ヨ', ye: 'イェ', wa: 'ワ', wi: 'ウィ', we: 'ウェ', wo: 'ウォ', ui: 'ウィ' };
const ROWS = { ㄱ: K, ㄲ: K, ㅋ: K, ㄴ: N, ㄷ: TT, ㄸ: TT, ㅌ: TT, ㄹ: R, ㅁ: M, ㅂ: P, ㅃ: P, ㅍ: P, ㅅ: S, ㅆ: S, ㅇ: V, ㅈ: C, ㅉ: C, ㅊ: C, ㅎ: H };
const VOICED = { ㄱ: G, ㄷ: D, ㅂ: B, ㅈ: J };
const SPLIT = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
const STOP = { ㄱ: 'ㄱ', ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄳ: 'ㄱ', ㄺ: 'ㄱ', ㄷ: 'ㄷ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ', ㅎ: 'ㄷ', ㅂ: 'ㅂ', ㅍ: 'ㅂ', ㅄ: 'ㅂ', ㄿ: 'ㅂ', ㄵ: 'ㄴ', ㄶ: 'ㄴ', ㄻ: 'ㅁ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㅀ: 'ㄹ' };
const ASP = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅂ: 'ㅍ', ㅈ: 'ㅊ' };
const CODA = { ㄱ: 'ク', ㄴ: 'ン', ㄹ: 'ル', ㅁ: 'ム', ㅂ: 'プ', ㅇ: 'ン' };
const NASAL = { ㄱ: 'ㅇ', ㄷ: 'ㄴ', ㅂ: 'ㅁ' };

// 規則では決まらない、合成語の濃音化など
const EXCEPTIONS = {
  성격: 'ソンキョク', 물가: 'ムルカ', 여권: 'ヨクォン', 조건: 'チョコン', 사건: 'サコン', 문법: 'ムンポプ', 문자: 'ムンチャ',
  용돈: 'ヨントン', 눈독을: 'ヌンドグル', 손가락: 'ソンカラク', 발등에: 'パルトゥンエ', 비빔밥: 'ピビムパプ', 김밥: 'キムパプ', 물고기: 'ムルコギ',
  빵집: 'パンチプ', 밀당: 'ミルタン', 장점: 'チャンチョム', 단점: 'タンチョム', 요점: 'ヨチョム', 관점: 'クァンチョム',
  맛없다: 'マドプタ', 재미없다: 'チェミオプタ', 쓸데없다: 'スルテオプタ', 낯익다: 'ナンニクタ',
};

// sino: 漢字語ではㄹの後のㄷㅅㅈが濃音になり濁らない
export function toKana(text, sino = false) {
  return text.split(' ').map(word => {
    if (EXCEPTIONS[word]) return EXCEPTIONS[word];
    const s = [...word].map(ch => { const n = ch.charCodeAt(0) - 0xac00; return { l: L[Math.floor(n / 588)], v: Math.floor(n / 28) % 21, t: T[n % 28], hard: false }; });
    for (let i = 0; i < s.length; i++) {
      const a = s[i], b = s[i + 1];
      if (!b) { a.t = STOP[a.t] ?? a.t; break; }
      const hEnd = 'ㅎㄶㅀ'.includes(a.t) && a.t;
      if (hEnd) {
        a.t = { ㅎ: '', ㄶ: 'ㄴ', ㅀ: 'ㄹ' }[a.t];
        if (ASP[b.l]) { b.l = ASP[b.l]; b.geminate = hEnd === 'ㅎ'; continue; }
        if (b.l === 'ㅅ') b.hard = true;
        if (b.l === 'ㄴ' && hEnd === 'ㅎ') a.t = 'ㄴ';
      }
      if (b.l === 'ㅇ' && a.t && a.t !== 'ㅇ') { // 連音
        const [keep, move] = SPLIT[a.t] ? [...SPLIT[a.t]] : ['', a.t];
        a.t = keep; b.l = move;
        if (b.v === 20) b.l = { ㄷ: 'ㅈ', ㅌ: 'ㅊ' }[b.l] ?? b.l;
        if (keep === 'ㄱ' || keep === 'ㅂ') b.hard = true;
        continue;
      }
      // 語幹末のㄵㄼㄾㄺㄻの後は濁らない
      if ('ㄵㄼㄾㄻ'.includes(a.t) && a.t) b.hard = true;
      const end = STOP[a.t] ?? a.t, stop = 'ㄱㄷㅂ'.includes(end) && end;
      if (b.l === 'ㅎ' && 'ㄺㄼㄵ'.includes(a.t) && a.t) { b.l = { ㄺ: 'ㅋ', ㄼ: 'ㅍ', ㄵ: 'ㅊ' }[a.t]; a.t = a.t === 'ㄵ' ? 'ㄴ' : 'ㄹ'; continue; }
      if (b.l === 'ㅎ' && stop) { b.l = a.t === 'ㅈ' || (a.t === 'ㄷ' && b.v === 20) ? 'ㅊ' : ASP[end]; a.t = ''; continue; }
      if (b.l === 'ㅎ' && 'ㄴㄹㅁ'.includes(end) && end) { a.t = ''; b.l = end; continue; }
      if (stop && (b.l === 'ㄴ' || b.l === 'ㅁ')) { a.t = NASAL[end]; continue; }
      if (stop && b.l === 'ㄹ') { a.t = NASAL[end]; b.l = 'ㄴ'; continue; }
      if ((end === 'ㅁ' || end === 'ㅇ') && b.l === 'ㄹ') { a.t = end; b.l = 'ㄴ'; continue; }
      if ((end === 'ㄴ' && b.l === 'ㄹ') || (end === 'ㄹ' && b.l === 'ㄴ')) { a.t = 'ㄹ'; b.l = 'ㄹ'; continue; }
      if (stop) b.hard = true;
      if (sino && end === 'ㄹ' && 'ㄷㅅㅈ'.includes(b.l)) b.hard = true;
      if (b === s.at(-1) && word.endsWith('다') && (end === 'ㅁ' || word === '신다' || word === '안다')) b.hard = true;
      a.t = end;
    }
    return s.map((x, i) => {
      const voiced = i > 0 && !x.hard && VOICED[x.l];
      let v = COL[x.v];
      if (x.v === 19 && (i > 0 || x.l !== 'ㅇ')) v = 'i';
      if (x.v === 7 && x.l !== 'ㅇ') v = 'e';
      const k = (voiced || ROWS[x.l])[v];
      const next = s[i + 1];
      const same = next && 'ㄱㅂ'.includes(x.t) && ROWS[next.l] === ROWS[x.t]; // 먹기 → モッキ
      const coda = x.t === 'ㄷ' || (x.t && same) ? 'ッ' : CODA[x.t] ?? '';
      const tense = next && (next.geminate || ('ㄲㄸㅃㅆㅉ'.includes(next.l) && (x.t === '' || x.t === 'ㄹ'))) ? 'ッ' : '';
      return k + coda + tense;
    }).join('');
  }).join(' ');
}
