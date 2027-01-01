'use strict';
// フグのおかえし（仮）：弾をかすめて食べる → ふくらむ → 指を離すとまとめて吐き返す
const CFG = {
  life: 3, max: 30,
  r0: 13, grow: 1.3, growP: 1.05,        // 体の大きさ = r0 + grow * ため^growP
  reach: 24,                            // 体のふちから何px以内をかすめると食べられるか
  hit: .78,                             // 当たり判定（見た目の体に対する割合）
  pow: 1.6,                             // 威力の合計 = ため^pow。1発ずつ返すより、まとめた方がずっと強い
  clear: [26, 5],                       // 離したとき、まわりの弾を消す広さ（基本, 1発ごと）
  sens: 1.25, next: 10, v: [118, 11, 250], cd: [.05, .42], mob: [1.2, .95, 9],                 // 指の動きに対する速さ / 倒しきれなくても次の波が来る秒数 / 弾の速さ（最初, 波ごと, 上限） / 撃つ間隔の縮み方（波ごと, 下限） / 敵の数（最初, 波ごと, 上限）
};
const $ = i => document.getElementById(i), W = 390; let H = 760, K = 1;
const cv = $('cv'), x = cv.getContext('2d'), TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
const S = { best: 0, max: 0, n: 0, mute: 0 }; try { Object.assign(S, JSON.parse(localStorage.getItem('fugu1') || '{}')); } catch (e) {} const save = () => { try { localStorage.setItem('fugu1', JSON.stringify(S)); } catch (e) {} };

// ===== 音 =====
let ac, out; function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); } catch (e) { return; } } if (ac.state !== 'running') ac.resume(); out.gain.value = S.mute ? 0 : .5; }
function tone(f, d, v = .2, type = 'sine', to = f, at = 0) { if (!ac || S.mute) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
function hiss(d, v, f) { if (!ac || S.mute) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(q).connect(g).connect(out); s.start(); }
const SC = [0, 2, 4, 7, 9], note = n => 330 * 2 ** ((SC[n % 5] + 12 * Math.floor(n / 5)) / 12 * .55); // ためるほど高くなる

// ===== 状態 =====
let mode = 'title', P, E, B, Q, F, T = 0, wave, wt, score, slow = 0, shake = 0, st, held = false, tut = 0, flash = 0;
const KIND = { fire: '#ff4d3d', volt: '#ffd21f' };
const size = n => CFG.r0 + CFG.grow * n ** CFG.growP;
function reset() { P = { x: W / 2, y: H * .74, n: 0, k: { fire: 0, volt: 0 }, life: CFG.life, inv: 0, r: CFG.r0, face: 0, look: 0 }; E = []; B = []; Q = []; F = []; wave = 0; wt = 0; score = 0; slow = 0; flash = 0; st = { max: 0, rel: [], lost: 0 }; tut = S.n ? 9 : 0; hud(); }
function start() { reset(); mode = 'play'; S.n++; save(); $('ttl').hidden = $('end').hidden = true; nextWave(); }
function say(t) { const e = $('say'); e.textContent = t; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function hud() { $('score').textContent = Math.round(score).toLocaleString(); [...$('life').children].forEach((e, i) => e.className = i < P.life ? '' : 'no'); }

// ===== 敵：くらげ（ねらい撃ち）・いか（3方向）・うに（全方向）・あんこう（ぬし） =====
const ET = { jelly: { hp: 5, r: 17, cd: 1.7, pt: 50 }, squid: { hp: 12, r: 20, cd: 2.1, pt: 120 }, urchin: { hp: 20, r: 21, cd: 2.7, pt: 200 }, angler: { hp: 120, r: 42, cd: 1.5, pt: 1500 } };
function spawn(t, i, n) { const q = ET[t], m = 1 + (wave - 1) * .09; E.push({ t, r: q.r, hp: q.hp * m, mx: q.hp * m, x: W * (i + 1) / (n + 1), y: -50 - i * 14, ty: t === 'angler' ? H * .2 : H * (.14 + .2 * ((i * .618 + wave * .31) % 1)), cd: q.cd * rnd(.6, 1.1), p: rnd(0, TAU), k: (i + wave) % 2 ? 'fire' : 'volt', sp: 0, hurt: 0, c: 0 }); }
function nextWave() { wave++; wt = 0; const boss = wave % 5 === 0, l = []; if (boss) { l.push('angler'); for (let i = 0; i < wave / 5; i++) l.push('jelly'); } else { let p = CFG.mob[0] + wave * CFG.mob[1]; while (p > 0 && l.length < CFG.mob[2]) { const a = Math.random(), t = wave > 3 && a < .22 ? 'urchin' : wave > 1 && a < .55 ? 'squid' : 'jelly'; l.push(t); p -= { jelly: 1, squid: 1.6, urchin: 2.2 }[t]; } } l.forEach((t, i) => spawn(t, i, l.length)); if (wave > 1) say(boss ? 'ぬしが来た！' : `第${wave}波`); }
function shoot(e, a, v, k = e.k) { if (B.length < 260) B.push({ x: e.x, y: e.y + e.r * .4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 6.5, k, d: 1e9, t: 0 }); }
function fire(e) {
  const a = Math.atan2(P.y - e.y, P.x - e.x), v = Math.min(CFG.v[2], CFG.v[0] + wave * CFG.v[1]) * (tut < 3 ? .8 : 1); e.c++;
  if (e.t === 'jelly') shoot(e, a + rnd(-.06, .06), v * 1.15); else if (e.t === 'squid') for (let i = -1; i < 2; i++) shoot(e, a + i * .27, v); else if (e.t === 'urchin') { const n = 11; for (let i = 0; i < n; i++) shoot(e, (i + (e.c % 2) / 2) / n * TAU, v * .8); }
  else if (e.c % 3 === 0) { for (let i = 0; i < 16; i++) shoot(e, i / 16 * TAU + e.c, v * .75, i % 2 ? 'fire' : 'volt'); } else e.sp = 9;
  tone(190, .08, .05, 'triangle', 120);
}

// ===== 離す =====
function release() {
  const n = P.n; if (!n || mode !== 'play') return; const f = P.k.fire, v = P.k.volt, mix = f >= 4 && v >= 4, per = n ** (CFG.pow - 1) * (mix ? 1.3 : 1), kind = mix ? 'mix' : f >= v ? 'fire' : 'volt';
  st.rel.push(n); const left = E.filter(e => e.y > -20).map(e => ({ e, hp: e.hp })).sort((a, b) => hyp(a.e.x - P.x, a.e.y - P.y) - hyp(b.e.x - P.x, b.e.y - P.y)); let ti = 0;
  for (let i = 0; i < n; i++) { const l = left[ti % (left.length || 1)]; if (l) { l.hp -= per; if (l.hp <= 0 && ti < left.length - 1) ti++; } const a = -Math.PI / 2 + (i / n - .5) * Math.min(5, .6 + n * .16); Q.push({ x: P.x, y: P.y - P.r * .5, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, e: l && l.e, d: per, k: i < f ? 'fire' : 'volt', t: -i * .012, mix }); }
  const R = mix ? 2000 : P.r + CFG.clear[0] + CFG.clear[1] * n; B = B.filter(b => { if (hyp(b.x - P.x, b.y - P.y) > R) return true; puff(b.x, b.y, '#fff', 2, 50); return false; }); F.push({ ring: 1, x: P.x, y: P.y, r: 10, R: Math.min(R, 500), t: 0, T: .4 });
  if (n >= 8) { slow = .25 + n * .012; shake = Math.min(1, n / 20); say(mix ? `ばくらい！ ${n}` : n >= 25 ? `はちきれ大放出！ ${n}` : n >= 15 ? `大おかえし！ ${n}` : `おかえし！ ${n}`); }
  hiss(.15 + n * .02, .25 + n * .012, 500 + n * 90); tone(200 + n * 8, .25 + n * .01, .25, 'square', 70); P.n = 0; P.k.fire = P.k.volt = 0; P.face = .4; if (tut === 2) { tut = 3; say('その調子！'); }
}
function dmg(e, d, q) { if (e.dead) return; e.hp -= d; e.hurt = .12; if (e.hp > 0) return; e.dead = 1; const p = ET[e.t].pt * (1 + st.chain * .25); st.chain++; score += p; F.push({ txt: '+' + Math.round(p), x: e.x, y: e.y, t: 0, T: .8, s: 15 + Math.min(14, st.chain * 2) }); puff(e.x, e.y, KIND[e.k], e.t === 'angler' ? 50 : 14, 190); shake = Math.max(shake, e.t === 'angler' ? 1 : .25); tone(300 + st.chain * 60, .16, .16, 'triangle', 700 + st.chain * 60); if (e.t === 'angler') { B = []; if (P.life < CFG.life) { P.life++; say('ぬしを倒した！ 体力回復'); } else say('ぬしを倒した！'); } hud(); }
function puff(X, Y, c, n, v) { while (n-- && F.length < 320) { const a = rnd(0, TAU), s = rnd(.3, 1) * v; F.push({ x: X, y: Y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c, t: 0, T: rnd(.3, .6), s: rnd(2, 5) }); } }
function hurt() {
  P.life--; st.lost = P.n; P.inv = 1.8; shake = 1; flash = .25; slow = .35; hiss(.4, .6, 900); tone(330, .5, .3, 'sawtooth', 60); puff(P.x, P.y, '#ffe9a8', 10 + P.n, 220); if (P.n >= 5) say(`${P.n}発ぶん、むだに…`); P.n = 0; P.k.fire = P.k.volt = 0; B = B.filter(b => hyp(b.x - P.x, b.y - P.y) > 110); hud(); if (P.life <= 0) over();
}
let endT = 0;
function over() { mode = 'over'; endT = .9; const a = st.rel.length ? st.rel.reduce((p, q) => p + q, 0) / st.rel.length : 0, nb = score > S.best && score > 0; S.best = Math.max(S.best, Math.round(score)); S.max = Math.max(S.max, st.max); save(); $('why').textContent = st.lost >= 10 ? `${st.lost}発ためたまま、よくばった…` : st.lost >= 4 ? `あと少しで返せたのに（${st.lost}発）` : 'やられた…'; $('pt').textContent = Math.round(score).toLocaleString(); $('new').hidden = !nb; $('eW').textContent = `第${wave}波`; $('eM').textContent = `${st.max}発`; $('eA').textContent = a ? a.toFixed(1) + '発' : '—'; }

// ===== 1コマ進める =====
function step(rd) {
  T += rd; shake = Math.max(0, shake - rd * 2.5); flash = Math.max(0, flash - rd); if (mode === 'over') { if (endT > 0 && (endT -= rd) <= 0) $('end').hidden = false; } let dt = rd; if (slow > 0) { slow -= rd; dt *= .35; } if (tut < 3 && mode === 'play' && !held && !P.n) dt *= .25;
  P.inv -= dt; P.face -= dt; P.r += (size(P.n) - P.r) * Math.min(1, rd * 14); const hitR = P.r * CFG.hit, reach = P.r + CFG.reach;
  for (const e of E) { e.hurt -= dt; e.p += dt; e.y += (e.ty - e.y) * Math.min(1, dt * 2.2); e.x += Math.sin(e.p * .9) * (e.t === 'angler' ? 34 : 18) * dt; e.x = clamp(e.x, e.r, W - e.r); if (mode !== 'play') continue; if (e.sp > 0) { e.tk = (e.tk || 0) - dt; if (e.tk <= 0) { e.tk = .1; e.sp--; const a = Math.atan2(P.y - e.y, P.x - e.x) + Math.sin(e.sp * .9) * .5; shoot(e, a, 135 + wave * 3, e.sp % 2 ? 'fire' : 'volt'); } } e.cd -= dt; if (e.cd <= 0 && e.y > 10) { e.cd = ET[e.t].cd * rnd(.85, 1.15) * Math.max(CFG.cd[1], 1 - wave * CFG.cd[0]); fire(e); } }
  for (const b of B) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (mode !== 'play') continue; const d = hyp(b.x - P.x, b.y - P.y);
    if (P.inv <= 0 && d < hitR + b.r * .6) { b.dead = 1; hurt(); break; }
    if (d > b.d && b.d < reach + b.r && P.inv <= 0) { if (P.n < CFG.max) { b.dead = 1; P.n++; P.k[b.k]++; st.max = Math.max(st.max, P.n); score += P.n; tone(note(P.n), .13, .2, 'triangle', note(P.n) * 1.06); F.push({ eat: 1, x: b.x, y: b.y, c: KIND[b.k], t: 0, T: .16, s: 7 }); P.face = .18; if (P.n === CFG.max) say('もう はちきれる！'); hud(); if (tut === 1 && P.n >= 3) tut = 2; } }
    b.d = d; }
  B = B.filter(b => !b.dead && b.x > -30 && b.x < W + 30 && b.y > -60 && b.y < H + 30);
  for (const q of Q) { q.t += dt; if (q.t < 0) continue; if (!q.e || q.e.dead) q.e = E.filter(e => !e.dead && e.y > -20).sort((a, b) => hyp(a.x - q.x, a.y - q.y) - hyp(b.x - q.x, b.y - q.y))[0]; if (q.e) { const a = Math.atan2(q.e.y - q.y, q.e.x - q.x), v = 430 + q.t * 700, m = Math.min(1, dt * (5 + q.t * 22)); q.vx += (Math.cos(a) * v - q.vx) * m; q.vy += (Math.sin(a) * v - q.vy) * m; } q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.e && hyp(q.e.x - q.x, q.e.y - q.y) < q.e.r + 8) { q.dead = 1; const e = q.e; dmg(e, q.d, q); puff(q.x, q.y, KIND[q.k], 2, 90); // 炎は広がり、雷は隣へ飛ぶ
      if (q.k === 'fire') { for (const o of E) if (o !== e && hyp(o.x - e.x, o.y - e.y) < 78) dmg(o, q.d * .3, q); } else { const o = E.filter(o => o !== e && !o.dead).sort((a, b) => hyp(a.x - e.x, a.y - e.y) - hyp(b.x - e.x, b.y - e.y))[0]; if (o) { dmg(o, q.d * .35, q); F.push({ bolt: 1, x: e.x, y: e.y, X: o.x, Y: o.y, t: 0, T: .12 }); } } }
    if (q.t > 2.5 || q.y < -80) q.dead = 1; }
  Q = Q.filter(q => !q.dead); E = E.filter(e => !e.dead); if (!Q.length) st.chain = 0; for (const f of F) { f.t += dt; if (f.vx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - dt * 3; f.vy *= 1 - dt * 3; } } F = F.filter(f => f.t < f.T);
  if (mode === 'play') { wt += dt; if (!E.length || (wt > CFG.next && !E.some(e => e.t === 'angler') && tut > 2)) { if (!E.length) { score += 100 * wave; hud(); } nextWave(); } }
}

// ===== 操作：なぞって動く。離すと放つ =====
let pid = null, lx = 0, ly = 0; const app = $('app');
function move(dx, dy) { P.x = clamp(P.x + dx, 16, W - 16); P.y = clamp(P.y + dy, H * .12, H - 26); P.look = clamp(P.look + dx * .06, -1, 1); if (tut === 0) tut = 1; }
app.addEventListener('pointerdown', e => { audio(); if (e.target.closest('button') || pid !== null) return; e.preventDefault(); if (mode === 'title') start(); if (mode !== 'play') return; pid = e.pointerId; lx = e.clientX; ly = e.clientY; held = true; try { app.setPointerCapture(pid); } catch (q) {} });
app.addEventListener('pointermove', e => { if (e.pointerId !== pid || mode !== 'play') return; for (const q of [e]) { move((q.clientX - lx) / K * CFG.sens, (q.clientY - ly) / K * CFG.sens); lx = q.clientX; ly = q.clientY; } });
app.addEventListener('pointerup', e => { if (e.pointerId !== pid) return; pid = null; held = false; release(); });
app.addEventListener('pointercancel', e => { if (e.pointerId === pid) { pid = null; held = false; } }); // 電話などで途切れたときは放たない
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); document.addEventListener('contextmenu', e => e.preventDefault());
$('again').onclick = () => { audio(); start(); }; const sd = () => $('snd').classList.toggle('off', !!S.mute); $('snd').onclick = () => { S.mute = S.mute ? 0 : 1; save(); audio(); sd(); }; sd();

// ===== 描く =====
function fit() { const w = innerWidth, h = innerHeight, aw = Math.min(w, h * .66), d = Math.min(devicePixelRatio || 1, 2.5); K = aw / W; H = h / K; app.style.width = aw + 'px'; app.style.height = h + 'px'; cv.width = aw * d; cv.height = h * d; cv.k = K * d; if (P) { P.y = Math.min(P.y, H - 26); } }
addEventListener('resize', fit); fit();
const circ = (X, Y, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); }, el = (X, Y, a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, Math.max(0, a), Math.max(0, b), r, 0, TAU); x.fill(); };
const bub = Array.from({ length: 22 }, () => ({ x: rnd(0, W), y: rnd(0, 900), r: rnd(2, 7), v: rnd(10, 30) }));
function sea() { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#35b9c9'); g.addColorStop(.55, '#1690a8'); g.addColorStop(1, '#0d6f86'); x.fillStyle = g; x.fillRect(-20, -20, W + 40, H + 40); const lg = x.createLinearGradient(0, 0, 0, H * .8); lg.addColorStop(0, '#ffffff1f'); lg.addColorStop(1, '#ffffff00'); x.fillStyle = lg; for (let i = 0; i < 4; i++) { const a = 40 + i * 100 + Math.sin(T * .3 + i) * 20; x.beginPath(); x.moveTo(a, -20); x.lineTo(a + 46, -20); x.lineTo(a - 60, H * .8); x.lineTo(a - 150, H * .8); x.fill(); } x.strokeStyle = '#ffffff30'; x.lineWidth = 1.5; for (const b of bub) { const y = H + 20 - (b.y + T * b.v) % (H + 40); x.beginPath(); x.arc(b.x + Math.sin(T + b.y) * 5, y, b.r, 0, TAU); x.stroke(); } x.fillStyle = '#0a5c70'; x.beginPath(); x.moveTo(-20, H + 20); for (let i = -20; i <= W + 20; i += 20) x.lineTo(i, H - 20 - Math.sin(i * .022 + 1) * 12); x.lineTo(W + 20, H + 20); x.fill(); }
const eyes = (X, Y, g, r, a) => { for (const s of [-1, 1]) { circ(X + s * g, Y, r, '#fff'); circ(X + s * g + Math.cos(a) * r * .4, Y + Math.sin(a) * r * .4, r * .52, '#10303a'); } };
function foe(e) {
  const c = e.hurt > 0 ? '#fff' : e.k === 'fire' ? '#7d3fa0' : '#3a4cb0', d = e.hurt > 0 ? '#fff' : e.k === 'fire' ? '#5c2b7c' : '#293787', a = Math.atan2(P.y - e.y, P.x - e.x), w = e.cd < .35 && e.cd > 0 ? 1 + (.35 - e.cd) * .5 : 1, r = e.r * w; x.save(); x.translate(e.x, e.y + Math.sin(e.p * 2) * 3);
  if (e.t === 'jelly') { x.strokeStyle = d; x.lineWidth = 4; x.lineCap = 'round'; for (let i = -1.5; i < 2; i++) { x.beginPath(); x.moveTo(i * r * .42, r * .3); x.quadraticCurveTo(i * r * .42 + Math.sin(e.p * 4 + i) * 7, r * .9, i * r * .4, r * 1.45); x.stroke(); } x.fillStyle = c; x.beginPath(); x.arc(0, 0, r, Math.PI, 0); x.quadraticCurveTo(r, r * .6, 0, r * .5); x.quadraticCurveTo(-r, r * .6, -r, 0); x.fill(); eyes(0, 0, r * .38, r * .25, a); }
  else if (e.t === 'squid') { x.strokeStyle = d; x.lineWidth = 5; x.lineCap = 'round'; for (let i = -2; i < 3; i++) { x.beginPath(); x.moveTo(i * r * .28, r * .4); x.lineTo(i * r * .36 + Math.sin(e.p * 5 + i) * 4, r * 1.3); x.stroke(); } x.fillStyle = d; x.beginPath(); x.moveTo(0, -r * 1.6); x.lineTo(r * 1.05, -r * .5); x.lineTo(-r * 1.05, -r * .5); x.fill(); el(0, -r * .2, r * .72, r * 1.05, 0, c); eyes(0, 0, r * .32, r * .24, a); }
  else if (e.t === 'urchin') { x.fillStyle = d; for (let i = 0; i < 14; i++) { const q = i / 14 * TAU + e.p * .4; x.beginPath(); x.moveTo(Math.cos(q - .2) * r * .7, Math.sin(q - .2) * r * .7); x.lineTo(Math.cos(q) * r * 1.4, Math.sin(q) * r * 1.4); x.lineTo(Math.cos(q + .2) * r * .7, Math.sin(q + .2) * r * .7); x.fill(); } circ(0, 0, r * .85, c); eyes(0, 0, r * .36, r * .25, a); }
  else { x.strokeStyle = d; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -r * .8); x.quadraticCurveTo(r * .2, -r * 1.7, r * .7, -r * 1.3); x.stroke(); circ(r * .72, -r * 1.25, 9 + Math.sin(T * 8) * 2, '#ffe27a'); x.fillStyle = d; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * .8, 0); x.lineTo(s * r * 1.5, -r * .5); x.lineTo(s * r * 1.4, r * .5); x.fill(); } el(0, 0, r * 1.1, r * .95, 0, c); el(0, r * .38, r * .8, r * .34, 0, '#2a1030'); x.fillStyle = '#fff'; for (let i = -3; i < 4; i++) { x.beginPath(); x.moveTo(i * r * .2 - 5, r * .12); x.lineTo(i * r * .2, r * .36); x.lineTo(i * r * .2 + 5, r * .12); x.fill(); } eyes(0, -r * .32, r * .42, r * .22, a); }
  x.restore(); if (e.hp < e.mx) { const q = e.r * 1.9; x.fillStyle = '#0005'; x.fillRect(e.x - q / 2, e.y - e.r * 1.9, q, 5); x.fillStyle = '#fff'; x.fillRect(e.x - q / 2, e.y - e.r * 1.9, q * clamp(e.hp / e.mx, 0, 1), 5); }
}
function fugu() {
  if (mode === 'over') return; if (P.inv > 0 && Math.floor(T * 14) % 2) return; const n = P.n, f = n / CFG.max, tr = f > .5 ? (f - .5) * 5 : 0, r = P.r, X = P.x + rnd(-tr, tr), Y = P.y + rnd(-tr, tr);
  x.strokeStyle = `rgba(255,255,255,${held ? .5 : .25})`; x.lineWidth = 1.5; x.setLineDash([4, 6]); x.lineDashOffset = -T * 20; x.beginPath(); x.arc(P.x, P.y, r + CFG.reach, 0, TAU); x.stroke(); x.setLineDash([]); // 食べられる範囲
  P.look *= .9; x.save(); x.translate(X, Y); x.rotate(P.look * .25); const fl = Math.sin(T * 12) * .3; x.fillStyle = '#e8a93a'; for (const s of [-1, 1]) { x.save(); x.translate(s * r * .9, r * .1); x.rotate(s * (.3 + fl)); x.beginPath(); x.ellipse(s * r * .2, 0, r * .34 + 3, r * .22 + 2, 0, 0, TAU); x.fill(); x.restore(); } x.beginPath(); x.moveTo(-5, r * .8); x.lineTo(5, r * .8); x.lineTo(9 + Math.sin(T * 9) * 3, r * .8 + 14); x.lineTo(-9 + Math.sin(T * 9) * 3, r * .8 + 14); x.fill();
  if (f > .12) { x.fillStyle = '#c98a22'; const m = 16, L = f * 11; for (let i = 0; i < m; i++) { const a = i / m * TAU; x.beginPath(); x.moveTo(Math.cos(a - .09) * r * .95, Math.sin(a - .09) * r * .95); x.lineTo(Math.cos(a) * (r + L), Math.sin(a) * (r + L)); x.lineTo(Math.cos(a + .09) * r * .95, Math.sin(a + .09) * r * .95); x.fill(); } }
  circ(0, 0, r, '#ffc94d'); x.save(); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.clip(); el(0, r * .62, r * 1.05, r * .85, 0, '#fff6dc'); for (const [a, b] of [[-.5, -.65], [.45, -.7], [0, -.85]]) circ(a * r, b * r, r * .13, '#e8a93a');
  for (let i = 0; i < n; i++) { const a = i * 2.4 + T * (.6 + f), q = Math.sqrt((i + .5) / CFG.max) * r * .8 * Math.min(1, .6 + f); circ(Math.cos(a) * q, Math.sin(a) * q * .7 + r * .28, 3.4, i < P.k.fire ? KIND.fire : KIND.volt); } x.restore(); // おなかの中の弾
  const er = Math.max(3.4, r * .2), ey = -r * .18; for (const s of [-1, 1]) { circ(s * r * .46, ey, er, '#fff'); if (P.face > .2 || f > .8) { x.strokeStyle = '#10303a'; x.lineWidth = 2; x.beginPath(); x.moveTo(s * r * .46 - s * er * .7, ey - er * .6); x.lineTo(s * r * .46 + s * er * .5, ey); x.lineTo(s * r * .46 - s * er * .7, ey + er * .6); x.stroke(); } else circ(s * r * .46, ey - er * .3, er * .55, '#10303a'); } el(0, r * .12, r * (P.face > 0 ? .24 : .13), r * (P.face > 0 ? .26 : .09), 0, '#c0503a'); x.restore();
  if (n) { x.font = `800 ${17 + f * 15}px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif`; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = '#0a4c60'; x.strokeText(n, P.x, P.y - r - 30); x.fillStyle = f > .8 ? '#ffe27a' : '#fff'; x.fillText(n, P.x, P.y - r - 30); }
}
function draw() {
  x.setTransform(cv.k, 0, 0, cv.k, 0, 0); x.translate(rnd(-1, 1) * shake * 9, rnd(-1, 1) * shake * 9); sea(); E.forEach(foe);
  for (const b of B) { const s = b.k === 'fire'; circ(b.x, b.y, b.r + 2, '#fff'); circ(b.x, b.y, b.r, KIND[b.k]); if (!s) { x.fillStyle = '#8a5a00'; x.beginPath(); x.moveTo(b.x + 1, b.y - 5); x.lineTo(b.x - 3.5, b.y + 1); x.lineTo(b.x, b.y + 1); x.lineTo(b.x - 1, b.y + 5); x.lineTo(b.x + 3.5, b.y - 1); x.lineTo(b.x, b.y - 1); x.fill(); } else circ(b.x - 1.5, b.y - 2, 2, '#ffb3a6'); }
  fugu(); for (const q of Q) { if (q.t < 0) continue; const v = hyp(q.vx, q.vy) || 1; x.strokeStyle = KIND[q.k]; x.globalAlpha = .5; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(q.x, q.y); x.lineTo(q.x - q.vx / v * 26, q.y - q.vy / v * 26); x.stroke(); x.globalAlpha = 1; circ(q.x, q.y, 6, '#fff'); }
  for (const f of F) { const a = 1 - f.t / f.T; x.globalAlpha = a; if (f.ring) { x.strokeStyle = '#fff'; x.lineWidth = 7 * a; x.beginPath(); x.arc(f.x, f.y, f.r + (f.R - f.r) * (1 - a * a), 0, TAU); x.stroke(); } else if (f.txt) { x.font = `800 ${f.s}px "Hiragino Sans",sans-serif`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText(f.txt, f.x, f.y - f.t * 34); } else if (f.bolt) { x.strokeStyle = '#fff3a0'; x.lineWidth = 4; x.beginPath(); x.moveTo(f.x, f.y); for (let i = 1; i < 5; i++) x.lineTo(f.x + (f.X - f.x) * i / 5 + rnd(-9, 9), f.y + (f.Y - f.y) * i / 5 + rnd(-9, 9)); x.lineTo(f.X, f.Y); x.stroke(); } else if (f.eat) circ(P.x + (f.x - P.x) * a, P.y + (f.y - P.y) * a, f.s, f.c); else circ(f.x, f.y, f.s * a, f.c); x.globalAlpha = 1; }
  if (flash > 0) { x.fillStyle = `rgba(255,70,40,${flash * 1.6})`; x.fillRect(-20, -20, W + 40, H + 40); }
}
const HINT = ['画面をなぞると動くよ', '弾を ぎりぎりでかすめて食べよう', '指を離すと、まとめて吐き返す！'];
let lt = 0, ht = ''; function loop(n) { requestAnimationFrame(loop); const rd = Math.min(.033, (n - lt) / 1000 || .016); lt = n; if (!loop.off) step(rd); draw(); const h = mode === 'title' ? '画面をなぞって はじめる' : mode === 'play' && tut < 3 ? HINT[tut] : ''; if (h !== ht) $('hint').textContent = ht = h; }
reset(); $('best').textContent = S.best ? `ベスト ${S.best.toLocaleString()}` : ''; requestAnimationFrame(loop);
window.FUGU = { CFG, loop, step, start, release, move, get P() { return P; }, get B() { return B; }, get E() { return E; }, get st() { return st; }, get info() { return { mode, wave, score, T, tut }; }, set held(v) { held = v; }, set tut(v) { tut = v; }, H: () => H };
