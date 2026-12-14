// ゲーム本体（../mikiri/index.html）をアプリ用の www/ にコピーする。ゲームの修正は mikiri/ 側だけでよい
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', '..', 'mikiri', 'index.html');
const dir = path.join(__dirname, '..', 'www');
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(src, path.join(dir, 'index.html'));
console.log('copied', src, '->', dir);
