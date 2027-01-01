// 全ファイルを malssi.html の1ファイルにまとめる(ダブルクリックで開ける版)
import { readFileSync, writeFileSync } from 'node:fs';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

const inline = src => src
  .replace(/^import \* as (\w+) from '\.\/(\w+)\.js';$/gm, 'const $1 = $$$2;')
  .replace(/^import (\{.+?\}) from '\.\/(\w+)\.js';$/gm, 'const $1 = $$$2;');
const bundle = ['kana', ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => `data${n}`), 'words', 'srs', 'store', 'speech'].map(name => {
  const src = read(`js/${name}.js`);
  const names = [...src.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
  return `const $${name} = (() => {\n${inline(src).replace(/^export /gm, '')}\nreturn { ${names.join(', ')} };\n})();`;
}).join('\n');
const app = inline(read('js/app.js'))
  .replace(/^if \('serviceWorker' in navigator\).*$/m, '');
const js = `${bundle}\n${app}`;
if (/^(import|export) /m.test(js) || js.includes('</script')) throw new Error('まとめられない記述があります');

const icon = `data:image/svg+xml,${encodeURIComponent(read('icons/icon.svg'))}`;
const html = read('index.html')
  .replace(/^<link rel="(manifest|apple-touch-icon)".*\n/gm, '')
  .replace('icons/icon.svg', () => icon)
  .replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${read('css/style.css')}</style>`)
  .replace('<script type="module" src="js/app.js"></script>', () => `<script type="module">\n${js}</script>`);
writeFileSync(new URL('malssi.html', import.meta.url), html);
