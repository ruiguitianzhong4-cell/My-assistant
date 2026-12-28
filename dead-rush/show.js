'use strict';
// 決め演出。大連鎖の大きな文字（FINALE）と、ボスを倒したときの演出（FINISH_LOGIC）。どちらも見た目と音だけで、操作は止めない。名前や手に入れ方は data.js の skins。
// 大きさは [連鎖の数, 倒した数] のどちらかで決まる。1つの連鎖で、上の段に届くたびに1回ずつ出る
const FINALE_TIER = [[6, 30], [10, 50], [20, 100]], BANG = ['#0b0a14', '#e2362c', '#fff6c8', '#ffd24a'];
const FINALE = { // col=[外のふち, 内のふち, 文字の上, 文字の下]、line=集中線、mark=飛ぶ粒 [SKIN_PART の名前, 色...]、word=段ごとの文字
  normal: { col: BANG, line: ['#ffd24a', '#ff8a3a'], mark: ['star', '#ffd24a', '#ff9a3a', '#fff6c8'], word: ['大連鎖！', '一網打尽！', '神業！！'] },
  fude: { col: ['#f6efe2', '#f6efe2', '#2a1a28', '#141018'], line: ['#1c1420', '#c4302b'], mark: ['ink', '#141018', '#c4302b', '#2a1a28'], word: ['見事！', '一網打尽！', '天下無双！'], band: 'rgba(246,239,226,.82)' },
  neon: { col: ['#1c0838', '#ff3ac0', '#c8ffff', '#3af0ff'], line: ['#ff3ac0', '#3af0ff'], mark: ['bit', '#3af0ff', '#ff5ad0', '#c8ffff'], word: ['コンボ！', 'フィーバー！', 'マックス！！'] },
  xmas: { col: ['#0b2a18', '#2f8a4a', '#ffffff', '#ff6a5a'], line: ['#5ae07a', '#ffffff'], mark: ['flake', '#ffffff', '#cfe6f4', '#ffffff'], word: ['聖夜の連鎖！', '大プレゼント！', '聖夜の奇跡！'] },
  sakura: { col: ['#ffffff', '#ffc4d8', '#ff7aa8', '#c42a62'], line: ['#ff9fc0', '#ffffff'], mark: ['petal', '#ffd3e2', '#ff9fc0', '#ffffff'], word: ['満開！', '満開！', '満開！'] }, // とどめ「桜の嵐」の文字
  pop: { col: ['#ffffff', '#ff5a94', '#ffe066', '#ff9a3a'], line: ['#ff8ac0', '#6adcff'], mark: ['paper', '#ff5a94', '#6adcff', '#ffe066'], word: ['やったー！', 'すごーい！', 'てんさい！！'] },
};
const chainTier = c => c.label === 'ボス撃破' || c.kills < 10 ? 0 : FINALE_TIER.reduce((a, [n, k], i) => c.n >= n || c.kills >= k ? i + 1 : a, 0);
function finale(c) { const q = chainTier(c); if (q <= (c.tier || 0)) return; c.tier = q; bigWord(q, FINALE[skinNow('chain')].word[q - 1]); }
let finT = 0;
function bigWord(tier, word, style = skinNow('chain')) { G.fin = { tier, word, style, t: 0, life: 1 + tier * .15, seed: random() * 9 }; SND.fan(tier); clearTimeout(finT); $('app').classList.toggle('fin', !G.peek); finT = setTimeout(() => $('app').classList.remove('fin'), G.fin.life * 1000); G.shake = max(G.shake, 3 + tier * 2); }
function drawFinale() {
  const o = G.fin; if (!o) return; const L = FINALE[o.style], k = o.t / o.life; if (k >= 1) { G.fin = null; return; }
  const X = round(VW * (G.peek ? .75 : .5)), Y = round(VH * (G.peek ? .42 : $('app').classList.contains('boss') ? .37 : .31)), out = min(1, (1 - k) * 4), R = hypot(VW, VH) / 2, half = G.peek ? VW * .25 : VW / 2;
  if (!calm && o.t < .1) { ctx.globalAlpha = .28 * (1 - o.t / .1); ctx.fillStyle = L.col[2]; ctx.fillRect(X - half, 0, half * 2, VH); }
  ctx.save(); ctx.beginPath(); ctx.rect(X - half, 0, half * 2, VH); ctx.clip();
  if (o.t < .55) { const n = 12 + o.tier * 6, u = 1 - o.t / .55; for (let i = 0; i < n; i++) { const a = (i + sin(i * 7 + o.seed) * .4) / n * TAU, r = R * (.62 + .3 * (1 - u) + .1 * sin(i * 5)), w = .02 + .012 * o.tier; ctx.globalAlpha = .55 * u; ctx.fillStyle = L.line[i & 1]; ctx.beginPath(); ctx.moveTo(X + cos(a) * r, Y + sin(a) * r); ctx.lineTo(X + cos(a - w) * R * 1.7, Y + sin(a - w) * R * 1.7); ctx.lineTo(X + cos(a + w) * R * 1.7, Y + sin(a + w) * R * 1.7); ctx.fill(); } } // 画面の端の集中線。真ん中の敵はかくさない
  const im = wordArt(o.word, 2, L.col), fit = min(1, (half * 2 - 4) / im.width), grow = min(1, o.t / .12), h = round(34 * grow), bw = min(half, im.width * .75) * grow; ctx.globalAlpha = out; ctx.fillStyle = L.band || 'rgba(11,10,20,.55)'; ctx.fillRect(round(X - bw), Y - (h >> 1), round(bw * 2), h); ctx.fillStyle = L.line[0]; ctx.fillRect(round(X - bw), Y - (h >> 1) - 2, round(bw * 2), 1); ctx.fillRect(round(X - bw), Y + (h >> 1) + 1, round(bw * 2), 1);
  const n = 10 + o.tier * 8, e = 1 - (1 - min(1, o.t / .7)) ** 3; for (let i = 0; i < n; i++) { const a = i * 2.4 + o.seed, r = (40 + (i * 37 % 60)) * e * (.8 + o.tier * .25), vx = cos(a) * 60 * (1 - e), vy = sin(a) * 40 * (1 - e); ctx.globalAlpha = 1; SKIN_PART[L.mark[0]]({ t: o.t, ph: i, vx, vy, r: 3, c: L.mark[1 + i % 3] }, k, X + cos(a) * r * 1.5, Y + sin(a) * r * .8 + 26 * o.t * o.t); }
  const z = o.t < .05 ? 2 : o.t < .1 ? 1.4 : o.t < .15 ? .9 : 1, w = round(im.width * z * fit), H = round(im.height * z * fit); ctx.globalAlpha = out; ctx.drawImage(im, round(X - w / 2 + (o.t < .3 && !calm ? sin(o.t * 90) * 2 : 0)), round(Y - H / 2), w, H); ctx.restore(); ctx.globalAlpha = 1;
}

// ---------- ボスを倒したとき。t＝倒してからの秒、e＝{ x, y }。1秒に60回呼ばれる
const every = (o, t, gap) => { if (t < (o.nx || 0)) return false; o.nx = t + gap; return true; };
const FINISH_WORD = { normal: '撃破！', kami: '大勝利！', hanabi: 'たまや！', coin: '大当たり！', sakura: '花と散れ！', xmas: 'メリークリスマス！' };
const over = (y = 0) => ({ x: G.cam.x + rnd(-20, VW + 20), y: G.cam.y + y, t: 0, ph: rnd(0, TAU) }); // 画面の上のどこか
const FINISH_LOGIC = {
  normal(e, t) { if (every(e, t, .3)) { G.rings.push({ x: e.x, y: e.y - 16, r: 10, to: 150, t: 0, life: .7, c: '#ffe9b0' }); burst(14, e.x, e.y - 16, i => ({ k: 'star', s: rnd(90, 260), g: 50, c: i & 1 ? '#ffd24a' : '#ff9a3a', life: rnd(.7, 1.2) })); } },
  kami(e, t) { for (let i = 0; i < 3; i++) G.parts.push({ k: 'paper', ...over(-8), vx: rnd(-20, 20), vy: rnd(60, 120), g: 40, c: FIRE[random() * 6 | 0], life: rnd(1.6, 2.6) }); if (every(e, t, .5)) for (const s of [-1, 1]) for (let i = 0; i < 14; i++) G.parts.push({ k: 'paper', x: G.cam.x + (s < 0 ? 0 : VW), y: G.cam.y + VH * .8, vx: -s * rnd(120, 380), vy: rnd(-330, -160), g: 150, ph: rnd(0, TAU), c: FIRE[i % 6], t: 0, life: rnd(1.3, 2) }); if (every(e.s = e.s || {}, t, .6)) SND.pop(); },
  hanabi(e, t) { if (every(e, t, .2)) SKIN_LOGIC.hanabi(G.cam.x + rnd(.1, .9) * VW, G.cam.y + rnd(.12, .6) * VH, rnd(34, 58), .55, random() * 6 | 0); },
  coin(e, t) { if (every(e, t, .1)) { burst(6, e.x, e.y - 20, () => ({ k: 'coin', s: rnd(40, 180), up: 190, g: 330, life: rnd(1, 1.6) })); G.parts.push({ k: 'coin', ...over(-8), vx: 0, vy: 90, g: 220, life: 1.6 }, { k: 'coin', ...over(-8), vx: 0, vy: 60, g: 220, life: 1.6 }); SND.coin(); } },
  sakura(e, t) { for (let i = 0; i < 2; i++) G.parts.push({ k: 'petal', x: G.cam.x + VW + 8, y: G.cam.y + rnd(-60, VH), vx: rnd(-420, -200), vy: rnd(0, 60), g: 26, ph: rnd(0, TAU), c: PETAL[random() * 4 | 0], t: 0, life: rnd(1.4, 2.2) }); if (every(e, t, .3)) { SND.chime(); G.rings.push({ x: e.x, y: e.y - 16, r: 10, to: 130, t: 0, life: .7, c: '#ff9fc0' }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * 3, v = 190; G.parts.push({ k: 'petal', x: e.x + cos(a) * 14, y: e.y - 16 + sin(a) * 12, vx: cos(a + .9) * v, vy: sin(a + .9) * v, g: 10, ph: a, c: PETAL[i & 3], t: 0, life: rnd(1, 1.5) }); } } },
  xmas(e, t) { for (let i = 0; i < 2; i++) G.parts.push({ k: 'flake', ...over(-8), vx: rnd(-20, 20), vy: rnd(50, 120), g: 30, c: '#ffffff', life: rnd(1.6, 2.6) }); if (every(e, t, .35)) { burst(16, e.x, e.y - 16, i => ({ k: 'star', s: rnd(80, 240), g: 50, c: XMAS[i & 3], life: rnd(.8, 1.3) })); SND.chime(); } },
};
const bossDownLook = () => { const k = skinNow('finish'); bigWord(3, FINISH_WORD[k], { kami: 'pop', sakura: 'sakura', xmas: 'xmas' }[k] || 'normal'); };
function finishFx(e, t) { if (G.parts.length < 480 && !(slowFrame && random() < .5)) FINISH_LOGIC[skinNow('finish')](e.fx = e.fx || { x: e.x, y: e.y }, t); }
