'use strict';
// 拠点の飾り。見た目だけで、強さには関係しない。遊ぶほどにぎやかになる：
// 倒したボスの数だけ旗に色がつく／施設は Lv2 花、Lv3 電飾、Lv4 旗、Lv5 金の飾り／仲間にしたキャラが歩き回る
const CAMP = (() => {
  const S = ART.sprite, X = 0, Y = 0, SK = CAMP_SKIN.C; let k = 'normal', K = null; const NB = ['#ffd24a', '#ff7a5a', '#7cf0b0', '#7ac8ff', '#ff9ad0'];
  const kits = {}, kit = q => kits[q] = kits[q] || makeKit(q, SK[q] || {});
  function floorArt(T) { // 地面に1回だけ描いておく（石だたみ・道・花だん・草）
    const c = ART.mk(DATA.world.w, DATA.world.h), g = c.getContext('2d'), R = ART.rng(77), ri = n => R() * n | 0, p = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x - X, y - Y, w, h); };
    const BR = T.brick || ['#7a5c4c', '#a87a5c', '#9c6f55', '#b48866', '#d0a880'], WH = T.wheel || ['#8a5a48', '#c89a70', '#a87858', '#e0b888'], BD = T.bed || ['#3c7040', '#2f5a36'], BL = T.bloom || ['#ff7a9a', '#ffd24a', '#fff3da', '#ff8b5a', '#c79aff'], W = c.width, H = c.height;
    if (T.grass) { // 柵の外と、広場の床をぬり直す
      const out = (x, y) => x < 255 || x > 577 || y < 164 || y > 372; p(T.grass[0], 0, 0, W, 164); p(T.grass[0], 0, 372, W, H - 372); p(T.grass[0], 0, 164, 255, 208); p(T.grass[0], 577, 164, W - 577, 208);
      for (let i = 0; i < 9000; i++) { const x = ri(W), y = ri(H); if (out(x, y) && out(x + 3, y)) p(T.grass[1 + ri(3)], x, y, 1 + ri(3), 1); }
      if (T.sea) for (let y = 0; y < H; y++) { const w = sin(y * .06) * 7 + sin(y * .17) * 3, a = 196 + w | 0, b = 628 + w | 0, s = i => T.sea[(y * 7 + i * 13) % 23 < 2 ? 1 : 0]; p(s(0), 0, y, a, 1); p(s(1), b, y, W - b, 1); p(T.sea[1], a - 9, y, 7, 1); p(T.sea[1], b + 2, y, 7, 1); p(T.sea[2], a - 2, y, 3, 1); p(T.sea[2], b - 1, y, 3, 1); if (y % 9 < 2) { p(T.sea[1], ri(max(1, a - 20)), y, 9, 1); p(T.sea[1], b + 10 + ri(150), y, 9, 1); } }
      for (let y = 182; y < 354; y += T.plank ? 8 : 24) for (let x = 264; x < 570; x += T.plank ? 51 : 24) { const w = min(T.plank ? 51 : 24, 570 - x), h = min(T.plank ? 8 : 24, 354 - y); p(T.tile[R() < .3 ? 1 : 0], x, y, w, h); p(T.tile[2], x, y + h - 1, w, 1); p(T.tile[2], x + w - 1, y, 1, h); }
      if (T.patch) for (let i = 0; i < 26; i++) { const x = 266 + ri(290), y = 186 + ri(160), n = 3 + ri(9); for (let j = 0; j < 4; j++) p(T.patch, x - n + ri(4), y + j, n * 2 - ri(5), 1); }
    }
    const brick = (x, y, w, h) => { p(BR[0], x, y, w, h); for (let j = 0; j < h; j += 6) for (let i = -(j / 6 % 2) * 6; i < w; i += 12) { const a = max(0, i), b = min(w, i + 11); if (b > a) p(BR[1 + ri(3)], x + a, y + j, b - a, min(5, h - j)); } };
    brick(260, 336, 312, 18); brick(392, 190, 48, 250); for (const y of [336, 353]) for (const x of [260, 440]) p(BR[4], x, y, 132, 1);
    for (let a = -30; a <= 30; a++) for (let b = -30; b <= 30; b++) { const d = hypot(a, b); if (d <= 30) p(d > 28 ? WH[3] : d > 24 ? WH[0] : (floor((atan2(b, a) + PI) / TAU * 12) + (d > 13)) % 2 ? WH[1] : WH[2], 416 + a, 274 + b); } // まんなかの丸い石だたみ
    { const z = ['#######', '#######', '....##.', '...##..', '..##...', '.##....', '#######', '#######']; z.forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') p(T.wheel ? '#0b0a14' : '#ffd24a', 409 + (T.wheel ? 1 : 0) + i * 2, 266 + (T.wheel ? 1 : 0) + j * 2, 2, 2); })); if (T.wheel) z.forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') p(WH[3], 409 + i * 2, 266 + j * 2, 2, 2); })); }
    const bloom = (x, y) => { const q = BL[ri(BL.length)]; p('#2c5a34', x, y + 2, 2, 3); p(q, x - 1, y, 4, 2); p(q, x, y - 1, 2, 4); p('#fff3da', x, y, 1, 1); };
    const bed = (x, y, w, h) => { p('#17151f', x - 1, y - 1, w + 2, h + 3); p('#8d6a48', x, y, w, h + 1); p('#b98f62', x, y, w, 1); p(BD[0], x + 1, y + 1, w - 2, h - 2); for (let i = 0; i < w * h / 7; i++) p(R() < .5 && !T.bed ? '#4f8a4c' : BD[1], x + 1 + ri(w - 3), y + 1 + ri(h - 3), 2, 1); for (let i = 0; i < w * h / 34; i++) bloom(x + 3 + ri(w - 7), y + 2 + ri(max(1, h - 7))); };
    for (const x of [264, 554]) { bed(x, 236, 14, 46); bed(x, 294, 14, 34); } bed(262, 374, 116, 11); bed(454, 374, 116, 11); bed(276, 192, 96, 10); bed(460, 192, 96, 10);
    for (let i = 0; i < 70; i++) { const x = 100 + ri(636), y = 100 + ri(332); if (x > 250 && x < 582 && y > 170 && y < 388 || x > 386 && x < 446 && y > 360) continue; if (T.sea && (x < 214 || x > 612)) continue; p(T.tuft ? T.tuft[0] : '#5d8a4c', x, y, 4, 2); p(T.tuft ? T.tuft[1] : '#7cae5c', x + 1, y - 1, 2, 1); if (i % 3 === 0) bloom(x, y - 2); }
    if (!T.grass) for (const [x, y, r] of [[232, 212, 22], [222, 306, 26]]) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b * 2.4 < r * r && (R() < .92 || a * a + b * b * 2.4 < r * r * .7)) p(R() < .2 ? '#7a6a50' : '#6a5c48', x + a, y + b);
    return c;
  }
  const treeN = S(34, 46, p => { p('#6a4630', 15, 30, 5, 15); p('#8d6040', 15, 30, 2, 15); for (const [x, y, w, h, c] of [[6, 14, 22, 18, '#2c5a34'], [3, 18, 28, 10, '#2c5a34'], [9, 4, 16, 14, '#3c7040'], [6, 13, 18, 11, '#3c7040'], [11, 5, 9, 7, '#5d9a52'], [7, 15, 9, 6, '#5d9a52']]) p(c, x, y, w, h); for (const [x, y] of [[9, 24], [22, 19], [18, 9], [25, 26]]) p('#ff7a5a', x, y, 3, 3); });
  const tentOf = (a, b) => S(50, 36, p => { for (let j = 0; j < 30; j++) { const w = 3 + j * 1.45 | 0; p(j % 10 < 5 ? a : b, 25 - (w >> 1), 3 + j, w, 1); } for (let j = 0; j < 17; j++) p('#2a1c22', 25 - (j >> 1), 16 + j, j + 1, 1); p('#ffd24a', 24, 1, 2, 3); });
  const stallOf = (a, b) => S(56, 52, p => { p('#7a5238', 5, 24, 3, 27); p('#7a5238', 48, 24, 3, 27); p('#a06c46', 4, 35, 48, 14); p('#c88c5a', 4, 35, 48, 3); p('#5a3a28', 4, 41, 48, 1); for (let i = 0; i < 6; i++) { p(i % 2 ? b : a, 3 + i * 8.4 | 0, 8, 9, 15); p(i % 2 ? b : a, 4 + i * 8.4 | 0, 23, 7, 2); } p('#6a2a2a', 3, 7, 50, 2); for (const x of [12, 21, 30]) { p('#fff3da', x, 31, 7, 4); p('#d8703a', x + 1, 29, 5, 3); } p('#7ac8ff', 41, 28, 4, 7); });
  const lanternOf = (a, b) => S(9, 13, p => { p('#3a2028', 2, 1, 5, 1); p(a, 1, 2, 7, 8); p(b, 2, 3, 2, 6); p('#3a2028', 2, 10, 5, 1); });
  const stove = S(18, 20, p => { p('#8a2a26', 2, 4, 14, 15); p('#c4403a', 3, 4, 4, 15); p('#ffd24a', 2, 10, 14, 3); p('#2a1c22', 3, 3, 12, 3); p('#2a1c22', 6, 14, 6, 3); p('#ff8b2b', 7, 14, 4, 2); }); // ドラム缶のたき火
  const log = S(20, 10, p => { p('#7a5238', 1, 3, 18, 6); p('#a06c46', 1, 3, 18, 2); p('#d8a878', 1, 3, 3, 6); });
  const cage = S(40, 46, p => { p('#6d7688', 2, 2, 36, 4); p('#8f9ab0', 2, 2, 36, 1); p('#4a5264', 2, 40, 36, 5); for (let i = 0; i < 5; i++) p(i % 2 ? '#6d7688' : '#8f9ab0', 3 + i * 8, 5, 2, 36); p('#fff3da', 10, 1, 20, 7); p('#c4302b', 12, 3, 16, 3); });
  const archOf = (bg, rim, ink) => S(84, 58, p => { for (const x of [3, 75]) { p('#5e4632', x, 14, 7, 43); p('#8d6a48', x, 14, 3, 43); p('#d9a62e', x, 46, 7, 4); p('#211d29', x, 50, 7, 3); } p('#2a1c22', 1, 2, 82, 18); p(bg, 3, 4, 78, 14); p(rim, 1, 2, 82, 1); p(rim, 1, 19, 82, 1);
    const L = { Z: '###..#.#.#..###', O: '####.##.##.####', N: '#.##.##.##.##.#', D: '##.#.##.##.###.', K: '#.###.#..##.#.#', A: '.#.#.#####.##.#' }; [...'ZONDOKAN'].forEach((c, i) => [...L[c]].forEach((q, k) => { if (q === '#') p(ink, 10 + i * 8 + (k % 3) * 2, 6 + (k / 3 | 0) * 2, 2, 2); if (c === 'N') { p(ink, 12 + i * 8, 8, 1, 4); p(ink, 13 + i * 8, 10, 1, 4); } })); });
  const makeKit = (q, T) => { const cl = T.cloth || ['#d8403a', '#fff3da']; return { T, bulb: T.bulb || NB, tree: T.tree ? T.tree() : treeN, tent: T.cloth ? tentOf(...cl) : tentOf('#d8703a', '#f2d8a8'), stall: stallOf(...cl), lantern: lanternOf(...(T.lantern || ['#ff5a3a', '#ff9a5a'])), arch: archOf(...(T.sign || ['#c4302b', '#ffd24a', '#fff3da'])), center: T.center && T.center(), props: (T.props || []).map(f => f()), z: T.zombie ? THEMES.zombie(T.zombie).z : ART.zombie }; };
  let ground = null, gk = ''; // 地面の絵は大きいので、いま使う1枚だけ持つ
  function use(q) { k = q; K = kit(q); }
  const dog = [0, 1].map(f => S(20, 15, p => { p('#d89a52', 4, 5, 11, 5); p('#fff3da', 5, 9, 8, 2); p('#d89a52', 11, 1, 7, 7); p('#fff3da', 14, 5, 5, 3); p('#8d5a36', 11, 1, 2, 3); p('#0b0a14', 15, 3, 1, 2); p('#0b0a14', 18, 5, 1, 1); p('#d89a52', 1, 2 + f, 3, 3); p('#c4302b', 11, 8, 4, 1); for (const x of f ? [5, 12] : [6, 11]) p('#b87c3c', x, 10, 2, 4); }));
  const flower = S(10, 12, p => { p('#a0522d', 2, 7, 6, 4); p('#c87848', 1, 6, 8, 2); p('#3c7040', 2, 3, 6, 3); p('#ff7a9a', 1, 1, 3, 3); p('#ffd24a', 6, 1, 3, 3); p('#fff3da', 4, 2, 2, 2); });
  const FLAG = { cross: '#ff8b2b', factory: '#8ad84a', subway: '#7ac8ff', park: '#ff7ab8', snow: '#e8f4ff', ship: '#3a7ae0', forge: '#ffb03a', final: '#c4302b', town: '#d8a060', mall: '#b07aff', bridge: '#4ad0c0' };
  const line = (x1, y1, x2, y2, sag, n, t, cx, cy) => { for (let i = 0; i <= n; i++) { const k = i / n, x = round(x1 + (x2 - x1) * k - cx), y = round(y1 + (y2 - y1) * k + sin(k * PI) * sag - cy); ctx.fillStyle = '#2a2436'; ctx.fillRect(x - 3, y - 1, 7, 1); ctx.fillStyle = K.bulb[i % 5]; ctx.globalAlpha = .55 + .45 * (sin(t * 3 + i * 1.9) > -.3); ctx.fillRect(x - 1, y, 2, 3); ctx.globalAlpha = 1; } };

  const walkers = {}; // 仲間は下の道を行ったり来たりして、ときどき立ち止まる
  function walk(id, i, t) {
    const w = walkers[id] = walkers[id] || { x: 300 + i * 62, to: 300 + i * 62, wait: 1 + i, y: 341 + i * 3.4, f: 1, t }; const dt = min(.05, t - w.t); w.t = t;
    if (w.wait > 0) { w.wait -= dt; w.go = false; if (w.wait <= 0) w.to = rnd(272, 560); } else { const d = w.to - w.x; w.go = true; w.f = d < 0 ? -1 : 1; if (abs(d) < 2) w.wait = rnd(1.5, 5); else w.x += w.f * 22 * dt; } return w;
  }
  const HOUSE = []; // 使い回し
  function things(t) { // [奥行き, 描く]。建物と同じ列にならべて、奥から描く
    const L = HOUSE; L.length = 0; const im = (o, x, y) => L.push([y, (cx, cy) => ctx.drawImage(o, round(x - o.width / 2 - cx), round(y - o.height + 2 - cy))]);
    for (const [x, y] of [[232, 186], [600, 184], [160, 250], [664, 262], [250, 420], [590, 424], [174, 372], [650, 372]]) im(K.tree, x, y);
    im(K.tent, 176, 326); im(K.stall, 326, 424); im(K.tent, 512, 430); if (K.props.length) { im(K.props[0], 606, 238); im(K.props[1], 232, 362); im(K.props[1], 604, 350); im(K.props[0], 160, 296); }
    if (K.center && !placing && !Object.values(SV.b).some(b => b.x < 7 && b.x + BW > 4 && b.y >= 1 && b.y < 4)) im(K.center, 416, 288); /* 広場が空いているときだけ */
    im(log, 206, 226); im(stove, 232, 228); L.push([330, (cx, cy) => { const f = floor(t * 3) % 2; ctx.fillStyle = '#8a7a5c'; ctx.fillRect(203 - cx, 289 - cy, 36, 38); const z = K.z.normal[1][floor(t * 4) % 4].r; ctx.drawImage(z, round(221 - z.width / 2 + sin(t * 2) * 5 - cx), round(326 - z.height - f - cy)); ctx.fillStyle = K.T.zombie ? '#0000' : '#ffd24a'; const hx = round(221 + sin(t * 2) * 5 - cx), hy = round(326 - z.height - f - cy); ctx.fillRect(hx - 2, hy - 3, 5, 3); if (!K.T.zombie) ctx.fillStyle = '#ff7ab8'; ctx.fillRect(hx - 1, hy - 5, 3, 2); ctx.drawImage(cage, 201 - cx, 286 - cy); }]); // つかまえたゾンビは、パーティー帽でゆれている
    for (const x of [306, 346]) L.push([425, (cx, cy) => ctx.drawImage(K.lantern, x - 4 - cx, 380 + round(sin(t * 2 + x)) - cy)]);
    L.push([367, (cx, cy) => { ctx.drawImage(K.arch, 374 - cx, 310 - cy); for (let i = 0; i < 9; i++) { ctx.fillStyle = (floor(t * 4) + i) % 3 ? '#ffd24a' : '#fff8dc'; ctx.fillRect(380 + i * 9 - cx, 309 - cy, 2, 2); } }]);
    let i = 0; for (const st of DATA.stages) { // ボスを倒したステージ（探索は★1つ）の旗
      const n = i++, x = n < 5 ? 268 + n * 21 : 468 + (n - 5) * 18, on = starsOf(DATA.stages.indexOf(st), 0) & 1, c = on ? FLAG[st.id] || '#ffd24a' : '#4a4658'; L.push([368, (cx, cy) => { const X = x - cx, Y = 350 - cy, s = on ? round(sin(t * 2.4 + n)) : 0; ctx.fillStyle = '#0b0a14'; ctx.fillRect(X - 1, Y - 1, 13, 15); ctx.fillStyle = c; ctx.fillRect(X, Y, 11, 11); ctx.fillRect(X + s, Y + 11, 4, 3); ctx.fillRect(X + 7 + s, Y + 11, 4, 3); ctx.fillStyle = on ? '#0b0a1455' : '#38344a'; ctx.fillRect(X, Y, 11, 2); if (on) { ctx.fillStyle = '#fff3da'; ctx.fillRect(X + 5, Y + 4, 1, 5); ctx.fillRect(X + 3, Y + 6, 5, 1); ctx.fillRect(X + 4, Y + 5, 3, 3); } }]);
    }
    const P = THEMES.wear(skinOn('wear')); i = 0; for (const q in DATA.chars) if (charOpen(q)) { const w = walk(q, i++, t); L.push([w.y, (cx, cy) => { const a = P[q][w.go ? floor(t * 7) % P[q].length : 0], m = w.f > 0 ? a.r : a.l; shadow(round(w.x - cx), round(w.y - cy), 7); ctx.drawImage(m, round(w.x - cx - m.width / 2), round(w.y - cy - m.height + 2)); }]); }
    { const w = walk('dog', 3, t), im2 = dog[w.go ? floor(t * 8) % 2 : 0]; L.push([w.y + 1, (cx, cy) => { const x = round(w.x - cx), y = round(w.y + 2 - cy); shadow(x, y, 7); ctx.save(); ctx.translate(x, y); if (w.f < 0) ctx.scale(-1, 1); ctx.drawImage(im2, -10, -13); ctx.restore(); }]); }
    return L;
  }
  function floorDraw(cx, cy) { if (gk !== k) { gk = k; ground = floorArt(K.T); } ctx.drawImage(ground, X - cx, Y - cy); }
  function house(lv, x, y, t) { // 施設のLvに合わせた飾り。x,y は絵の左上（72×72）
    if (lv >= 3) for (let i = 0; i < 9; i++) { ctx.fillStyle = K.bulb[i % 5]; ctx.globalAlpha = sin(t * 3 + i * 2 + x) > -.4 ? 1 : .4; ctx.fillRect(x + 4 + i * 8, y + 44 + (i % 2), 2, 3); } ctx.globalAlpha = 1;
    if (lv >= 4) for (const a of [3, 67]) { ctx.fillStyle = '#0b0a14'; ctx.fillRect(x + a - 1, y + 8, 3, 15); ctx.fillStyle = '#c8ccd8'; ctx.fillRect(x + a, y + 8, 1, 15); const s = round(sin(t * 5 + a)); ctx.fillStyle = '#ff5a4a'; ctx.fillRect(x + a + 1, y + 8, 5, 5); ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + a + 6, y + 9 + (s > 0), 3, 3); }
    if (lv >= 5) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + 2, y + 41, 68, 2); ctx.fillStyle = '#fff3da'; for (let i = 0; i < 3; i++) { const k = (t * .7 + i / 3) % 1, sx = x + 8 + (i * 29 + floor(t * .7 + i / 3) * 17) % 56, sy = y + 24 + i * 6, r = k < .3 ? 1 + (k > .1) : 0; if (r) { ctx.fillRect(sx - r, sy, r * 2 + 1, 1); ctx.fillRect(sx, sy - r, 1, r * 2 + 1); } } }
    if (lv >= 2) { ctx.drawImage(flower, x + 1, y + 60); ctx.drawImage(flower, x + 61, y + 60); }
  }
  function top(cx, cy, t) { // 電飾の線
    line(262, 180, 416, 180, 9, 15, t, cx, cy); line(416, 180, 572, 180, 9, 15, t + 1, cx, cy); line(262, 312, 376, 324, 8, 11, t, cx, cy); line(456, 324, 572, 312, 8, 11, t + 2, cx, cy);
    for (let i = 0; i < 5; i++) { const a = (t * 1.3 + i / 5) % 1; ctx.globalAlpha = 1 - a; ctx.fillStyle = ['#ffd24a', '#ff8b2b', '#ff5a2a'][i % 3]; const s = 5 - a * 4 | 0; ctx.fillRect(round(232 + sin(i * 9 + t) * 4 - s / 2 - cx), round(211 - a * 15 - cy), s, s + 1); } ctx.globalAlpha = 1;
  }
  const LAMPS = [[232, 212, 74, .95, 'warm'], [326, 392, 60, .8, 'warm'], [416, 328, 70, .8, 'lamp'], [221, 306, 46, 1, 'lamp'], [416, 274, 56, .5, '']];
  function holes(hole, cx, cy) { for (const [x, y, r, a] of LAMPS) hole(x - cx, y - cy, r, a); }
  function glow(cx, cy, t) { for (const [x, y, r, , k] of LAMPS) if (k) { ctx.globalAlpha = min(1, (K.T.glow || 1) * (k === 'warm' ? .3 + .06 * sin(t * 9 + x) : .22)); ctx.drawImage(ART.light[k], x - cx - r * .7, y - cy - r * .7, r * 1.4, r * 1.4); } }
  const build = b => K.T.grass ? CAMP_SKIN.roof(k, b) : ART.build[b], sky = t => { if (K.T.fx) CAMP_SKIN.FX[K.T.fx](t); };
  return { use, build, sky, floorDraw, things, house, top, holes, glow, night: () => K.T.night || 'rgba(16,12,48,.4)', power: () => K.T.glow || 1 };
})();
