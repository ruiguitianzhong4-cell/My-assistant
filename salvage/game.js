'use strict';
// じしゃくサルベージ（仮）：磁石を沈める → くっつけて巨大な塊にする → 引き上げて売る → 強くする
const CFG = {
  v: 165, drop: 5,                // 引き上げる速さ(画面px/秒) / 沈む速さは何倍か
  fray: [.16, .7], gap: 46,              // 限界をこえたとき、綱が傷む速さ（基本, こえた割合ごと） / 物の間隔(px)
  bonus: [[1, 2, '限界ごえ'], [.9, 1.5, 'ぎりぎり'], [.7, 1.2, 'ずっしり']], keep: .3, // 重さの割合ごとのボーナス / 切れたとき手元に残る割合
  hall: .035, off: 8 * 60,        // 博物館：見つけた物の値段×これ が1分の収入 / 留守中にたまる上限(分)
};
// 強化：[名前, 今の値, 最初の値段, 上がり方, 最大, 表示]
const UP = {
  str: ['綱の強さ', n => 18 * 1.5 ** n, 25, 1.95, 27, v => wt(v)],
  len: ['綱の長さ', n => Math.min(1600, 70 * 1.19 ** n), 40, 2.35, 18, v => Math.round(v) + 'm'],
  mag: ['磁力', n => n * 9, 60, 3.3, 9, v => v ? '+' + v : 'なし'],
  prc: ['商売のうまさ', n => 1 + n * .15, 90, 2.9, 16, v => '×' + v.toFixed(2)],
};
const $ = i => document.getElementById(i), W = 390, TAU = 6.2832; let H = 760, K = 1;
const cv = $('cv'), x = cv.getContext('2d'), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, byId = Object.fromEntries(ITEMS.map(t => [t.id, t]));
const num = n => { n = Math.floor(n); return n >= 1e8 ? (n / 1e8).toFixed(n >= 1e9 ? 1 : 2) + '億' : n >= 1e5 ? (n / 1e4).toFixed(n >= 1e7 ? 0 : 1) + '万' : n.toLocaleString(); }, wt = k => k >= 1000 ? (k / 1000).toFixed(k >= 1e5 ? 0 : 1) + 't' : (k < 100 && k % 1 ? k.toFixed(1) : Math.round(k)) + 'kg';
const S = { money: 0, up: { str: 0, len: 0, mag: 0, prc: 0 }, got: {}, runs: 0, best: 0, t: Date.now(), mute: 0 };
try { const o = JSON.parse(localStorage.getItem('salv1') || '{}'); Object.assign(S, o, { up: { ...S.up, ...o.up } }); } catch (e) {}
const save = () => { S.t = Date.now(); try { localStorage.setItem('salv1', JSON.stringify(S)); } catch (e) {} };
const val = k => UP[k][1](S.up[k]), cost = k => Math.round(UP[k][2] * UP[k][3] ** S.up[k]), star = n => n >= 50 ? 3 : n >= 10 ? 2 : 1;
const income = () => ITEMS.reduce((a, t) => a + (S.got[t.id] ? t.v * CFG.hall * star(S.got[t.id]) : 0), 0); // 1分あたり

// ===== 音 =====
let ac, out; function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); } catch (e) { return; } } if (ac.state !== 'running') ac.resume(); out.gain.value = S.mute ? 0 : .5; }
function tone(f, d, v = .2, type = 'sine', to = f, at = 0) { if (!ac || S.mute) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
function hiss(d, v, f) { if (!ac || S.mute) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(q).connect(g).connect(out); s.start(); }
const clank = r => { const f = clamp(1500 / Math.sqrt(r), 75, 480) * rnd(.94, 1.06); tone(f, .22, .16, 'triangle', f * .96); tone(f * 2.76, .13, .07, 'sine'); tone(f * 5.4, .07, .035, 'sine'); if (r > 30) hiss(.16, .25, 500); };

// ===== 1回のもぐり =====
let mode = 'home', M, L, C, F = [], load = 0, lim = 1, R = 0, D = 70, fray = 1, T = 0, shake = 0, res = null, zc = 1, mr = 20, news = [], crk = 0, combo = 0;
const scale = d => 1 + Math.max(0, d) / 150, PX = 24, wide = d => Math.max(scale(d), 1 / zc); // 深いほど広い海を映す
function dive() {
  D = val('len'); lim = val('str'); mr = 16 * scale(D) ** .85; zc = Math.min(1, 26 / mr); L = []; C = []; F = []; news = []; load = 0; R = mr; fray = 1; shake = 0; combo = 0; M = { sx: W / 2, tx: W / 2, d: 0, z: 1 / wide(0), y: H * .32, ang: 0, va: 0, up: false }; S.runs++;
  for (let d = 7; d < D + 14; d += CFG.gap * wide(d) / PX) { const e = wide(d); let l = ITEMS.filter(t => d >= t.a && d <= t.b && t.r / e > 5); if (!l.length) l = ITEMS.filter(t => t.r / e > 5 && t.a < d + 120).slice(0, 2); let s = Math.random() * l.reduce((a, t) => a + t.f, 0), t = l[0]; for (const q of l) { t = q; if ((s -= q.f) < 0) break; } if (t) L.push({ t, x: rnd(-1.12, 1.12) * 195 * e, y: d * PX + rnd(-9, 9) * e, a: rnd(-.5, .5), p: rnd(0, TAU) }); }
  mode = 'dive'; ui(); hiss(.6, .5, 1400); tone(240, .5, .15, 'sine', 70);
}
function turn() { if (M.up) return; M.up = true; say('磁石 オン！'); tone(110, .5, .3, 'sawtooth', 220); shake = .4; $('early').hidden = true; }
function stick(o, px, py) {
  const dx = o.x - px, dy = o.y - py, c = Math.cos(-M.ang), s = Math.sin(-M.ang); o.on = 1; const q = { t: o.t, x: (dx * c - dy * s) * .84, y: (dx * s + dy * c) * .84, a: o.a - M.ang, pop: 1 }; C.push(q); load += o.t.kg; R = Math.max(R, hyp(q.x, q.y) + o.t.r * .8); combo++;
  clank(o.t.r * M.z * 2 + o.t.r * .3); shake = Math.max(shake, Math.min(.7, o.t.r * M.z / 60)); const sc = M.z; for (let i = 0; i < 6; i++) F.push({ x: W / 2 + o.x * sc, y: M.y + (o.y - py) * sc, vx: rnd(-90, 90), vy: rnd(-90, 90), c: '#ffe9a8', s: rnd(1.5, 3.5), t: 0, T: .35 });
  F.push({ txt: '+' + num(o.t.v * val('prc')), x: W / 2 + o.x * sc, y: M.y + (o.y - py) * sc - 10, t: 0, T: .8, c: o.t.junk ? '#9fb3b5' : o.t.f < 1 ? '#ffd66b' : '#fff4dc', s: o.t.f < 1 ? 20 : 14 });
  if (!S.got[o.t.id] && !news.includes(o.t.id)) { news.push(o.t.id); say('はつ発見！ ' + o.t.name); [0, 4, 7, 12].forEach((n, i) => tone(440 * 2 ** (n / 12), .25, .14, 'triangle', undefined, i * .07)); } else if (o.t.f < .75) say(o.t.name + '！');
}
// 重すぎるとき：最後にくっついた物を落とす
function shed() { if (mode !== 'dive' || load <= lim || !C.length) return; const q = C.pop(), c = Math.cos(M.ang), s = Math.sin(M.ang); load -= q.t.kg; R = C.reduce((a, q) => Math.max(a, hyp(q.x, q.y) + q.t.r * .8), mr); F.push({ it: q.t, x: M.sx + (q.x * c - q.y * s) * M.z, y: M.y + (q.x * s + q.y * c) * M.z, vx: rnd(-40, 40), vy: 260, r: q.t.r * M.z, a: q.a, t: 0, T: 1 }); tone(260, .2, .2, 'triangle', 90); M.cr = 0; }
function finish(ok) {
  const k = load / lim, base = C.reduce((a, q) => a + q.t.v, 0) * val('prc'), b = ok ? CFG.bonus.find(q => k >= q[0]) : null, sum = Math.round(base * (b ? b[1] : 1) * (ok ? 1 : CFG.keep)); const n = {}; C.forEach(q => n[q.t.id] = (n[q.t.id] || 0) + 1); if (ok) { for (const i in n) S.got[i] = (S.got[i] || 0) + n[i]; S.best = Math.max(S.best, load); }
  res = { ok, sum, base, b, n, k, load, t: 0, news: ok ? news : [] }; mode = 'res'; $('say').classList.remove('on'); S.money += sum; save(); // 受け取る前に閉じても失わない
  $('rt').textContent = !C.length ? '何もつかなかった…' : !ok ? '綱が切れた…' : load >= S.best && S.runs > 1 ? '自己最重量！' : k >= 1 ? '限界ごえで生還！' : '引き上げ成功！'; $('kg').textContent = wt(load);
  const r = $('rows'); r.textContent = ''; const row = (a, c) => { const d = document.createElement('div'); for (const q of [a, c]) { const s = document.createElement('span'); s.textContent = q; d.append(s); } r.append(d); };
  Object.entries(n).sort((a, c) => byId[c[0]].v * c[1] - byId[a[0]].v * a[1]).slice(0, 3).forEach(([i, c]) => row(byId[i].name + ' ×' + c, num(byId[i].v * c * val('prc')))); if (b) row(b[2] + 'ボーナス', '×' + b[1]); if (!ok && C.length) row('流れついた分だけ回収', '×' + CFG.keep); if (res.news.length) row('博物館に新しく', res.news.length + '点');
  $('sum').textContent = num(sum); ui(); if (ok) [0, 4, 7, 12, 16].forEach((q, i) => tone(330 * 2 ** (q / 12), .35, .14, 'triangle', undefined, i * .08));
}
function step(dt) {
  T += dt; shake = Math.max(0, shake - dt * 2.2); if (res) res.t += dt; for (const f of F) { f.t += dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; if (f.txt) f.y -= 34 * dt; } F = F.filter(f => f.t < f.T);
  if (mode === 'home' || mode === 'res') { S.money += income() / 60 * dt; return; }
  if (mode === 'snap') { M.fall += dt; if (M.fall > 1.3) finish(false); return; }
  const ox = M.sx; M.sx += (M.tx - M.sx) * Math.min(1, dt * 20); M.va += ((ox - M.sx) * .012 - M.ang * 14 * dt - M.va * 2.2 * dt); M.ang = clamp(M.ang + M.va * dt * 6, -.6, .6);
  const zt = M.up ? Math.min(1 / wide(M.d), 104 / R) : 1 / wide(M.d); M.z += (zt - M.z) * Math.min(1, dt * 5); M.y += (H * (M.up ? .69 : .33) - M.y) * Math.min(1, dt * 3.2);
  if (!M.up) { $('early').hidden = S.runs < 3 || M.d < 20; M.d += dt * CFG.v * CFG.drop / M.z / PX; if (M.d >= D) { M.d = D; turn(); } return; }
  const k = load / lim; M.d -= dt * CFG.v / M.z / PX * (1 - .2 * Math.min(1, k)); const px = (M.sx - W / 2) / M.z, py = M.d * PX, reach = val('mag') / M.z, cs = Math.cos(M.ang), sn = Math.sin(M.ang);
  for (const o of L) { if (o.on) continue; const dx = o.x - px, dy = o.y - py, r = o.t.r, d = hyp(dx, dy); if (d > R + r + reach) continue; let hit = d < mr * .8 + r * .75; if (!hit) for (const q of C) { const qx = q.x * cs - q.y * sn, qy = q.x * sn + q.y * cs; if (hyp(dx - qx, dy - qy) < (q.t.r + r) * .68) { hit = true; break; } } if (hit) stick(o, px, py); else if (!o.t.junk && reach) { const v = 90 / M.z * dt; o.x -= dx / d * v; o.y -= dy / d * v; } }
  for (const q of C) q.pop = Math.max(0, q.pop - dt * 5);
  $('shed').hidden = k <= 1; if (k > 1) { fray -= dt * (CFG.fray[0] + (k - 1) * CFG.fray[1]); shake = Math.max(shake, .25); if ((crk -= dt) <= 0) { crk = .22; tone(rnd(90, 140), .16, .14, 'sawtooth', 60); if (!M.cr) { M.cr = 1; say('重すぎる！'); } } if (fray <= 0) { mode = 'snap'; $('shed').hidden = true; M.fall = 0; shake = 1; tone(900, .25, .3, 'square', 80); hiss(.7, .7, 700); say('ブチッ！'); return; } }
  if (M.d <= 0) { shake = .6; hiss(1, .7, 1800); finish(true); }
}

// ===== 画面の部品 =====
function say(t) { const e = $('say'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function shop() {
  for (const k in UP) { const u = UP[k], e = upB[k], n = S.up[k], mx = n >= u[4]; e.className = !mx && S.money >= cost(k) ? '' : 'no'; e.children[1].textContent = mx ? u[5](val(k)) : `${u[5](val(k))} → ${u[5](u[1](n + 1))}`; e.children[2].textContent = mx ? '最大' : num(cost(k)); }
  const nx = ITEMS.filter(t => !S.got[t.id]).sort((a, b) => a.a - b.a)[0]; $('goal').textContent = !nx ? `すべて発見！ 最高記録 ${wt(S.best)}` : nx.a > val('len') - 8 ? `次の発見は 水深${nx.a + 10}m あたり` : S.runs ? 'この深さに、まだ見ぬ物がある' : '海の底には、いろいろ沈んでいる';
}
const upB = {}; for (const k in UP) { const e = document.createElement('button'); e.append(...['b', 'span', 'em'].map(t => document.createElement(t))); e.firstChild.textContent = UP[k][0]; e.onclick = () => { audio(); buy(k); }; upB[k] = e; $('up').append(e); }
function buy(k) { if (S.up[k] >= UP[k][4] || S.money < cost(k)) { tone(140, .1, .1, 'square', 110); return false; } S.money -= cost(k); S.up[k]++; tone(520, .12, .18, 'triangle', 780); tone(780, .18, .14, 'triangle', 1040, .08); save(); shop(); return true; }
function ui() { $('app').className = mode === 'dive' || mode === 'snap' ? 'sea' : ''; $('home').hidden = mode !== 'home'; $('res').hidden = mode !== 'res'; $('load').hidden = mode !== 'dive' && mode !== 'snap'; $('early').hidden = true; $('ttl').hidden = mode !== 'home' || S.runs > 0; $('bMus').hidden = !Object.keys(S.got).length; if (mode === 'home') shop(); $('hint').textContent = ''; $('shed').hidden = true; }
function museum() { const l = $('list'); l.textContent = ''; $('note').hidden = true; const n = ITEMS.filter(t => S.got[t.id]).length; $('inc').textContent = `${n} / ${ITEMS.length}点　入館料 毎分 ${num(income())}（閉じている間も、8時間ぶんまでたまる）`; for (const t of ITEMS) { const c = S.got[t.id], e = document.createElement('button'), v = document.createElement('canvas'); v.width = v.height = 176; v.getContext('2d').drawImage(c ? ART[t.id].cv : ART[t.id].sil, 0, 0); e.className = c ? '' : 'un'; const s = document.createElement('span'); s.textContent = c ? `${c}個 ${'★'.repeat(star(c))}` : `${t.a}m〜`; e.append(v, c ? t.name : '？？？', s); e.onclick = () => { $('note').hidden = false; $('note').textContent = c ? `${t.name}（${wt(t.kg)}） ${t.note}` : `水深${t.a}mより深くに沈んでいる。`; }; l.append(e); } $('mus').hidden = false; }
$('dive').onclick = () => { audio(); dive(); }; $('ok').onclick = () => { audio(); tone(660, .15, .2, 'triangle', 990); mode = 'home'; res = null; F = []; ui(); }; $('early').onclick = () => turn(); $('shed').onclick = shed; $('bMus').onclick = () => { audio(); museum(); }; $('mx').onclick = () => $('mus').hidden = true; $('note').onclick = () => $('note').hidden = true;
const sd = () => $('snd').classList.toggle('off', !!S.mute); $('snd').onclick = () => { S.mute = S.mute ? 0 : 1; save(); audio(); sd(); }; sd();
let pid = null, lx = 0; const app = $('app');
app.addEventListener('pointerdown', e => { if (e.target.closest('button,.sheet,#mus') || pid !== null) return; audio(); pid = e.pointerId; lx = e.clientX; try { app.setPointerCapture(pid); } catch (q) {} });
app.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; if (M) { M.tx = clamp(M.tx + (e.clientX - lx) / K * 1.3, 14, W - 14); M.moved = 1; } lx = e.clientX; }); for (const t of ['pointerup', 'pointercancel']) app.addEventListener(t, e => { if (e.pointerId === pid) pid = null; });
document.addEventListener('touchmove', e => { if (!e.target.closest('#list')) e.preventDefault(); }, { passive: false }); document.addEventListener('contextmenu', e => e.preventDefault());
function away() { const m = Math.min(CFG.off, (Date.now() - S.t) / 6e4), g = income() * m; if (m > 2 && g >= 1) { S.money += g; say(`留守のあいだに 入館料 +${num(g)}`); } save(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { away(); if (mode === 'home') shop(); } });

// ===== 描く =====
function fit() { const w = innerWidth, h = innerHeight, aw = Math.min(w, h * .64), d = Math.min(devicePixelRatio || 1, 2.5); K = aw / W; H = h / K; app.style.width = aw + 'px'; app.style.height = h + 'px'; cv.width = aw * d; cv.height = h * d; cv.k = K * d; } addEventListener('resize', fit); fit();
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), COL = [[0, [47, 148, 150]], [90, [30, 110, 130]], [260, [20, 68, 100]], [520, [22, 38, 78]], [900, [24, 20, 52]], [1600, [8, 8, 22]]];
function sea(d) { let i = 0; while (i < COL.length - 2 && d > COL[i + 1][0]) i++; const [a, p] = COL[i], [b, q] = COL[i + 1]; return `rgb(${mix(p, q, clamp((d - a) / (b - a), 0, 1)).map(Math.round)})`; }
function spr(t, X, Y, r, a) { const s = r * 1.1; x.save(); x.translate(X, Y); x.rotate(a); x.drawImage(ART[t.id].cv, -s, -s, s * 2, s * 2); x.restore(); }
function sky(y) { const g = x.createLinearGradient(0, y - H * .75, 0, y); g.addColorStop(0, '#f7b267'); g.addColorStop(.55, '#f9c98b'); g.addColorStop(1, '#fbe3b5'); x.fillStyle = g; x.fillRect(-20, y - H * 1.4, W + 40, H * 1.4 + 14); x.fillStyle = '#fff4dc'; x.beginPath(); x.arc(W * .76, y - 96, 40, 0, TAU); x.fill(); x.fillStyle = '#e8996080'; x.beginPath(); x.moveTo(-20, y); for (const [a, b] of [[-20, 40], [50, 66], [105, 34], [170, 54], [240, 20], [300, 30], [410, 12]]) x.lineTo(a, y - b); x.lineTo(410, y); x.fill(); x.strokeStyle = '#8f4b35'; x.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = (T * 9 + i * 120) % 460 - 30, b = y - 190 - i * 26 + Math.sin(T + i) * 6, f = Math.sin(T * 5 + i) * 3; x.beginPath(); x.moveTo(a - 8, b - f); x.quadraticCurveTo(a - 3, b - 5, a, b); x.quadraticCurveTo(a + 3, b - 5, a + 8, b - f); x.stroke(); } }
function water(y) { const g = x.createLinearGradient(0, y, 0, y + H * .8); g.addColorStop(0, sea(0)); g.addColorStop(1, sea(120)); x.fillStyle = g; x.beginPath(); x.moveTo(-20, H + 20); for (let i = -20; i <= W + 20; i += 10) x.lineTo(i, y + Math.sin(i * .035 + T * 1.6) * 3); x.lineTo(W + 20, H + 20); x.fill(); }
function boat(X, Y, s) { x.save(); x.translate(X, Y + Math.sin(T * 1.6) * 2 * s); x.scale(s, s); x.rotate(Math.sin(T * 1.2) * .02); const b = (a, c, w, h, f, r = 2) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, c, w, h, r); x.fill(); }; b(-62, -54, 42, 40, '#fff4dc', 4); b(-56, -47, 13, 13, '#2f7f86'); b(-39, -47, 13, 13, '#2f7f86'); b(-66, -59, 50, 7, '#e2492f'); b(-50, -76, 9, 18, '#3a1d16'); x.strokeStyle = '#3a1d16'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(20, -14); x.lineTo(34, -86); x.lineTo(92, -98); x.moveTo(8, -16); x.lineTo(34, -86); x.stroke(); x.fillStyle = '#e2492f'; x.beginPath(); x.moveTo(-88, -18); x.lineTo(74, -18); x.quadraticCurveTo(66, 16, 44, 18); x.lineTo(-66, 18); x.quadraticCurveTo(-84, 6, -88, -18); x.fill(); b(-86, -18, 158, 7, '#fff4dc', 2); x.restore(); }
function magnet(X, Y, r, a, on) { x.save(); x.translate(X, Y); x.rotate(a); x.lineCap = 'butt'; x.lineWidth = r * .55; x.strokeStyle = '#e2492f'; x.beginPath(); x.moveTo(-r * .62, r * .45); x.lineTo(-r * .62, 0); x.arc(0, 0, r * .62, Math.PI, 0); x.lineTo(r * .62, r * .45); x.stroke(); x.strokeStyle = '#f1f4f2'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * .62, r * .45); x.lineTo(s * r * .62, r * .88); x.stroke(); } if (on) { x.strokeStyle = '#ffe9a8'; x.lineWidth = Math.max(1, r * .07); for (let i = 0; i < 2; i++) { const q = (T * 1.6 + i / 2) % 1; x.globalAlpha = 1 - q; x.beginPath(); x.arc(0, r * .8, r * (.5 + q), .5, Math.PI - .5); x.stroke(); } } x.restore(); }
function clump(X, Y, z, a) { const c = Math.cos(a), s = Math.sin(a); for (let i = C.length - 1; i >= 0; i--) { const q = C[i], r = q.t.r * z * (1 + q.pop * .25); if (r > 1.2) spr(q.t, X + (q.x * c - q.y * s) * z, Y + (q.x * s + q.y * c) * z, r, q.a + a); } magnet(X, Y, mr * z, a, 0); }
function rope(X, Y, X0, Y0, c, w) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(X0, Y0); x.quadraticCurveTo((X + X0) / 2 + (X - X0) * .2, (Y + Y0) / 2, X, Y); x.stroke(); }
function draw() {
  x.setTransform(cv.k, 0, 0, cv.k, 0, 0); x.translate(rnd(-1, 1) * shake * 8, rnd(-1, 1) * shake * 8);
  if (mode === 'home') { const y = H * .4; sky(y); boat(W / 2 - 20, y, 1.05); rope(W / 2 + 77, y - 62, W / 2 + 77, y - 102, '#3a1d16', 2); magnet(W / 2 + 77, y - 50, 13, Math.sin(T * 1.3) * .12, 0); water(y + 8); return; }
  if (mode === 'res') { // 塊と船を同じ縮尺で並べる：大物ほど船が小さく見える
    const y = Math.min(H * .5, H - $('res').offsetHeight / K - 16), m = Math.min(118, (y - 84) / 2), z = Math.min(1.5, m / R), cy = y - m - 24, bs = Math.max(.1, z * .8), rise = 1 - Math.min(1, res.t * 1.8); sky(y); boat(Math.max(W * .17, 92 * bs), y, bs); if (res.ok) { const Y = cy + rise ** 2 * 260, a = Math.sin(T * 1.5) * .05; rope(W * .56, Y, W * .56, -20, '#3a1d16', 3); clump(W * .56, Y, z, a + M.ang * 0); x.fillStyle = '#d6f0ec'; for (let i = 0; i < 9; i++) { const q = (T * .9 + i * .37) % 1; x.globalAlpha = 1 - q; x.beginPath(); x.arc(W * .56 + Math.sin(i * 2.4) * R * z * .7, Y + R * z * .6 + q * 70, 2.2, 0, TAU); x.fill(); } x.globalAlpha = 1; } else { rope(W * .6 + Math.sin(T * 3) * 14, cy + 30, W * .6, -20, '#3a1d16', 3); } water(y + 8); return;
  }
  const z = M.z, X = M.sx, Y = M.y, dep = s => M.d + (s - Y) / z / PX, g = x.createLinearGradient(0, 0, 0, H); for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, sea(dep(H * i / 4))); x.fillStyle = g; x.fillRect(-20, -20, W + 40, H + 40); const top = Y - M.d * PX * z; // 海面の位置
  if (top > -60) { sky(top); boat(W / 2, top, Math.max(.16, z * .8)); x.fillStyle = sea(0); x.fillRect(-20, top, W + 40, 8); }
  x.fillStyle = '#ffffff1c'; for (let i = 0; i < 26; i++) { const q = ((i * 97 + M.d * PX * z * .6 * (i % 3 + 1) / 3 - T * 14) % (H + 20) + H + 20) % (H + 20) - 10; if (q < top) continue; x.beginPath(); x.arc((i * 149) % W, q, 1 + i % 3, 0, TAU); x.fill(); } // 漂う粒
  for (const o of L) { if (o.on) continue; const a = Y + (o.y - M.d * PX) * z, b = W / 2 + o.x * z, r = o.t.r * z; if (a < -r - 20 || a > H + r || b < -r || b > W + r) continue; if (o.t.f < .75) { x.fillStyle = '#ffe9a830'; x.beginPath(); x.arc(b, a, r * (1.5 + Math.sin(T * 4) * .12), 0, TAU); x.fill(); } spr(o.t, b, a + Math.sin(T + o.p) * 2, r, o.a); }
  const dk = clamp((M.d - 140) / 500, 0, .72); if (dk) { const q = x.createRadialGradient(X, Y - 40, 90, X, Y - 40, 430); q.addColorStop(0, 'rgba(4,8,24,0)'); q.addColorStop(1, `rgba(4,8,24,${dk})`); x.fillStyle = q; x.fillRect(-20, -20, W + 40, H + 40); }
  const k = load / lim, rc = k > 1 ? (Math.floor(T * 12) % 2 ? '#ff5a3c' : '#ffb199') : k > .7 ? '#f2c14b' : '#fff4dc';
  if (mode === 'snap') { rope(X + Math.sin(T * 9) * 20, Y - 190 * Math.min(1, M.fall * 3), W / 2, -20, '#fff4dc', 2); clump(X, Y + M.fall ** 2 * 420, z, M.ang + M.fall * .7); } else { rope(X, Y, W / 2 + (X - W / 2) * .5, Math.max(-20, top - 60 * z), rc, k > 1 ? 1.2 + fray * 2 : 3); if (M.up && val('mag')) { x.strokeStyle = '#ffe9a833'; x.lineWidth = 1.5; x.beginPath(); x.arc(X, Y, R * z + val('mag'), 0, TAU); x.stroke(); } clump(X, Y, z, M.ang); if (M.up) magnet(X, Y, mr * z, M.ang, 1); }
  for (const f of F) { x.globalAlpha = 1 - (f.t / f.T) ** 2; x.fillStyle = f.c; if (f.it) spr(f.it, f.x, f.y, f.r, f.a + f.t * 2); else if (f.txt) { x.font = `800 ${f.s}px "Hiragino Sans","Noto Sans JP",sans-serif`; x.textAlign = 'center'; x.fillText(f.txt, f.x, f.y); } else { x.beginPath(); x.arc(f.x, f.y, f.s, 0, TAU); x.fill(); } x.globalAlpha = 1; }
}
let lt = 0, sv = 0, hs = ''; function loop(n) { requestAnimationFrame(loop); const dt = Math.min(.033, (n - lt) / 1000 || .016); lt = n; if (!loop.off) step(dt); draw();
  const m = num(S.money); if (m !== hs) { hs = m; $('money').textContent = m; const s = document.createElement('small'); s.textContent = 'コイン'; $('money').append(s); if (mode === 'home') shop(); }
  if (mode === 'dive') { const k = load / lim; $('load').className = k > 1 ? 'ov' : k >= .7 ? 'hi' : ''; $('lb').style.width = (k > 1 ? fray : k) * 100 + '%'; $('lw').textContent = k > 1 ? `重すぎる！ ${wt(load)} / ${wt(lim)}` : `${wt(load)} / ${wt(lim)}`; $('ld').textContent = Math.round(M.d) + 'm'; if (S.runs < 3) { const h = !M.moved ? '画面をなぞると、磁石が左右に動く' : M.up && C.length < 3 ? 'さわった物が、くっつく' : M.up && k > .55 && k <= 1 ? '上の線をこえると、綱が傷みはじめる' : ''; if ($('hint').textContent !== h) $('hint').textContent = h; } }
  if ((sv += dt) > 10) { sv = 0; if (mode === 'home') save(); } }
away(); ui(); requestAnimationFrame(loop);
window.SALV = { CFG, UP, S, loop, step, dive, buy, turn, shed, cost, val, income, num, wt, H: () => H, get s() { return { mode, M, L, C, load, lim, R, mr, fray, res, D }; }, home() { mode = 'home'; res = null; ui(); } };
