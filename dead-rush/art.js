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
  const flip = c => { const o = mk(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; };
  const tint = (c, col) => { const o = mk(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return o; };
  const set = c => { const l = flip(c); return { r: c, l, wr: tint(c, '#fff'), wl: tint(l, '#fff') }; };

  // ---- ゾンビ（20x24、足もとは x=9,y=22）
  const ZP = [
    { s: '#7fa35c', d: '#567a45', h: '#2d2630', c: '#5b6f9c', cd: '#3f4d74', p: '#3a3444' },
    { s: '#93ab6b', d: '#66804c', h: '#5a3b2a', c: '#9c4d4a', cd: '#6f3339', p: '#2f3a4e' },
    { s: '#6f9a72', d: '#4a7056', h: '#1f1d28', c: '#c3b9a0', cd: '#8e8573', p: '#4b3b35' },
    { s: '#86a052', d: '#5e763c', h: '#7a7480', c: '#4b7a6a', cd: '#33574e', p: '#393245' },
    { s: '#a0ad7c', d: '#737f58', h: '#8c5a2e', c: '#7b5a8c', cd: '#573f68', p: '#26303f' },
  ];
  const LEG = [[5, 4, 10, 4], [4, 4, 11, 3], [5, 4, 10, 4], [6, 3, 9, 4]];
  const zombie = ZP.map((c, k) => [0, 1, 2, 3].map(f => set(sprite(20, 24, p => {
    const b = f & 1, [lx, lh, rx, rh] = LEG[f], a = f === 1 ? 1 : f === 3 ? -1 : 0;
    p(c.p, lx, 16, 3, lh); p(c.p, rx, 16, 3, rh); p('#191522', lx, 16 + lh, 4, 2); p('#191522', rx, 16 + rh, 4, 2);
    p(c.s, 13, 10 + b + a, 5, 2); p(c.d, 13, 11 + b + a, 4, 1);
    p(c.c, 5, 9 + b, 9, 8); p(c.cd, 5, 9 + b, 2, 8); p(c.cd, 5, 15 + b, 9, 1);
    p(c.d, 9, 14 + b, 3, 2); p('#8e1f2b', 8, 12 + b, 2, 3); p('#c0303a', 9, 12 + b, 1, 1);
    p(c.c, 10, 12 + b - a, 3, 3); p(c.s, 13, 12 + b - a, 4, 2); p(c.d, 13, 13 + b - a, 5, 1);
    p(c.s, 5, 2 + b, 9, 7); p(c.d, 5, 3 + b, 2, 6); p(c.d, 6, 8 + b, 7, 1);
    p(c.h, 5, 1 + b, 8, 2); p(c.h, 4, 2 + b, 3, k === 4 ? 6 : 3); if (k !== 3) p(c.h, 12, 2 + b, 2, 1);
    p('#1c1420', 8, 4 + b, 2, 2); p('#1c1420', 11, 4 + b, 3, 2); p('#ffe66b', 9, 4 + b); p('#ffe66b', 12, 4 + b);
    p('#3a1220', 9, 7 + b, 4, 1); p('#e8e0c8', 10, 7 + b); p('#b02a35', 12, 8 + b, 1, 2);
  }))));

  const dead = zombie.map(z => { const c = mk(20, 24), g = c.getContext('2d'); g.drawImage(z[0].r, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,18,40,.62)'; g.fillRect(0, 0, 20, 24); return c; }); // 地面に残る死体（暗くして生きている敵と区別）

  // ---- 主人公：兵士（夜でも見失わないようにオレンジのベスト）
  const player = [0, 1, 2, 3].map(f => set(sprite(20, 24, p => {
    const b = f & 1, [lx, lh, rx, rh] = LEG[f];
    p('#4a5364', lx, 16, 3, lh); p('#39414f', rx, 16, 3, rh); p('#1d1a24', lx, 16 + lh, 4, 2); p('#1d1a24', rx, 16 + rh, 4, 2);
    p('#39414f', 2, 9 + b, 3, 7); p('#2c3340', 2, 9 + b, 1, 7);
    p('#ff8b2b', 5, 9 + b, 9, 7); p('#c95a1c', 5, 9 + b, 2, 7); p('#ffe9b8', 5, 12 + b, 9, 1); p('#ffb45c', 11, 9 + b, 2, 3); p('#3b2c2c', 5, 15 + b, 9, 1);
    p('#e9b48a', 6, 5 + b, 8, 4); p('#c48a68', 6, 7 + b, 2, 2);
    p('#55697f', 5, 1 + b, 9, 4); p('#7790a8', 8, 1 + b, 4, 1); p('#3c4c60', 4, 3 + b, 3, 4); p('#3c4c60', 5, 4 + b, 10, 1);
    p('#1c1420', 9, 6 + b, 1, 2); p('#1c1420', 12, 6 + b, 1, 2);
  })));
  const gun = sprite(18, 7, p => { p('#6b4028', 1, 2, 4, 3); p('#8d5a36', 1, 2, 4, 1); p('#4a5160', 5, 1, 11, 2); p('#7c8798', 5, 1, 11, 1); p('#6b4028', 8, 3, 4, 2); });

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
  const puff = PUFF.map((col, s) => Array.from({ length: 17 }, (_, r) => {
    const c = mk(r * 2 + 3, r * 2 + 3), g = c.getContext('2d'); disc(g, col, r + 1, r + 1, r);
    if (r > 2) { g.globalCompositeOperation = 'source-atop'; disc(g, PUFH[s], r + 1 - (r >> 2), r + 1 - (r >> 2), Math.round(r * .62)); }
    return c;
  }));
  const blood = sprite(8, 6, p => { p('#7c1a28', 1, 1, 6, 4); p('#a3242f', 2, 1, 4, 2); p('#7c1a28', 0, 2, 8, 2); }, null);

  // ---- 光（中心が明るい丸）
  const glow = col => { const c = mk(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, col + 'ff'); r.addColorStop(.35, col + 'aa'); r.addColorStop(1, col + '00'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; };
  const light = { hole: glow('#000000'), warm: glow('#ff8a2a'), red: glow('#ff2a2a'), lamp: glow('#ffb45a') };

  // ---- 地面（夜の交差点）
  function ground(W, H) {
    const c = mk(W, H), g = c.getContext('2d'), R = rng(77), ri = n => R() * n | 0;
    const p = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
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

  // ---- ロゴ（7x9 のブロック文字）
  const F = {
    D: ['11111.', '111111', '11..11', '11..11', '11..11', '11..11', '11..11', '111111', '11111.'], E: ['111111', '111111', '11....', '11111.', '11111.', '11....', '11....', '111111', '111111'],
    A: ['.1111.', '111111', '11..11', '11..11', '111111', '111111', '11..11', '11..11', '11..11'], R: ['11111.', '111111', '11..11', '11..11', '11111.', '1111..', '11.11.', '11..11', '11..11'],
    U: ['11..11', '11..11', '11..11', '11..11', '11..11', '11..11', '11..11', '111111', '.1111.'], S: ['.11111', '111111', '11....', '1111..', '.1111.', '..1111', '....11', '111111', '11111.'], H: ['11..11', '11..11', '11..11', '111111', '111111', '11..11', '11..11', '11..11', '11..11'],
  };
  function logo() {
    const u = 3, word = (p, s, ox, oy, top, mid, low) => [...s].forEach((ch, i) => F[ch].forEach((row, y) => [...row].forEach((v, x) => {
      if (v === '1') { const X = ox + (i * 7 + x) * u, Y = oy + y * u; p(y < 3 ? top : y < 6 ? mid : low, X, Y, u, u); } })));
    const face = (p, dx, dy, a) => { word(p, 'DEAD', 2 + dx, 2 + dy, ...a[0]); word(p, 'RUSH', 100 + dx, 2 + dy, ...a[1]); };
    const base = sprite(188, 38, p => { face(p, 0, 3, [['#4a1420', '#4a1420', '#4a1420'], ['#5c3a10', '#5c3a10', '#5c3a10']]); face(p, 0, 0, [['#ff6a4d', '#e23b32', '#b3202c'], ['#fff1b8', '#ffd24a', '#ff9a2a']]); });
    return base;
  }
  return { mk, rng, zombie, dead, player, gun, barrel, siren, mine, lamp, boom, puff, blood, light, ground, logo };
})();
