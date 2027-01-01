import { WORDS, BY_ID, LEVELS } from './words.js';
import { RATINGS, schedule, stage, dueWords, newWords, streak, xpLevel, shuffle, makeQuestion, dayNumber, dayToDate } from './srs.js';
import { load, save, sanitize } from './store.js';
import * as sp from './speech.js';

let state = load(BY_ID);
const app = document.getElementById('app'), nav = document.getElementById('nav');
const $ = (s, r = app) => r.querySelector(s), $$ = (s, r = app) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  home: svg('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'), quiz: svg('<path d="M4 5h16v12H11l-4 3v-3H4z"/><path d="M9 11l2 2 4-4"/>'),
  words: svg('<path d="M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12"/>'), listen: svg('<path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>'),
  stats: svg('<path d="M5 20v-7M12 20V5M19 20v-10"/>'), sound: svg('<path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>'),
  star: svg('<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7l5.6-.7z"/>'), mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>'),
};
const TABS = [['home', 'ホーム'], ['quiz', 'クイズ'], ['words', '単語帳'], ['listen', '聞き流し'], ['stats', '記録']];
const STAGES = ['未学習', '芽', '花', '実'];
const today = () => dayNumber();

let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600);
}
const persist = () => { if (!save(state)) toast('保存できませんでした。ブラウザの保存領域を確認してください'); };
function record(kind, xp) {
  const l = state.log[today()] ??= { fresh: 0, reviews: 0, quiz: 0 };
  l[kind]++; state.xp += xp; persist();
}
const say = (text, lang) => sp.speak(text, { lang, rate: state.settings.rate });
const exHtml = w => esc(w.ex).replace('[', '<mark>').replace(']', '</mark>');
const soundBtn = (text, label) => `<button class="icon" data-say="${esc(text)}" aria-label="${label}">${I.sound}</button>`;
const starBtn = w => `<button class="icon" data-star="${w.id}" aria-pressed="${state.stars.includes(w.id)}" aria-label="${w.ko}をお気に入りにする">${I.star}</button>`;
const voiceWarn = () => sp.hasKorean() ? '' : '<p class="warn">この端末では韓国語の音声が見つかりません。音が出ないときは、端末の読み上げ設定で韓国語の音声を追加してください。</p>';
const originTag = w => !w.origin ? '' : `<span class="tag ${w.hanja ? 'hanja' : ''}">${w.hanja ? '漢字語 ' : ''}${w.origin}</span>`;
const wordsIn = lv => WORDS.filter(w => lv.includes(w.level));

function detail(w) {
  return `<p class="mean">${w.ja}</p>
  <p>${originTag(w)} <span class="tag">${w.pos}</span></p>
  ${w.note ? `<div class="note"><h3>使い方とニュアンス</h3><p>${w.note}</p></div>` : ''}
  <div class="note"><h3>例文</h3><div class="row"><p class="ex grow" lang="ko">${exHtml(w)}</p>${soundBtn(w.exPlain, '例文を再生')}</div><p class="sub">${w.exJa}</p></div>`;
}

/* ---------- 初回設定 ---------- */
function planText(n, levels) {
  const left = wordsIn(levels).filter(w => !state.cards[w.id]).length;
  const days = Math.max(1, Math.ceil(left / n));
  const end = dayToDate(today() + days - 1);
  return left ? `残り${left}語を${days}日で一周。${end.getFullYear()}年${end.getMonth() + 1}月${end.getDate()}日に全語と出会えます。` : '選んだレベルの単語はすべて学習済みです。';
}
const levelChips = sel => `<div class="chips">${Object.entries(LEVELS).map(([k, l]) => `<button class="chip" data-lv="${k}" aria-pressed="${sel.includes(+k)}"><span lang="ko">${l.name}</span> ${l.ja}</button>`).join('')}</div>`;
function toggleLevel(sel, l) {
  const next = sel.includes(l) ? sel.filter(x => x !== l) : [...sel, l].sort();
  return next.length ? next : sel;
}
function onboarding() {
  nav.innerHTML = '';
  let n = state.settings.perDay, levels = [...state.settings.levels];
  const draw = () => {
    app.innerHTML = `<div class="stack"><p class="word" lang="ko">말씨</p>
      <h1>訳だけでは見えない、韓国語のニュアンスを。</h1>
      <p>말씨(マルシ)は「話しぶり」という意味。漢字の由来、似た語との使い分け、生きた例文で覚える単語帳です。</p>
      <div class="card stack"><label for="n"><b>1日に覚える新しい単語 <span class="num">${n}</span>語</b></label>
      <input id="n" type="range" min="1" max="50" value="${n}">
      <b>学ぶレベル</b>${levelChips(levels)}<p class="sub" id="plan">${planText(n, levels)}</p></div>
      <button class="btn" id="go">この計画で始める</button></div>`;
    $('#n').oninput = e => { n = +e.target.value; $('label .num').textContent = n; $('#plan').textContent = planText(n, levels); };
    $$('[data-lv]').forEach(b => b.onclick = () => { levels = toggleLevel(levels, +b.dataset.lv); draw(); $(`[data-lv="${b.dataset.lv}"]`).focus(); });
    $('#go').onclick = () => { Object.assign(state.settings, { perDay: n, levels, onboarded: true }); persist(); location.hash = '#home'; render(); };
  };
  draw();
}

/* ---------- ホーム ---------- */
function queues(extra = 0) {
  const t = today(), s = state.settings;
  return { due: dueWords(WORDS, state.cards, t), fresh: newWords(WORDS, state.cards, s.levels, extra || s.perDay - (state.log[t]?.fresh ?? 0)) };
}
function home() {
  const { due, fresh } = queues(), total = due.length + fresh.length, lv = xpLevel(state.xp);
  const more = newWords(WORDS, state.cards, state.settings.levels, 5).length;
  const learned = Object.keys(state.cards).length;
  app.innerHTML = `<div class="stack">
    <section class="today">${total
      ? `<p class="sub">今日の学習</p><p><span class="big num">${total}</span> 語</p><p class="sub num">復習 ${due.length} ・ 新しい単語 ${fresh.length}</p><a class="btn" href="#study">学習を始める</a>`
      : `<h1>今日の分は終わりました</h1><p class="sub">${more ? '余力があれば、新しい単語を先取りできます。' : '選んだレベルの単語はすべて学習済みです。復習の日を待ちましょう。'}</p>${more ? `<a class="btn" href="#study/more">あと${more}語学ぶ</a>` : ''}`}</section>
    <div class="card trio num"><div><b>${streak(state.log, today())}日</b><span class="sub">連続</span></div><div><b>Lv.${lv.level}</b><span class="sub">次まで ${lv.to - state.xp} XP</span></div><div><b>${learned}</b><span class="sub">学習した語</span></div></div>
    <h2>レベル別の進み具合</h2><div class="card" style="padding-block:4px">${Object.entries(LEVELS).map(([k, l]) => {
      const ws = wordsIn([+k]), c = [0, 0, 0, 0]; ws.forEach(w => c[stage(state.cards[w.id])]++);
      return `<a class="lv" href="#words/${k}"><strong lang="ko">${l.name}</strong><span>${l.ja}<br><span class="sub">${l.desc}</span></span><span class="sub num">${ws.length - c[0]}/${ws.length}</span><span class="bar"><i style="width:${c[3] / ws.length * 100}%"></i><i class="s2" style="width:${c[2] / ws.length * 100}%"></i><i class="s1" style="width:${c[1] / ws.length * 100}%"></i></span></a>`;
    }).join('')}</div></div>`;
}

/* ---------- 学習 ---------- */
function study(arg) {
  const { due, fresh } = queues(arg === 'more' ? 5 : 0);
  const queue = [...due, ...fresh];
  const total = queue.length, missed = new Set(), done = new Set();
  let open = false;
  const finish = () => {
    keyHandler = null;
    app.innerHTML = `<div class="card face stack"><p class="word" lang="ko">수고했어요!</p><p>${total ? `お疲れさまでした。${total}語を学習しました。` : '今日学習する単語はありません。'}</p>${missed.size ? `<p class="sub">忘れていた単語: <span lang="ko">${[...missed].join('、')}</span></p>` : ''}<a href="#home">ホームに戻る</a></div>`;
  };
  const rate = r => {
    if (!open) return;
    const w = queue.shift(), before = state.cards[w.id];
    state.cards[w.id] = schedule(before, r, today());
    if (r === 'again') { missed.add(w.ko); queue.splice(Math.min(3, queue.length), 0, w); } else done.add(w.id);
    record(before ? 'reviews' : 'fresh', r === 'again' ? 2 : 10);
    open = false; draw();
  };
  const reveal = () => { open = true; draw(); if (state.settings.autoplay) say(queue[0].exPlain); };
  const draw = () => {
    const w = queue[0];
    if (!w) return finish();
    const card = state.cards[w.id];
    const when = r => r === 'again' ? 'すぐ' : `${schedule(card, r, today()).interval}日後`;
    app.innerHTML = `<div class="row between"><a href="#home">中断する</a><span class="sub num">${done.size} / ${total}</span></div>
      <div class="bar" style="margin:10px 0 14px"><i style="width:${done.size / total * 100}%"></i></div>
      <section class="card face stack"><div><span class="tag">${card ? '復習' : '新しい単語'}</span></div>
      <div><p class="word" lang="ko">${w.ko}</p>${state.settings.kana ? `<p class="sub">${w.kana}</p>` : ''}</div>
      <div class="row" style="justify-content:center">${soundBtn(w.ko, '単語を再生')}${starBtn(w)}</div>
      ${open ? detail(w) : ''}</section>
      ${open ? `<div class="rates">${RATINGS.map((r, i) => `<button class="r-${r}" data-r="${r}">${['忘れた', '難しい', '普通', '簡単'][i]}<small>${when(r)}</small></button>`).join('')}</div>`
        : '<button class="btn" id="open" style="margin-top:14px">意味を見る</button>'}`;
    if (open) $$('[data-r]').forEach(b => b.onclick = () => rate(b.dataset.r));
    else { $('#open').onclick = reveal; if (state.settings.autoplay) say(w.ko); }
    window.scrollTo(0, 0);
  };
  keyHandler = e => {
    if (!open && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); reveal(); }
    else if (open && RATINGS[e.key - 1]) rate(RATINGS[e.key - 1]);
  };
  draw();
}

/* ---------- クイズ ---------- */
const QTYPES = { meaning: ['意味を選ぶ', '韓国語を見て意味を答える'], korean: ['韓国語を選ぶ', '意味を見て韓国語を答える'], cloze: ['穴うめ', '例文に合う形を選ぶ'], listen: ['聞き取り', '音だけを聞いて意味を答える'] };
function quiz() {
  let learnedOnly = Object.keys(state.cards).length >= 10;
  const menu = () => {
    keyHandler = null;
    app.innerHTML = `<div class="stack"><h1>クイズ</h1><p class="sub">10問ずつ。結果は復習の予定には影響しません。</p>
      <div class="chips"><button class="chip" data-p="1" aria-pressed="${learnedOnly}">学習した単語</button><button class="chip" data-p="" aria-pressed="${!learnedOnly}">すべての単語</button></div>
      <div class="opts">${Object.entries(QTYPES).map(([k, [a, b]]) => `<button class="opt" data-q="${k}"><b>${a}</b><br><span class="sub">${b}</span></button>`).join('')}</div>${voiceWarn()}</div>`;
    $$('[data-p]').forEach(b => b.onclick = () => { learnedOnly = !!b.dataset.p; menu(); });
    $$('[data-q]').forEach(b => b.onclick = () => {
      const pool = learnedOnly ? WORDS.filter(w => state.cards[w.id]) : WORDS;
      if (!pool.length) return toast('まだ学習した単語がありません。「すべての単語」で試せます');
      run(b.dataset.q, shuffle(pool).slice(0, 10));
    });
  };
  const run = (type, words) => {
    let i = 0, right = 0; const wrong = [];
    const ask = () => {
      if (i === words.length) return result();
      const w = words[i], q = makeQuestion(w, WORDS, type), ko = type === 'korean' || type === 'cloze';
      let answered = false;
      const prompt = { meaning: `<p class="word" lang="ko">${w.ko}</p>`, korean: `<p class="mean">${w.ja}</p><p class="sub">${w.pos}</p>`,
        cloze: `<p class="ex" lang="ko">${esc(w.ex).replace(/\[.+?\]/, '<mark>(   )</mark>')}</p><p class="sub">${w.exJa}</p>`,
        listen: `<div class="row" style="justify-content:center">${soundBtn(w.ko, 'もう一度聞く')}<span class="sub">もう一度聞く</span></div>` }[type];
      app.innerHTML = `<div class="stack"><div class="row between"><button class="link" id="quit">やめる</button><span class="sub num">${i + 1} / ${words.length}</span></div>
        <div class="card stack" style="text-align:center;padding:30px 18px">${prompt}</div>
        <div class="opts">${q.options.map(o => `<button class="opt" data-o="${o.id}" ${ko ? 'lang="ko"' : ''}>${esc(o.label)}</button>`).join('')}</div><div id="after" class="stack" aria-live="polite"></div></div>`;
      if (type === 'listen') say(w.ko);
      const choose = id => {
        if (answered) return; answered = true;
        const ok = id === w.id; ok ? right++ : wrong.push(w);
        record('quiz', ok ? 5 : 1);
        $$('[data-o]').forEach(b => { b.disabled = true; if (b.dataset.o === w.id) b.classList.add('ok'); else if (b.dataset.o === id) b.classList.add('ng'); });
        $('#after').innerHTML = `<p><b>${ok ? '正解' : '不正解'}</b> <span lang="ko">${w.ko}</span>: ${w.ja}</p>${w.note ? `<p class="sub">${w.note}</p>` : ''}<button class="btn" id="next">${i + 1 === words.length ? '結果を見る' : '次へ'}</button>`;
        $('#next').onclick = () => { i++; ask(); }; $('#next').focus();
        if (type !== 'listen' && state.settings.autoplay) say(type === 'cloze' ? w.exPlain : w.ko);
      };
      $$('[data-o]').forEach(b => b.onclick = () => choose(b.dataset.o));
      $('#quit').onclick = menu;
      keyHandler = e => { const o = q.options[e.key - 1]; if (o) choose(o.id); };
      window.scrollTo(0, 0);
    };
    const result = () => {
      keyHandler = null;
      app.innerHTML = `<div class="stack"><div class="card stack" style="text-align:center"><p class="sub">結果</p><p class="word num">${right} / ${words.length}</p></div>
        ${wrong.length ? `<h2>間違えた単語</h2><ul class="card list">${wrong.map(row).join('')}</ul>` : '<p>全問正解です!</p>'}
        ${wrong.length ? '<button class="btn" id="re">間違えた単語だけもう一度</button>' : ''}<button class="btn alt" id="back">クイズ一覧へ</button></div>`;
      if (wrong.length) $('#re').onclick = () => run(type, shuffle(wrong));
      $('#back').onclick = menu;
    };
    ask();
  };
  menu();
}

/* ---------- 単語帳 ---------- */
const row = w => { const s = stage(state.cards[w.id]); return `<li><span class="pip s${s}" role="img" aria-label="${STAGES[s]}"></span><a href="#word/${encodeURIComponent(w.id)}"><b lang="ko">${w.ko}</b><br><span class="sub">${w.ja}</span></a>${soundBtn(w.ko, `${w.ko}を再生`)}${starBtn(w)}</li>`; };
const filters = { q: '', f: 'all' };
function words(arg) {
  if (LEVELS[arg]) { filters.f = arg; filters.q = ''; }
  app.innerHTML = `<div class="stack"><h1>単語帳</h1><input class="search" type="search" id="q" aria-label="検索" placeholder="韓国語・意味・漢字・例文で検索" value="${esc(filters.q)}">
    <div class="chips">${[['all', 'すべて'], ...Object.entries(LEVELS).map(([k, l]) => [k, l.name]), ['star', 'お気に入り'], ['hanja', '漢字語']].map(([k, l]) => `<button class="chip" data-f="${k}">${l}</button>`).join('')}</div>
    <p class="sub num" id="count" role="status"></p><ul class="card list" id="list"></ul><button class="btn alt" id="more">さらに表示</button></div>`;
  const PAGE = 60; let shown = PAGE;
  const draw = () => {
    const q = filters.q.normalize('NFC').trim().toLowerCase(), f = filters.f;
    const hit = WORDS.filter(w => (f === 'all' || (f === 'star' ? state.stars.includes(w.id) : f === 'hanja' ? w.hanja : w.level === +f))
      && (!q || [w.ko, w.kana, w.ja, w.origin, w.note, w.exPlain, w.exJa].some(x => x.toLowerCase().includes(q))));
    $('#count').textContent = `${hit.length}語`;
    $('#list').hidden = !hit.length; $('#list').innerHTML = hit.slice(0, shown).map(row).join('');
    $('#more').hidden = hit.length <= shown;
    if (!hit.length) $('#count').textContent = f === 'star' && !q ? '星を付けた単語がここに並びます。' : '見つかりませんでした。別の言葉か、ほかの絞り込みで試してください。';
    $$('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  };
  $('#q').oninput = e => { filters.q = e.target.value; shown = PAGE; draw(); };
  $$('[data-f]').forEach(b => b.onclick = () => { filters.f = b.dataset.f; shown = PAGE; draw(); });
  $('#more').onclick = () => { const n = shown; shown += PAGE; draw(); $$('#list a')[n]?.focus({ preventScroll: true }); };
  draw();
}
function word(id) {
  const w = BY_ID.get(id), c = w && state.cards[w.id];
  if (!w) { app.innerHTML = '<p>その単語は見つかりません。<a href="#words">単語帳へ</a></p>'; return; }
  // 解説に単語として登場する語どうしを結ぶ(「일」が「일요일」に反応しないよう語の境界を見る)
  const mentions = (note, ko) => new RegExp(`(^|[^가-힣])${ko}($|[^가-힣])`).test(note);
  const near = WORDS.filter(x => x.id !== w.id && (mentions(w.note, x.ko) || mentions(x.note, w.ko))).slice(0, 8);
  app.innerHTML = `<div class="stack"><a href="#words">単語帳へ戻る</a>
    <section class="card stack" style="text-align:center"><div><p class="word" lang="ko">${w.ko}</p><p class="sub">${w.kana}</p></div>
    <div class="row" style="justify-content:center">${soundBtn(w.ko, '単語を再生')}${sp.canRecognize ? `<button class="icon" id="mic" aria-label="発音を練習">${I.mic}</button>` : ''}${starBtn(w)}</div><p id="heard" class="sub" role="status"></p>${detail(w)}</section>
    <p class="sub">${c ? `定着度: ${STAGES[stage(c)]}。次の復習: ${c.due <= today() ? '今日' : `${c.due - today()}日後`}。` : 'まだ学習していません。'}</p>
    ${near.length ? `<h2>比べて覚える</h2><ul class="card list">${near.map(row).join('')}</ul>` : ''}</div>`;
  if (sp.canRecognize) $('#mic').onclick = async e => {
    const btn = e.currentTarget, out = $('#heard');
    sp.stop(); btn.disabled = true; out.textContent = '聞いています。発音してください。';
    try {
      const heard = await sp.recognize();
      out.textContent = heard.some(h => sp.normalize(h) === sp.normalize(w.ko)) ? '正しく聞き取れました!' : `「${heard[0]}」と聞こえました。音声を聞いてもう一度どうぞ。`;
    } catch (err) {
      out.textContent = err.message === 'not-allowed' ? 'マイクの使用を許可すると発音を練習できます。' : err.message === 'no-speech' ? '声が聞き取れませんでした。もう一度どうぞ。' : 'このブラウザでは音声認識を利用できませんでした。';
    }
    btn.disabled = false;
  };
}

/* ---------- 聞き流し ---------- */
function listen() {
  const opt = { f: 'all', mode: 'both', ja: true, shuffle: false };
  let run = 0, list = [], i = 0, playing = false;
  const pool = () => opt.f === 'all' ? WORDS : opt.f === 'star' ? WORDS.filter(w => state.stars.includes(w.id)) : opt.f === 'learned' ? WORDS.filter(w => state.cards[w.id]) : wordsIn([+opt.f]);
  const reset = () => { stopPlay(); list = opt.shuffle ? shuffle(pool()) : pool(); i = 0; draw(); };
  const stopPlay = () => { run++; playing = false; sp.stop(); };
  const play = async () => {
    const me = ++run; playing = true; draw();
    while (me === run && i < list.length) {
      const w = list[i], parts = [];
      if (opt.mode !== 'ex') { parts.push([w.ko, 'ko']); if (opt.ja) parts.push([w.ja, 'ja']); }
      if (opt.mode !== 'word') { parts.push([w.exPlain, 'ko']); if (opt.ja) parts.push([w.exJa, 'ja']); }
      for (const [t, l] of parts) { await say(t, l); await new Promise(r => setTimeout(r, 450)); if (me !== run) return; }
      if (i === list.length - 1) { playing = false; i = 0; draw(); return; }
      i++; draw();
    }
  };
  const move = d => { const was = playing; stopPlay(); i = (i + d + list.length) % list.length; was ? play() : draw(); };
  const draw = () => {
    const w = list[i], focus = document.activeElement?.id;
    app.innerHTML = `<div class="stack"><h1>聞き流し</h1>${voiceWarn()}
      ${w ? `<section class="card face stack" style="min-height:260px"><p class="sub num">${i + 1} / ${list.length}</p><p class="word" lang="ko">${w.ko}</p><p class="mean">${w.ja}</p><p class="ex" lang="ko">${exHtml(w)}</p><p class="sub">${w.exJa}</p></section>
      <div class="row"><button class="btn alt" id="prev">前へ</button><button class="btn" id="play">${playing ? '停止' : '再生'}</button><button class="btn alt" id="next">次へ</button></div>` : '<p class="card">この範囲には単語がまだありません。別の範囲を選んでください。</p>'}
      <div class="card"><label class="field">範囲<select id="f">${[['all', 'すべて'], ['learned', '学習した単語'], ['star', 'お気に入り'], ...Object.entries(LEVELS).map(([k, l]) => [k, `${l.name} ${l.ja}`])].map(([k, l]) => `<option value="${k}" ${opt.f === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field">読み上げ<select id="mode">${[['both', '単語と例文'], ['word', '単語だけ'], ['ex', '例文だけ']].map(([k, l]) => `<option value="${k}" ${opt.mode === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field">日本語訳も読む<input type="checkbox" id="ja" ${opt.ja ? 'checked' : ''}></label><label class="field">シャッフル<input type="checkbox" id="sh" ${opt.shuffle ? 'checked' : ''}></label></div></div>`;
    if (w) { $('#play').onclick = () => { if (playing) { stopPlay(); draw(); } else play(); }; $('#prev').onclick = () => move(-1); $('#next').onclick = () => move(1); }
    $('#f').onchange = e => { opt.f = e.target.value; reset(); };
    $('#mode').onchange = e => { opt.mode = e.target.value; };
    $('#ja').onchange = e => { opt.ja = e.target.checked; };
    $('#sh').onchange = e => { opt.shuffle = e.target.checked; reset(); };
    if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  };
  cleanup = stopPlay;
  reset();
}

/* ---------- 記録と設定 ---------- */
function stats() {
  const t = today(), s = state.settings, c = [0, 0, 0, 0];
  WORDS.forEach(w => c[stage(state.cards[w.id])]++);
  const days = [...Array(14)].map((_, k) => { const d = t - 13 + k, l = state.log[d]; return { d, n: l ? l.fresh + l.reviews + l.quiz : 0 }; });
  const max = Math.max(1, ...days.map(d => d.n));
  app.innerHTML = `<div class="stack"><h1>記録</h1>
    <div class="card trio num"><div><b>${streak(state.log, t)}日</b><span class="sub">連続</span></div><div><b>${state.xp}</b><span class="sub">XP</span></div><div><b>${Object.keys(state.log).length}日</b><span class="sub">学習日数</span></div></div>
    <h2>この2週間の回答数</h2><div class="card"><div class="days num">${days.map(d => `<div>${d.n || ''}<i style="height:${d.n / max * 70}%"></i>${dayToDate(d.d).getDate()}</div>`).join('')}</div></div>
    <h2>単語の定着度</h2><div class="card">${[1, 2, 3, 0].map(k => `<div class="field"><span class="row" style="gap:0"><span class="pip s${k}"></span>${STAGES[k]} <span class="sub" style="margin-left:8px">${['', '次の復習まで3日以内', '4〜20日', '21日以上'][k]}</span></span><b class="num">${c[k]}</b></div>`).join('')}</div>
    <h2>設定</h2><div class="card"><label class="field">1日の新しい単語<select id="per">${[...new Set([1, 3, 5, 10, 15, 20, 30, 40, 50, s.perDay])].sort((a, b) => a - b).map(n => `<option ${n === s.perDay ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="field"><div class="stack">学ぶレベル${levelChips(s.levels)}<p class="sub">${planText(s.perDay, s.levels)}</p></div></div>
      <label class="field">カナの読みを表示<input type="checkbox" data-s="kana" ${s.kana ? 'checked' : ''}></label><label class="field">音声を自動再生<input type="checkbox" data-s="autoplay" ${s.autoplay ? 'checked' : ''}></label>
      <label class="field">音声の速さ<select id="rate">${[[0.6, 'ゆっくり'], [0.9, '標準'], [1.1, '速い']].map(([v, l]) => `<option value="${v}" ${v === s.rate ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <h2>データ</h2><div class="card stack"><p class="sub">学習記録はこのブラウザの中だけに保存されます。機種変更の前に書き出してください。</p><div class="row"><button class="btn alt" id="exp">書き出す</button><button class="btn alt" id="imp">読み込む</button></div><input type="file" id="file" accept="application/json,.json" hidden><button class="link" id="reset">学習記録をすべて消す</button></div></div>`;
  const upd = o => { Object.assign(s, o); persist(); };
  $('#per').onchange = e => { upd({ perDay: +e.target.value }); stats(); };
  $('#rate').onchange = e => { upd({ rate: +e.target.value }); say('안녕하세요'); };
  $$('[data-s]').forEach(b => b.onchange = () => upd({ [b.dataset.s]: b.checked }));
  $$('[data-lv]').forEach(b => b.onclick = () => { upd({ levels: toggleLevel(s.levels, +b.dataset.lv) }); stats(); });
  $('#exp').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    a.download = 'malssi-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#imp').onclick = () => $('#file').click();
  $('#file').onchange = async e => {
    try {
      const raw = JSON.parse(await e.target.files[0].text());
      if (!raw?.settings || !raw.cards) throw 0;
      if (!confirm('今の学習記録を、読み込んだ内容で置き換えますか?')) return;
      state = sanitize(raw, BY_ID); persist(); render(); toast('読み込みました');
    } catch { toast('このファイルは読み込めません。말씨から書き出したファイルを選んでください'); }
  };
  $('#reset').onclick = () => { if (confirm('学習記録と設定をすべて消します。元に戻せません。')) { state = sanitize(null, BY_ID); persist(); render(); } };
}

/* ---------- 画面切り替え ---------- */
let keyHandler = null, cleanup = null;
const ROUTES = { home, study, quiz, words, word, listen, stats };
function render() {
  cleanup?.(); cleanup = null; keyHandler = null; sp.stop();
  if (!state.settings.onboarded) return onboarding();
  const [name, arg = ''] = location.hash.slice(1).split('/');
  const route = Object.hasOwn(ROUTES, name) ? name : 'home';
  const tab = { study: 'home', word: 'words' }[route] ?? route;
  nav.innerHTML = TABS.map(([k, l]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${I[k]}${l}</a>`).join('');
  let a = arg; try { a = decodeURIComponent(arg); } catch { /* 不正なURLはそのまま扱う */ }
  ROUTES[route](a); window.scrollTo(0, 0);
}
app.addEventListener('click', e => {
  const s = e.target.closest('[data-say]'), f = e.target.closest('[data-star]');
  if (s) say(s.dataset.say);
  if (f) {
    const id = f.dataset.star, on = !state.stars.includes(id);
    state.stars = on ? [...state.stars, id] : state.stars.filter(x => x !== id);
    f.setAttribute('aria-pressed', on); persist();
  }
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.closest?.('a,input,select') || (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter'))) return;
  keyHandler?.(e);
});
addEventListener('hashchange', () => { render(); app.focus({ preventScroll: true }); });
// 別タブでの学習内容を上書きしないように同期する
addEventListener('storage', () => { state = load(BY_ID); if (!/^#(study|quiz)/.test(location.hash)) render(); });
// 日付が変わったあとに戻ってきたら、今日の分を計算し直す
let lastDay = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== lastDay) { lastDay = today(); if (/^#?(home)?$/.test(location.hash)) render(); } });
sp.onVoices(() => { if (sp.hasKorean()) $('.warn')?.remove(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
