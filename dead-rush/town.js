'use strict';
// 探索ステージ。地図は data.js の stages（explore: true）の map。単位は1マス＝32ドット。
// 流れ：物資を拾う → 群れを関門まで連れて行って爆破し、こじ開ける → 荷物を持って出口から脱出する。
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
  const f = G.town.fields.get(target); if (!f || f[cellOf(z.x, z.y)] >= 32000) return [z.x, z.y]; return downhill(f, z.x, z.y);
}
function noise(x, y, r) { for (const z of G.zs) if (z.idle && !z.d.deaf && hypot(z.x - x, z.y - y) < r) z.idle = false; } // 大きな音で眠っているゾンビが起きる
function sleeping(z, lured) { if (!z.idle) return false; if (lured || hypot(z.x - G.pl.x, z.y - G.pl.y) < 50) { z.idle = false; return false; } return true; }
function spawnTown(type) { // 主人公から歩いて来られる、画面の外の場所に出す
  const f = G.town.fields.get(G.pl); if (!f) return;
  for (let i = 0; i < 20; i++) { const x = rnd(TC, W - TC), y = rnd(TC, H - TC), d = hypot(x - G.pl.x, y - G.pl.y); if (d > 520 || block[cellOf(x, y)] || f[cellOf(x, y)] > 26 || abs(x - G.pl.x) < VW / 2 + 16 && abs(y - G.pl.y) < VH / 2 + 24) continue; return spawn(type, x, y); }
}

// ---------- 進行 ----------
const gateDist = (g, x, y) => hypot(x - clamp(x, g.x, g.x + g.w), y - clamp(y, g.y, g.y + g.h));
function gateHit(x, y) { // 関門のそばで爆発すると開く。警報が鳴り、近くの眠りが起きて少し増える
  for (const g of G.town.gates) if (!g.open && gateDist(g, x, y) < DATA.town.gateR) {
    g.open = true; g.boom = .05; G.town.opened++; G.town.fill(g.c, 0); G.town.tick = 0; banner('関門が開いた！'); SND.alarm(); const [r, n] = DATA.town.alarm, gx = g.x + g.w / 2, gy = g.y + g.h / 2; noise(gx, gy, r); for (let i = 0; i < n; i++) spawnTown('normal'); G.rings.push({ x: gx, y: gy, r: 10, to: r, t: 0, life: 1, c: '#ff5a4a', soft: true });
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
  for (const o of T.loot) if (hypot(o.x - p.x, o.y - p.y) < 15) { o.got = true; const n = TOWN_LOOT[o.k][o.big]; T.bag[o.k] += n; T.load += o.big ? 3 : 1; SND.put(); hint(`${RES[o.k]} +${n}${T.load >= 6 && !T.heavy ? '　荷物が増えると足が遅くなる' : ''}`); if (T.load >= 6) T.heavy = true; } T.loot = T.loot.filter(o => !o.got);
  const e = T.exits.find(o => hypot(o.x - p.x, o.y - p.y) < D.exitR); T.stay = e && (T.load > 0 || T.away) ? T.stay + dt : 0; if (!e) T.away = true;
  if (e && T.away && T.stay < .05) hint(T.load ? 'そのまま待つと脱出する' : '荷物なしで帰る？ そのまま待つと脱出'); if (T.stay >= D.exitWait) return finish('escape');
  if ((T.say -= dt) <= 0) { const g = T.gates.find(g => !g.open && gateDist(g, p.x, p.y) < 100); if (g) { T.say = 5; hint('そばの缶を起爆すると関門が開く'); } }
  if (!T.surge && G.t >= T.time) { T.surge = true; banner('大群だ！ 脱出しよう'); SND.rush(); for (const z of G.zs) z.idle = false; }
}

// ---------- 描く ----------
let mapT = 0;
function drawMap() { // 左上の地図。行った所だけ見える
  const c = $('map'), g = c.getContext('2d'), T = G.town; if (c.width !== TW * 2) { c.width = TW * 2; c.height = TH * 2; const w = min(150, 72 * TW / TH); c.style.width = `calc(${w}px*var(--u))`; c.style.height = `calc(${w * TH / TW}px*var(--u))`; } g.fillStyle = '#0d0b1a'; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (T.seen[y * TW + x]) { g.fillStyle = block[y * TW + x] ? '#4d4866' : '#8f8aa3'; g.fillRect(x * 2, y * 2, 2, 2); }
  const dot = (x, y, col, s = 4) => { g.fillStyle = '#0b0a14'; g.fillRect(x / TC * 2 - s / 2 - 1 | 0, y / TC * 2 - s / 2 - 1 | 0, s + 2, s + 2); g.fillStyle = col; g.fillRect(x / TC * 2 - s / 2 | 0, y / TC * 2 - s / 2 | 0, s, s); };
  for (const o of T.gates) if (!o.open) dot(o.x + o.w / 2, o.y + o.h / 2, '#ff5a4a'); for (const o of T.loot) if (T.seen[cellOf(o.x, o.y)]) dot(o.x, o.y, '#ffd24a', o.big ? 3 : 2); for (const o of T.exits) if (T.seen[cellOf(o.x, o.y)]) dot(o.x, o.y, '#7cf0b0'); if (floor(G.t * 3) % 2) dot(G.pl.x, G.pl.y, '#ffffff', 3); else dot(G.pl.x, G.pl.y, '#ff8b2b', 3);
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
