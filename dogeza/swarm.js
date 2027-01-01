'use strict';
// 大群：人数・視点の遠さ・削られる物。区間ごとに世界の縮尺 k が大きくなる
const SWARM = (() => {
  const ZONE = [{ e: 420, k: 1 }, { e: 1330, k: 2.6 }, { e: 3950, k: 7.5 }, { e: 12560, k: 24 }], GOAL = 12800, MAX = 2600, SWOOP = 740; // SWOOP：最後に上空から戻る距離
  const fmt = n => { n = Math.floor(n); return n < 1e4 ? n.toLocaleString() : n < 1e5 ? (n / 1e4).toFixed(1) + '万' : n < 1e8 ? Math.floor(n / 1e4).toLocaleString() + '万' : n < 1e12 ? (n / 1e8).toFixed(n < 1e9 ? 2 : n < 1e10 ? 1 : 0) + '億' : (n / 1e12).toFixed(1) + '兆'; };
  const shown = n => n <= 300 ? n : Math.min(MAX, Math.floor(300 * (n / 300) ** .35)), cols = m => 2 * Math.floor(Math.sqrt(m) * .28) + 3; // 画面に出す人数 / 列の横の人数
  const psize = k => k ** .53, half = P => cols(shown(P.n)) / 2 * 1.08 * psize(P.k); // 人の大きさ / 列の半分の幅（＝削れる幅）
  const zone = s => { let i = 0; while (i < 3 && s > ZONE[i].e) i++; return i; }, MID = [25, 300, 2e4, 3e7];
  const want = P => { const i = zone(P.s), z = ZONE[i].k; return i ? z * Math.max(.8, Math.min(1.3, (Math.max(1, P.n) / MID[i]) ** .05)) : 1 + Math.min(.7, P.n / 80); };
  // 節目：[人数, 進化の段階, 大きな文字, 速報]
  const MS = [[30, 1, '後光が、さした', '謝罪中の男性、光りはじめる'], [100, 0, '町内会ごと、土下座', '自治会長「回覧板を見て来ました」'], [150, 2, '炎の土下座', '消防「反省の炎なので、消せません」'], [1000, 0, '村ごと、土下座', '村長「村には、もう誰もいません」'], [3000, 3, '音速を、超えた', '土下座、音速を超える。学者「なぜ」'], [1e4, 0, '市をあげて、土下座', '市役所、窓口を閉めて参加'], [1e5, 0, '十万人の、土下座', '参加者の9割「理由は知らない」'], [1e6, 0, '百万都市も、土下座', '交通機関、土下座のみ運行'], [1e7, 0, '首都も、土下座', '国会、土下座のため中断'], [1e8, 0, '一億人、総土下座', '日本、からっぽに'], [1e9, 0, '十億人、国境をこえる', '入国審査「全員、土下座ですか」'], [8e9, 0, '全人類、総土下座', '立っている人、地球に1名のみ']];
  const NEWS = [[200, '時速300kmで土下座する男性を確認'], [700, '専門家「摩擦の計算が合わない」'], [1420, '国土交通省「地図を作り直しています」'], [2900, '警察「速度違反だが、謝っている」'], [4300, '登山客「山が、なくなりました」'], [9000, '気象庁「あれは台風ではなく土下座」'], [11300, '全国の部長に、避難指示']];
  const MUR = [[110, () => '今日は、静かだな'], [300, () => '……ん？'], [620, () => '地面が、ゆれてる？'], [1150, () => '家が、飛んでる'], [1800, () => 'あれ全部、人？'], [3100, () => 'ビルが、減ってない？'], [4700, () => '山が、割れた'], [7200, () => 'そこまで、怒ってないよ'], [9600, () => 'もう許した！許したから！']];

  // 削られる物：w/l=当たりの半分の幅と奥行き、add=加わる人数、need=必要な人数
  const M = MODEL, B = (c, w, h, d, x, y, z, rx = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); g.c = c; return g; }, S = (c, r, x, y, z, a = 1, b = 1, e = 1) => { const g = new THREE.SphereGeometry(r, 14, 9); g.scale(a, b, e); g.translate(x, y, z); g.c = c; return g; }, C = (c, a, b, h, x, y, z, n = 16, t = 0, l = Math.PI * 2, open = false) => { const g = new THREE.CylinderGeometry(a, b, h, n, 1, open, t, l); g.translate(x, y, z); g.c = c; return g; };
  const half3 = s => { const t = s > 0 ? 0 : Math.PI, r = 72, h = 105, L = [C('#5f9a55', 20, r, h * .72, 0, h * .36, 0, 7, t, Math.PI, true), C('#f7f7f2', 2, 20.5, h * .28, 0, h * .86, 0, 7, t, Math.PI, true)], g = new THREE.BufferGeometry(), a = [0, h, 0, 0, 0, -r, 0, 0, r]; if (s < 0) a.push(...a.splice(3, 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); g.c = '#9a6236'; L.push(g); return L; };
  const T = {
    kashi: { w: 1.1, l: 1, h: 1.5, need: 0, lab: '菓子折り', n: 14 },
    teiji: { w: 6, l: 4, h: 22, need: 0, lab: '定時 −3割', bad: 1, n: 3, say: '定時なので、3割帰った', news: 'チャイムが鳴り、仲間の3割が退勤', word: 'キンコン' }, kotatsu: { w: 15, l: 13, h: 12, need: 0, lab: 'こたつ −3割', bad: 1, n: 4, say: 'こたつに、3割もっていかれた', news: '巨大こたつ、反省の大敵', word: 'ヌクヌク' }, onsen: { w: 46, l: 36, h: 8, need: 0, lab: '温泉 −3割', bad: 1, n: 5, say: '温泉に、3割入っていった', news: '温泉街「土下座のまま入浴は困ります」', word: 'カポーン' },
    ie: { w: 4, l: 4, h: 7, need: 0, add: 7, n: 90, z: 1, say: '家ごと、ついてきた' }, mise: { w: 4.5, l: 4.5, h: 8, need: 0, add: 16, n: 50, z: 1, say: '店を閉めて、参加' },
    gakko: { w: 9, l: 5, h: 12, need: 0, add: 420, n: 10, z: 1, say: '全校生徒が、参加' }, gas: { w: 6, l: 6, h: 13, need: 150, add: 60, n: 10, z: 1, say: 'ガスタンク、場外ホームラン' },
    biru: { w: 7, l: 7, h: 36, need: 0, add: 900, n: 100, z: 2, say: 'ビルを、削った' }, dome: { w: 27, l: 27, h: 20, need: 0, add: 30000, n: 10, z: 2, say: '観客三万人が、参加' },
    denpa: { w: 10, l: 10, h: 90, need: 0, add: 2500, n: 10, z: 2, say: '電波塔、ぽっきり' },
    kanran: { w: 24, l: 8, h: 62, need: 0, add: 6000, n: 6, z: 2, say: '観覧車も、参加' }, purin: { w: 46, l: 42, h: 84, need: 0, add: 5000000, n: 6, z: 3, say: 'プリンの山も、反省' },
    chou: { w: 11, l: 11, h: 95, need: 3000, add: 9000, n: 14, z: 2, say: '超高層ビル、あっさり' },
    yama: { w: 45, l: 30, h: 100, need: 0, add: 60000, n: 90, z: 3, say: '山を、削った' }, ken: { w: 48, l: 48, h: 26, need: 0, add: 3200000, n: 60, z: 3, say: '県が、まるごと参加' }, neko: { w: 36, l: 30, h: 120, need: 200000, add: 1500000, n: 8, z: 3, say: '招き猫も、招かれた' },
  };
  const ART = {
    kashi: () => [B('#fbf7ee', 2.1, .95, 1.5, 0, .5, 0), B('#8a4a8f', 2.16, .3, 1.56, 0, .18, 0), B('#f2c14b', 2.14, .1, 1.54, 0, .38, 0), B('#d7261e', .1, .97, 1.53, .08, .5, 0), B('#f2c14b', .1, .97, 1.53, -.08, .5, 0), B('#d7261e', .7, .2, .2, .3, 1.06, 0, 0, .5), B('#f2c14b', .7, .2, .2, -.3, 1.06, 0, 0, -.5), B('#fff', .9, .03, 1.2, 0, .99, 0)],
    teiji: () => [B('#c9b48a', 7, 17, 6, 0, 8.5, 0), B('#8a5a3a', 8.4, 1, 7.4, 0, 17, 0), C('#4d5358', 0, 5.6, 5, 0, 20, 0, 4), C('#fff', 2.8, 2.8, .5, 0, 0, 0, 24).rotateX(Math.PI / 2).translate(0, 12.6, 3.1), B('#15120f', .35, 1.5, .2, .42, 11.95, 3.5, 0, .55), B('#15120f', .25, 2.2, .2, 0, 13.6, 3.5), B('#4b3628', 2.4, 4, .3, 0, 2, 3)],
    kotatsu: () => [B('#d9574a', 32, 6, 28, 0, 3, 0), B('#f4ead2', 32.4, 1, 28.4, 0, 1.4, 0), ...[-12, -4, 4, 12].map(x => B('#f2c14b', 2, 6.1, 28.2, x, 3.1, 0)), B('#8a5a3a', 22, 1.4, 19, 0, 7, 0), S('#a9784a', 4, 0, 8.4, 0, 1, .5, 1), ...[[-1.6, 9.6, 0], [1.6, 9.6, .6], [0, 9.6, -1.6], [0, 11.2, 0]].map(([x, y, z]) => S('#ff9a2e', 1.7, x, y, z, 1, .85, 1))],
    onsen: () => [C('#6fc7cf', 42, 42, 3, 0, 1.5, 0, 26), ...Array.from({ length: 18 }, (_, i) => S(i % 2 ? '#8a8f98' : '#a5a9ad', 6 + i % 3 * 1.6, Math.cos(i / 18 * 6.283) * 42, 2, Math.sin(i / 18 * 6.283) * 42, 1, .8, 1)), B('#8a5a3a', 3, 26, 3, -20, 13, -40), B('#8a5a3a', 3, 26, 3, 20, 13, -40), B('#d7261e', 46, 11, 1.4, 0, 22, -39), ...[-10, 0, 10].map(x => C('#fff', 1, 1, 9, x, 22, -38, 8)), ...[-14, 2, 16].map((x, i) => S('#f2c39b', 4, x, 5, i * 9 - 8)), ...[-14, 2, 16].map((x, i) => B('#fff', 5, 1.6, 5, x, 9, i * 9 - 8))],
    ie: () => null, mise: () => null,
    gakko: () => [B('#f4ead2', 18, 9, 7, 0, 4.5, 0), B('#f4ead2', 5, 13, 7.4, 0, 6.5, 0), C('#fff', 1.5, 1.5, .3, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 10.6, 3.8), ...[1.8, 4.4, 7].flatMap(y => [-6.6, -4, 4, 6.6].map(x => B('#7fb6c9', 1.8, 1.4, 7.2, x, y, 0))), B('#15120f', .2, 1.1, .1, 0, 11, 4), B('#15120f', .8, .2, .1, .3, 10.6, 4)],
    gas: () => [S('#8fd0b8', 6, 0, 7, 0), B('#f4f1ea', 12.2, .5, 12.2, 0, 7, 0), ...[-4, 4].flatMap(x => [-4, 4].map(z => B('#d9d5c8', .6, 7, .6, x, 3.5, z)))],
    dome: () => [C('#f4f1ea', 27, 27, 9, 0, 4.5, 0, 24), S('#e7eef2', 27, 0, 9, 0, 1, .42, 1), C('#d7261e', 27.3, 27.3, 1.4, 0, 7.5, 0, 24)],
    denpa: () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => C(i % 2 ? '#fff' : '#e8481d', 9 - i * 1.1, 10 - i * 1.1, 10, 0, 5 + i * 10, 0, 4)).concat([B('#f4f1ea', 12, 4, 12, 0, 38, 0), C('#e8481d', .5, 1, 16, 0, 88, 0, 6)]),
    kanran: () => { const t = (c, r, q) => { const g = new THREE.TorusGeometry(r, q, 6, 28); g.translate(0, 33, 0); g.c = c; return g; }, L = [t('#f4f1ea', 26, 1.2), t('#e8486a', 20, .8), B('#8a93a0', 3, 36, 3, 9, 16, -4, 0, .5), B('#8a93a0', 3, 36, 3, -9, 16, -4, 0, -.5)], c = ['#d7261e', '#f2c14b', '#2d6fb5', '#2b8a57']; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; L.push(B(c[i % 4], 5.4, 5.4, 5.4, Math.cos(a) * 27, 33 + Math.sin(a) * 27, 1)); if (i < 6) { const g = B('#f4f1ea', 52, .7, .7, 0, 0, 0, 0, a); g.translate(0, 33, 0); L.push(g); } } return L; },
    purin: () => [C('#f6d873', 32, 46, 62, 0, 31, 0, 28), C('#8a4a1c', 30, 33, 8, 0, 65, 0, 28), S('#d7261e', 9, 0, 76, 0), B('#15120f', 9, 3, 2, 12, 44, 38.5, -.22, .25), B('#15120f', 9, 3, 2, -12, 44, 38.5, -.22, -.25), B('#15120f', 8, 2.4, 2, 0, 30, 42, -.22)],
    chou: () => [B('#37506b', 22, 95, 20, 0, 47, 0), ...Array.from({ length: 15 }, (_, i) => B('#bfe0ec', 22.3, 3.2, 20.3, 0, 6 + i * 6, 0)), B('#15120f', 5, 1.6, 1, 5, 82, 10.4, 0, .25), B('#15120f', 5, 1.6, 1, -5, 82, 10.4, 0, -.25), B('#15120f', 4, 1.2, 1, 0, 73, 10.4)],
    ken: () => { const L = [B('#b9d59a', 92, 2, 92, 0, 1, 0)], c = ['#f4ead2', '#e5c9a0', '#c9d6de', '#e8b7a4', '#a9bccb']; for (let i = 0; i < 46; i++) { const a = (i * 37 % 100) / 100 - .5, b = (i * 61 % 100) / 100 - .5, h = 5 + (i * 29 % 23) * (1 - Math.hypot(a, b)); L.push(B(c[i % 5], 7, h, 7, a * 82, h / 2 + 2, b * 82)); } return L; },
    neko: () => [S('#fbf7ee', 34, 0, 34, 0, 1, 1.05, .9), S('#fbf7ee', 27, 0, 84, 2, 1.12, .95, .95), ...[-1, 1].flatMap(s => [C('#fbf7ee', 0, 10, 20, s * 17, 109, 0, 5), S('#15120f', 3.4, s * 10, 88, 26, 1, 1.5, .6), S('#fbf7ee', 9, s * 18, 7, 20, 1, .8, 1.5)]), S('#fbf7ee', 9, 33, 86, 8, 1, 2.6, 1), S('#fbf7ee', 9, -24, 46, 24, 1, 1.5, 1), B('#d7261e', 48, 7, 44, 0, 61, 1), S('#f2c14b', 7, 0, 56, 26), S('#e8a0a0', 2.6, 0, 82, 28), S('#f2c14b', 15, -2, 30, 27, 1, 1.35, .5)],
    yama: () => half3(1),
  };
  let mesh = {}, lod; function init(inst, mat) {
    M.lo = 1; for (const k in T) if (k !== 'yama') mesh[k] = inst(k === 'ie' ? M.house('#a4492f', 5) : k === 'mise' ? M.shop('#d7261e', 8) : k === 'biru' ? M.office(36, '#c2b6a2') : M.merge(ART[k]()), T[k].n); mesh.yama = inst(M.merge(half3(1)), T.yama.n, Object.assign(mat.clone(), { side: THREE.DoubleSide })); mesh.yamb = inst(M.merge(half3(-1)), T.yama.n, mesh.yama.material);
    const a = inst(M.merge([B('#fff', .62, .34, .95, 0, .38, .12, .18), B('#fff', .98, .15, .34, 0, .11, -.48)]), MAX), b = inst(M.merge([B('#2a2d3a', .56, .42, .62, 0, .25, .62), B('#f2c39b', .36, .2, .36, 0, .14, -.6), B('#1d1714', .38, .24, .38, 0, .3, -.56)]), MAX); b.instanceMatrix = a.instanceMatrix; a.material = mat.clone(); lod = { a, b }; for (const o of [a, b]) o.count = 0; M.lo = 0; return mesh;
  }
  // 街の先に、家・ビル・県・山をならべる
  function layout(add, rnd) {
    const pick = a => a[Math.random() * a.length | 0], tint = ['#ffffff', '#f6e0bd', '#dfeadf', '#f6d9d2', '#d5e3ee'];
    for (let z = 1; z < 4; z++) { const k = ZONE[z].k, F = 7.2 * k, a = ZONE[z - 1].e + 12 * k, b = ZONE[z].e - (z > 2 ? SWOOP + 300 : 2 * k); let j = 0; for (let s = a; s < b; s += 10.5 * k, j++) { const lanes = [-1, -.5, 0, .5, 1].sort(() => Math.random() - .5), n = 2 + (Math.random() < .55); let wide = false;
      for (let i = 0; i < n && !wide; i++) { const x = lanes[i] * F + rnd(-.06, .06) * F, u = Math.random(); let t; if (z === 1) t = i === 0 && j % 7 === 3 ? 'gakko' : u < .09 && j > 5 ? 'gas' : u < .68 ? 'ie' : 'mise'; else if (z === 2) t = i === 0 && j % 7 === 4 ? 'dome' : j === 8 || j === 19 ? (i ? 'biru' : 'kanran') : u < .1 ? 'denpa' : u < .2 && j > 4 ? 'chou' : 'biru'; else t = i === 0 && j % 9 === 6 ? 'neko' : i === 0 && j % 11 === 4 ? 'purin' : u < .47 ? 'ken' : 'yama'; add(t, s + rnd(-2, 2) * k, x, t === 'biru' ? rnd(1.1, 1.7) : t === 'yama' ? rnd(.8, 1.35) : t === 'ie' || t === 'mise' ? 1.15 : 1, pick(tint), k); wide = t === 'dome'; }
      for (const d of [-1, 1]) add(z === 1 ? pick(['ie', 'mise']) : z === 2 ? 'biru' : 'yama', s + rnd(-3, 3) * k, d * rnd(1.75, 2.7) * F, z === 3 ? rnd(1, 1.9) : 1.3, pick(tint), k); } }
  }
  // 菓子折りと誘惑の組：菓子折りの反対側に、こたつや温泉がある
  function sets(rnd) { const L = []; [[[505, 745, 930, 1210], 2.6, 'teiji'], [[1580, 2180, 2780, 3400], 7.5, 'kotatsu'], [[4750, 6350, 7950, 9450, 11050], 24, 'onsen']].forEach(([a, k, bad], z) => a.forEach((s, i) => { const d = Math.random() < .5 ? 1 : -1; L.push({ t: 'kashi', s: s + (i % 2 ? 9 : 0) * k, x: d * rnd(2.2, 5.4) * k, k, sc: k * 1.15 }); if (z || i) L.push({ t: bad, s, x: -d * rnd(4.4, 5.6) * k, k, sc: 1 }); })); return L; }
  // 大群を描く：detail(i, x, y, z) は近いときの細かい人
  function draw(P, hist, T, vis, run, detail) {
    const p = psize(P.k), W = cols(shown(P.n)), a = lod.a.instanceMatrix.array, near = P.k < 1.9, mv = P.v > 3, cut = run ? (11 + 9 * Math.min(1, Math.log(P.k) / 3.1)) * P.k + 6 : 1e9; let i = 0, c = 0, r = 0;
    while (i < vis) { const w = Math.min(W, 3 + r * 2), b = (1.9 + r * 1.55) * p; if (b > cut) break; const [hx, hy] = hist(P.s - b), wave = vis > 300 ? Math.max(0, Math.sin(r * .55 - T * 7)) ** 3 * .9 * p : 0; for (let j = 0; j < w && i < vis; j++, i++) { const x = hx + (j - (w - 1) / 2) * 1.08 * p, y = hy + wave + (SW.jump ? Math.abs(Math.sin(T * 7 + r * .4 + (i % 3) * .5)) * SW.jump * p : 0) + (mv ? Math.abs(Math.sin(T * 30 + i)) * .06 * p : 0), z = -(P.s - b); if (near && i < 90) { detail(i, x, y, z, p); continue; } const o = c++ * 16; a[o] = a[o + 5] = a[o + 10] = p; a[o + 1] = a[o + 2] = a[o + 3] = a[o + 4] = a[o + 6] = a[o + 7] = a[o + 8] = a[o + 9] = a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; } r++; }
    lod.a.count = lod.b.count = c; lod.a.instanceMatrix.needsUpdate = true;
  }
  const colors = l => { for (let i = 0; i < MAX; i++) lod.a.setColorAt(i, l[(i * 7 + (i >> 4)) % l.length]); lod.a.instanceColor.needsUpdate = true; };
  const slot = (i, n, p) => { const W = cols(shown(n)); let r = 0, w = 3; while (i >= w) { i -= w; r++; w = Math.min(W, 3 + r * 2); } return [(i - (w - 1) / 2) * 1.08 * p, (1.9 + r * 1.55) * p]; };
  const SW = { jump: 0 };
  return { SW, ZONE, GOAL, MAX, SWOOP, T, MS, NEWS, MUR, fmt, shown, psize, half, zone, want, init, layout, draw, slot, sets, geo: k => M.merge(ART[k]()), rainbow: t => { const c = lod.hue || (lod.hue = new THREE.Color()); for (let i = 0; i < lod.a.count; i++) { c.setHSL((i / 210 - t * .7 % 1 + 9) % 1, .95, .56); lod.a.setColorAt(i, c); } lod.a.instanceColor.needsUpdate = true; }, colors, get mesh() { return mesh; } };
})();
