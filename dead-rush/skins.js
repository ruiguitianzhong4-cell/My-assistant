'use strict';
// 着せかえ（爆発の見た目）。名前や手に入れ方は data.js の skins。変えるのは見た目と音だけで、当たり判定・範囲の輪・光は全部同じにする。
// 増やすときは SKIN_LOGIC に「爆発したとき」を足す。part は G.parts に入れる粒で、k は下の SKIN_PART の名前。
let trySkin = ''; // お試し中の見た目。1回の出撃で終わる
const skinOwned = k => { const d = DATA.skins[k]; return !!d && !d.sale && (!d.gold || goldCount() >= d.gold); }, goldCount = () => DATA.medals.filter(m => SV.medal[m.of] >= 3).length;
const skinNow = () => G.peek ? G.peek.k : G.demo ? 'normal' : trySkin || (skinOwned(SV.skin) ? SV.skin : 'normal');
const FIRE = ['#ff5a6a', '#ffd24a', '#6ae08a', '#6ab8ff', '#d48aff', '#ff9a3a'], PETAL = ['#ffd3e2', '#ffb0cc', '#ff8fb6', '#fff0f5'];
const pinkPuff = ART.puffOf(['#fff5f8', '#ffd3e2', '#ff9fc0', '#d8688f', '#7a4260', '#3a2c44'], ['#ffffff', '#fff0f5', '#ffc4d8', '#f08cae', '#94557a', '#4a3a56']);
const words = {}; // 「ドカン！」の絵。文字を小さく描いて、白・黄・赤のふちをつける
function wordArt(s, u) {
  const key = s + u; if (words[key]) return words[key];
  const w = s.length * 16, a = ART.mk(w, 18), g = a.getContext('2d', { willReadFrequently: true }); g.font = '16px Dot'; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.fillText(s, 0, 1);
  const d = g.getImageData(0, 0, w, 18).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < 18 && d[(y * w + x) * 4 + 3] > 110, c = ART.mk(w * u + 8, 18 * u + 8), q = c.getContext('2d');
  for (const [col, r] of [['#0b0a14', u + 1], ['#e2362c', 1], ['', 0]]) for (let y = 0; y < 18; y++) for (let x = 0; x < w; x++) if (on(x, y)) { q.fillStyle = col || (y < 8 ? '#fff6c8' : '#ffd24a'); q.fillRect(4 + x * u - r, 4 + y * u - r, u + r * 2, u + r * 2); }
  if (document.fonts.check('16px Dot', s)) words[key] = c; return c; // 字体の読み込み前の絵は使い回さない
}
const SKIN_LOGIC = {
  hanabi(x, y, r, q, n) { // 二重の輪に開く花火。連鎖するほど色が変わる
    const c1 = FIRE[n % 6], c2 = FIRE[(n + 2) % 6]; for (const [c, m, v] of [[c1, 30, 3.3], [c2, 20, 2.1], ['#fff8dc', 10, 1]]) for (let i = 0; i < m * q; i++) { const a = (i + rnd(-.2, .2)) / (m * q) * TAU, s = r * v * rnd(.92, 1.08); G.parts.push({ k: 'star', x, y: y - 8, vx: cos(a) * s, vy: sin(a) * s * .85, g: 34, c, r: 2, t: 0, life: rnd(.8, 1.15) }); }
    SND.crack();
  },
  sakura(x, y, r, q) { // 花びらが舞い上がって、ひらひら落ちる
    for (let i = 0; i < 30 * q; i++) { const a = rnd(0, TAU), s = rnd(.5, 3) * r; G.parts.push({ k: 'petal', x, y: y - 6, vx: cos(a) * s, vy: sin(a) * s * .8 - 40, g: 46, c: PETAL[i & 3], ph: rnd(0, TAU), t: 0, life: rnd(1, 1.9) }); }
    SND.chime();
  },
  dokan(x, y, r, q, n) { // まんがの文字。3連鎖から大きくなる。敵がかくれないよう、大きい文字は同時に1つだけ
    for (let i = 0; i < 12 * q; i++) { const a = i / (12 * q) * TAU; G.parts.push({ k: 'spike', x: x + cos(a) * r * .3, y: y - 5 + sin(a) * r * .25, vx: cos(a) * r * 3, vy: sin(a) * r * 2.5, g: 0, a, r: r * .3, t: 0, life: .34 }); }
    const u = n > 2 ? 2 : 1, w = G.parts.filter(o => o.k === 'word'); if (r > 34 && w.length < 5 && !w.some(o => o.t < .05)) { if (u > 1) G.parts = G.parts.filter(o => o.k !== 'word' || o.u < 2); G.parts.push({ k: 'word', x: x + rnd(-8, 8), y: y - 30 - u * 8, vx: 0, vy: -44, g: 0, s: n > 1 && u < 2 ? 'ドカーン！' : 'ドカン！', u, t: 0, life: .75 }); }
    SND.pop();
  },
};
const SKIN_PART = {
  star(o, k, x, y) { if (k > .6 && (o.t * 30 + o.x | 0) % 3 === 0) return; ctx.fillStyle = o.c; for (let i = 1; i < 4; i++) { ctx.globalAlpha = (.7 - i * .16) * (1 - k); ctx.fillRect(round(x - o.vx * .03 * i), round(y - o.vy * .03 * i), 2, 2); } ctx.globalAlpha = 1; ctx.fillStyle = k < .18 ? '#fff8dc' : o.c; const r = k > .8 ? 1 : k > .5 ? 2 : 3; ctx.fillRect(round(x), round(y), r, r); },
  petal(o, k, x, y) { const f = sin(o.t * 7 + o.ph); ctx.globalAlpha = min(1, (1 - k) * 3); ctx.fillStyle = o.c; x = round(x + f * 5); y = round(y); if (abs(f) < .4) ctx.fillRect(x, y, 2, 3); else { ctx.fillRect(x, y, 4, 2); ctx.fillRect(x + (f > 0 ? 1 : 0), y + 2, 2, 1); } ctx.globalAlpha = 1; },
  spike(o, k, x, y) { ctx.strokeStyle = k < .5 ? '#fff6c8' : '#ffb03a'; ctx.lineWidth = 3 * (1 - k) + .5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cos(o.a) * o.r * (1 - k), y + sin(o.a) * o.r * .85 * (1 - k)); ctx.stroke(); },
  word(o, k, x, y) { const im = wordArt(o.s, o.u), z = o.t < .06 ? .6 : o.t < .12 ? 1.25 : 1, w = round(im.width * z), h = round(im.height * z); if (k > .75 && floor(o.t * 30) % 2) return; ctx.drawImage(im, round(x - w / 2), round(y - h / 2), w, h); },
};

// ---------- 着せかえの画面。右側で、選んだ爆発を実際に見せる ----------
function openSkin() { trySkin = ''; reset(true); G.gim = []; G.put = []; G.zs = []; peek(skinOwned(SV.skin) ? SV.skin : 'normal'); show('skin'); paintSkin(); }
const peek = k => { G.peek = { k, t: 0, n: 0 }; G.zs = []; };
function peekStep() { // 群れを並べて、3回つなげて爆発させるのをくり返す
  const o = G.peek, x = 416, y = 286; if (!o.t) { for (let i = 0; i < 26; i++) spawn('normal', x + rnd(-62, 62), y + rnd(-40, 40)); for (const z of G.zs) z.sp = 0; o.n = 0; o.chain = { n: 0, kills: 0, t: 0 }; }
  o.t += 1 / 60; const at = [.7, .95, 1.2]; if (o.n < 3 && o.t > at[o.n]) { const [dx, dy] = [[-34, 8], [36, -14], [2, 16]][o.n++]; buildGrid(); explode(x + dx, y + dy, 'barrel', o.chain); } if (o.t > 3.1) { G.zs = []; o.t = 0; }
}
function paintSkin() {
  const L = $('skinL'); L.textContent = ''; for (const k in DATA.skins) {
    const d = DATA.skins[k], own = skinOwned(k), row = el('div', 'line skin' + (G.peek.k === k ? ' on' : '')), t = el('button', 'sk'); t.append(el('b', '', d.name), el('span', '', own || d.sale ? d.desc : `金の勲章${d.gold}つで手に入る`)); if (d.sale) t.append(el('span', 'gold', 'アプリ版で販売予定')); t.setAttribute('aria-pressed', G.peek.k === k);
    t.onclick = () => { SND.init(); peek(k); SND.put(); paintSkin(); }; row.append(t); row.dataset.k = k;
    if (own) row.append(SV.skin === k ? el('span', 'max', '使用中') : el('button', 'buy', 'つける', () => { SV.skin = k; save(); peek(k); SND.level(); paintSkin(); }));
    else row.append(el('button', 'buy', '1回試す', () => { SND.init(); prep(); trySkin = k; $('desc').textContent = `お試し：次の1回だけ「${d.name}」になる`; })); L.append(row);
  }
}
$('toSkin').onclick = () => { SND.init(); openSkin(); SND.put(); }; $('skinX').onclick = () => { SND.put(); openBase(); };
