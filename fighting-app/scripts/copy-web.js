// ゲーム本体（../fighting/）をアプリ用の www/ にコピーする。ゲームの修正は fighting/ 側だけでよい
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', '..', 'fighting');
const dir = path.join(__dirname, '..', 'www');
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
// アプリに入れるもの（DESIGN.md などの資料は入れない）
const files = ['index.html', 'three.min.js', 'dela-gothic.woff2', 'OFL-DelaGothicOne.txt', 'peerjs.min.js', 'LICENSE-peerjs.txt', 'favicon-32.png', 'icon-192.png', 'apple-touch-icon.png'];
for (const f of files) fs.copyFileSync(path.join(src, f), path.join(dir, f));
console.log('copied', files.length, 'files', src, '->', dir);
