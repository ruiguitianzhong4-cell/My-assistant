// ゲーム本体（../dead-rush/）をアプリ用の www/ にコピーする。ゲームの修正は dead-rush/ 側だけでよい
// 入れるのは、index.html と、そこから読むファイルだけ（資料・動画の道具・アイコンの元は入れない）
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', '..', 'dead-rush'), dir = path.join(__dirname, '..', 'www');
const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
if (/src="https?:|<link[^>]+href="https?:/.test(html)) throw new Error('ネットから読み込む部品がある。アプリに同梱すること');
const files = ['index.html', 'OFL-DotGothic16.txt', 'dotgothic.woff2', ...[...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1])];
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
for (const f of files) fs.copyFileSync(path.join(src, f), path.join(dir, f));
console.log('copied', files.length, 'files', src, '->', dir);
