'use strict';
// 着せかえ。名前や手に入れ方は data.js の skins、服・ゾンビ・武器の絵は themes.js。変えるのは見た目と音だけで、当たり判定・範囲の輪は全部同じにする。
// 爆発を増やすときは SKIN_LOGIC に「爆発したとき」を足す。part は G.parts に入れる粒で、k は下の SKIN_PART の名前。
let trySkin = {}; // お試し中の見た目 { 種類: 名前 }。1回の出撃で終わる
const SKIN_CATS = { set: 'そろい', wear: '服', gun: '武器', zombie: 'ゾンビ', boss: 'ボス', trap: '罠', blast: '爆発', chain: '大連鎖', finish: 'とどめ', base: '拠点' };
const goldCount = () => DATA.medals.filter(m => SV.medal[m.of] >= 3).length, medalCount = () => DATA.medals.reduce((a, m) => a + (SV.medal[m.of] || 0), 0);
// 完全クリア＝全ステージ・全難易度の★ぜんぶ＋エンドレスでS評価を1回＋今日の任務を1回
const endlessS = () => DATA.difficulties.some((D, d) => D.endless && DATA.stages.some((s, i) => (SV.best[runKey(i, d)] || {}).rank === 'S')), clearSteps = () => [[starTotal() >= starMax, `★ ${starTotal()}/${starMax}`], [endlessS(), 'エンドレスでS評価'], [SV.daily.n > 0, '今日の任務を達成']], allClear = () => !!SV.king || clearSteps().every(q => q[0]) /* 一度もらったら、あとでステージが増えても消えない */;
const skinOwned = (c, k) => { const d = Object.keys(DATA.skins[c]).includes(k) && DATA.skins[c][k]; return !!d && (d.pack && packHas(d.pack) || (!d.pack || !!d.medal) && (!d.all || allClear()) && goldCount() >= (d.gold || 0) && medalCount() >= (d.medal || 0)); };
const skinOn = c => skinOwned(c, SV.skins[c]) ? SV.skins[c] : 'normal';
const setOn = (k, c) => DATA.packs[k] ? packLook(k, c) : DATA.sets[k].on[c] || 'normal', setHas = k => Object.keys(DATA.skins).filter(c => setOn(k, c) !== 'normal' && skinOwned(c, setOn(k, c))).length, setAll = k => Object.keys(DATA.sets[k].on).filter(c => setOn(k, c) !== 'normal').length;
const setNow = () => Object.keys(DATA.sets).find(k => Object.keys(DATA.skins).every(c => skinOn(c) === setOn(k, c))); // いま、そろいで着ている組み合わせ
const skinNow = c => G.peek ? G.peek.c === 'set' ? setOn(G.peek.k, c) : G.peek.c === c ? G.peek.k : 'normal' : G.demo ? 'normal' : trySkin[c] || daily && daily.rule.look && daily.rule.look[c] || skinOn(c);
const skinList = () => Object.keys(DATA.skins).flatMap(c => Object.keys(DATA.skins[c]).filter(k => k !== 'normal').map(k => [c, k]));
function applyLook() { const z = THEMES.zombie(skinNow('zombie')), g = THEMES.gun(skinNow('gun')); G.look = { legend: skinNow('wear') === 'legend', z: { ...z.z, ...THEMES.boss(skinNow('boss')) }, dead: z.dead, t: THEMES.trap(skinNow('trap')), p: THEMES.wear(skinNow('wear')), gun: g.gun, missile: g.missile, w: g.pal ? g : null }; }
// 武器を撃つ。いつもの演出のあとに、いま出た粒や弾だけ色を変える（WEAPON_LOGIC はそのまま使える）
function fireGun(name, p, t, d, w) {
  const L = G.look.w, n = L && [G.parts.length, G.tracers.length, G.bolts.length, G.rings.length, G.flashes.length]; WEAPON_LOGIC[name](p, t, d, w); if (!L) return;
  for (const o of G.parts.slice(n[0])) { if (o.k === 0) o.pal = L.pal; if (o.k === 2) o.cols = L.ice; } for (const o of G.tracers.slice(n[1])) o.c = L.tracer; for (const o of G.bolts.slice(n[2])) o.c = L.bolt; for (const o of G.rings.slice(n[3])) if (o.c === '#c79bff') o.c = L.ring; for (const o of G.flashes.slice(n[4])) o.c = L.light;
  if (G.parts.length < 300) for (let i = name === 'flame' || name === 'freeze' ? 1 : 4; i > 0; i--) { const a = p.aim + rnd(-.4, .4), s = rnd(90, 260); G.parts.push({ k: L.mark[0], x: p.x + cos(p.aim) * 16, y: p.y - 8 + sin(p.aim) * 16, vx: cos(a) * s, vy: sin(a) * s, g: 0, c: L.mark[1 + (random() * 2 | 0)], ph: rnd(0, TAU), t: 0, life: rnd(.3, .6) }); }
}

const FIRE = ['#ff5a6a', '#ffd24a', '#6ae08a', '#6ab8ff', '#d48aff', '#ff9a3a'], PETAL = ['#ffd3e2', '#ffb0cc', '#ff8fb6', '#fff0f5'], XMAS = ['#ff4a4a', '#5ae07a', '#ffffff', '#ffd24a'];
const pinkPuff = ART.puffOf(['#fff5f8', '#ffd3e2', '#ff9fc0', '#d8688f', '#7a4260', '#3a2c44'], ['#ffffff', '#fff0f5', '#ffc4d8', '#f08cae', '#94557a', '#4a3a56']), bluePuff = ART.puffOf(['#f4fdff', '#a8f0ff', '#4ac0ff', '#2a6ae0', '#2c3a7a', '#22264a'], ['#ffffff', '#dcfaff', '#8adcff', '#5a98f8', '#4a5a9c', '#343a60']), snowPuff = ART.puffOf(['#ffffff', '#f0faff', '#cfe6f4', '#93b4d0', '#566a8c', '#30384e'], ['#ffffff', '#ffffff', '#eaf6ff', '#bcd6ea', '#7488a8', '#424c66']);
const nightPuff = ART.puffOf(['#fff0c0', '#ffb84a', '#f0782a', '#8a3a9c', '#4a2468', '#281838'], ['#ffffff', '#ffe0a0', '#ff9a4a', '#a85ac0', '#643a88', '#3c2650']), RAIN = ['#ff5a5a', '#ff9a3a', '#ffe04a', '#5ae07a', '#5ab8ff', '#a87aff'];
const SKIN_PUFF = { sakura: [.45, pinkPuff], hanabi: [.25], dokan: [.45], coin: [.45], aoi: [1, bluePuff], xmas: [.6, snowPuff], kabocha: [.8, nightPuff], note: [.4], rainbow: [.45, snowPuff], bubble: [.4, bluePuff] }; // [煙の量, 色]
const words = {}; // 「ドカン！」の絵。文字を小さく描いて、白・黄・赤のふちをつける
function wordArt(s, u, C = ['#0b0a14', '#e2362c', '#fff6c8', '#ffd24a']) { // C＝[外のふち, 内のふち, 文字の上, 文字の下]
  const key = s + u + C; if (words[key]) return words[key];
  const w = s.length * 16, a = ART.mk(w * 5, 90), g = a.getContext('2d', { willReadFrequently: true }); g.font = '80px Dot'; g.fillStyle = '#fff'; g.fillText(s, 0, 75); // 5倍で描いて、1ドットずつ真ん中を読む（画数の多い漢字がつぶれない）
  const d = g.getImageData(0, 0, w * 5, 90).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < 18 && d[((y * 5 + 2) * w * 5 + x * 5 + 2) * 4 + 3] > 127, c = ART.mk(w * u + 8, 18 * u + 8), q = c.getContext('2d');
  for (const [col, r] of [[C[0], u + 1], [C[1], 1], ['', 0]]) for (let y = 0; y < 18; y++) for (let x = 0; x < w; x++) if (on(x, y)) { q.fillStyle = col || (y < 8 ? C[2] : C[3]); q.fillRect(4 + x * u - r, 4 + y * u - r, u + r * 2, u + r * 2); }
  if (document.fonts.check('16px Dot', s)) words[key] = c; return c; // 字体の読み込み前の絵は使い回さない
}
const burst = (n, x, y, fn) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), o = fn(i); G.parts.push({ x, y: y - 6, vx: cos(a) * o.s, vy: sin(a) * o.s * .85 - (o.up || 0), ph: rnd(0, TAU), t: 0, ...o }); } };
const SKIN_LOGIC = {
  hanabi(x, y, r, q, n) { // 二重の輪に開く花火。連鎖するほど色が変わる
    const c1 = FIRE[n % 6], c2 = FIRE[(n + 2) % 6]; for (const [c, m, v] of [[c1, 30, 3.3], [c2, 20, 2.1], ['#fff8dc', 10, 1]]) for (let i = 0; i < m * q; i++) { const a = (i + rnd(-.2, .2)) / (m * q) * TAU, s = r * v * rnd(.92, 1.08); G.parts.push({ k: 'star', x, y: y - 8, vx: cos(a) * s, vy: sin(a) * s * .85, g: 34, c, r: 2, t: 0, life: rnd(.8, 1.15) }); }
    SND.crack();
  },
  sakura(x, y, r, q) { burst(30 * q, x, y, i => ({ k: 'petal', s: rnd(.5, 3) * r, up: 40, g: 46, c: PETAL[i & 3], life: rnd(1, 1.9) })); SND.chime(); }, // 花びらが舞い上がって、ひらひら落ちる
  dokan(x, y, r, q, n) { // まんがの文字。3連鎖から大きくなる。敵がかくれないよう、大きい文字は同時に1つだけ
    for (let i = 0; i < 12 * q; i++) { const a = i / (12 * q) * TAU; G.parts.push({ k: 'spike', x: x + cos(a) * r * .3, y: y - 5 + sin(a) * r * .25, vx: cos(a) * r * 3, vy: sin(a) * r * 2.5, g: 0, a, r: r * .3, t: 0, life: .34 }); }
    const u = n > 2 ? 2 : 1, w = G.parts.filter(o => o.k === 'word'); if (r > 34 && w.length < 5 && !w.some(o => o.t < .05)) { if (u > 1) G.parts = G.parts.filter(o => o.k !== 'word' || o.u < 2); G.parts.push({ k: 'word', x: x + rnd(-8, 8), y: y - 30 - u * 8, vx: 0, vy: -44, g: 0, s: n > 1 && u < 2 ? 'ドカーン！' : 'ドカン！', u, t: 0, life: .75 }); }
    SND.pop();
  },
  aoi(x, y, r, q) { burst(16 * q, x, y, i => ({ k: 'star', s: rnd(1.5, 3.6) * r, g: -30, c: i & 1 ? '#a8f0ff' : '#4ac0ff', life: rnd(.5, .9) })); SND.zap(.5); }, // 青い炎
  xmas(x, y, r, q) { burst(14 * q, x, y, i => ({ k: 'star', s: rnd(1.8, 3.3) * r, g: 40, c: XMAS[i & 3], life: rnd(.7, 1.1) })); burst(18 * q, x, y, () => ({ k: 'flake', s: rnd(.5, 2.6) * r, up: 30, g: 40, c: '#ffffff', life: rnd(1, 1.8) })); SND.chime(); SND.crack(); }, // 雪と、赤と緑のかざり
  coin(x, y, r, q) { burst(22 * q, x, y, () => ({ k: 'coin', s: rnd(.6, 2.6) * r, up: 90, g: 230, life: rnd(.7, 1.1) })); SND.coin(); }, // 金貨が噴き出す
};
Object.assign(SKIN_LOGIC, {
  kabocha(x, y, r, q) { burst(12 * q, x, y, i => ({ k: 'bat', s: rnd(1.2, 3) * r, up: 30, g: -50, c: i & 1 ? '#5a2c80' : '#2a1838', life: rnd(.8, 1.4) })); burst(12 * q, x, y, i => ({ k: 'star', s: rnd(1.5, 3.2) * r, g: 50, c: i & 1 ? '#ff9a3a' : '#c07aff', life: rnd(.6, 1) })); SND.gas(); },
  note(x, y, r, q, n) { burst(18 * q, x, y, i => ({ k: 'note', s: rnd(.8, 2.8) * r, up: 40, g: -20, c: FIRE[(i + n) % 6], life: rnd(.8, 1.5) })); SND.chime(); SND.bell(n & 1); },
  rainbow(x, y, r, q) { RAIN.forEach((c, i) => G.rings.push({ x, y, r: 4, to: r * (1.75 - i * .17), t: -i * .035, life: .6, c })); burst(18 * q, x, y, i => ({ k: 'star', s: rnd(1.6, 3.2) * r, g: 20, c: RAIN[i % 6], life: rnd(.6, 1) })); SND.chime(); },
  bubble(x, y, r, q) { burst(24 * q, x, y, i => ({ k: 'bubble', s: rnd(.4, 2.6) * r, up: 20, g: -46, r: rnd(2, 6), c: i % 3 ? '#a8f0ff' : '#ffc0e8', life: rnd(1, 1.9) })); SND.pop(); },
});
const SKIN_PART = {
  paper(o, k, x, y) { const f = sin(o.t * 9 + o.ph); if (k > .8 && floor(o.t * 30) % 2) return; ctx.fillStyle = o.c; const h = max(1, round(abs(f) * 4)); ctx.fillRect(round(x + cos(o.t * 4 + o.ph) * 4), round(y - h / 2), 3, h); },
  ink(o, k, x, y) { ctx.globalAlpha = min(1, (1 - k) * 2.5); ctx.fillStyle = o.c; const r = 2 + (o.ph * 7 | 0) % 3; x = round(x); y = round(y); ctx.fillRect(x - r, y - 1, r * 2, 3); ctx.fillRect(x - r + 1, y - 2, r * 2 - 2, 5); ctx.globalAlpha = 1; },
  bat(o, k, x, y) { ctx.fillStyle = o.c; const u = sin(o.t * 22 + o.ph) > 0 ? -2 : 1; x = round(x); y = round(y); ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillRect(x - 4, y + u, 3, 2); ctx.fillRect(x + 2, y + u, 3, 2); ctx.fillRect(x - 5, y + u + 1, 1, 2); ctx.fillRect(x + 5, y + u + 1, 1, 2); },
  note(o, k, x, y) { if (k > .8 && floor(o.t * 30) % 2) return; x = round(x + sin(o.t * 6 + o.ph) * 3); y = round(y); for (const [c, d] of [['#1c1420', 1], [o.c, 0]]) { ctx.fillStyle = c; ctx.fillRect(x - 2 + d, y + 2 + d, 4, 3); ctx.fillRect(x + 1 + d, y - 5 + d, 1, 8); ctx.fillRect(x + 2 + d, y - 5 + d, 3, 2); } },
  bubble(o, k, x, y) { const r = round(o.r || 3); if (k > .92) return; ctx.globalAlpha = .85; ctx.strokeStyle = o.c; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(round(x + sin(o.t * 4 + o.ph) * 3), round(y), r, 0, TAU); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(round(x + sin(o.t * 4 + o.ph) * 3 - r * .5), round(y - r * .5), 1, 1); ctx.globalAlpha = 1; },
  star(o, k, x, y) { if (k > .6 && (o.t * 30 + o.x | 0) % 3 === 0) return; ctx.fillStyle = o.c; for (let i = 1; i < 4; i++) { ctx.globalAlpha = (.7 - i * .16) * (1 - k); ctx.fillRect(round(x - o.vx * .03 * i), round(y - o.vy * .03 * i), 2, 2); } ctx.globalAlpha = 1; ctx.fillStyle = k < .18 ? '#fff8dc' : o.c; const r = k > .8 ? 1 : k > .5 ? 2 : 3; ctx.fillRect(round(x), round(y), r, r); },
  petal(o, k, x, y) { const f = sin(o.t * 7 + o.ph); ctx.globalAlpha = min(1, (1 - k) * 3); ctx.fillStyle = o.c; x = round(x + f * 5); y = round(y); if (abs(f) < .4) ctx.fillRect(x, y, 2, 3); else { ctx.fillRect(x, y, 4, 2); ctx.fillRect(x + (f > 0 ? 1 : 0), y + 2, 2, 1); } ctx.globalAlpha = 1; },
  spike(o, k, x, y) { ctx.strokeStyle = k < .5 ? '#fff6c8' : '#ffb03a'; ctx.lineWidth = 3 * (1 - k) + .5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cos(o.a) * o.r * (1 - k), y + sin(o.a) * o.r * .85 * (1 - k)); ctx.stroke(); },
  word(o, k, x, y) { const im = wordArt(o.s, o.u), z = o.t < .06 ? .6 : o.t < .12 ? 1.25 : 1, w = round(im.width * z), h = round(im.height * z); if (k > .75 && floor(o.t * 30) % 2) return; ctx.drawImage(im, round(x - w / 2), round(y - h / 2), w, h); },
  flake(o, k, x, y) { ctx.globalAlpha = min(1, (1 - k) * 3); ctx.fillStyle = o.c; x = round(x + sin(o.t * 5 + o.ph) * 4); y = round(y); ctx.fillRect(x - 2, y, 5, 1); ctx.fillRect(x, y - 2, 1, 5); ctx.fillRect(x - 1, y - 1, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillRect(x - 1, y + 1, 1, 1); ctx.globalAlpha = 1; },
  coin(o, k, x, y) { if (k > .75 && floor(o.t * 30) % 2) return; const w = [5, 3, 1, 3][floor(o.t * 16 + o.ph) & 3]; x = round(x - w / 2); y = round(y); ctx.fillStyle = '#5a3410'; ctx.fillRect(x - 1, y - 1, w + 2, 8); ctx.fillStyle = '#c98a1c'; ctx.fillRect(x, y, w, 6); ctx.fillStyle = '#ffd24a'; ctx.fillRect(x, y, w, 5); ctx.fillStyle = '#fff6c8'; ctx.fillRect(x, y + 1, 1, 2); },
  bit(o, k, x, y) { ctx.fillStyle = o.c; const r = k > .6 ? 1 : 2; ctx.fillRect(round(x), round(y), r, r); },
  heart(o, k, x, y) { ctx.fillStyle = o.c; x = round(x); y = round(y - k * 6); ctx.fillRect(x - 2, y - 1, 2, 2); ctx.fillRect(x + 1, y - 1, 2, 2); ctx.fillRect(x - 2, y, 5, 1); ctx.fillRect(x - 1, y + 1, 3, 1); ctx.fillRect(x, y + 2, 1, 1); },
};

// ---------- 着せかえの画面。右側で、選んだものを実際に見せる ----------
let skinCat = 'set';
function openSkin(c = skinCat) { skinCat = c; trySkin = {}; if (!G.peek) { reset(true); G.gim = []; G.put = []; } peek(c === 'shop' ? packList()[0] : c === 'set' ? setNow() || 'normal' : skinOn(c)); show('skin'); if (c === 'shop') shopSay(); paintSkin(); }
function peek(k) { $('skinC').textContent = ''; G.peek = { c: skinCat === 'shop' ? 'set' : skinCat, k, t: 0, n: 0, w: G.peek ? G.peek.w : 0 }; G.zs = []; G.shots = []; G.corpses = []; G.parts = []; G.fin = null; applyLook(); }
const PEEK_GUNS = ['shotgun', 'flame', 'tesla', 'rocket', 'freeze'];
function peekStep() { // そろいは「ゾンビと爆発・武器・とどめ・拠点」を順番に見せる
  const o = G.peek; if (o.c !== 'set') return peekOne(o.c); o.s = o.s || 1; peekOne(['base', 'zombie', 'gun', 'finish'][o.s % 4]); if (!o.t) { do o.s++; while (DATA.packs[o.k] && ['base', 0, 'gun', 'finish'][o.s % 4] && setOn(o.k, ['base', 0, 'gun', 'finish'][o.s % 4]) === 'normal'); if (DATA.packs[o.k]) applyLook(); o.gun = null; G.zs = []; G.shots = []; }
}
function peekOne(c) { // 種類ごとの見本をくり返す
  const o = G.peek, x = 416, y = 286, p = G.pl, first = !o.t; o.t += 1 / 60; const crowd = (n, dx, w, types = ['normal']) => { for (let i = 0; i < n; i++) spawn(types[i % types.length], x + dx + rnd(-w, w), y + rnd(-40, 40)); for (const z of G.zs) z.sp = 0; };
  p.muzzle -= 1 / 60;
  if (c === 'base') { if (o.t > 3.2) o.t = 0; return; } if (c === 'wear' || c === 'trap') return;
  if (c === 'boss') { if (o.t > 2.2) { o.t = 0; o.w++; } return; }
  if (c === 'chain') { if (first) { const q = 1 + o.w++ % 3; bigWord(q, FINALE[o.k].word[q - 1]); } if (o.t > 2) o.t = 0; return; }
  if (c === 'finish') { if (first) { bossDownLook(); o.e = { x, y }; } if (o.t < 1.9) { G.cam.vx = 0; finishFx(o.e, o.t); } if (o.t > 3.4) o.t = 0; return; }
  if (c === 'gun') { // 主人公が、武器を順番に撃つ
    if (first) { G.zs = []; crowd(18, 16, 30); for (const z of G.zs) z.hp = z.max = 90; for (const z of G.zs) z.d = { ...z.d, mass: 6 }; o.gun = PEEK_GUNS[o.w++ % PEEK_GUNS.length]; o.cd = .4; p.x = x - 62; p.y = y; p.face = 1; }
    const w = DATA.weapons[o.gun]; buildGrid(); let t = null, bd = w.range; for (const z of G.zs) { const d = hypot(z.x - p.x, z.y - p.y); if (!z.dead && d < bd) { bd = d; t = z; } } if (t) p.aim = atan2(t.y - p.y, t.x - p.x); if (t && (o.cd -= 1 / 60) <= 0) { o.cd = w.cd; fireGun(o.gun, p, t, bd, w); } if (o.t > 3) o.t = 0; return;
  }
  if (first) { o.n = 0; o.chain = { n: 0, kills: 0, t: 0 }; if (c === 'zombie') { G.zs = []; ['normal', 'fast', 'giant', 'deaf', 'puff', 'scream', 'shield', 'normal', 'fast', 'normal'].forEach((k, i) => spawn(k, x - 66 + i % 5 * 33, y - 20 + (i / 5 | 0) * 44)); let n = 0; for (const z of G.zs) { z.sp = 0; if (z.type === 'normal') z.pal = n++ % 5; } } else crowd(26, 0, 62); }
  if (c === 'zombie') for (const z of G.zs) z.ph += .09;
  const at = c === 'zombie' ? [3.2, 3.4, 3.6] : [.7, .95, 1.2]; if (o.n < 3 && o.t > at[o.n]) { const [dx, dy] = [[-34, 8], [36, -14], [2, 16]][o.n++]; buildGrid(); explode(x + dx, y + dy, 'barrel', o.chain); if (o.c === 'set' && o.n === 3) bigWord(2, FINALE[skinNow('chain')].word[1]); } if (o.t > at[2] + 1.9) { G.zs = []; o.t = 0; }
}
function drawPeek() { // 服は小さくて見えにくいので、4人を大きく見せる
  const o = G.peek; if (o.c === 'set') { // 下に、4人とボスと罠をならべる
    const put = (a, x, z) => { ctx.fillStyle = 'rgba(8,6,20,.6)'; ctx.fillRect(round(x - 12), VH - 13, 24, 4); ctx.drawImage(a, round(x - a.width * z / 2), round(VH - 10 - a.height * z), round(a.width * z), round(a.height * z)); }, f = floor(o.t * 6) & 3, w = VW * .5 / 7;
    ctx.fillStyle = 'rgba(13,11,26,.6)'; ctx.fillRect(round(VW * .5), VH - 52, round(VW * .5), 52); Object.keys(DATA.chars).forEach((c, i) => put(G.look.p[c][f].r, VW * .5 + w * (i + .8), 1.5)); const B = G.look.z.bossBrute[0][f].r; put(B, VW * .5 + w * 5, 48 / B.height); const q = G.look.t.barrel, b = Array.isArray(q) ? q[0] : q; put(b, VW * .5 + w * 6.3, 1.5); return;
  }
  if (!['wear', 'trap', 'boss'].includes(o.c)) return; const X = VW * .75, s = 3; ctx.fillStyle = 'rgba(13,11,26,.55)'; ctx.fillRect(round(X - 76), 14, 152, VH - 28);
  if (o.c === 'trap') { ['barrel', 'gas', 'ice', 'siren', 'rcar', 'beacon', 'abomb', 'mine', 'decoy'].forEach((n, i) => { const q = G.look.t[n], a = Array.isArray(q) ? q[floor(o.t * 2.5) & 1] : q, x = round(X + (i % 3 - 1) * 48), y = round(20 + (VH - 40) * ((i / 3 | 0) + 1) / 3 - 4), z = (VH - 40) / 3 > 58 ? 2 : 1.75; ctx.fillStyle = 'rgba(8,6,20,.6)'; ctx.fillRect(x - 16, y - 3, 32, 4); ctx.drawImage(a, round(x - a.width * z / 2), round(y - a.height * z), round(a.width * z), round(a.height * z)); }); return; }
  if (o.c === 'boss') { const n = ['bossBrute', 'bossToxic', 'bossMaster', 'bossMother', 'bossClown', 'bossYeti', 'bossCaptain', 'bossSmith'][o.w % 8], a = G.look.z[n][0][floor(o.t * 5) & 3].r, z = n === 'bossMother' ? min(1.3, (VH - 34) / a.height) : min(2, (VH - 34) / a.height), y = VH - 22; ctx.fillStyle = 'rgba(8,6,20,.6)'; ctx.fillRect(round(X - 50), y - 5, 100, 6); ctx.drawImage(a, round(X - a.width * z / 2), round(y - a.height * z), round(a.width * z), round(a.height * z)); return; }
  Object.keys(DATA.chars).forEach((c, i) => { const a = G.look.p[c][floor(o.t * 6) & 3].r, x = round(X + (i % 2 ? 36 : -36)), y = round(VH * (i < 2 ? .47 : .87)); if (o.k === 'legend') { ctx.save(); ctx.translate(x, y - 8); ctx.scale(2, 2); legendBack(0, 0, i); ctx.restore(); } ctx.fillStyle = 'rgba(8,6,20,.6)'; ctx.fillRect(x - 18, y - 4, 36, 5); ctx.drawImage(a, x - a.width * s / 2, y - a.height * s + 6, a.width * s, a.height * s); });
}
const baseIcon = k => { const T = CAMP_SKIN.C[k] || {}, q = ART.mk(22, 20), g = q.getContext('2d'), p = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, G2 = T.grass || ['#3a4438'], W = T.wheel || ['#8a5a48', '#c89a70']; p('#0b0a14', 0, 0, 22, 20); p(G2[0], 1, 1, 20, 18); p((T.brick || ['', '#a87a5c'])[1], 1, 14, 20, 4); const s = T.sign || ['#c4302b', '#ffd24a', '#fff3da']; p('#0b0a14', 3, 3, 16, 8); p(s[1], 4, 4, 14, 6); p(s[0], 5, 5, 12, 4); p(s[2], 7, 6, 8, 2); p('#0b0a14', 4, 11, 2, 6); p('#0b0a14', 16, 11, 2, 6); p(W[1], 9, 12, 4, 4); return q; };
function skinIcon(c, k) { // 一覧の小さな絵
  const im = c === 'base' ? baseIcon(k) : c === 'gun' ? THEMES.gun(k).gun.shotgun : c === 'wear' ? THEMES.wear(k)[sel.char][0].r : c === 'zombie' ? THEMES.zombie(k).z.normal[0][0].r : c === 'trap' ? THEMES.trap(k).siren[1] : c === 'boss' ? (THEMES.boss(k) || ART.zombie).bossBrute[0][0].r : c === 'chain' ? wordArt(FINALE[k].word[0].slice(0, 1), 1, FINALE[k].col) : null, e = el('canvas'); e.width = im ? im.width : 20; e.height = im ? im.height : 20; const g = e.getContext('2d');
  if (im) g.drawImage(im, 0, 0); else if (c === 'finish') { const q = { normal: ['#fff6c8', '#ffd24a', '#ff9a3a'], kami: FIRE, hanabi: ['#6ab8ff', '#ff5a6a'], coin: ['#ffd24a', '#c98a1c'], sakura: PETAL, xmas: ['#ffffff', '#5ae07a', '#ff4a4a'] }[k]; for (let i = 0; i < 16; i++) { const a = i / 8 * TAU, r = i < 8 ? 8 : 4; g.fillStyle = q[i % q.length]; g.fillRect(round(9 + cos(a) * r), round(9 + sin(a) * r), 3, 3); } } else { const pal = (SKIN_PUFF[k] || [])[1] || ART.puff; for (const [n, r, x, y] of [[3, 8, 1, 1], [2, 6, 3, 3], [1, 4, 5, 5]]) g.drawImage(pal[n][r], x, y); if (k !== 'normal' && !(SKIN_PUFF[k] || [])[1]) { g.fillStyle = { hanabi: '#6ab8ff', dokan: '#e2362c', coin: '#fff6c8', note: '#d48aff' }[k]; for (const [x, y] of [[1, 3], [16, 2], [2, 15], [16, 15], [9, 0]]) g.fillRect(x, y, 3, 3); } } return e;
}
const skinHow = d => d.pack ? (d.medal ? `勲章${d.medal}個か、` : '') + `お店の「${DATA.packs[d.pack].name}」` : d.all ? '完全クリア限定　' + clearSteps().map(([ok, s]) => (ok ? '○' : '') + s).join('・') : d.gold ? `金の勲章${d.gold}個で入手` : d.medal ? `勲章${d.medal}個で入手` : '';
function paintSkin() {
  const L = $('skinL'), c = skinCat, T = $('skinT'); L.textContent = T.textContent = ''; $('skin').classList.toggle('shop', c === 'shop'); $('toShop').textContent = c === 'shop' ? '着せかえ' : 'お店'; if (c === 'shop') return paintShop(L);
  for (const q in SKIN_CATS) { const b = el('button', 'dif' + (q === c ? ' on' : ''), SKIN_CATS[q], () => { SND.init(); openSkin(q); SND.put(); }); b.dataset.c = q; b.setAttribute('aria-pressed', q === c); T.append(b); }
  if (c === 'set') return paintSets(L);
  for (const k in DATA.skins[c]) {
    const d = DATA.skins[c][k], own = skinOwned(c, k), row = el('div', 'line skin' + (G.peek.k === k ? ' on' : '')), t = el('button', 'sk'), tx = el('span', 'tx'); tx.append(el('b', '', d.name), el('span', !own && d.pack || d.all ? 'gold' : '', own ? d.desc || `「${DATA.packs[d.pack].name}」の1つ` : skinHow(d))); t.append(skinIcon(c, k), tx); t.setAttribute('aria-pressed', G.peek.k === k);
    t.onclick = () => { SND.init(); peek(k); SND.put(); mark(); }; row.append(t); row.dataset.k = k;
    if (own) row.append(skinOn(c) === k ? el('span', 'max', '使用中') : el('button', 'buy', 'つける', () => { SV.skins[c] = k; save(); peek(k); SND.level(); const y = L.scrollTop; paintSkin(); L.scrollTop = y; }));
    else if (d.all) { } else if (c === 'base') row.append(el('button', 'buy', '試す', () => { SND.init(); SND.put(); openBase(); trySkin = { base: k }; note(`お試し：この画面を出るまで「${d.name}」の拠点`); })); else row.append(el('button', 'buy', '1回試す', () => { SND.init(); trySkin = { [c]: k }; prep(); $('desc').textContent = `お試し：次の1回だけ、${SKIN_CATS[c]}が「${d.name}」になる`; })); L.append(row);
  }
}
function mark() { for (const r of $('skinL').children) { const on = r.dataset.k === G.peek.k; r.classList.toggle('on', on); r.firstChild.setAttribute('aria-pressed', on); } }
function paintSets(L) { // そろい。持っていない物があれば、お試しか「持ち物を着る」を選べる
  const now = setNow();
  for (const k in DATA.sets) {
    const d = DATA.sets[k], has = setHas(k), all = setAll(k), row = el('div', 'line skin' + (G.peek.k === k ? ' on' : '')), t = el('button', 'sk'), tx = el('span', 'tx'); tx.append(el('b', '', d.name), el('span', '', d.desc)); if (has < all) tx.append(el('span', 'gold', `持っている物 ${has}/${all}`)); t.append(skinIcon('wear', setOn(k, 'wear')), tx); t.setAttribute('aria-pressed', G.peek.k === k);
    t.onclick = () => { SND.init(); peek(k); SND.put(); mark(); }; row.append(t); row.dataset.k = k; const B = el('div', 'sb');
    const put = () => { for (const c in DATA.skins) SV.skins[c] = skinOwned(c, setOn(k, c)) ? setOn(k, c) : has < all ? skinOn(c) : 'normal'; save(); peek(k); SND.level(); const y = L.scrollTop; paintSkin(); L.scrollTop = y; };
    if (now === k) B.append(el('span', 'max', '使用中')); else if (has === all) B.append(el('button', 'buy', 'つける', put));
    else { B.append(el('button', 'buy', '1回試す', () => { SND.init(); trySkin = {}; for (const c in DATA.skins) trySkin[c] = setOn(k, c); prep(); $('desc').textContent = `お試し：次の1回だけ、全部が「${d.name}」のそろいになる`; })); if (has) B.append(el('button', 'buy', '持ち物を着る', put)); }
    row.append(B); L.append(row);
  }
}
// はじまりのプレゼント。最初から使える着せかえを、初めて拠点に来たときに1回だけ知らせる
const giftList = () => skinList().filter(([c, k]) => { const d = DATA.skins[c][k]; return !d.pack && !d.medal && !d.gold && !d.all; });
function comeBase() { openBase(); if (SV.gift) return; const L = giftList(), B = $('giftL'); B.textContent = ''; txt($('giftN'), `着せかえを${L.length}つもらった`); L.forEach(([c, k], i) => { const e = el('div', 'gf'); e.style.animationDelay = .25 + i * .16 + 's'; e.append(skinIcon(c, k), el('b', '', DATA.skins[c][k].name), el('span', '', SKIN_CATS[c])); B.append(e); }); show('gift'); SND.level(); }
const giftEnd = () => { SV.gift = 1; save(); SND.init(); };
$('giftA').onclick = () => { giftEnd(); G.peek = null; openSkin('wear'); }; $('giftB').onclick = () => { giftEnd(); SND.put(); openBase(); };
$('toSkin').onclick = () => { SND.init(); G.peek = null; openSkin(); SND.put(); }; $('skinX').onclick = () => { SND.put(); openBase(); };
