'use strict';
// 探索ステージ。地図は data.js の stages（explore: true）の map。単位は1マス＝32ドット。
// 流れ：物資を拾う → 関門の「警備ゾンビ」を罠におびき寄せて倒し、開ける → 荷物を持って出口から脱出する。
const TC = 32;
let block = null, TW = 0, TH = 0; // 通れないマス
const cellOf = (x, y) => clamp(floor(y / TC), 0, TH - 1) * TW + clamp(floor(x / TC), 0, TW - 1);
const TOWN_LOOT = { mat: [12, 52], part: [4, 17], data: [4, 17] }; // [ふつうの箱, 大きい箱]
const isTown = () => !!(G && G.town);

function initTown() {
  const M = G.stage.map; TW = W / TC; TH = H / TC; block = new Uint8Array(TW * TH);
  const fill = ([x, y, w, h], v) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) block[j * TW + i] = v; };
  for (const r of [...M.walls, ...(M.sea || [])]) fill(r, 1);
  const T = G.town = { gates: M.gates.map(([x, y, w, h]) => ({ c: [x, y, w, h], x: x * TC, y: y * TC, w: w * TC, h: h * TC, open: false })), time: G.stage.time[sel.diff] || G.stage.time[0], exits: M.exits.map(([x, y]) => ({ x: x * TC, y: y * TC })), loot: [], bag: { mat: 0, part: 0, data: 0 }, load: 0, opened: 0, stay: 0, seen: new Uint8Array(TW * TH), fields: new Map(), tick: 0, say: 0, surge: false, fill };
  for (const g of T.gates) fill(g.c, 1);
  const spots = M.loot.slice(); for (let i = spots.length - 1; i > 0; i--) { const j = random() * (i + 1) | 0;[spots[i], spots[j]] = [spots[j], spots[i]]; } // 箱の場所と中身は毎回変わる
  const kinds = ['mat', 'part', 'data']; spots.slice(0, M.lootN).forEach(([x, y], i) => T.loot.push({ x: x * TC, y: y * TC, k: kinds[i % 3], big: 0 })); M.big.forEach(([x, y], i) => T.loot.push({ x: x * TC, y: y * TC, k: kinds[(i + (random() * 3 | 0)) % 3], big: 1 }));
  for (const [x, y, n, giant] of M.sleep) for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = 40 * sqrt(random()); spawn(i < (giant || 0) ? 'giant' : random() < .12 ? 'fast' : G.stage.look === 'bridge' && random() < .07 ? 'puff' : 'normal', x * TC + cos(a) * r, y * TC + sin(a) * r); const z = G.zs[G.zs.length - 1]; z.idle = true; z.face = random() < .5 ? 1 : -1; wallPush(z, 6); }
  T.gates.forEach(addGuards);
}
// ---------- 関門の警備ゾンビ。盾で銃をはじくので、音でおびき出して罠で倒す。関門ごとの数は data.js の town.guard ----------
function addGuards(g, i) {
  const D = DATA.town.guard, cx = g.x + g.w / 2, cy = g.y + g.h / 2, wide = g.w > g.h, near = G.gim.filter(o => DATA.gimmicks[o.type].solid && gateDist(g, o.x, o.y) < 90), m = near.reduce((a, o) => a + (wide ? o.y - cy : o.x - cx), 0), side = m < 0 ? -1 : 1, n = min(D.n[min(i, D.n.length - 1)] + (sel.diff > 1 ? 1 : 0), 4); g.guards = n; // 缶が多い側（来る側）に立つ
  for (let k = 0; k < n; k++) {
    const u = (k - (n - 1) / 2) * 26, x = wide ? cx + u : cx + side * (g.w / 2 + 20), y = wide ? cy + side * (g.h / 2 + 20) : cy + u + 6, zd = { ...G.zd.normal, ...D.z, hp: D.z.hp * sqrt(G.df.hp) }, z = newZ('normal', zd, x, y); wallPush(z, 8);
    Object.assign(z, { idle: true, sp: D.speed * G.df.speed, face: side, guard: { g, x: z.x, y: z.y, f: null } }); z.guard.f = flow(z.x, z.y, new Uint16Array(TW * TH)); G.zs.push(z);
  }
}
function guardGoal(z) { // 主人公が遠くへ行ったら、持ち場へもどる
  const h = z.guard, p = G.pl; if (hypot(p.x - h.x, p.y - h.y) < DATA.town.guard.leash) return p; if (hypot(z.x - h.x, z.y - h.y) < 14) z.idle = true; return h;
}
function guardDown(z) {
  const g = z.guard.g; g.guards--; burst(12, z.x, z.y - 8, () => ({ k: 'star', s: rnd(40, 120), g: 40, c: '#ffd24a', life: rnd(.5, .9) })); if (g.guards > 0) { SND.coin(); return hint(`警備ゾンビ 残り${g.guards}体`); } if (!g.open) gateOpen(g);
}
const guardArt = ART.sprite(20, 24, p => { p('#26324e', 4, 0, 11, 5); p('#4a6298', 5, 0, 9, 2); p('#8fc4e4', 5, 4, 9, 2); p('#1a2238', 3, 5, 1, 3); }), shieldArt = ART.sprite(9, 17, p => { p('#36507e', 0, 0, 8, 16); p('#6a8cc0', 1, 1, 6, 5); p('#a8d4f0', 2, 2, 4, 3); p('#f2f5fa', 1, 8, 6, 2); p('#26324e', 1, 12, 6, 3); p('#8fb0dc', 0, 0, 1, 16); });
function drawGuard(o, x, y, top) {
  ctx.drawImage(guardArt, x - 10, top - 3); ctx.drawImage(shieldArt, x + (o.face > 0 ? 3 : -11), y - 17); const Y = top - 17 + round(sin(G.t * 4 + o.ph) * 1.5); // 頭の上の鍵
  for (const [c, d] of [['#0b0a14', 1], ['#ffd24a', 0]]) { ctx.fillStyle = c; ctx.fillRect(x - 6 - d, Y - d, 5 + d * 2, 5 + d * 2); ctx.fillRect(x - 1 - d, Y + 1 - d, 7 + d * 2, 2 + d * 2); ctx.fillRect(x + 3 - d, Y + 3 - d, 2 + d * 2, 2 + d * 2); } ctx.fillStyle = '#0b0a14'; ctx.fillRect(x - 5, Y + 1, 3, 3);
  if (o.hp < o.max) lifeBar(x, y, o.hp / o.max, '#ff7a5a');
}

// ---------- かべ・見通し・道さがし ----------
function wallPush(o, r) { // 円がかべに食いこんだら押し出す
  const cx = floor(o.x / TC), cy = floor(o.y / TC);
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
    if (i < 0 || j < 0 || i >= TW || j >= TH || !block[j * TW + i]) continue; const x0 = i * TC, y0 = j * TC, qx = clamp(o.x, x0, x0 + TC), qy = clamp(o.y, y0, y0 + TC), dx = o.x - qx, dy = o.y - qy, d = hypot(dx, dy);
    if (d >= r) continue; if (d > .01) { o.x = qx + dx / d * r; o.y = qy + dy / d * r; continue; }
    const e = [[o.x - x0, -1, 0], [x0 + TC - o.x, 1, 0], [o.y - y0, 0, -1], [y0 + TC - o.y, 0, 1]].filter(([, a, b]) => { const X = i + a, Y = j + b; return X >= 0 && Y >= 0 && X < TW && Y < TH && !block[Y * TW + X]; }).sort((a, b) => a[0] - b[0])[0]; if (e) { o.x += e[1] * (e[0] + r); o.y += e[2] * (e[0] + r); }
  }
}
function sees(x, y, x2, y2) { const n = Math.ceil(hypot(x2 - x, y2 - y) / 12); for (let i = 1; i < n; i++) if (block[cellOf(x + (x2 - x) * i / n, y + (y2 - y) * i / n)]) return false; return true; }
const Q = new Int32Array(8192);
function flow(x, y, out) { // (x,y) からの歩数を全マスに書く。ゾンビは数の小さい方へ歩く
  out.fill(32000); let a = 0, b = 0; const s = cellOf(x, y); out[s] = 0; Q[b++] = s;
  while (a < b) { const c = Q[a++], d = out[c] + 1, i = c % TW; if (i > 0 && !block[c - 1] && out[c - 1] > d) { out[c - 1] = d; Q[b++] = c - 1; } if (i < TW - 1 && !block[c + 1] && out[c + 1] > d) { out[c + 1] = d; Q[b++] = c + 1; } if (c >= TW && !block[c - TW] && out[c - TW] > d) { out[c - TW] = d; Q[b++] = c - TW; } if (c < TW * (TH - 1) && !block[c + TW] && out[c + TW] > d) { out[c + TW] = d; Q[b++] = c + TW; } }
  return out;
}
function downhill(f, x, y, deep) { // 次に進むマスの中心
  const cx = clamp(floor(x / TC), 0, TW - 1), cy = clamp(floor(y / TC), 0, TH - 1), ok = (i, j) => i >= 0 && j >= 0 && i < TW && j < TH && !block[j * TW + i]; let b = f[cy * TW + cx], bx = cx, by = cy;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j || !ok(cx + i, cy + j) || i && j && (!ok(cx + i, cy) || !ok(cx, cy + j))) continue; const v = f[(cy + j) * TW + cx + i]; if (v < b) { b = v; bx = cx + i; by = cy + j; } }
  const nx = (bx + .5) * TC, ny = (by + .5) * TC; if (!deep && (bx !== cx || by !== cy) && hypot(nx - x, ny - y) < 26 && G.gim.some(o => o.alive && DATA.gimmicks[o.type].solid && hypot(o.x - nx, o.y - ny) < 12)) return downhill(f, nx, ny, true); // 缶が道の真ん中にあるときは、その先を目指す
  return [nx, ny];
}
function steer(z, tx, ty, target) { // まっすぐ行けるときは直進、かべがあるときは道をたどる
  if (!(z.seeT > G.t)) { z.seeT = G.t + rnd(.2, .35); z.see = sees(z.x, z.y, tx, ty); } if (z.see) return [tx, ty];
  const f = target.f || G.town.fields.get(target); if (!f || f[cellOf(z.x, z.y)] >= 32000) return [z.x, z.y]; return downhill(f, z.x, z.y);
}
function noise(x, y, r) { for (const z of G.zs) if (z.idle && !z.d.deaf && hypot(z.x - x, z.y - y) < r) z.idle = false; } // 大きな音で眠っているゾンビが起きる
function sleeping(z, lured) { if (!z.idle) return false; if (lured || hypot(z.x - G.pl.x, z.y - G.pl.y) < (z.guard && sees(z.x, z.y, G.pl.x, G.pl.y) ? DATA.town.guard.see : 50)) { z.idle = false; return false; } return true; }
function spawnTown(type) { // 主人公から歩いて来られる、画面の外の場所に出す
  const f = G.town.fields.get(G.pl); if (!f) return;
  for (let i = 0; i < 20; i++) { const x = rnd(TC, W - TC), y = rnd(TC, H - TC), d = hypot(x - G.pl.x, y - G.pl.y); if (d > 520 || block[cellOf(x, y)] || f[cellOf(x, y)] > 26 || abs(x - G.pl.x) < VW / 2 + 16 && abs(y - G.pl.y) < VH / 2 + 24) continue; return spawn(type, x, y); }
}

// ---------- 進行 ----------
const gateDist = (g, x, y) => hypot(x - clamp(x, g.x, g.x + g.w), y - clamp(y, g.y, g.y + g.h));
function gateOpen(g) { // 警備ゾンビを全部倒すと開く。警報が鳴り、近くの眠りが起きて少し増える
  {
    g.open = true; g.boom = .35; G.town.opened++; G.town.fill(g.c, 0); G.town.tick = 0; banner('関門が開いた！'); SND.alarm(); const [r, n] = DATA.town.alarm, gx = g.x + g.w / 2, gy = g.y + g.h / 2; noise(gx, gy, r); for (let i = 0; i < n; i++) spawnTown('normal'); G.rings.push({ x: gx, y: gy, r: 10, to: r, t: 0, life: 1, c: '#ff5a4a', soft: true });
  }
}
const townSlow = () => 1 - min(DATA.town.slowMax, G.town.load * DATA.town.slow);
function townStep(dt, lures) {
  const T = G.town, p = G.pl, D = DATA.town;
  if ((T.tick -= dt) <= 0) {
    T.tick = .25; const old = T.fields; T.fields = new Map(); for (const o of [p, ...lures]) T.fields.set(o, flow(o.x, o.y, old.get(o) || new Uint16Array(TW * TH)));
    const cx = floor(p.x / TC), cy = floor(p.y / TC); for (let j = -5; j <= 5; j++) for (let i = -8; i <= 8; i++) if (cx + i >= 0 && cy + j >= 0 && cx + i < TW && cy + j < TH) T.seen[(cy + j) * TW + cx + i] = 1; drawMap();
  }
  for (const g of T.gates) if (g.boom !== undefined && (g.boom -= dt) <= 0) { g.boom = undefined; const n = max(1, round(max(g.w, g.h) / 48)); for (let i = 0; i < n; i++) explode(g.x + g.w * (i + .5) / n, g.y + g.h * (i + .5) / n, 'gate', g.chain = g.chain || { n: 0, kills: 0, t: 0, label: '関門 突破' }); }
  for (const o of T.loot) if (hypot(o.x - p.x, o.y - p.y) < 15) { o.got = true; const n = TOWN_LOOT[o.k][o.big]; T.bag[o.k] += n; T.load += o.big ? 3 : 1; SND.put(); hint(`${RES[o.k]} +${n}${T.load >= 6 && !T.heavy ? '　荷物が増えると足が遅くなる' : ''}`); if (T.load >= 6) T.heavy = true; if (T.load >= D.leave && !T.told) { T.told = true; hint('荷物は十分！ 緑の矢印の出口へ（もっと集めてもいい）'); } } T.loot = T.loot.filter(o => !o.got);
  const e = T.exits.find(o => hypot(o.x - p.x, o.y - p.y) < D.exitR); T.stay = e && (T.load > 0 || T.away) ? T.stay + dt : 0; if (!e) T.away = true;
  if (e && T.away && T.stay < .05) hint(T.load ? 'そのまま待つと脱出する' : '荷物なしで帰る？ そのまま待つと脱出'); if (T.stay >= D.exitWait) return finish('escape');
  if ((T.say -= dt) <= 0) { const g = T.gates.find(g => !g.open && gateDist(g, p.x, p.y) < 100); if (g) { T.say = 5; hint(`鍵を持つ警備ゾンビを倒すと開く（残り${g.guards}体）`); } }
  if (!T.surge && G.t >= T.time) { T.surge = true; banner('大群だ！ 脱出しよう'); SND.rush(); for (const z of G.zs) z.idle = false; }
}

// ---------- 描く ----------
let mapT = 0;
function drawMap() { // 左上の地図。行った所だけ見える
  const c = $('map'), g = c.getContext('2d'), T = G.town; if (c.width !== TW * 2) { c.width = TW * 2; c.height = TH * 2; const w = min(150, 72 * TW / TH); c.style.width = `calc(${w}px*var(--u))`; c.style.height = `calc(${w * TH / TW}px*var(--u))`; } g.fillStyle = '#0d0b1a'; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (T.seen[y * TW + x]) { g.fillStyle = block[y * TW + x] ? '#4d4866' : '#8f8aa3'; g.fillRect(x * 2, y * 2, 2, 2); }
  const dot = (x, y, col, s = 4) => { g.fillStyle = '#0b0a14'; g.fillRect(x / TC * 2 - s / 2 - 1 | 0, y / TC * 2 - s / 2 - 1 | 0, s + 2, s + 2); g.fillStyle = col; g.fillRect(x / TC * 2 - s / 2 | 0, y / TC * 2 - s / 2 | 0, s, s); };
  for (const z of G.zs) if (z.guard) dot(z.x, z.y, '#ffd24a', 4); for (const o of T.gates) if (!o.open) dot(o.x + o.w / 2, o.y + o.h / 2, '#ff5a4a'); for (const o of T.loot) if (T.seen[cellOf(o.x, o.y)]) dot(o.x, o.y, '#ffd24a', o.big ? 3 : 2); for (const o of T.exits) if (T.seen[cellOf(o.x, o.y)] || o === wayOut()) dot(o.x, o.y, '#7cf0b0'); if (floor(G.t * 3) % 2) dot(G.pl.x, G.pl.y, '#ffffff', 3); else dot(G.pl.x, G.pl.y, '#ff8b2b', 3);
}
function wayOut() { // 帰りどき（荷物が十分か、大群が来た）になったら、歩いていちばん近い出口。道がふさがっている出口は後まわし
  const T = G.town, p = G.pl, f = T.fields.get(p); if (T.load < DATA.town.leave && !T.surge) return null; const far = o => (f ? f[cellOf(o.x, o.y)] : 0) * 1e4 + hypot(o.x - p.x, o.y - p.y); return T.exits.reduce((a, b) => far(b) < far(a) ? b : a);
}
let exitWord = null;
function townTop(cx, cy) { // 出口への矢印と「出口」の文字
  const o = wayOut(); if (!o || G.over || G.town.stay > 0) return; if (!exitWord) { exitWord = el('canvas'); exitWord.width = 36; exitWord.height = 20; const g = exitWord.getContext('2d'); g.font = '16px ' + getComputedStyle($('app')).fontFamily; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#0b0a14'; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillText('出口', 18 + i, 10 + j); g.fillStyle = '#7cf0b0'; g.fillText('出口', 18, 10); }
  const x = o.x - cx, y = o.y - cy, seen = x > 8 && x < VW - 8 && y > 70 && y < VH - 8, X = round(clamp(x, 16, VW - 16)), Y = seen ? round(y) - 14 - round(abs(sin(G.t * 5)) * 4) : round(clamp(y, 96, VH - 16)), a = seen ? PI / 2 : round(atan2(y - Y, x - X) / (PI / 4)) * PI / 4;
  ctx.save(); ctx.translate(X, Y); ctx.rotate(a); for (const [c, q] of [['#0b0a14', 2], ['#7cf0b0', 0]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(11 + q * 1.5, 0); ctx.lineTo(-6 - q, -10 - q); ctx.lineTo(-6 - q, 10 + q); ctx.fill(); } ctx.restore();
  ctx.drawImage(exitWord, round(clamp(X - 18 - (seen ? 0 : cos(a) * 28), 0, VW - 36)), round(Y - 10 - (seen ? 18 : sin(a) * 20)));
}
function townFlat(cx, cy) { // 出口の輪
  for (const o of G.town.exits) { const x = round(o.x - cx), y = round(o.y - cy), r = DATA.town.exitR, k = hypot(o.x - G.pl.x, o.y - G.pl.y) < r ? min(1, G.town.stay / DATA.town.exitWait) : 0; if (x < -60 || y < -60 || x > VW + 60 || y > VH + 60) continue;
    ctx.fillStyle = `rgba(124,240,176,${.14 + .06 * sin(G.t * 4)})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * .85, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7cf0b0'; ctx.lineWidth = 1; ctx.stroke(); if (k > 0) { ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y, r - 3, (r - 3) * .85, 0, -PI / 2, -PI / 2 + TAU * k); ctx.stroke(); } }
}
function townList(list, vis, cx, cy) {
  const T = G.town; for (const o of T.loot) if (vis(o.x - cx, o.y - cy)) list.push([o.y, 6, { x: o.x, y: o.y, f(x, y) { shadow(x, y, o.big ? 10 : 7); const im = ART.crate[o.big]; ctx.drawImage(im, x - (im.width >> 1), y - im.height + 3); ctx.drawImage(ART.res[o.k], x - 8, y - im.height - 13 + round(sin(G.t * 3 + o.x) * 2)); } }]);
  for (const o of T.exits) if (vis(o.x - cx, o.y - 30 - cy, 60)) list.push([o.y - 30, 6, { x: o.x, y: o.y - 30, f(x, y) { shadow(x, y, 26); ctx.drawImage(ART.truck, x - 32, y - 33); } }]);
  for (const g of T.gates) if (!g.open && g.x - cx < VW && g.y - 20 - cy < VH && g.x + g.w > cx && g.y + g.h > cy) list.push([g.y + g.h - 4, 6, { x: g.x, y: g.y, f(x, y) { for (let j = 0; j < g.h; j += 32) for (let i = 0; i < g.w; i += 32) ctx.drawImage(ART.barricade, x + i - 1, y + j - 13); } }]);
}
function townLight(hole) { const T = G.town; for (const o of T.loot) hole(o.x, o.y - 8, o.big ? 44 : 30, .7); for (const o of T.exits) hole(o.x, o.y, 100, .85); for (const g of T.gates) if (!g.open) hole(g.x + g.w / 2, g.y + g.h / 2, 80, .6); }
