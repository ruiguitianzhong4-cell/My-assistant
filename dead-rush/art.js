'use strict';
// ドット絵。画像ファイルは使わず、起動時に1回だけ描いて使い回す（ゲーム中は drawImage だけなので軽い）
const ART = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rng = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296);

  // draw(p) の p(色,x,y,幅,高さ) で描き、黒ふちを自動でつける
  function sprite(w, h, draw, outline = '#0b0a14') {
    const c = mk(w, h), g = c.getContext('2d', { willReadFrequently: true });
    draw((col, x, y, a = 1, b = 1) => { g.fillStyle = col; g.fillRect(x, y, a, b); });
    if (outline) {
      const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
      g.fillStyle = outline;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
        if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
    }
    return c;
  }
  const mark = (p, x, y, c = '#e2506a') => { p(c, x, y, 2, 1); p(c, x + 3, y, 2, 1); p(c, x, y + 1, 5, 1); p(c, x + 1, y + 2, 3, 1); p(c, x + 2, y + 3, 1, 1); }; // 回復の印（ハート）。白地に赤い十字は、赤十字のマークと似るので使わない
  const flip = c => { const o = mk(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; };
  const tint = (c, col) => { const o = mk(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return o; };
  const set = c => { const l = flip(c); return { r: c, l, wr: tint(c, '#fff'), wl: tint(l, '#fff'), ir: tint(c, '#8fdcff'), il: tint(l, '#8fdcff') }; };

  // ---- ゾンビ（20x24、足もとは x=9,y=22）
  const ZP = [
    { s: '#7fa35c', d: '#567a45', h: '#2d2630', c: '#5b6f9c', cd: '#3f4d74', p: '#3a3444' },
    { s: '#93ab6b', d: '#66804c', h: '#5a3b2a', c: '#9c4d4a', cd: '#6f3339', p: '#2f3a4e' },
    { s: '#6f9a72', d: '#4a7056', h: '#1f1d28', c: '#c3b9a0', cd: '#8e8573', p: '#4b3b35' },
    { s: '#86a052', d: '#5e763c', h: '#7a7480', c: '#4b7a6a', cd: '#33574e', p: '#393245' },
    { s: '#a0ad7c', d: '#737f58', h: '#8c5a2e', c: '#7b5a8c', cd: '#573f68', p: '#26303f' },
  ];
  const LEG = [[5, 4, 10, 4], [4, 4, 11, 3], [5, 4, 10, 4], [6, 3, 9, 4]];
  const zb = (c, k, lean = 0, extra, pad = 0, deco) => [0, 1, 2, 3].map(f => set(sprite(20, 24 + pad, q => { // pad＝帽子のために上へ足す高さ、deco＝着せかえ
    const p = (col, x, y, w, h) => q(col, x + (y < 9 ? lean : 0), y + pad, w, h), b = f & 1, [lx, lh, rx, rh] = LEG[f], a = f === 1 ? 1 : f === 3 ? -1 : 0;
    p(c.p, lx, 16, 3, lh); p(c.p, rx, 16, 3, rh); p('#191522', lx, 16 + lh, 4, 2); p('#191522', rx, 16 + rh, 4, 2);
    p(c.s, 13, 10 + b + a, 5, 2); p(c.d, 13, 11 + b + a, 4, 1);
    p(c.c, 5, 9 + b, 9, 8); p(c.cd, 5, 9 + b, 2, 8); p(c.cd, 5, 15 + b, 9, 1);
    p(c.d, 9, 14 + b, 3, 2); p('#8e1f2b', 8, 12 + b, 2, 3); p('#c0303a', 9, 12 + b, 1, 1);
    p(c.c, 10, 12 + b - a, 3, 3); p(c.s, 13, 12 + b - a, 4, 2); p(c.d, 13, 13 + b - a, 5, 1);
    p(c.s, 5, 2 + b, 9, 7); p(c.d, 5, 3 + b, 2, 6); p(c.d, 6, 8 + b, 7, 1);
    p(c.h, 5, 1 + b, 8, 2); p(c.h, 4, 2 + b, 3, k === 4 ? 6 : 3); if (k !== 3) p(c.h, 12, 2 + b, 2, 1); if (lean) { p(c.c, 4, 1 + b, 6, 2); p(c.c, 3, 2 + b, 3, 7); p(c.cd, 3, 3 + b, 1, 6); }
    p('#1c1420', 8, 4 + b, 2, 2); p('#1c1420', 11, 4 + b, 3, 2); p('#ffe66b', 9, 4 + b); p('#ffe66b', 12, 4 + b);
    p('#3a1220', 9, 7 + b, 4, 1); p('#e8e0c8', 10, 7 + b); p('#b02a35', 12, 8 + b, 1, 2); if (extra) extra(p, b); if (deco) deco(p, b, k);
  })));
  const zgiant = (c, pad = 0, deco) => [0, 1, 2, 3].map(f => set(sprite(36, 40 + pad, q => { // 巨体型：太い体と大きな腕
    const p = (col, x, y, w, h) => q(col, x, y + pad, w, h), b = f & 1, a = f === 1 ? 1 : f === 3 ? -1 : 0, l = f === 1 ? 1 : 0, m = f === 3 ? 1 : 0;
    p(c.p, 9, 29, 7, 7 - l); p(c.p, 19, 29, 7, 7 - m); p('#191522', 9, 36 - l, 8, 2); p('#191522', 19, 36 - m, 8, 2);
    p(c.d, 23, 17 + b + a, 9, 5); p(c.d, 28, 19 + b + a, 6, 9);
    p(c.c, 6, 12 + b, 22, 18); p(c.cd, 6, 12 + b, 5, 18); p(c.cd, 6, 27 + b, 22, 3); p(c.s, 14, 20 + b, 11, 7); p(c.d, 14, 25 + b, 11, 2); p('#8e1f2b', 17, 21 + b, 5, 4); p('#c0303a', 18, 21 + b, 2, 2); p('#e8e0c8', 17, 23 + b, 5, 1);
    p(c.s, 13, 3 + b, 12, 10); p(c.d, 13, 5 + b, 3, 8); p(c.d, 15, 12 + b, 9, 1); p(c.h, 13, 2 + b, 10, 2);
    p('#1c1420', 17, 6 + b, 3, 3); p('#1c1420', 21, 6 + b, 4, 3); p('#ff5a3d', 18, 7 + b, 2, 1); p('#ff5a3d', 22, 7 + b, 2, 1); p('#3a1220', 18, 10 + b, 6, 2); p('#e8e0c8', 19, 10 + b); p('#e8e0c8', 22, 10 + b);
    p(c.c, 3, 13 + b, 8, 6); p(c.s, 2, 18 + b - a, 7, 11); p(c.d, 2, 18 + b - a, 2, 11); p(c.s, 2, 28 + b - a, 8, 4); p(c.d, 2, 31 + b - a, 8, 1); if (deco) deco(p, b);
  })));
  // ボス（64x66）。体は共通で、色と持ち物が違う
  const zboss = (c, kind, pad = 0, deco) => [0, 1, 2, 3].map(f => set(sprite(64, 66 + pad, q => { // deco＝着せかえ。頭の左上と幅をわたす
    const p = (col, x, y, w, h) => q(col, x, y + pad, w, h);
    const b = f & 1, a = f === 1 ? 2 : f === 3 ? -2 : 0, l = f === 1 ? 2 : 0, m = f === 3 ? 2 : 0;
    if (kind === 'toxic') { p('#1d5a56', 6, 16 + b, 11, 25); p('#2f8a78', 7, 16 + b, 9, 25); p('#57c4a2', 8, 17 + b, 2, 22); p('#7c8798', 9, 13 + b, 5, 3); p('#1d5a56', 6, 22 + b, 11, 2); p('#1d5a56', 6, 34 + b, 11, 2); }
    p(c.p, 18, 50, 11, 11 - l); p(c.p, 33, 50, 11, 11 - m); p(c.pd, 18, 50, 3, 11 - l); p(c.pd, 33, 50, 3, 11 - m); p('#191522', 17, 60 - l, 14, 4); p('#191522', 32, 60 - m, 14, 4);
    p(c.d, 43, 27 + b + a, 14, 8); p(c.d, 50, 32 + b + a, 9, 14); p(c.d, 49, 44 + b + a, 11, 7);
    p(c.c, 12, 20 + b, 38, 33); p(c.cd, 12, 20 + b, 8, 33); p(c.cd, 12, 47 + b, 38, 6); p(c.cl, 30, 20 + b, 16, 2);
    if (kind === 'brute') { p(c.s, 22, 30 + b, 24, 17); p(c.d, 22, 42 + b, 24, 5); p(c.d, 33, 32 + b, 2, 12); p('#8e1f2b', 25, 33 + b, 8, 7); p('#c0303a', 27, 34 + b, 3, 3); p('#e8e0c8', 24, 38 + b, 9, 2); p('#e8e0c8', 24, 35 + b, 9, 1); for (const x of [13, 20, 42, 48]) { p('#8b95ab', x, 14 + b, 3, 7); p('#e9f0fa', x, 13 + b, 1, 7); } p('#ffc93c', 12, 23 + b, 9, 4); p('#2a1a1e', 14, 23 + b, 2, 4); p('#2a1a1e', 18, 23 + b, 2, 4); }
    if (kind === 'toxic') { p('#6fd46a', 21, 28 + b, 25, 22); p('#4a9c58', 21, 28 + b, 5, 22); p('#4a9c58', 21, 45 + b, 25, 5); p('#c9ff8a', 31, 31 + b, 8, 7); p('#c9ff8a', 28, 41 + b, 4, 3); p('#c9ff8a', 40, 40 + b, 4, 4); p('#2f6a42', 35, 38 + b, 4, 4); p('#2f6a42', 26, 34 + b, 3, 3); }
    if (kind === 'clown') { for (let i = 0; i < 4; i++) p('#ffd24a', 21 + i * 8, 22 + b, 4, 31); p('#ffffff', 19, 20 + b, 30, 4); for (let i = 0; i < 6; i++) p(i % 2 ? '#ff5a8a' : '#5ab4f0', 19 + i * 5, 23 + b, 5, 3); for (let i = 0; i < 3; i++) { p('#e2384a', 33, 29 + b + i * 7, 5, 5); p('#ff9aa4', 34, 29 + b + i * 7, 2, 2); } }
    if (kind === 'yeti') { p('#b8d4ea', 24, 28 + b, 21, 18); p('#d4e6f4', 26, 28 + b, 8, 7); p('#8ab0d0', 24, 43 + b, 21, 3); for (let i = 0; i < 9; i++) p(i % 2 ? '#ffffff' : '#dfe8f2', 13 + i * 4, 50 + b, 3, 4 + i % 3 * 2); for (const [x, y] of [[14, 24], [17, 34], [47, 30], [15, 42], [46, 42]]) p('#ffffff', x, y + b, 3, 5); p('#8e1f2b', 33, 34 + b, 8, 3); }
    if (kind === 'master') { p('#ffc93c', 30, 22 + b, 2, 28); for (let i = 0; i < 4; i++) p('#ffe58a', 34, 25 + b + i * 6, 2, 2); p('#e8e0c8', 27, 20 + b, 10, 5); p('#c4302b', 31, 21 + b, 3, 9); p('#ffc93c', 12, 21 + b, 9, 3); p('#ffc93c', 42, 21 + b, 8, 3); p('#8e1f2b', 38, 34 + b, 7, 8); p('#c0303a', 40, 36 + b, 3, 3); }
    p(c.s, 24, 5 + b, 21, 17); p(c.d, 24, 8 + b, 5, 14); p(c.d, 27, 20 + b, 16, 2);
    p('#1c1420', 31, 10 + b, 5, 5); p('#1c1420', 38, 10 + b, 6, 5); p(c.e, 33, 11 + b, 3, 2); p(c.e, 40, 11 + b, 3, 2); p('#fff', 34, 11 + b); p('#fff', 41, 11 + b);
    p('#3a1220', 31, 17 + b, 12, 4); for (let i = 0; i < 4; i++) p('#e8e0c8', 32 + i * 3, 17 + b, 1, 2); p('#b02a35', 40, 20 + b, 2, 4);
    if (kind === 'brute') { p(c.h, 24, 3 + b, 19, 4); p(c.h, 22, 5 + b, 5, 8); p('#c4302b', 24, 8 + b, 21, 2); }
    if (kind === 'toxic') { p('#4a5160', 28, 14 + b, 17, 7); p('#7c8798', 28, 14 + b, 17, 1); p('#2a2e3b', 38, 16 + b, 8, 5); p('#6fd46a', 41, 17 + b, 3, 3); p(c.h, 24, 4 + b, 18, 2); }
    if (kind === 'clown') { p('#e2384a', 17, 5 + b, 8, 12); p('#ff6a78', 18, 5 + b, 5, 4); p('#e2384a', 43, 4 + b, 7, 9); p('#ff6a78', 45, 4 + b, 4, 3); p('#a3202c', 17, 14 + b, 7, 3); p('#e2384a', 35, 13 + b, 6, 5); p('#ff9aa4', 36, 13 + b, 2, 2); p('#5ab4f0', 32, 7 + b, 3, 3); p('#5ab4f0', 40, 7 + b, 3, 3); p('#e2384a', 30, 17 + b, 14, 1); p('#e2384a', 30, 21 + b, 14, 1); p('#2a1a3a', 27, 0 + b, 14, 5); p('#5a3a80', 28, 0 + b, 3, 4); p('#ffd24a', 27, 3 + b, 14, 2); p('#2a1a3a', 23, 4 + b, 22, 2); }
    if (kind === 'yeti') { for (const x of [21, 45]) { p('#8a7a68', x - (x > 30 ? -2 : 2), 1 + b, 4, 6); p('#d8ccb4', x - (x > 30 ? -3 : 3), -1 + b, 3, 5); } p('#ffffff', 23, 3 + b, 23, 5); p('#dfe8f2', 21, 5 + b, 6, 17); p('#ffffff', 21, 5 + b, 3, 9); p('#dfe8f2', 44, 6 + b, 3, 13); for (let i = 0; i < 5; i++) p('#ffffff', 28 + i * 4, 22 + b, 3, 3 + i % 2 * 2); p('#ffffff', 32, 17 + b, 2, 5); p('#ffffff', 40, 17 + b, 2, 5); }
    if (kind === 'master') { p('#26305a', 22, 2 + b, 24, 6); p('#3a4888', 22, 2 + b, 24, 2); p('#ffc93c', 22, 7 + b, 24, 2); p('#15182c', 33, 9 + b, 15, 2); p('#ffc93c', 35, 3 + b, 5, 4); }
    p(c.c, 6, 21 + b, 15, 12); p(c.cd, 6, 21 + b, 4, 12); p(c.s, 4, 31 + b - a, 13, 18); p(c.d, 4, 31 + b - a, 4, 18); p(c.s, 3, 47 + b - a, 15, 8); p(c.d, 3, 52 + b - a, 15, 3); p('#e8e0c8', 7, 54 + b - a, 2, 2); p('#e8e0c8', 11, 54 + b - a, 2, 2); p('#e8e0c8', 15, 54 + b - a, 2, 2); if (deco) deco(p, b, kind, 24, 4 + b, 21);
  })));
  // 大ボス（112x96）。ふくれた体に、人の上半身と触手がついている
  const zmother = (pad = 0, deco) => [0, 1, 2, 3].map(f => set(sprite(112, 96 + pad, q => {
    const p = (col, x, y, w, h) => q(col, x, y + pad, w, h);
    const b = [0, 1, 2, 1][f], a = [0, 3, 0, -3][f], ball = (c, x, y, rx, ry) => { for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - j * j / (ry * ry + 1))); if (w) p(c, x - w, y + j, w * 2, 1); } };
    const limb = (x, y, dx, n, c, d, w = 7) => { for (let i = 0; i < n; i++) { const X = x + dx * i + Math.round(Math.sin(i * .8 + a * .5) * 3), Y = y - Math.round(Math.sin(i / n * 3.1) * 9) + i, W = w - (i * w / n / 1.4 | 0); p(d, X, Y, W, W); p(c, X, Y, W, W >> 1); } };
    limb(26, 74, -3, 8, '#8a3a62', '#54203f', 9); limb(78, 74, 3, 8, '#8a3a62', '#54203f', 9); limb(30, 58, -3, 9, '#a14a72', '#54203f'); limb(76, 58, 3, 9, '#a14a72', '#54203f');
    ball('#4a1c3a', 56, 72 + b, 36, 20); ball('#7c3258', 56, 69 + b, 34, 19); ball('#9c4870', 50, 63 + b, 24, 12); ball('#b9648a', 45, 58 + b, 12, 5);
    for (const [x, y, r] of [[34, 72, 5], [76, 71, 6], [68, 80, 4], [44, 82, 4]]) { ball('#3a1230', x, y + b, r + 1, r + 1); ball('#ffb03a', x, y + b, r, r); ball('#fff0a8', x - 1, y - 1 + b, r >> 1, r >> 1); p('#3a1230', x - 1, y - r + 1 + b, 2, r * 2 - 1); }
    ball('#5a1632', 56, 70 + b, 9, 9); ball('#ff5a6a', 56, 70 + b, 7 - (f === 2), 7 - (f === 2)); ball('#ffd0b0', 54, 68 + b, 3, 3); // 光る心臓
    p('#8f8a9c', 47, 34 + b, 20, 22); p('#b8b2c0', 49, 34 + b, 15, 20); p('#8f8a9c', 50, 43 + b, 13, 1); p('#8f8a9c', 50, 47 + b, 13, 1); p('#7c3258', 45, 51 + b, 24, 6); // 上半身
    for (const [x, d] of [[39, -1], [66, 1]]) { p('#b8b2c0', x, 35 + b, 8, 6); p('#8f8a9c', x + d * 6, 39 + b + a * d, 7, 15); p('#b8b2c0', x + d * 6 + 1, 39 + b + a * d, 3, 15); p('#e8e0c8', x + d * 6, 54 + b + a * d, 2, 5); p('#e8e0c8', x + d * 6 + 3, 54 + b + a * d, 2, 6); p('#e8e0c8', x + d * 6 + 6, 54 + b + a * d, 1, 5); }
    p('#2a1526', 45, 13 + b, 23, 22); p('#2a1526', 42, 20 + b, 6, 24); p('#2a1526', 65, 20 + b, 6, 22); p('#c9c3cf', 49, 17 + b, 16, 17); p('#9a94a6', 49, 17 + b, 4, 17); p('#3f2138', 47, 13 + b, 18, 5);
    p('#1c1020', 52, 22 + b, 5, 5); p('#1c1020', 59, 22 + b, 5, 5); p('#ff3a5a', 53, 23 + b, 3, 3); p('#ff3a5a', 60, 23 + b, 3, 3); p('#fff', 54, 24 + b); p('#fff', 61, 24 + b); p('#3a1220', 54, 29 + b, 9, 4); for (let i = 0; i < 4; i++) p('#e8e0c8', 55 + i * 2, 29 + b, 1, 2);
    for (const [x, h] of [[46, 9], [52, 13], [58, 14], [64, 10]]) { p('#7c3258', x, 14 - h + b, 3, h); p('#b9648a', x, 14 - h + b, 1, h); } // 冠のような角
    if (deco) deco(p, b, 'mother', 47, 13 + b, 18);
  })));
  const root = sprite(18, 28, p => { p('#54203f', 6, 8, 7, 20); p('#8a3a62', 7, 4, 4, 24); p('#e8e0c8', 8, 1, 2, 6); p('#54203f', 2, 15, 4, 13); p('#8a3a62', 3, 12, 2, 16); p('#e8e0c8', 3, 10, 1, 3); p('#54203f', 13, 17, 3, 11); p('#e8e0c8', 14, 14, 1, 4); });
  const zombies = (T = { col: {}, on: {} }) => { const P = T.pad || 0, C = (t, k, c) => ({ ...c, ...(T.col[t] ? T.col[t](k) : {}) }), zb1 = (t, c, k, lean, ex, kk = k) => zb(C(t, k, c), kk, lean, ex, P, T.on[t]); return { // ふつうの敵。T は themes.js の着せかえ
    normal: ZP.map((c, k) => zb1('normal', c, k)),
    fast: [{ s: '#c9b7a0', d: '#94806f', h: '#7c1f2c', c: '#d94a34', cd: '#9a2b2b', p: '#2b2f44' }, { s: '#bcb39c', d: '#877d6c', h: '#a34a14', c: '#f08a2c', cd: '#b3561c', p: '#26303f' }].map((c, k) => zb1('fast', c, k, 2)),
    giant: [{ s: '#8a9a6a', d: '#5d6d49', h: '#3a2f38', c: '#6a5a86', cd: '#493d63', p: '#2f2a3c' }, { s: '#9a8a78', d: '#6d5d55', h: '#2a2430', c: '#4f6f78', cd: '#36505b', p: '#2c2838' }].map((c, k) => zgiant(C('giant', k, c), P, T.on.giant)),
    deaf: [zb1('deaf', { s: '#9a9ab0', d: '#6d6d88', h: '#2a2838', c: '#4a4560', cd: '#332f48', p: '#26243a' }, 0, 0, (p, b) => { p('#ffd24a', 5, 0 + b, 8, 2); p('#ffd24a', 4, 1 + b, 2, 3); p('#e23b32', 3, 3 + b, 5, 5); p('#ff8a72', 4, 4 + b, 2, 2); p('#8c1f28', 3, 7 + b, 5, 1); })], // 大きなヘッドホン
    puff: [zb1('puff', { s: '#b4c85a', d: '#7f9438', h: '#4a5a2a', c: '#a8d048', cd: '#6f9a30', p: '#3a4030' }, 0, 0, (p, b) => { p('#a8d048', 3, 9 + b, 14, 9); p('#6f9a30', 3, 9 + b, 3, 9); p('#6f9a30', 4, 17 + b, 12, 1); p('#e2f58a', 11, 10 + b, 4, 3); p('#ff9426', 8, 13 + b, 2, 2); p('#ff9426', 13, 15 + b, 2, 1); })], // ふくれた腹
    scream: [zb1('scream', { s: '#e8dcd8', d: '#b09aa0', h: '#1f1420', c: '#f2f0f4', cd: '#b8b0c4', p: '#d0c8d8' }, 4, 0, (p, b) => { p('#1f1420', 3, 2 + b, 3, 12); p('#7a1024', 8, 6 + b, 6, 4); p('#ff3a5a', 9, 7 + b, 4, 3); p('#fff', 9, 6 + b, 1, 1); p('#fff', 12, 6 + b, 1, 1); })], // 白い服と大きな口
  }; }, bosses = (T = {}) => { const P = T.pad || 0, D = T.on; return {
    bossMother: [zmother(P, D)],
    bossBrute: [zboss({ s: '#a3785f', d: '#744f46', h: '#2a1c22', c: '#c2622a', cd: '#87401f', cl: '#e88a48', p: '#33405a', pd: '#242d42', e: '#ffdc5e' }, 'brute', P, D)],
    bossToxic: [zboss({ s: '#8fae78', d: '#5f7d55', h: '#33402f', c: '#d0b04a', cd: '#94782f', cl: '#f0d57a', p: '#4b4a3a', pd: '#35342a', e: '#b8ff6a' }, 'toxic', P, D)],
    bossClown: [zboss({ s: '#ece6dc', d: '#a99fae', h: '#e2384a', c: '#7a3a9c', cd: '#4f2470', cl: '#b86ae0', p: '#d9822e', pd: '#9a5218', e: '#ffdc5e' }, 'clown', P, D)],
    bossYeti: [zboss({ s: '#7aa4c8', d: '#547a9e', h: '#ffffff', c: '#dfe8f2', cd: '#9fb4cc', cl: '#ffffff', p: '#dfe8f2', pd: '#9fb4cc', e: '#ff5a4a' }, 'yeti', P, D)],
    bossMaster: [zboss({ s: '#a7a3b8', d: '#736e8a', h: '#1f1d28', c: '#2f3a70', cd: '#1f274e', cl: '#4b5aa0', p: '#26283c', pd: '#191a28', e: '#ff4a4a' }, 'master', P, D)],
  }; }, zombie = { ...bosses(), ...zombies() };

  const deadOf = zombie => { const dead = {}; // 地面に残る死体（暗くして生きている敵と区別）
  for (const t in zombie) dead[t] = zombie[t].map(z => { const o = z[0].r, c = mk(o.width, o.height), g = c.getContext('2d'); g.drawImage(o, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,18,40,.62)'; g.fillRect(0, 0, c.width, c.height); return c; }); return dead; }, dead = deadOf(zombie);

  // ---- 主人公：兵士（夜でも見失わないようにオレンジのベスト）
  // キャラごとに [服, 服の影, 服の明かり, 帯, 帽子, 帽子の明かり, 帽子の影] の色だけ変える
  const PC = { soldier: ['#ff8b2b', '#c95a1c', '#ffb45c', '#ffe9b8', '#55697f', '#7790a8', '#3c4c60'], engineer: ['#3f8fd0', '#2a639c', '#74bdf0', '#ffe58a', '#ffc93c', '#fff0a8', '#c98a1c'], medic: ['#f2f5f6', '#aeb6c4', '#ffffff', '#e2506a', '#f2f5f6', '#ffffff', '#aeb6c4'], bomber: ['#d8364a', '#97202f', '#ff7a80', '#ffc93c', '#3a2c2a', '#5a4640', '#241a1a'] };
  const players = (T, acc) => { const player = {}, P = T ? 6 : 0; for (const who in PC) player[who] = [0, 1, 2, 3].map(f => { const a = acc && acc[who], [v, vd, vl, band, cap, cl, cd] = T ? [...(typeof T.col === 'function' ? T.col(a) : T.col), ...PC[who].slice(4)] : PC[who]; return set(sprite(20, 24 + P, q => { const p = (col, x, y, w, h) => q(col, x, y + P, w, h);
    const b = f & 1, [lx, lh, rx, rh] = LEG[f];
    p('#4a5364', lx, 16, 3, lh); p('#39414f', rx, 16, 3, rh); p('#1d1a24', lx, 16 + lh, 4, 2); p('#1d1a24', rx, 16 + rh, 4, 2);
    p('#39414f', 2, 9 + b, 3, 7); p('#2c3340', 2, 9 + b, 1, 7);
    p(v, 5, 9 + b, 9, 7); p(vd, 5, 9 + b, 2, 7); p(band, 5, 12 + b, 9, 1); p(vl, 11, 9 + b, 2, 3); p('#3b2c2c', 5, 15 + b, 9, 1);
    p('#e9b48a', 6, 5 + b, 8, 4); p('#c48a68', 6, 7 + b, 2, 2);
    p(cap, 5, 1 + b, 9, 4); p(cl, 8, 1 + b, 4, 1); p(cd, 4, 3 + b, 3, 4); p(cd, 5, 4 + b, 10, 1);
    if (T) T.deco(p, b, a, f); else {
    if (who === 'medic') { mark(p, 7, 1 + b); p('#f2f5f6', 5, 12 + b, 9, 1); mark(p, 8, 10 + b); } if (who === 'bomber') { p('#ff5a4a', 4, 4 + b, 11, 1); p('#ff5a4a', 2, 5 + b, 2, 1); p('#ffc93c', 7, 13 + b, 1, 3); p('#ffc93c', 10, 13 + b, 1, 3); } if (who === 'engineer') { p('#8be9ff', 9, 4 + b, 2, 1); p('#8be9ff', 12, 4 + b, 2, 1); } }
    p('#1c1420', 9, 6 + b, 1, 2); p('#1c1420', 12, 6 + b, 1, 2);
  })); }); return player; }, player = players();
  const gun = {
    shotgun: sprite(18, 7, p => { p('#6b4028', 1, 2, 4, 3); p('#8d5a36', 1, 2, 4, 1); p('#4a5160', 5, 1, 11, 2); p('#7c8798', 5, 1, 11, 1); p('#6b4028', 8, 3, 4, 2); }),
    flame: sprite(18, 9, p => { p('#5a6172', 1, 2, 5, 3); p('#c4302b', 5, 4, 6, 4); p('#ff7a4d', 5, 4, 6, 1); p('#7c8798', 6, 1, 9, 2); p('#ffc93c', 14, 1, 3, 3); }),
    rocket: sprite(22, 9, p => { p('#4f6a4a', 1, 2, 17, 5); p('#7d9a6c', 1, 2, 17, 1); p('#35482f', 1, 6, 17, 1); p('#ffc93c', 5, 2, 2, 5); p('#c4302b', 18, 2, 3, 5); p('#ff7a4d', 18, 3, 2, 1); }),
    tesla: sprite(20, 9, p => { p('#3f4a78', 1, 2, 9, 5); p('#6d7fc0', 1, 2, 9, 1); p('#2a3154', 3, 6, 3, 2); p('#8be9ff', 10, 1, 2, 7); p('#5b6f9c', 12, 3, 4, 3); p('#8be9ff', 14, 2, 1, 5); p('#ffffff', 16, 3, 3, 3); }),
    magnet: sprite(20, 11, p => { p('#5a4a80', 1, 3, 9, 5); p('#8f78c8', 1, 3, 9, 1); p('#3a2f58', 3, 8, 3, 2); p('#e23b32', 10, 1, 7, 3); p('#e23b32', 10, 7, 7, 3); p('#e23b32', 9, 3, 3, 5); p('#e9f0fa', 15, 1, 3, 3); p('#e9f0fa', 15, 7, 3, 3); p('#ff8a72', 10, 1, 5, 1); }),
    freeze: sprite(20, 10, p => { p('#4a6a88', 1, 2, 8, 5); p('#8fb8d8', 1, 2, 8, 1); p('#2f465c', 3, 7, 3, 2); p('#a8ecff', 5, 4, 7, 4); p('#ffffff', 6, 5, 4, 1); p('#7c8798', 9, 2, 6, 2); p('#d8f6ff', 14, 1, 4, 5); p('#ffffff', 16, 2, 2, 2); }),
  };
  const missile = sprite(12, 7, p => { p('#d9d2c0', 2, 2, 7, 3); p('#c4302b', 8, 2, 3, 3); p('#ff9426', 1, 3, 1, 1); p('#7c8798', 2, 1, 2, 5); });
  // 強化カードの小さな絵
  const heart = sprite(16, 15, p => { p('#e23b32', 2, 2, 5, 6); p('#e23b32', 9, 2, 5, 6); p('#e23b32', 3, 5, 10, 4); p('#e23b32', 5, 9, 6, 2); p('#b3202c', 6, 11, 4, 1); p('#b3202c', 7, 12, 2, 1); p('#ff9a86', 3, 3, 2, 2); });
  const boot = sprite(16, 16, p => { p('#8d5a36', 4, 2, 5, 9); p('#b57a4c', 7, 2, 2, 9); p('#8d5a36', 4, 9, 10, 4); p('#b57a4c', 8, 9, 5, 1); p('#2a1a1e', 4, 13, 10, 1); p('#ffe9b8', 1, 5, 2, 1); p('#ffe9b8', 1, 9, 2, 1); });
  const scrap = sprite(16, 16, p => { for (const r of [[6, 1, 4, 14], [1, 6, 14, 4], [3, 3, 10, 10]]) p('#c98a1c', ...r); p('#ffc93c', 4, 4, 7, 7); p('#5a3b12', 6, 6, 4, 4); });

  // ---- 置き物
  const barrel = sprite(16, 20, p => {
    p('#c4302b', 2, 3, 12, 15); p('#e8553d', 4, 3, 3, 15); p('#ff9070', 5, 4, 1, 13); p('#8c1f2a', 11, 3, 3, 15); p('#6d1624', 13, 4, 1, 13);
    p('#7d1c28', 2, 7, 12, 1); p('#7d1c28', 2, 14, 12, 1);
    p('#ffc93c', 2, 9, 12, 4); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) p('#2a1a1e', 2 + i * 3 + (3 - j >> 1), 9 + j, 1, 1);
    p('#5a1220', 3, 2, 10, 2); p('#a3353a', 4, 1, 8, 2); p('#e8553d', 5, 1, 5, 1); p('#2a1a1e', 9, 2, 2, 1);
  });
  const siren = [0, 1].map(on => sprite(20, 28, p => {
    p('#474d5c', 9, 14, 2, 10); p('#6d7588', 9, 14, 1, 10); p('#474d5c', 6, 23, 2, 3); p('#474d5c', 12, 23, 2, 3); p('#474d5c', 7, 21, 6, 2);
    p('#ffc93c', 5, 8, 10, 7); p('#ffe58a', 5, 8, 10, 1); p('#c98a1c', 5, 13, 10, 2); p('#2a1a1e', 8, 10, 4, 3); p('#8b93a5', 1, 8, 4, 6); p('#8b93a5', 15, 8, 4, 6); p('#2a1a1e', 2, 10, 2, 3); p('#2a1a1e', 16, 10, 2, 3);
    p(on ? '#ff4a3d' : '#8c1f2a', 7, 3, 6, 5); p(on ? '#ffe0c8' : '#c4302b', 8, 4, 2, 2);
  }));
  const mine = [0, 1].map(on => sprite(14, 10, p => {
    p('#3d4a44', 2, 3, 10, 5); p('#61756a', 3, 2, 8, 3); p('#8aa394', 4, 2, 4, 1); p('#232c2a', 2, 7, 10, 1);
    p(on ? '#ff4038' : '#5a1a20', 6, 3, 2, 2);
  }));
  const gas = sprite(18, 22, p => { // ガスタンク
    p('#2f8a78', 2, 6, 14, 14); p('#57c4a2', 4, 6, 3, 14); p('#a4f0cc', 5, 7, 1, 11); p('#1d5a56', 13, 6, 3, 14); p('#3ba48c', 4, 4, 10, 2); p('#1d5a56', 2, 9, 14, 1); p('#1d5a56', 2, 17, 14, 1);
    p('#7c8798', 7, 1, 4, 3); p('#c4302b', 5, 1, 8, 1); p('#e9f7d0', 6, 10, 6, 6); p('#1c2a2a', 7, 11, 4, 3); p('#e9f7d0', 7, 12); p('#e9f7d0', 10, 12); p('#1c2a2a', 8, 14, 2, 1);
  });
  const ice = sprite(18, 22, p => { // 冷凍タンク
    p('#3a78b0', 2, 6, 14, 14); p('#6ab8ea', 4, 6, 3, 14); p('#e2f8ff', 5, 7, 1, 11); p('#24507c', 13, 6, 3, 14); p('#8fdcff', 4, 4, 10, 2); p('#24507c', 2, 17, 14, 1); p('#7c8798', 7, 1, 4, 3); p('#e8f0f8', 5, 1, 8, 1);
    p('#ffffff', 6, 12, 7, 1); p('#ffffff', 9, 9, 1, 7); p('#ffffff', 7, 10, 1, 1); p('#ffffff', 11, 10, 1, 1); p('#ffffff', 7, 14, 1, 1); p('#ffffff', 11, 14, 1, 1); p('#dff2fc', 3, 19, 3, 2); p('#dff2fc', 11, 19, 4, 2);
  });
  const jet = [0, 1].map(on => sprite(22, 20, p => { // 火炎噴射機
    p('#3c4252', 3, 13, 16, 5); p('#6d7588', 3, 13, 16, 1); p('#c4302b', 5, 6, 5, 8); p('#ff8a72', 6, 6, 1, 7); p('#8b93a5', 11, 8, 7, 5); p('#c4ccda', 11, 8, 7, 1); p('#2a1a1e', 13, 4, 4, 4); p('#8b93a5', 12, 3, 6, 2); p('#ffc93c', 4, 15, 14, 1); p('#2a1a1e', 7, 15, 2, 1); p('#2a1a1e', 12, 15, 2, 1); p(on ? '#ff9426' : '#5a3b2a', 14, 1, 2, 2); if (on) p('#fff3b0', 14, 2, 1, 1);
  }));
  const magnet = [0, 1].map(on => sprite(24, 26, p => { // 大磁石
    p('#3c4252', 5, 20, 14, 4); p('#6d7588', 5, 20, 14, 1); p('#474d5c', 10, 15, 4, 6); p('#e23b32', 3, 2, 6, 12); p('#e23b32', 15, 2, 6, 12); p('#e23b32', 3, 10, 18, 6); p('#ff8a72', 4, 5, 1, 9); p('#a3202c', 19, 5, 2, 9); p('#a3202c', 6, 14, 12, 2); p(on ? '#ffffff' : '#c4ccda', 3, 1, 6, 4); p(on ? '#ffffff' : '#c4ccda', 15, 1, 6, 4); if (on) { p('#c79bff', 10, 3, 1, 2); p('#e8d4ff', 11, 5, 2, 1); p('#c79bff', 13, 2, 1, 3); }
  }));
  const snare = sprite(18, 12, p => { p('#565f74', 2, 4, 14, 5); p('#8e9ab0', 3, 3, 12, 1); for (let i = 0; i < 5; i++) { p('#dfe6f0', 3 + i * 3, 1, 1, 3); p('#a9b4c6', 3 + i * 3, 8, 1, 3); } p('#2a2e3b', 4, 5, 10, 3); p('#ffc93c', 8, 5, 2, 2); });
  const turret = sprite(20, 18, p => { p('#474d5c', 4, 12, 3, 5); p('#474d5c', 13, 12, 3, 5); p('#6d7588', 8, 10, 4, 6); p('#3f6a8c', 4, 3, 12, 8); p('#6fa4c8', 4, 3, 12, 2); p('#29475f', 4, 9, 12, 2); p('#ffc93c', 6, 6, 3, 2); });
  const tgun = sprite(14, 6, p => { p('#8b93a5', 1, 1, 12, 1); p('#4a5160', 1, 2, 12, 3); p('#2a1a1e', 11, 1, 2, 4); });
  const spikes = [0, 1, 2].map(s => sprite(44, 34, p => { // 0:引っこみ 1:予告 2:出た
    p('#3a3d4c', 0, 4, 44, 30); p('#565b70', 0, 4, 44, 1); p('#262835', 0, 33, 44, 1); p('#262835', 43, 4, 1, 30);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) { const X = 4 + x * 8, Y = 10 + y * 9; p('#15151f', X, Y, 5, 3); if (s === 1) p('#ff7a5a', X + 1, Y, 3, 1); if (s === 2) { p('#8b95ab', X + 1, Y - 5, 3, 6); p('#e9f0fa', X + 1, Y - 6, 1, 6); p('#e9f0fa', X + 2, Y - 8, 1, 4); } }
  }, null));
  const post = sprite(8, 18, p => { p('#565b70', 2, 4, 4, 13); p('#8b93a5', 2, 4, 1, 13); p('#ffc93c', 2, 9, 4, 2); p('#8be9ff', 2, 1, 4, 3); p('#ffffff', 3, 1, 2, 1); });
  const car = sprite(134, 50, p => { // 列車1両
    p('#c9ced8', 1, 4, 132, 36); p('#eef2f6', 1, 4, 132, 3); p('#8790a2', 1, 34, 132, 6); p('#ff7a2c', 1, 26, 132, 5); p('#c4502a', 1, 30, 132, 1); p('#22242f', 3, 41, 128, 6);
    for (let i = 0; i < 6; i++) { const x = 6 + i * 21; if (i % 3 === 1) { p('#9aa3b4', x, 9, 16, 29); p('#ffe9a8', x + 2, 11, 5, 12); p('#ffe9a8', x + 9, 11, 5, 12); p('#5a6172', x + 7, 9, 2, 29); } else { p('#3a4358', x, 11, 17, 12); p('#ffe9a8', x + 1, 12, 15, 10); p('#fff6d8', x + 1, 12, 15, 3); p('#4a3a52', x + 4 + i, 16, 4, 6); } }
  });
  const decoy = sprite(18, 27, p => { p('#474d5c', 8, 18, 2, 6); p('#474d5c', 5, 23, 8, 2); p('#d8c9a4', 5, 9, 8, 10); p('#a8966f', 5, 9, 2, 10); p('#d8c9a4', 1, 10, 16, 3); p('#c4302b', 7, 12, 4, 4); p('#fff3da', 8, 13, 2, 2); p('#d8c9a4', 6, 2, 6, 7); p('#a8966f', 6, 2, 1, 7); p('#1c1420', 8, 5, 1, 2); p('#1c1420', 10, 5, 1, 2); p('#ffc93c', 5, 1, 8, 2); });
  const pfence = sprite(24, 18, p => { for (const x of [2, 19]) { p('#565b70', x, 5, 3, 11); p('#8be9ff', x, 2, 3, 3); p('#ffc93c', x, 9, 3, 2); } p('#6fd4ff', 5, 6, 5, 1); p('#6fd4ff', 10, 7, 4, 1); p('#6fd4ff', 14, 6, 5, 1); p('#f2fbff', 5, 11, 4, 1); p('#6fd4ff', 9, 10, 5, 1); p('#f2fbff', 14, 11, 5, 1); }, '#22304a');
  const res = { // 資源の小さな絵
    mat: sprite(16, 16, p => { p('#8d5a36', 2, 9, 12, 5); p('#b57a4c', 2, 9, 12, 2); p('#5e3b26', 7, 9, 1, 5); p('#8d5a36', 4, 3, 9, 5); p('#d09a64', 4, 3, 9, 2); p('#5e3b26', 9, 3, 1, 5); }),
    part: sprite(16, 16, p => { for (const r of [[6, 1, 4, 14], [1, 6, 14, 4], [3, 3, 10, 10]]) p('#5f7fa8', ...r); p('#9fc4ea', 4, 4, 7, 2); p('#9fc4ea', 4, 4, 2, 7); p('#1c2436', 6, 6, 4, 4); }),
    data: sprite(16, 16, p => { p('#2a8a68', 2, 2, 12, 12); p('#5fe0a4', 2, 2, 12, 1); p('#0f3a30', 4, 4, 8, 5); p('#9ff0c0', 5, 5, 3, 1); p('#9ff0c0', 5, 7, 5, 1); p('#d8e8e0', 5, 11, 6, 3); p('#2a8a68', 8, 11, 1, 3); }),
  };
  // 拠点の施設（72x72。下の48が敷地2マス分）
  const house = (c, extra) => sprite(72, 72, p => {
    p('#15131f', 3, 66, 66, 4); p(c.w, 4, 40, 64, 27); p(c.wd, 4, 40, 6, 27); p(c.wd, 4, 62, 64, 5); p(c.wl, 10, 40, 58, 1); for (let x = 14; x < 66; x += 9) p(c.wd, x, 43, 1, 18);
    p(c.r, 2, 16, 68, 24); p(c.rl, 2, 16, 68, 3); p(c.rd, 2, 34, 68, 6); for (let y = 21; y < 34; y += 5) p(c.rd, 4, y, 64, 1);
    p('#241f30', 29, 48, 14, 19); p(c.d, 30, 49, 12, 18); p('#241f30', 35, 49, 1, 18); p('#ffe9a8', 38, 57, 1, 2);
    for (const x of [12, 50]) { p('#241f30', x, 46, 11, 10); p('#ffd98a', x + 1, 47, 9, 8); p('#fff3c8', x + 1, 47, 9, 3); p('#241f30', x + 5, 47, 1, 8); } extra(p);
  });
  const build = {
    shop: house({ w: '#8a5a44', wd: '#5f3b33', wl: '#b57a5a', r: '#c2622a', rd: '#87401f', rl: '#f0924a', d: '#6a6f80' }, p => { p('#5a5266', 50, 3, 10, 18); p('#7a7288', 50, 3, 3, 18); p('#3a3446', 49, 2, 12, 3); p('#241f30', 12, 22, 32, 11); p('#ffe9b8', 13, 23, 30, 9); p('#4a5160', 18, 26, 20, 3); p('#6b4028', 16, 27, 6, 4); p('#4a5160', 27, 29, 3, 2); }),
    medic: house({ w: '#cfd4d8', wd: '#949ca8', wl: '#f2f5f6', r: '#5a8f9c', rd: '#3a6470', rl: '#8fc4cc', d: '#7fc0a8' }, p => { p('#241f30', 25, 12, 22, 20); p('#f2f5f6', 26, 13, 20, 18); p('#e2506a', 29, 17, 6, 6); p('#e2506a', 37, 17, 6, 6); p('#e2506a', 30, 20, 12, 5); p('#e2506a', 33, 25, 6, 2); p('#e2506a', 35, 27, 2, 1); p('#ff9ab0', 30, 18, 2, 2); }),
    lab: house({ w: '#4a5a80', wd: '#323f60', wl: '#7088b8', r: '#3a4a74', rd: '#28345a', rl: '#6d84c4', d: '#5fe0c0' }, p => { p('#241f30', 10, 6, 26, 24); p('#2f8a90', 11, 10, 24, 19); p('#6fe0d8', 13, 7, 20, 14); p('#c8fff6', 15, 8, 7, 5); p('#2f8a90', 22, 7, 1, 22); p('#8b93a5', 52, 12, 3, 12); p('#c9ced8', 46, 5, 14, 4); p('#c9ced8', 48, 9, 10, 2); p('#ff5a4a', 52, 2, 3, 4); }),
    defense: house({ w: '#5e6a4c', wd: '#414a38', wl: '#8a9a6a', r: '#4d5a42', rd: '#353f30', rl: '#7d8e62', d: '#4a5160' }, p => { p('#6d7588', 28, 8, 20, 12); p('#9aa3b8', 28, 8, 20, 3); p('#474d5c', 28, 17, 20, 3); p('#4a5160', 6, 11, 23, 3); p('#8b93a5', 6, 11, 23, 1); p('#4a5160', 57, 2, 2, 16); p('#ff5a4a', 56, 1, 4, 3); for (let i = 0; i < 6; i++) { p('#a8966f', 3 + i * 4, 60 + (i % 2) * 3, 8, 5); p('#8a7a5c', 3 + i * 4, 63 + (i % 2) * 3, 8, 2); } p('#ffc93c', 50, 24, 14, 7); p('#2a1a1e', 53, 24, 3, 7); p('#2a1a1e', 59, 24, 3, 7); }),
  };
  build.barracks = house({ w: '#7a5a78', wd: '#543c56', wl: '#a07a9a', r: '#b04a5a', rd: '#7c2f42', rl: '#e07a82', d: '#6b4028' }, p => { p('#241f30', 22, 10, 28, 20); p('#ffe9b8', 23, 11, 26, 18); for (const [x, c] of [[26, '#ff8b2b'], [33, '#3f8fd0'], [40, '#d8364a']]) { p('#c48a68', x + 1, 15, 4, 4); p(c, x, 19, 6, 7); } p('#8a7a5c', 58, 0, 2, 18); p('#ff5a4a', 60, 1, 9, 6); });
  // おびき寄せる道具
  const rcar = [0, 1].map(on => sprite(24, 18, p => { p('#d8364a', 2, 8, 19, 5); p('#ff7a80', 2, 8, 19, 1); p('#97202f', 2, 12, 19, 1); p('#74bdf0', 11, 5, 6, 3); p('#d8364a', 5, 5, 6, 3); p('#1d1a24', 3, 12, 5, 4); p('#1d1a24', 15, 12, 5, 4); p('#7c8798', 5, 13, 1, 2); p('#7c8798', 17, 13, 1, 2); p('#fff2b8', 20, 9, 2, 2); p(on ? '#ffb03a' : '#8c5a1c', 6, 1, 5, 4); p(on ? '#fff6d0' : '#c98a1c', 7, 2, 2, 2); p('#4a5160', 2, 1, 1, 7); }));
  const beacon = [0, 1].map(on => sprite(18, 28, p => { p('#474d5c', 8, 14, 2, 10); p('#474d5c', 4, 24, 10, 2); p('#f2f5f6', 3, 9, 12, 8); p('#aeb6c4', 3, 15, 12, 2); mark(p, 7, 10); p('#e2506a', 7, 12, 5, 1); p('#e2506a', 8, 13, 3, 1); p('#e2506a', 9, 14, 1, 1); p(on ? '#7cf0b0' : '#2f7a58', 5, 3, 8, 6); p(on ? '#ffffff' : '#4fae80', 7, 4, 3, 2); }));
  const abomb = [0, 1].map(on => sprite(16, 18, p => { p('#4a3a58', 3, 4, 10, 10); p('#4a3a58', 2, 6, 12, 6); p('#7a6290', 4, 5, 4, 3); p('#8b93a5', 5, 8, 6, 5); p('#2a1a1e', 6, 9, 4, 3); p('#c98a1c', 7, 2, 2, 2); p(on ? '#ff7ad0' : '#7a2c5e', 6, 0, 4, 3); }));
  const lamp = sprite(20, 52, p => {
    p('#3b4152', 4, 6, 2, 43); p('#596178', 4, 6, 1, 43); p('#2a2e3b', 2, 47, 6, 3); p('#3b4152', 4, 4, 11, 2); p('#596178', 4, 4, 11, 1); p('#fff2b8', 11, 6, 6, 2);
  });
  const boom = sprite(20, 20, p => { // 起爆ボタンの絵
    const o = [[8, 0, 4, 20], [0, 8, 20, 4], [3, 3, 14, 14]]; o.forEach(r => p('#ff7a1f', ...r)); p('#ffc93c', 5, 5, 10, 10); p('#fff6d0', 8, 7, 5, 6);
  }, null);

  // ---- 爆炎のかたまり：色6段 × 大きさ16
  const PUFF = ['#fff8dc', '#ffdc5e', '#ff9426', '#dd4a1e', '#6b2f35', '#33293a'];
  const PUFH = ['#ffffff', '#fff3b0', '#ffc24a', '#ff7a2c', '#8a4242', '#463a4c'];
  const disc = (g, col, cx, cy, r) => { g.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r + r * .6 - y * y)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
  const puffOf = (pal, hi) => pal.map((col, s) => Array.from({ length: 17 }, (_, r) => {
    const c = mk(r * 2 + 3, r * 2 + 3), g = c.getContext('2d'); disc(g, col, r + 1, r + 1, r);
    if (r > 2) { g.globalCompositeOperation = 'source-atop'; disc(g, hi[s], r + 1 - (r >> 2), r + 1 - (r >> 2), Math.round(r * .62)); }
    return c;
  })), puff = puffOf(PUFF, PUFH);
  const fog = [12, 14, 16].map(r => { const c = mk(r * 2 + 3, r * 2 + 3), g = c.getContext('2d'); disc(g, '#6fd46a', r + 1, r + 1, r); g.globalCompositeOperation = 'source-atop'; disc(g, '#a5ef7c', r - 3, r - 3, r >> 1); return c; });
  const blood = sprite(8, 6, p => { p('#7c1a28', 1, 1, 6, 4); p('#a3242f', 2, 1, 4, 2); p('#7c1a28', 0, 2, 8, 2); }, null);

  // ---- 光（中心が明るい丸）
  const glow = col => { const c = mk(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, col + 'ff'); r.addColorStop(.35, col + 'aa'); r.addColorStop(1, col + '00'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; };
  const TAU2 = Math.PI * 2;
  const light = { hole: glow('#000000'), warm: glow('#ff8a2a'), red: glow('#ff2a2a'), lamp: glow('#ffb45a'), blue: glow('#4ab4ff') };

  // ---- 地面（夜の交差点）
  function ground(id, W, H) {
    const c = mk(W, H), g = c.getContext('2d'), R = rng(77), ri = n => R() * n | 0;
    const p = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const crack = (n, col) => { for (let k = 0; k < n; k++) { let x = ri(W), y = ri(H); for (let i = 0; i < 26; i++) { p(col, x, y, 1 + ri(2), 1); x += ri(3); y += ri(3) - 1; } } };
    const stain = n => { for (let k = 0; k < n; k++) g.drawImage(blood, ri(W), ri(H), 8 + ri(12), 5 + ri(6)); };
    const hazard = (x, y, w, h) => { p('#d9a62e', x, y, w, h); g.fillStyle = '#211d29'; for (let i = 0; i < w + h; i++) if (i % 12 < 6) for (let j = 0; j < h; j++) if (i - j >= 0 && i - j < w) g.fillRect(x + i - j, y + j, 1, 1); };
    if (id === 'base') { // 拠点：荒れ地の中の、柵で囲った敷地
      p('#3a4438', 0, 0, W, H); for (let i = 0; i < 9000; i++) p(['#32402f', '#46503c', '#404a34', '#2e3a30'][ri(4)], ri(W), ri(H), 1 + ri(3), 1); for (let i = 0; i < 90; i++) { const x = ri(W), y = ri(H); p('#26302a', x - 1, y + 3, 9, 2); p('#4f6644', x, y, 7, 4); p('#668254', x + 1, y - 1, 4, 2); }
      const X = 260, Y = 178, w = 312, h = 190; p('#6a604e', 392, Y + h - 6, 48, H); for (let i = 0; i < 700; i++) p(R() < .5 ? '#5c5344' : '#786d58', 392 + ri(46), Y + h + ri(H - Y - h), 2, 1);
      p('#57545f', X, Y, w, h); for (let y = 0; y < h; y += 24) for (let x = 0; x < w; x += 24) { p(R() < .2 ? '#514e5a' : '#5d5a66', X + x, Y + y, min(24, w - x), min(24, h - y)); p('#4a4753', X + x, Y + y + 23, 24, 1); p('#4a4753', X + x + 23, Y + y, 1, 24); }
      function min(a, b) { return a < b ? a : b; } p('#4a4753', X, Y + h - 1, w, 2);
      const post = (x, y) => { p('#17151f', x - 1, y + 14, 6, 2); p('#8a7a5c', x, y, 4, 15); p('#a8966f', x, y, 1, 15); }, rail = (x, y, n) => { for (const k of [3, 8]) { p('#6d5f48', x, y + k, n, 2); p('#a8966f', x, y + k, n, 1); } };
      rail(X, Y - 10, w); for (let x = X; x <= X + w; x += 24) post(x, Y - 12); rail(X, Y + h - 10, 118); rail(X + 194, Y + h - 10, 118); for (let x = X; x <= X + w; x += 24) if (x < X + 120 || x > X + 190) post(x, Y + h - 12); for (let y = Y - 12; y < Y + h - 12; y += 16) { post(X - 3, y); post(X + w, y); }
      hazard(X + 122, Y + h - 4, 70, 4); for (const [x, y, k] of [[214, 250, 3], [606, 216, 2], [600, 330, 3], [208, 330, 2]]) for (let i = 0; i < k; i++) { p('#17151f', x + i * 13 - 1, y - 1, 14, 13); p('#8d5a36', x + i * 13, y, 12, 11); p('#b57a4c', x + i * 13, y, 12, 3); p('#5e3b26', x + i * 13 + 5, y, 1, 11); }
      crack(14, '#2c342c'); return c;
    }
    if (id === 'factory') {
      for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) { // 鉄板の床
        const v = R(); p(v < .15 ? '#37444f' : v > .88 ? '#46545f' : '#3e4b56', x, y, 32, 32); p('#2c3741', x, y + 31, 32, 1); p('#2c3741', x + 31, y, 1, 32); p('#53636f', x, y, 31, 1);
        for (const [a, b] of [[3, 3], [27, 3], [3, 27], [27, 27]]) p('#66767f', x + a, y + b, 2, 1);
        if (v > .7 && v < .82) for (let i = 0; i < 10; i++) p('#2c3741', x + 5 + (i % 5) * 5, y + 9 + (i / 5 | 0) * 10, 3, 6);
      }
      for (const y of [28, 470]) { p('#232b33', 0, y, W, 16); for (let x = 0; x < W; x += 10) p('#323d47', x, y + 2, 7, 12); hazard(0, y - 5, W, 5); hazard(0, y + 16, W, 5); } // 止まったコンベア
      hazard(300, 200, 236, 4); hazard(300, 336, 236, 4); p('#2b3640', 304, 208, 228, 124); for (let y = 208; y < 332; y += 8) for (let x = 304; x < 532; x += 8) { p('#45545f', x, y, 7, 1); p('#38454f', x, y, 1, 7); } // 中央の足場
      for (const [x, y, r] of [[150, 220, 34], [690, 330, 30], [560, 90, 24], [250, 440, 26]]) for (let i = 4; i > 0; i--) { g.globalAlpha = .28; g.drawImage(puff[5][16], x - r * i / 4, y - r * i / 8, r * i / 2, r * i / 4); g.globalAlpha = 1; } // 油
      for (const [x, y] of [[64, 90], [720, 90], [64, 390], [720, 390]]) { p('#1f272e', x - 1, y - 1, 48, 38); p('#2f8a78', x, y, 46, 36); p('#1d5a56', x + 3, y + 3, 40, 30); for (let i = 0; i < 40; i++) p(R() < .5 ? '#49e0a0' : '#2fae84', x + 4 + ri(36), y + 4 + ri(28), 2 + ri(4), 1); hazard(x - 1, y + 36, 48, 4); } // 薬品のプール
      crack(12, '#27313a'); stain(18);
      for (let x = 0; x < W; x += 1) if (x % 40 < 38) { p('#5a6b78', x, 4, 1, 7); p('#8fa3b0', x, 5, 1, 1); p('#7a4a3a', x, 14, 1, 5); p('#5a6b78', x, H - 14, 1, 7); p('#8fa3b0', x, H - 13, 1, 1); } else { p('#2a343c', x, 3, 1, 9); p('#2a343c', x, 13, 1, 7); p('#2a343c', x, H - 15, 1, 9); } // 配管
      return c;
    }
    if (id === 'subway') {
      for (let y = 0; y < H; y += 12) for (let x = 0; x < W; x += 24) { const o = (y / 12 & 1) * 12, v = R(); p(v < .1 ? '#625c66' : v > .92 ? '#79727a' : '#6d6670', x - o, y, 24, 12); p('#565060', x - o, y + 11, 24, 1); p('#565060', x - o + 23, y, 1, 12); p('#827b82', x - o, y, 23, 1); }
      for (const ty of [176, 384]) { // 線路
        const y = ty - 28; p('#1b1824', 0, y, W, 52); for (let i = 0; i < 2600; i++) p(['#2c2836', '#39343f', '#242030'][ri(3)], ri(W), y + 3 + ri(46), 2, 1);
        for (let x = 4; x < W; x += 16) { p('#4b3930', x, y + 6, 7, 40); p('#614a3b', x, y + 6, 7, 1); } for (const r of [y + 13, y + 36]) { p('#a7adba', 0, r, W, 1); p('#6d7382', 0, r + 1, W, 2); p('#15131c', 0, r + 3, W, 1); }
        p('#0f0d15', 0, y, W, 4); p('#b9b2b4', 0, y - 3, W, 3); p('#b9b2b4', 0, y + 52, W, 2);
        for (const q of [y - 14, y + 57]) for (let x = 0; x < W; x += 8) { p('#d9a62e', x, q, 7, 7); p('#f4cd62', x + 1, q + 1, 2, 2); p('#f4cd62', x + 4, q + 1, 2, 2); p('#f4cd62', x + 1, q + 4, 2, 2); p('#f4cd62', x + 4, q + 4, 2, 2); } // 点字ブロック
      }
      for (const x of [240, 392, 544]) { p('#3a3442', x, 296, 46, 13); p('#8d5a36', x + 1, 294, 44, 9); p('#b57a4c', x + 1, 294, 44, 2); p('#5e3b26', x + 1, 298, 44, 1); } // ベンチ
      crack(20, '#4a4452'); stain(26); for (let k = 0; k < 70; k++) p(['#d8d2c4', '#8f9ab0', '#b8604a'][ri(3)], ri(W), 30 + ri(H - 60), 2 + ri(4), 1 + ri(2));
      for (const y of [0, H - 18]) { p('#2a2634', 0, y, W, 18); for (let x = 0; x < W; x += 12) { p('#c9c4bc', x, y + 2, 11, 6); p('#aea8a4', x + (x % 24 ? 0 : 0), y + 9, 11, 6); } p('#c4502a', 0, y + 7, W, 2); } // 壁のタイル
      for (let x = 60; x < W; x += 170) { p('#17151f', x, 1, 40, 15); p(['#5b6f9c', '#9c4d4a', '#4b7a6a'][x % 3], x + 2, 3, 36, 11); p('#ffe9b8', x + 6, 6, 18, 2); p('#ffe9b8', x + 6, 10, 26, 1); }
      return c;
    }
    if (id === 'park') { // 遊園地：色あせた石だたみと、屋台やテント
      for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) { const v = R(), o = (x / 16 + y / 16) & 1; p(v < .1 ? '#54465e' : o ? '#6a5870' : '#604f68', x, y, 16, 16); p('#4c3f56', x, y + 15, 16, 1); p('#4c3f56', x + 15, y, 1, 16); p('#78647c', x, y, 15, 1); }
      for (const [X, Y] of [[416, 270], [150, 176], [682, 176]]) for (let j = -66; j <= 66; j++) { const o = Math.sqrt(66 * 66 - j * j) * 1.1 | 0; for (let i = -o; i < o; i += 2) { const d = Math.hypot(i / 1.1, j), a = Math.floor((Math.atan2(j, i) + 3.1416) / .3927); if (R() > .06) p(d > 61 ? '#d9a62e' : d > 57 ? '#4c3f56' : a % 2 ? '#8c5672' : '#b09a98', X + i, Y + j, 2, 1); } }
      const tent = (x, y, c) => { p('#1c1628', x - 2, y + 40, 78, 6); for (let i = 0; i < 9; i++) { p(i % 2 ? '#e8dcc8' : c, x + i * 8, y + 16, 8, 26); p(i % 2 ? '#b0a498' : '#00000040', x + i * 8, y + 36, 8, 6); } for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) p(i % 2 ? '#fff3da' : c, x + 36 - j * 2.4 + i * j * .54 | 0, y + j, j * .56 + 1 | 0, 1); p('#2a1a30', x + 28, y + 22, 16, 20); };
      for (const [x, y, c] of [[24, 4, '#c4405e'], [230, 2, '#4a7ac0'], [530, 2, '#d08a2c'], [736, 4, '#4a9c6a'], [20, 470, '#4a7ac0'], [738, 470, '#c4405e']]) tent(x, y, c);
      for (const y of [58, 462]) for (let x = 0; x < W; x += 12) { p('#2a2036', x, y + Math.round(Math.sin(x / 26) * 4), 12, 1); p(['#ff5a8a', '#ffd24a', '#5ab4f0', '#5ae07a'][x / 12 & 3], x + 3, y + 1 + Math.round(Math.sin(x / 26) * 4), 5, 3); p(['#ff5a8a', '#ffd24a', '#5ab4f0', '#5ae07a'][x / 12 & 3], x + 4, y + 4 + Math.round(Math.sin(x / 26) * 4), 3, 2); }
      for (let i = 0; i < 260; i++) p(['#c4506e', '#c9a03a', '#4a86b0', '#4e9c68', '#c8bcb0'][ri(5)], ri(W), ri(H), 1 + ri(3), 1 + ri(2)); for (const [x, y] of [[70, 340], [756, 340], [330, 460], [500, 60]]) { p('#1c1628', x - 1, y + 5, 30, 8); p('#4a7a6a', x, y, 28, 9); p('#6aa08c', x, y, 28, 2); p('#2c4c44', x, y + 4, 28, 1); }
      crack(16, '#443850'); stain(28); return c;
    }
    if (id === 'snow') { // 雪山：上は崖、なだれの通り道が3本
      p('#c4d4e8', 0, 0, W, H); for (let i = 0; i < 9000; i++) p(['#b8cae2', '#d0deee', '#dce8f4', '#aec2dc'][ri(4)], ri(W), ri(H), 2 + ri(5), 1);
      for (const X of [210, 416, 622]) { for (let y = 40; y < H; y++) { const w = 50 + Math.round(Math.sin(y * .07 + X) * 2); p('#a4bad8', X - w, y, w * 2, 1); p('#8aa2c6', X - w, y, 3, 1); p('#e8f2fa', X + w - 2, y, 3, 1); } for (let i = 0; i < 420; i++) p(['#98b0d0', '#b4c8e0', '#c4d6ea'][ri(3)], X - 46 + ri(88), 60 + ri(H - 60), 1 + ri(2), 4 + ri(12)); }
      p('#5a6484', 0, 0, W, 34); for (let x = 0; x < W; x += 3) { const h = 26 + ri(14); p('#4a5272', x, 0, 3, h); p(R() < .4 ? '#6e7a9c' : '#5a6484', x, 0, 3, h - 8); } for (let x = 0; x < W; x++) p('#f0f6fc', x, 0, 1, 9 + Math.round(Math.sin(x * .05) * 4 + Math.sin(x * .13) * 2)); for (let i = 0; i < 90; i++) p('#e0eaf6', ri(W), 12 + ri(20), 4 + ri(8), 2);
      const pine = (x, y) => { p('#8ca4c8', x - 11, y + 20, 26, 5); p('#5a4030', x, y + 16, 4, 7); for (let j = 0; j < 4; j++) for (let k = 0; k < 7; k++) { p(k > 4 ? '#1f4a44' : '#2f6656', x + 2 - 2 - k - j, y + j * 5 - 6 + k, 4 + k * 2 + j * 2, 1); if (k < 2) p('#f0f6fc', x + 1 - k - j, y + j * 5 - 6 + k, 3 + k * 2 + j, 1); } };
      for (const [x, y] of [[20, 70], [52, 96], [28, 250], [112, 260], [30, 330], [130, 470], [300, 90], [322, 180], [512, 90], [496, 180], [318, 490], [520, 490], [786, 70], [762, 110], [800, 260], [712, 260], [806, 340], [700, 470], [16, 480], [806, 480]]) pine(x, y);
      for (const [x, y] of [[60, 380], [770, 380], [305, 290], [536, 290]]) { p('#8ca4c8', x - 2, y + 8, 26, 5); p('#6a7494', x, y, 20, 10); p('#8a94b4', x + 2, y - 2, 13, 6); p('#f0f6fc', x + 1, y - 4, 16, 4); }
      for (let k = 0; k < 26; k++) { let x = ri(W), y = 60 + ri(H - 80), a = R() * 6; for (let i = 0; i < 12; i++) { p('#92a8ca', x | 0, y | 0, 2, 3); a += (R() - .5) * .4; x += Math.cos(a) * 8; y += Math.sin(a) * 7; } } stain(26); return c;
    }
    if (id === 'final') { // 感染の巣：根におおわれた地下の実験室
      for (let y = 0; y < H; y += 24) for (let x = 0; x < W; x += 24) { const v = R(); p(v < .14 ? '#39364a' : v > .9 ? '#4c4860' : '#423e55', x, y, 24, 24); p('#322e42', x, y + 23, 24, 1); p('#322e42', x + 23, y, 1, 24); p('#524e68', x, y, 23, 1); }
      for (const [x, y] of [[60, 200], [700, 200], [200, 60], [560, 60], [60, 340], [700, 340]]) { p('#1a1726', x - 1, y - 1, 74, 34); p('#2d3f52', x, y, 72, 30); for (let i = 0; i < 3; i++) { p('#12202a', x + 4 + i * 23, y + 4, 18, 20); p(i % 2 ? '#2f8a78' : '#4a9c58', x + 6 + i * 23, y + 6, 14, 16); p('#9ff0c0', x + 8 + i * 23, y + 7, 2, 9); } p('#5a7288', x, y, 72, 2); } // 割れた培養槽
      { const y = 396; p('#17131f', 0, y, W, 52); for (let i = 0; i < 2600; i++) p(['#262031', '#332a3d', '#1f1a28'][ri(3)], ri(W), y + 3 + ri(46), 2, 1); for (let x = 4; x < W; x += 16) { p('#463442', x, y + 6, 7, 40); p('#5c4654', x, y + 6, 7, 1); } for (const r of [y + 13, y + 36]) { p('#a7adba', 0, r, W, 1); p('#6d7382', 0, r + 1, W, 2); p('#15131c', 0, r + 3, W, 1); } p('#0f0d15', 0, y, W, 4); hazard(0, y - 6, W, 5); hazard(0, y + 53, W, 5); } // 搬入用の線路
      const blob = (x, y, r, col) => { g.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.sqrt(r * r - j * j) * (.92 + R() * .12) | 0; g.fillRect(x - w, y + (j * .6 | 0), w * 2, 1); } };
      const vein = (x, y, a, n, w) => { for (let i = 0; i < n; i++) { const q = Math.max(1, w * (1 - i / n) | 0); p('#2a1026', x, y + 1, q + 2, q + 1); p('#6b2a4c', x, y, q + 1, q); if (i % 3 === 0) p('#a14a72', x, y, Math.max(1, q >> 1), 1); x += Math.cos(a) * 3; y += Math.sin(a) * 2.4; a += (R() - .5) * .7; if (w > 3 && R() < .05) vein(x, y, a + (R() < .5 ? 1 : -1), (n - i) * .6 | 0, w * .6); } };
      for (let i = 0; i < 20; i++) vein(416 + Math.cos(i) * 40, 150 + Math.sin(i) * 20, i * TAU2 / 20 + R() * .3, 60 + ri(70), 6); for (const [x, y, a] of [[0, 260, 0], [W, 280, 3.1], [0, 40, .6], [W, 40, 2.5], [120, H, -1.2], [700, H, -1.9]]) vein(x, y, a, 60, 6);
      for (const [r, col] of [[78, '#2a1026'], [70, '#4a1c3a'], [58, '#6b2a4c'], [40, '#4a1c3a'], [26, '#1a0a18']]) blob(416, 150, r, col); for (let i = 0; i < 40; i++) { const a = R() * TAU2, q = 34 + ri(34); const x = 416 + Math.cos(a) * q | 0, y = 150 + Math.sin(a) * q * .6 | 0; p('#a14a72', x, y, 3, 2); p('#e08aa8', x, y, 1, 1); } // 巣の中心
      for (let i = 0; i < 46; i++) { const x = ri(W), y = ri(H); if (y > 385 && y < 455) continue; p('#2a1026', x - 1, y + 2, 9, 4); p('#8a3a62', x, y, 7, 5); p('#ffb03a', x + 2, y + 1, 3, 3); p('#fff0a8', x + 2, y + 1); } // 卵
      crack(16, '#2c2839'); stain(30); return c;
    }
    const RX = [356, 476], RY = [204, 324];
    p('#4b4a5c', 0, 0, W, H);
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) { // 歩道のタイル
      const v = R(); p(v < .12 ? '#454456' : v > .9 ? '#535266' : '#4b4a5c', x, y, 16, 16); p('#3f3e50', x, y + 15, 16, 1); p('#3f3e50', x + 15, y, 1, 16); p('#57566a', x, y, 15, 1);
    }
    for (const [x, y, w, h] of [[56, 60, 208, 110], [548, 60, 224, 110], [56, 366, 224, 96], [548, 366, 128, 96]]) { // 芝生
      p('#33324a', x - 2, y - 2, w + 4, h + 4); p('#62617a', x - 2, y - 2, w + 4, 1); p('#2f5140', x, y, w, h);
      for (let i = 0; i < w * h / 26; i++) { const a = x + ri(w - 2), b = y + 1 + ri(h - 3), k = R(); p(k < .5 ? '#284636' : '#3c644a', a, b, 1 + ri(2), 1); if (k > .9) p('#4d7a55', a, b - 1, 1, 2); }
    }
    const asphalt = (x, y, w, h) => { p('#2e2d3c', x, y, w, h); for (let i = 0; i < w * h / 22; i++) p(R() < .5 ? '#363546' : '#272633', x + ri(w), y + ri(h), 1 + ri(2), 1); };
    asphalt(0, RY[0], W, RY[1] - RY[0]); asphalt(RX[0], 0, RX[1] - RX[0], H);
    const curb = (x, y, w, h) => { p('#77768c', x, y, w, h); }; // 縁石
    for (const y of [RY[0] - 3, RY[1]]) { curb(0, y, RX[0], 3); curb(RX[1], y, W, 3); p('#201f2b', 0, y + (y < 210 ? 3 : -1), RX[0], 1); p('#201f2b', RX[1], y + (y < 210 ? 3 : -1), W, 1); }
    for (const x of [RX[0] - 3, RX[1]]) { curb(x, 0, 3, RY[0]); curb(x, RY[1], 3, H); }
    const worn = (x, y, w, h, col = '#a9a7ad') => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (R() > .16) p(col, x + i, y + j); };
    for (let x = 6; x < W; x += 34) if (x < RX[0] - 48 || x > RX[1] + 26) worn(x, 262, 18, 3, '#c79a3c');
    for (let y = 6; y < H; y += 34) if (y < RY[0] - 48 || y > RY[1] + 26) worn(414, y, 3, 18, '#c79a3c');
    for (let y = RY[0] + 8; y < RY[1] - 8; y += 14) { worn(RX[0] - 32, y, 22, 7); worn(RX[1] + 10, y, 22, 7); } // 横断歩道
    for (let x = RX[0] + 8; x < RX[1] - 8; x += 14) { worn(x, RY[0] - 32, 7, 22); worn(x, RY[1] + 10, 7, 22); }
    for (const [x, y] of [[300, 300], [540, 226], [388, 60], [450, 462]]) { disc(g, '#1f1e29', x, y, 7); disc(g, '#444357', x, y, 5); p('#2a2938', x - 4, y - 1, 9, 1); p('#2a2938', x - 4, y + 2, 9, 1); }
    for (let k = 0; k < 26; k++) { let x = ri(W), y = ri(H); for (let i = 0; i < 26; i++) { p('#211f2c', x, y, 1 + ri(2), 1); x += ri(3); y += ri(3) - 1; } } // ひび
    for (let k = 0; k < 60; k++) { const x = ri(W), y = 34 + ri(H - 60); p(['#b9b4a4', '#7d8aa0', '#8c5a4a'][ri(3)], x, y, 2 + ri(3), 1 + ri(2)); p('#1f1e29', x, y + 2, 3, 1); } // ごみ
    for (let k = 0; k < 14; k++) g.drawImage(blood, ri(W), ri(H), 8 + ri(12), 5 + ri(6));
    // まわりのバリケード（土のう）
    const bag = (x, y) => { p('#17151f', x, y + 7, 13, 2); p('#8a7a5c', x, y + 1, 12, 6); p('#a8966f', x + 1, y + 1, 9, 2); p('#5f523f', x, y + 6, 12, 1); p('#5f523f', x + 11, y + 2, 1, 4); };
    for (let x = -4; x < W; x += 12) { if (x > RX[0] - 8 && x < RX[1] - 4) continue; bag(x, 4); bag(x + 6, 10); bag(x, H - 20); bag(x + 6, H - 13); }
    for (let y = 16; y < H - 20; y += 7) { if (y > RY[0] - 6 && y < RY[1] - 4) continue; bag(y % 2 ? 2 : 6, y); bag(W - (y % 2 ? 16 : 20), y); }
    return c;
  }

  // ---- 探索の街。かべは建物の屋根と正面の壁、それ以外は道路
  function town(st) {
    const W = st.w, H = st.h, C = 32, M = st.map, c = mk(W, H), g = c.getContext('2d'), R = rng(41), ri = n => R() * n | 0, p = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const sea = (y0, h) => { p('#16324a', 0, y0, W, h); for (let i = 0; i < W * h / 700; i++) p(R() < .5 ? '#2a5674' : '#3f7a9a', ri(W), y0 + ri(h), 5 + ri(12), 1); };
    if (st.look === 'mall') { // モール：つやのある床と、店の床
      for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) { const a = (x + y) / 32 % 2; p(a ? '#4c4658' : '#453f51', x, y, 32, 32); p(a ? '#5a5468' : '#514b5f', x, y, 32, 1); p('#38333f', x, y + 31, 32, 1); if (R() < .3) p('#5f596e', x + 6 + ri(12), y + 5 + ri(16), 8, 1); }
      const X = 14.5 * C, Y = 7.5 * C, w = 15 * C, h = 13 * C; p('#6a4a3c', X, Y, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) p((x + y) / 16 % 2 ? '#6f5042' : '#644638', X + x, Y + y, 16, 16); p('#c79a3c', X, Y, w, 2); p('#c79a3c', X, Y + h - 2, w, 2); p('#c79a3c', X, Y, 2, h); p('#c79a3c', X + w - 2, Y, 2, h); // 広場
      for (const [x, y, w2, h2, a, b] of [[4, 4, 8, 6, '#3f5560', '#384c57'], [32, 18, 8, 6, '#5a4a60', '#504156']]) { p(b, x * C, y * C, w2 * C, h2 * C); for (let j = 0; j < h2 * 2; j++) for (let i = 0; i < w2 * 2; i++) p((i + j) % 2 ? a : b, x * C + i * 16, y * C + j * 16, 15, 15); }
      for (let i = 0; i < 90; i++) p(['#8fb8d0', '#b9b4a4', '#c4506a'][ri(3)], ri(W), ri(H), 1 + ri(3), 1 + ri(2)); // ガラス
    } else if (st.look === 'bridge') { // 橋：上下は海、まん中は道路
      p('#34343f', 0, 0, W, H); for (let i = 0; i < 52000; i++) p(R() < .5 ? '#3c3c49' : '#2b2b35', ri(W), ri(H), 1 + ri(2), 1);
      for (let x = 0; x < W; x += 160) { p('#1c1c26', x, 64, 3, H - 128); p('#4a4a58', x + 3, 64, 1, H - 128); } // 継ぎ目
      for (const y of [6, 10, 14]) for (let x = 10; x < W; x += y === 10 ? 1 : 52) if (y === 10) { if (R() > .1) { p('#c79a3c', x, y * C - 3, 1, 2); p('#c79a3c', x, y * C + 2, 1, 2); } } else for (let i = 0; i < 26; i++) if (R() > .15) p('#a9a7ad', x + i, y * C, 1, 3);
      sea(0, 58); sea(H - 58, 58); for (const y of [56, H - 70]) { p('#14121d', 0, y + 12, W, 5); p('#77768c', 0, y, W, 4); p('#5a5a6c', 0, y + 4, W, 8); for (let x = 8; x < W; x += 24) { p('#9a9ab0', x, y - 8, 3, 10); p('#c4c4d4', x, y - 8, 1, 10); } p('#9a9ab0', 0, y - 8, W, 2); } // 手すり
    } else {
    p('#2e2d3c', 0, 0, W, H); for (let i = 0; i < 52000; i++) p(R() < .5 ? '#363546' : '#272633', ri(W), ri(H), 1 + ri(2), 1);
    const pave = (x, y, w, h) => { p('#77768c', x - 3, y - 3, w + 6, h + 6); for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 16) { p(R() < .14 ? '#454456' : '#4b4a5c', x + i, y + j, 16, 16); p('#3f3e50', x + i, y + j + 15, 16, 1); p('#3f3e50', x + i + 15, y + j, 1, 16); } };
    for (const [x, y, w, h] of [[6, 5, 9, 8], [20, 5, 10, 8], [35, 5, 11, 8], [6, 18, 9, 8], [20, 18, 10, 8], [35, 18, 11, 8]]) pave(x * C - 14, y * C - 14, w * C + 28, h * C + 28); // 歩道
    for (const [y] of [[3], [15.5], [28.5]]) for (let x = 6; x < W; x += 34) if (![3.5, 17.5, 32.5, 48.5].some(k => Math.abs(x - k * C) < 80)) for (let j = 0; j < 3; j++) for (let i = 0; i < 18; i++) if (R() > .2) p('#c79a3c', x + i, y * C + j);
    for (const x of [3.5, 17.5, 32.5, 48.5]) for (let y = 6; y < H; y += 34) if (![3, 15.5, 28.5].some(k => Math.abs(y - k * C) < 84)) for (let j = 0; j < 18; j++) for (let i = 0; i < 3; i++) if (R() > .2) p('#c79a3c', x * C + i, y + j);
    for (const x of [17.5, 32.5]) for (const y of [15.5, 28.5]) for (const s of [-1, 1]) for (let k = -4; k < 5; k++) for (let j = 0; j < 22; j++) for (let i = 0; i < 7; i++) if (R() > .25) { p('#a9a7ad', x * C + k * 14 + i, y * C + s * 82 + j - 11); p('#a9a7ad', x * C + s * 82 + j - 11, y * C + k * 14 + i); }
    { const x = 23 * C, y = 5 * C, w = 7 * C, h = 8 * C; p('#2f5140', x, y, w, h); p('#2f5140', 20 * C, 8 * C, 3 * C, 5 * C); for (let i = 0; i < 2600; i++) p(R() < .5 ? '#284636' : '#3c644a', 20 * C + ri(10 * C - 2), (R() < .7 ? 8 * C + ri(5 * C - 1) : y + ri(3 * C)), 1 + ri(2), 1); p('#57545f', 25 * C, y, 40, h); p('#4a4753', 25 * C, y, 1, h); } // 公園
    for (const [x, y, w, h, a, b] of [[7, 19, 7, 6, '#5d5a66', '#524f5b'], [36, 6, 9, 6, '#4a5560', '#3f4953']]) { p(b, x * C, y * C, w * C, h * C); for (let j = 0; j < h * 2; j++) for (let i = 0; i < w * 2; i++) p((i + j) % 2 ? a : b, (x + i / 2) * C, (y + j / 2) * C, 15, 15); } // 店と倉庫の床
    for (let i = 0; i < 5; i++) { p('#1f1e29', (8 + i * 1.1) * C, 19.3 * C, 26, 10); p('#8d5a36', (8 + i * 1.1) * C, 19.2 * C, 26, 9); p('#c4302b', (8 + i * 1.1) * C + 3, 19.2 * C + 2, 5, 5); p('#ffc93c', (8 + i * 1.1) * C + 11, 19.2 * C + 2, 5, 5); }
    { const y = 30.6 * C; p('#1b3a52', 36 * C, y, W, H); for (let i = 0; i < 400; i++) p(R() < .5 ? '#2a5674' : '#3f7a9a', 36 * C + ri(W - 36 * C), y + 3 + ri(H - y), 5 + ri(9), 1); p('#b9b2b4', 36 * C, y - 4, W, 4); p('#d9a62e', 36 * C, y - 8, W, 3); } // 港
    }
    const car = (x, y, col, dk) => { p('#1a1924', x - 1, y + 3, 46, 19); p(col, x, y, 44, 19); p(dk, x, y + 14, 44, 5); p('#1f2a3a', x + 9, y + 3, 8, 11); p('#1f2a3a', x + 30, y + 3, 6, 11); p('#8fa3b8', x + 10, y + 3, 2, 5); p('#0f0e16', x + 5, y + 18, 8, 3); p('#0f0e16', x + 31, y + 18, 8, 3); };
    if (st.look === 'street') for (const [x, y, a, b] of [[250, 470, '#9c4d4a', '#6f3339'], [700, 840, '#5b6f9c', '#3f4d74'], [1090, 250, '#c3b9a0', '#8e8573'], [120, 330, '#4b7a6a', '#33574e'], [1180, 60, '#c2622a', '#87401f'], [900, 60, '#7b5a8c', '#573f68']]) car(x, y, a, b); // 乗り捨てられた車（飾り）
    const y0 = M.sea ? 76 : 0, RY = () => y0 + ri(H - y0 * 2); for (let k = 0; k < 60; k++) { let x = ri(W), y = RY(); for (let i = 0; i < 26; i++) { p('#211f2c', x, y, 1 + ri(2), 1); x += ri(3); y += ri(3) - 1; } } for (let k = 0; k < 170; k++) p(['#b9b4a4', '#7d8aa0', '#8c5a4a'][ri(3)], ri(W), RY(), 2 + ri(3), 1 + ri(2)); for (let k = 0; k < 46; k++) g.drawImage(blood, ri(W), RY(), 8 + ri(12), 5 + ri(6));
    const RC = [['#6a4a4a', '#54383c', '#8a5a50', '#5f3b38'], ['#4a5a74', '#3a475e', '#66789a', '#46546f'], ['#5f6a52', '#4a543f', '#8a9a6a', '#5e6a4c'], ['#6d5a78', '#54445e', '#8f7a9c', '#665272']];
    M.walls.forEach(([x, y, w, h, kind], n) => { // 建物
      if (kind === 'plant') { const X = x * C, Y = y * C, a = w * C, b = h * C; p('#14121d', X + 1, Y + 3, a, b); p('#8a7a6a', X, Y, a, b); p('#b0a08c', X, Y, a, 2); p('#5e5248', X, Y + b - 9, a, 9); p('#2a4a34', X + 4, Y + 4, a - 8, b - 15); for (let i = 0; i < 70; i++) p(['#3c7048', '#58965a', '#2f5a3c', '#7ab86a'][ri(4)], X + 4 + ri(a - 14), Y + 1 + ri(b - 20), 3 + ri(5), 3 + ri(4)); return; } // 植えこみ
      if (kind === 'bus') { const X = x * C, Y = y * C, a = w * C, b = h * C, [m, d, l] = [['#b0803a', '#7a5426', '#dcae5e'], ['#4f7088', '#344c60', '#7a9cb4'], ['#8a4550', '#5c2c38', '#b86a74']][n % 3]; p('#14121d', X, Y + 4, a + 2, b); p(m, X, Y, a, b - 4); p(l, X, Y, a, 3); p(d, X, Y + b - 24, a, 20); p('#1f2a3a', X + 5, Y + b - 21, a - 10, 9); for (let i = 18; i < a - 8; i += 16) p(d, X + i, Y + b - 21, 2, 9); p('#5a7a94', X + 7, Y + b - 20, 6, 3); p('#0f0e16', X + 10, Y + b - 6, 14, 7); p('#0f0e16', X + a - 26, Y + b - 6, 14, 7); for (let i = 12; i < b - 30; i += 9) p(d, X + 6, Y + i, a - 12, 1); return; } // 横倒しのバス
      const X = x * C, Y = y * C, w1 = w * C, h1 = h * C, [r1, r2, f1, f2] = RC[n % 4], thin = w === 1 || h === 1, F = Math.min(22, h1 - 6);
      p('#14121d', X, Y + 2, w1 + 3, h1 + 3); p(r1, X, Y, w1, h1 - F); for (let j = 6; j < h1 - F; j += 8) p(r2, X, Y + j, w1, 1); p(f1, X, Y, w1, 2); p(f1, X, Y, 2, h1 - F); p(r2, X + w1 - 3, Y, 3, h1 - F);
      p(f2, X, Y + h1 - F, w1, F); p('#1a1826', X, Y + h1 - F, w1, 2); p('#1a1826', X, Y + h1 - 1, w1, 1);
      if (!thin) { for (let i = 10; i < w1 - 14; i += 20) { const lit = R() < .22; p('#1a1826', X + i - 1, Y + h1 - F + 5, 12, 11); p(lit ? '#ffdc8a' : '#2b3650', X + i, Y + h1 - F + 6, 10, 9); p(lit ? '#c98a1c' : '#3f4d74', X + i + 5, Y + h1 - F + 6, 1, 9); } for (let i = 0; i < w * h / 8; i++) { const a = X + 10 + ri(w1 - 40), b = Y + 10 + ri(Math.max(1, h1 - F - 34)); p('#1f1d2a', a, b + 3, 20, 13); p('#8b93a5', a, b, 19, 12); p('#5a6172', a + 3, b + 3, 6, 6); p('#5a6172', a + 11, b + 3, 6, 6); } }
      else if (h === 1) for (let i = 4; i < w1 - 4; i += 12) p(f1, X + i, Y + h1 - F + 5, 8, 6);
    });
    if (st.look === 'street') for (const [x, y, t] of [[14 * C + 4, 19 * C + 2, '#c4302b'], [38 * C, 12 * C + 2, '#d9a62e']]) p(t, x, y, 24, 6);
    return c;
  }
  const wreck = sprite(36, 24, p => { p('#8a4a3a', 2, 8, 32, 10); p('#b86a4a', 2, 8, 32, 2); p('#5c2c28', 2, 15, 32, 3); p('#8a4a3a', 9, 2, 16, 7); p('#b86a4a', 9, 2, 16, 1); p('#1f2a3a', 11, 4, 5, 4); p('#1f2a3a', 18, 4, 5, 4); p('#5a7a94', 11, 4, 2, 2); p('#0f0e16', 5, 16, 7, 6); p('#0f0e16', 24, 16, 7, 6); p('#6d7588', 7, 18, 3, 2); p('#6d7588', 26, 18, 3, 2); p('#ffc93c', 14, 11, 7, 5); p('#2a1a1e', 17, 12, 1, 2); p('#2a1a1e', 17, 15, 1, 1); p('#ff9426', 32, 10, 2, 3); });
  const bell = [0, 1].map(on => sprite(18, 30, p => { p('#474d5c', 8, 14, 2, 14); p('#2f3440', 5, 26, 8, 2); p('#5a6172', 2, 1, 14, 14); p('#c4302b', 3, 2, 12, 12); p(on ? '#ffd24a' : '#e23b32', 4, 3, 10, 10); p('#8c1f28', 7, 6, 4, 4); p(on ? '#ffffff' : '#ff8a72', 5, 4, 3, 2); p('#ffd24a', 12, 13, 3, 2); }));
  const crate = [[16, 14], [24, 20]].map(([w, h]) => sprite(w + 2, h + 2, p => { p('#8d5a36', 1, 1, w, h); p('#b57a4c', 1, 1, w, h * .3 | 0); p('#5e3b26', 1, h * .3 | 0, w, 1); p('#5e3b26', 1, h - 2, w, 2); p('#ffc93c', (w >> 1) - 1, (h * .3 | 0) + 1, 4, 4); p('#5e3b26', 3, 1, 1, h); p('#5e3b26', w - 2, 1, 1, h); }));
  const barricade = sprite(34, 46, p => { p('#4a3a34', 1, 26, 32, 18); for (const [x, y, w, c] of [[1, 14, 32, '#8d5a36'], [1, 22, 32, '#7a4c2e'], [1, 30, 32, '#8d5a36'], [1, 38, 32, '#6b4028']]) { p(c, x, y, w, 6); p('#b57a4c', x, y, w, 1); p('#3b2418', x, y + 5, w, 1); } p('#5a6172', 5, 8, 4, 36); p('#8b93a5', 5, 8, 1, 36); p('#5a6172', 25, 8, 4, 36); p('#8b93a5', 25, 8, 1, 36); p('#c4302b', 12, 18, 10, 10); p('#ffe9b8', 14, 22, 6, 2); for (let i = 2; i < 32; i += 6) { p('#aeb6c4', i, 11, 3, 1); p('#aeb6c4', i + 1, 10, 1, 3); } });
  const truck = sprite(64, 36, p => { p('#4f6a4a', 2, 4, 40, 22); p('#7d9a6c', 2, 4, 40, 3); p('#35482f', 2, 21, 40, 5); p('#ffe9b8', 14, 11, 14, 7); p('#4f6a4a', 20, 13, 2, 3); p('#5e7a56', 43, 9, 18, 17); p('#8fb080', 43, 9, 18, 2); p('#9fd4ff', 50, 12, 10, 7); p('#e9f6ff', 51, 12, 3, 5); p('#fff2b8', 60, 21, 2, 3); p('#2a2e3b', 2, 26, 60, 3); for (const x of [6, 18, 46]) { p('#14121d', x, 24, 10, 10); p('#6d7588', x + 3, 27, 4, 4); } });

  // ---- ロゴ「ZONDOKAN」。文字は 0〜1 の線で持ち、太い線で描いてドットに直す。1つ目のOはゾンビの顔、2つ目のOは火のついたドラム缶
  const LOGO = {Z:[[0,0,1,0,0,1,1,1]],O:[[.0,0,1,0,1,1,0,1,'z']],N:[[0,1,0,0,1,1,1,0]],D:[[0,0,.62,0,1,.3,1,.7,.62,1,0,1,'z']],K:[[0,0,0,1],[1,0,.08,.5,1,1]],A:[[0,1,.5,0,1,1],[.2,.7,.8,.7]]};
  function logo() {
    const row = (str, x, y, w, h, t, gap) => [...str].map((ch, i) => ({ ch, x: x + i * (w + gap), y, w, h, t })).filter(o => o.ch !== ' '), P = g => (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const ring = (p, m, c, r) => { for (const [x, y] of m) p(c, x - r, y - r, r * 2 + 1, r * 2 + 1); };
    const mask=(W,H,list)=>{const c=mk(W,H),g=c.getContext('2d',{willReadFrequently:true}),out=[];list.forEach((o,i)=>{g.clearRect(0,0,W,H);g.save();g.translate(o.x+o.w/2,o.y+o.h/2);g.rotate(o.a||0);g.translate(-o.w/2,-o.h/2);g.lineWidth=o.t;g.lineJoin='miter';g.miterLimit=o.ch==='O'||o.ch==='D'?3:2.2;g.lineCap='butt';const q=o.t/2;
 for(const s of LOGO[o.ch]){const z=s[s.length-1]==='z',n=z?s.length-1:s.length;g.beginPath();for(let k=0;k<n;k+=2){let x=q+s[k]*(o.w-o.t),y=q+s[k+1]*(o.h-o.t);const horiz=(o.ch==='Z'||(o.ch==='A'&&s.length===4));if(!z&&!horiz){if(s[k+1]===0&&!(o.ch==='A'&&k===2)&&!(o.ch==='N'&&k===2))y=0;if(s[k+1]===1&&!(o.ch==='N'&&k===4))y=o.h}if(o.ch==='Z'){if(k===0)x=0;if(k===6)x=o.w}k?g.lineTo(x,y):g.moveTo(x,y)}if(z)g.closePath();g.stroke()}
 g.restore();const d=g.getImageData(0,0,W,H).data;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>120)out.push([x,y,i,(y-o.y)/o.h,(x-o.x)/o.w])});return out};
  const c=mk(231,72),p=P(c.getContext('2d')),L=[...row('Z N',4,18,25,34,8,3),...row('D KAN',89,12,25,42,9,3)],m=mask(231,72,L),R=rng(9),set=new Set(m.map(q=>q[0]+','+q[1]));
  const drip=[];for(const[x,y,i]of m)if(i<2&&!set.has(x+','+(y+1))&&y>44&&R()<.24){const n=3+R()*9|0;for(let k=1;k<=n;k++)drip.push([x,y+k,i,.9,0]);drip.push([x+1,y+1,i,.9,0],[x-1,y+1,i,.9,0])}
  ring(p,[...m,...drip],'#0d0a16',2);for(const[x,y]of m)p('#0d0a16',x-1,y+3,3,1);
  for(const[x,y,i,v]of m){p(i<2?(v<.2?'#d8f58a':v<.6?'#8acb4a':'#4f8f3a'):(v<.22?'#fff3c0':v<.55?'#ffc23c':v<.8?'#ff8a2a':'#dd4a1e'),x,y)}for(const[x,y]of drip)p('#4f8f3a',x,y);
  for(const[x,y,i,v]of m)if(i<2&&R()<.035)p('#2f6a34',x,y,2,1);else if(i>1&&!set.has((x-1)+','+y)&&v>.2)p('#fff3c0',x,y);
  // ゾンビの顔（O）
  {const X=31,Y=16;p('#0d0a16',X-1,Y+1,30,36);p('#0d0a16',X+1,Y-1,26,40);p('#7fae5a',X+1,Y+3,26,32);p('#9ac86c',X+3,Y+2,22,30);p('#5a8a48',X+1,Y+28,26,7);p('#3a2a34',X+1,Y+1,26,7);for(const[a,b]of[[3,8],[8,8],[14,8],[20,8],[24,8]])p('#3a2a34',X+a,Y+b,3,2+a%3);
   p('#0d0a16',X+5,Y+14,8,8);p('#0d0a16',X+16,Y+14,8,8);p('#ffe45a',X+7,Y+16,4,4);p('#ffe45a',X+18,Y+16,4,4);p('#ff4a3d',X+9,Y+18,2,2);p('#ff4a3d',X+18,Y+18,2,2);p('#3a1220',X+6,Y+26,17,6);for(let k=0;k<4;k++)p('#f4ecd0',X+7+k*4,Y+(k%2?29:26),3,3);p('#4a6a34',X+17,Y+10,8,1);for(const q of [18,21,24])p('#3a2a34',X+q,Y+9,1,3)}
  // ドラム缶（O）
  {const X=117,Y=10;p('#0d0a16',X-2,Y-1,29,48);p('#e2383a',X,Y+1,25,44);p('#ff7a5a',X+3,Y+1,4,44);p('#98202c',X+19,Y+1,6,44);p('#ffb08a',X+1,Y+1,23,3);for(const k of[14,30]){p('#7a1622',X,Y+k,25,2);p('#ff8a6a',X,Y+k-1,25,1)}for(let j=0;j<12;j++)for(let k=0;k<25;k++)p((k+j)%10<5?'#ffd24a':'#1c1420',X+k,Y+17+j);
   for(let k=0;k<9;k++)p('#e8dcc0',X+14+k*.8,Y-1-k*.6,2,1);const s=[X+23,Y-7];p('#ff8a2a',s[0]-4,s[1]-1,9,3);p('#ff8a2a',s[0]-1,s[1]-4,3,9);p('#fff6c8',s[0]-1,s[1]-1,3,3);for(const[a,b]of[[-4,-4],[4,-4],[4,4],[-4,3]])p('#ffd24a',s[0]+a,s[1]+b)}
  return c
  }
  // 遊園地と雪山の仕掛け。merry＝[一覧用の絵, 台, 屋根]、horse＝[色×(手前・奥)]
  const horse = [['#f4f0f8', '#b8b0c8', '#ff5a8a'], ['#ffd8a0', '#c08a4a', '#5ab4f0'], ['#8a6ad0', '#54408c', '#ffd24a']].flatMap(([c, d, s]) => [[c, d, s], [d, '#3a3450', d]]).map(([c, d, s]) => sprite(17, 17, p => { p(c, 4, 6, 9, 5); p(d, 4, 9, 9, 2); p(c, 11, 2, 3, 6); p(c, 13, 3, 3, 3); p(d, 10, 2, 2, 5); p('#1c1420', 13, 3); p(c, 4, 11, 2, 4); p(c, 11, 11, 2, 3); p(d, 7, 11, 2, 3); p(d, 2, 6, 2, 5); p(s, 7, 5, 4, 3); }));
  const merryBase = sprite(64, 28, p => { for (let j = 0; j < 22; j++) { const w = Math.round(30 * Math.sqrt(1 - ((j - 9) / 13) ** 2)) || 4; p(j > 16 ? '#7a2c5e' : '#e8c8a0', 32 - w, 2 + j, w * 2, 1); if (j > 16) for (let i = 0; i < w * 2; i += 8) p('#ffd24a', 32 - w + i, 2 + j, 4, 1); } for (let i = 0; i < 6; i++) p('#c89a70', 8 + i * 9, 6 + i % 2 * 4, 5, 1); });
  const merryTop = sprite(72, 34, p => { for (let j = 0; j < 20; j++) { const w = 5 + Math.round(j * 1.55); for (let i = 0; i < 8; i++) p(i % 2 ? '#fff3da' : j > 15 ? '#c4305e' : '#ff5a8a', 36 - w + Math.round(i * w / 4), 5 + j, Math.ceil(w / 4), 1); } for (let i = 0; i < 9; i++) p(i % 2 ? '#ffd24a' : '#fff3da', 2 + i * 8 - (i > 7 ? 1 : 0), 25, i > 7 ? 5 : 8, 5 + i % 2 * 2); p('#ffd24a', 34, 1, 4, 5); });
  const merry = [sprite(72, 74, p => { }), merryBase, merryTop]; { const g = merry[0].getContext('2d'); g.drawImage(merryBase, 4, 46); g.fillStyle = '#ffd24a'; g.fillRect(34, 28, 4, 28); g.drawImage(horse[0], 10, 38); g.drawImage(horse[2], 44, 40); g.drawImage(horse[4], 27, 44); g.drawImage(merryTop, 0, 0); }
  const cornice = sprite(100, 40, p => { for (let x = 1; x < 99; x++) { const h = 16 + Math.round(Math.sin(x * .16) * 4 + Math.sin(x * .41) * 2), t = 7 - Math.round(Math.sin(x / 99 * 3.14) * 5); p('#ffffff', x, t, 1, h - t + 4); p('#d4e4f6', x, h, 1, 7); p('#8fb0d8', x, h + 6, 1, 5 + (x * 7 % 5)); } for (const x of [22, 47, 73]) { p('#6a90c0', x, 12, 1, 8); p('#6a90c0', x + 1, 18, 1, 9); p('#6a90c0', x - 1, 25, 1, 5); } });
  return { mk, rng, sprite, mark, merry, horse, cornice, bosses, wreck, bell, town, crate, barricade, truck, root, rcar, beacon, abomb, decoy, pfence, res, build, missile, heart, boot, scrap, gas, ice, jet, magnet, snare, turret, tgun, spikes, post, car, fog, zombie, zombies, dead, deadOf, player, players, gun, barrel, siren, mine, lamp, boom, puff, puffOf, blood, light, ground, logo };
})();
