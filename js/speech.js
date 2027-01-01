const synth = globalThis.speechSynthesis;
const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
synth?.getVoices(); // 一部ブラウザは最初の呼び出しで読み込みが始まる

const voiceFor = lang => synth?.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang));
export const hasKorean = () => !!voiceFor('ko');
export const onVoices = fn => synth?.addEventListener?.('voiceschanged', fn);
export const stop = () => synth?.cancel();

export function speak(text, { lang = 'ko', rate = 0.9 } = {}) {
  if (!synth) return Promise.resolve(false);
  synth.cancel();
  return new Promise(resolve => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'ko' ? 'ko-KR' : 'ja-JP';
    u.voice = voiceFor(lang) ?? null;
    u.rate = rate;
    // 音声がない環境ではendが来ないことがあるため上限を設ける
    const t = setTimeout(() => resolve(false), 3000 + text.length * 400);
    const done = ok => () => { clearTimeout(t); resolve(ok); };
    u.onend = done(true); u.onerror = done(false);
    synth.speak(u);
  });
}

export const canRecognize = !!Recognition;
export function recognize() {
  return new Promise((resolve, reject) => {
    const r = new Recognition();
    r.lang = 'ko-KR'; r.maxAlternatives = 5;
    r.onresult = e => resolve([...e.results[0]].map(a => a.transcript));
    r.onerror = e => reject(new Error(e.error));
    r.onend = () => reject(new Error('no-speech')); // 結果取得後なら無視される
    r.start();
  });
}
export const normalize = s => s.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');
