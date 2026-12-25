'use strict';
// 着せかえ。名前や手に入れ方は data.js の skins、服・ゾンビ・武器の絵は themes.js。変えるのは見た目と音だけで、当たり判定・範囲の輪は全部同じにする。
// 爆発を増やすときは SKIN_LOGIC に「爆発したとき」を足す。part は G.parts に入れる粒で、k は下の SKIN_PART の名前。
let trySkin = {}; // お試し中の見た目 { 種類: 名前 }。1回の出撃で終わる
const SKIN_CATS = { blast: '爆発', gun: '武器', wear: '服', zombie: 'ゾンビ' };
const goldCount = () => DATA.medals.filter(m => SV.medal[m.of] >= 3).length, medalCount = () => DATA.medals.reduce((a, m) => a + (SV.medal[m.of] || 0), 0);
const skinOwned = (c, k) => { const d = Object.keys(DATA.skins[c]).includes(k) && DATA.skins[c][k]; return !!d && !d.sale && goldCount() >= (d.gold || 0) && medalCount() >= (d.medal || 0); };
const skinOn = c => skinOwned(c, SV.skins[c]) ? SV.skins[c] : 'normal';
const skinNow = c => G.peek ? G.peek.c === c ? G.peek.k : 'normal' : G.demo ? 'normal' : trySkin[c] || daily && daily.rule.look && daily.rule.look[c] || skinOn(c);
const skinList = () => Object.keys(DATA.skins).flatMap(c => Object.keys(DATA.skins[c]).filter(k => k !== 'normal').map(k => [c, k]));
function applyLook() { const z = THEMES.zombie(skinNow('zombie')), g = THEMES.gun(skinNow('gun')); G.look = { z: z.z, dead: z.dead, p: THEMES.wear(skinNow('wear')), gun: g.gun, missile: g.missile, w: g.pal ? g : null }; }
// 武器を撃つ。いつもの演出のあとに、いま出た粒や弾だけ色を変える（WEAPON_LOGIC はそのまま使える）
function fireGun(name, p, t, d, w) {
  const L = G.look.w, n = L && [G.parts.length, G.tracers.length, G.bolts.length, G.rings.length, G.flashes.length]; WEAPON_LOGIC[name](p, t, d, w); if (!L) return;
  for (const o of G.parts.slice(n[0])) { if (o.k === 0) o.pal = L.pal; if (o.k === 2) o.cols = L.ice; } for (const o of G.tracers.slice(n[1])) o.c = L.tracer; for (const o of G.bolts.slice(n[2])) o.c = L.bolt; for (const o of G.rings.slice(n[3])) if (o.c === '#c79bff') o.c = L.ring; for (const o of G.flashes.slice(n[4])) o.c = L.light;
  if (G.parts.length < 300) for (let i = name === 'flame' || name === 'freeze' ? 1 : 4; i > 0; i--) { const a = p.aim + rnd(-.4, .4), s = rnd(90, 260); G.parts.push({ k: L.mark[0], x: p.x + cos(p.aim) * 16, y: p.y - 8 + sin(p.aim) * 16, vx: cos(a) * s, vy: sin(a) * s, g: 0, c: L.mark[1 + (random() * 2 | 0)], ph: rnd(0, TAU), t: 0, life: rnd(.3, .6) }); }
}

const FIRE = ['#ff5a6a', '#ffd24a', '#6ae08a', '#6ab8ff', '#d48aff', '#ff9a3a'], PETAL = ['#ffd3e2', '#ffb0cc', '#ff8fb6', '#fff0f5'], XMAS = ['#ff4a4a', '#5ae07a', '#ffffff', '#ffd24a'];
const pinkPuff = ART.puffOf(['#fff5f8', '#ffd3e2', '#ff9fc0', '#d8688f', '#7a4260', '#3a2c44'], ['#ffffff', '#fff0f5', '#ffc4d8', '#f08cae', '#94557a', '#4a3a56']), bluePuff = ART.puffOf(['#f4fdff', '#a8f0ff', '#4ac0ff', '#2a6ae0', '#2c3a7a', '#22264a'], ['#ffffff', '#dcfaff', '#8adcff', '#5a98f8', '#4a5a9c', '#343a60']), snowPuff = ART.puffOf(['#ffffff', '#f0faff', '#cfe6f4', '#93b4d0', '#566a8c', '#30384e'], ['#ffffff', '#ffffff', '#eaf6ff', '#bcd6ea', '#7488a8', '#424c66']);
const SKIN_PUFF = { sakura: [.45, pinkPuff], hanabi: [.25], dokan: [.45], coin: [.45], aoi: [1, bluePuff], xmas: [.6, snowPuff] }; // [煙の量, 色]
const words = {}; // 「ドカン！」の絵。文字を小さく描いて、白・黄・赤のふちをつける
function wordArt(s, u) {
  const key = s + u; if (words[key]) return words[key];
  const w = s.length * 16, a = ART.mk(w, 18), g = a.getContext('2d', { willReadFrequently: true }); g.font = '16px Dot'; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.fillText(s, 0, 1);
  const d = g.getImageData(0, 0, w, 18).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < 18 && d[(y * w + x) * 4 + 3] > 110, c = ART.mk(w * u + 8, 18 * u + 8), q = c.getContext('2d');
  for (const [col, r] of [['#0b0a14', u + 1], ['#e2362c', 1], ['', 0]]) for (let y = 0; y < 18; y++) for (let x = 0; x < w; x++) if (on(x, y)) { q.fillStyle = col || (y < 8 ? '#fff6c8' : '#ffd24a'); q.fillRect(4 + x * u - r, 4 + y * u - r, u + r * 2, u + r * 2); }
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
const SKIN_PART = {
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
let skinCat = 'blast';
function openSkin(c = skinCat) { skinCat = c; trySkin = {}; if (!G.peek) { reset(true); G.gim = []; G.put = []; } peek(skinOn(c)); show('skin'); paintSkin(); }
function peek(k) { G.peek = { c: skinCat, k, t: 0, n: 0, w: G.peek ? G.peek.w : 0 }; G.zs = []; G.shots = []; G.corpses = []; applyLook(); }
const PEEK_GUNS = ['shotgun', 'flame', 'tesla', 'rocket', 'freeze'];
function peekStep() { // 種類ごとの見本をくり返す
  const o = G.peek, x = 416, y = 286, p = G.pl, first = !o.t; o.t += 1 / 60; const crowd = (n, dx, w, types = ['normal']) => { for (let i = 0; i < n; i++) spawn(types[i % types.length], x + dx + rnd(-w, w), y + rnd(-40, 40)); for (const z of G.zs) z.sp = 0; };
  p.muzzle -= 1 / 60;
  if (o.c === 'wear') return;
  if (o.c === 'gun') { // 主人公が、武器を順番に撃つ
    if (first) { G.zs = []; crowd(18, 16, 30); for (const z of G.zs) z.hp = z.max = 90; for (const z of G.zs) z.d = { ...z.d, mass: 6 }; o.gun = PEEK_GUNS[o.w++ % PEEK_GUNS.length]; o.cd = .4; p.x = x - 62; p.y = y; p.face = 1; }
    const w = DATA.weapons[o.gun]; buildGrid(); let t = null, bd = w.range; for (const z of G.zs) { const d = hypot(z.x - p.x, z.y - p.y); if (!z.dead && d < bd) { bd = d; t = z; } } if (t) p.aim = atan2(t.y - p.y, t.x - p.x); if (t && (o.cd -= 1 / 60) <= 0) { o.cd = w.cd; fireGun(o.gun, p, t, bd, w); } if (o.t > 3) o.t = 0; return;
  }
  if (first) { o.n = 0; o.chain = { n: 0, kills: 0, t: 0 }; if (o.c === 'zombie') { G.zs = []; ['normal', 'fast', 'giant', 'deaf', 'puff', 'scream', 'normal', 'normal', 'fast', 'normal'].forEach((k, i) => spawn(k, x - 66 + i % 5 * 33, y - 20 + (i / 5 | 0) * 44)); let n = 0; for (const z of G.zs) { z.sp = 0; if (z.type === 'normal') z.pal = n++ % 5; } } else crowd(26, 0, 62); }
  if (o.c === 'zombie') for (const z of G.zs) z.ph += .09;
  const at = o.c === 'zombie' ? [3.2, 3.4, 3.6] : [.7, .95, 1.2]; if (o.n < 3 && o.t > at[o.n]) { const [dx, dy] = [[-34, 8], [36, -14], [2, 16]][o.n++]; buildGrid(); explode(x + dx, y + dy, 'barrel', o.chain); } if (o.t > at[2] + 1.9) { G.zs = []; o.t = 0; }
}
function drawPeek() { // 服は小さくて見えにくいので、4人を大きく見せる
  const o = G.peek; if (o.c !== 'wear') return; const X = VW * .75, s = 3; ctx.fillStyle = 'rgba(13,11,26,.55)'; ctx.fillRect(round(X - 76), 14, 152, VH - 28);
  Object.keys(DATA.chars).forEach((c, i) => { const a = G.look.p[c][floor(o.t * 6) & 3].r, x = round(X + (i % 2 ? 36 : -36)), y = round(VH * (i < 2 ? .47 : .87)); ctx.fillStyle = 'rgba(8,6,20,.6)'; ctx.fillRect(x - 18, y - 4, 36, 5); ctx.drawImage(a, x - a.width * s / 2, y - a.height * s + 6, a.width * s, a.height * s); });
}
function skinIcon(c, k) { // 一覧の小さな絵
  const im = c === 'gun' ? THEMES.gun(k).gun.shotgun : c === 'wear' ? THEMES.wear(k)[sel.char][0].r : c === 'zombie' ? THEMES.zombie(k).z.normal[0][0].r : null, e = el('canvas'); e.width = im ? im.width : 20; e.height = im ? im.height : 20; const g = e.getContext('2d');
  if (im) g.drawImage(im, 0, 0); else { const pal = (SKIN_PUFF[k] || [])[1] || ART.puff; for (const [n, r, x, y] of [[3, 8, 1, 1], [2, 6, 3, 3], [1, 4, 5, 5]]) g.drawImage(pal[n][r], x, y); if (k !== 'normal' && !(SKIN_PUFF[k] || [])[1]) { g.fillStyle = { hanabi: '#6ab8ff', dokan: '#e2362c', coin: '#fff6c8' }[k]; for (const [x, y] of [[1, 3], [16, 2], [2, 15], [16, 15], [9, 0]]) g.fillRect(x, y, 3, 3); } } return e;
}
const skinHow = d => d.gold ? `金の勲章${d.gold}個で入手` : d.medal ? `勲章${d.medal}個で入手` : '';
function paintSkin() {
  const L = $('skinL'), c = skinCat, T = $('skinT'); L.textContent = T.textContent = '';
  for (const q in SKIN_CATS) { const b = el('button', 'dif' + (q === c ? ' on' : ''), SKIN_CATS[q], () => { SND.init(); openSkin(q); SND.put(); }); b.dataset.c = q; b.setAttribute('aria-pressed', q === c); T.append(b); }
  for (const k in DATA.skins[c]) {
    const d = DATA.skins[c][k], own = skinOwned(c, k), row = el('div', 'line skin' + (G.peek.k === k ? ' on' : '')), t = el('button', 'sk'), tx = el('span', 'tx'); tx.append(el('b', '', d.name), el('span', d.sale ? 'gold' : '', d.sale ? 'アプリ版で販売' : own ? d.desc : skinHow(d))); t.append(skinIcon(c, k), tx); t.setAttribute('aria-pressed', G.peek.k === k);
    t.onclick = () => { SND.init(); peek(k); SND.put(); mark(); }; row.append(t); row.dataset.k = k;
    if (own) row.append(skinOn(c) === k ? el('span', 'max', '使用中') : el('button', 'buy', 'つける', () => { SV.skins[c] = k; save(); peek(k); SND.level(); const y = L.scrollTop; paintSkin(); L.scrollTop = y; }));
    else row.append(el('button', 'buy', '1回試す', () => { SND.init(); trySkin = { [c]: k }; prep(); $('desc').textContent = `お試し：次の1回だけ、${SKIN_CATS[c]}が「${d.name}」になる`; })); L.append(row);
  }
  const mark = () => { for (const r of L.children) { const on = r.dataset.k === G.peek.k; r.classList.toggle('on', on); r.firstChild.setAttribute('aria-pressed', on); } };
}
$('toSkin').onclick = () => { SND.init(); G.peek = null; openSkin(); SND.put(); }; $('skinX').onclick = () => { SND.put(); openBase(); };
