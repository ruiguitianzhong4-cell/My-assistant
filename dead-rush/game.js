'use strict';
// ゾンドカン 本体。数値は data.js、絵は art.js、武器・罠・ギミックの動きは things.js。
const $ = id => document.getElementById(id);
const { sqrt, min, max, abs, floor, round, random, atan2, cos, sin, PI, hypot } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + random() * (b - a), TAU = PI * 2;
let W = DATA.world.w, H = DATA.world.h; const PAD = DATA.world.pad;

// ---------- 画面 ----------
const cv = $('cv'), ctx = cv.getContext('2d', { alpha: false }), dark = ART.mk(8, 8), dctx = dark.getContext('2d');
let VW = 480, VH = 224, rotated = false, dotPx = 2, under = 0; // under＝マップの下に見せる余白。下の端でも、主人公や罠が右下のボタンに隠れないようにする
function layout() {
  let w = innerWidth, h = innerHeight, app = $('app').style;
  rotated = matchMedia('(pointer:coarse)').matches && h > w;          // スマホを縦に持っていても横画面で出す
  if (rotated) { [w, h] = [h, w]; app.transform = 'rotate(90deg)'; app.left = innerWidth + 'px'; app.top = 0; }
  else { app.transform = 'none'; const hh = w / h < 1.25 ? round(w / 1.5) : h; app.left = 0; app.top = (h - hh) / 2 + 'px'; h = hh; }
  app.width = w + 'px'; app.height = h + 'px';
  $('app').style.setProperty('--u', clamp(h / 390, .72, 1.6));
  const dpr = devicePixelRatio || 1, k = max(1, round(h * dpr / 224));  // 1ドット＝整数ピクセルにして、くっきり見せる
  VW = min(DATA.world.w, Math.ceil(w * dpr / k)); VH = min(DATA.world.h, Math.ceil(h * dpr / k));
  cv.width = VW; cv.height = VH; cv.style.width = VW * k / dpr + 'px'; cv.style.height = VH * k / dpr + 'px';
  dotPx = k / dpr; under = 0;
  dark.width = Math.ceil(VW / 2); dark.height = Math.ceil(VH / 2); dctx.scale(.5, .5); ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', layout);
const local = e => rotated ? [e.clientY, innerWidth - e.clientX] : [e.clientX - $('app').offsetLeft, e.clientY - $('app').offsetTop];

// ---------- 音（合成。ファイルなし） ----------
const SND = (() => {
  let ac, out, bus, noise, mute = false; const last = {};
  const ok = (k, gap) => { if (!ac || mute || G.demo && !G.peek && !'une'.includes(k)) return false; const t = ac.currentTime; if (t - (last[k] || -9) < gap) return false; last[k] = t; return true; };
  const env = (v, d, t = ac.currentTime) => { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(out); return g; };
  const nz = (v, d, f0, f1, type = 'lowpass') => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), t = ac.currentTime; s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f).connect(env(v, d)); s.start(t, random()); s.stop(t + d); };
  const tone = (type, v, d, f0, f1) => { const o = ac.createOscillator(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(env(v, d)); o.start(t); o.stop(t + d); };
  return {
    init() {
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = .7; bus = c; out.connect(c).connect(ac.destination);
          noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
        }
        ac.resume();
      } catch (e) { ac = null; }
    },
    ac: () => ac, bus: () => bus, get off() { return mute; }, set off(v) { mute = v; },
    shot() { if (ok('s', .05)) { nz(.35, .16, 3800, 300); tone('square', .12, .08, 220, 60); } },
    boom(s) { if (ok('b', .04)) { nz(.5 + s * .05, .7, 1400, 50); tone('sine', .8, .5, 120, 28); } },
    crack() { if (ok('k', .06)) { nz(.16, .9, 9000, 3500, 'highpass'); tone('sine', .1, .35, 1500, 420); } },
    chime() { if (ok('m', .09)) { const f = [784, 988, 1175, 1319, 1568][random() * 5 | 0]; tone('triangle', .16, .7, f, f); } },
    coin() { if (ok('q', .07)) { tone('square', .07, .1, 988, 988); tone('triangle', .16, .5, 1319, 1319); } },
    fan(n) { if (ok('d', .12)) { const t0 = ac.currentTime; [523, 659, 784, 1047, 1319].slice(0, 2 + n).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = t0 + i * .07; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t0); g.gain.setValueAtTime(.11, t); g.gain.exponentialRampToValueAtTime(.001, t + .4); o.connect(g).connect(out); o.start(t); o.stop(t + .42); }); nz(.2, .5, 7000, 1500, 'highpass'); } },
    pop() { if (ok('j', .06)) { tone('square', .13, .22, 180, 520); tone('triangle', .3, .35, 260, 60); } },
    siren(hi) { if (ok('w', .2)) tone('sawtooth', .07, .34, hi ? 620 : 430, hi ? 820 : 600); },
    flame() { if (ok('f', .09)) nz(.13, .2, 1500, 500, 'bandpass'); },
    zap(v = 1) { if (ok('z', .07)) { tone('sawtooth', .13 * v, .13, 1900, 240); nz(.16 * v, .1, 6000, 2500, 'highpass'); } },
    tick() { if (ok('t', .07)) nz(.13, .06, 3000, 700); },
    snap() { if (ok('c', .08)) { tone('square', .16, .09, 900, 180); nz(.16, .08, 5000, 1200); } },
    gas() { if (ok('g', .1)) nz(.3, 1.1, 5200, 1800, 'bandpass'); },
    bell(hi) { if (ok('l', .1)) tone('square', .1, .3, hi ? 1050 : 840, hi ? 1050 : 840); },
    train() { if (ok('v', .09)) nz(.34, .22, 700, 200); },
    level() { if (ok('e', .2)) { tone('triangle', .3, .3, 520, 1040); tone('square', .08, .4, 780, 1560); } },
    beep() { if (ok('p', .08)) tone('square', .1, .06, 1500, 1500); },
    roar() { if (ok('o', .4)) { tone('sawtooth', .34, 1.3, 130, 42); tone('square', .14, 1.1, 88, 36); nz(.3, 1.2, 900, 120); } },
    growl() { if (ok('y', .3)) { tone('sawtooth', .2, .5, 70, 120); nz(.12, .4, 400, 700); } },
    put() { if (ok('u', .05)) tone('triangle', .3, .1, 300, 520); },
    no() { if (ok('n', .1)) tone('square', .07, .12, 150, 110); },
    hurt() { if (ok('h', .15)) { tone('sawtooth', .22, .2, 240, 70); nz(.2, .1, 900, 200); } },
    alarm() { if (ok('a', .5)) { tone('sawtooth', .22, .45, 420, 700); tone('square', .1, .45, 424, 706); } },
    rush() { if (ok('r', 1)) { tone('sawtooth', .16, 1.1, 90, 55); nz(.18, 1.2, 500, 90); } },
  };
})();

// ---------- 状態 ----------
const grounds = {}, groundOf = id => grounds[id] = grounds[id] || ((st => st && st.explore ? ART.town(st) : 0)(DATA.stages.find(s => s.id === id)) || ART.ground(id, DATA.world.w, DATA.world.h));
const sel = { char: 'soldier', diff: 0, stage: 0, weapon: 'shotgun', traps: ['mine', 'snare'] }; // 出撃準備で選んだもの
let clean, loadout = ['siren'];
const floorCv = ART.mk(W, H), fctx = floorCv.getContext('2d');
let G;
function reset(demo) {
  const P = DATA.player, s = { ...DATA.stats }; if (!demo) { applyBase(s); const a = DATA.chars[sel.char].add; for (const k in a) s[k] += a[k]; } const df = DATA.difficulties[demo || lesson ? 0 : sel.diff], stage = { ...(lesson && !demo ? LESSON_STAGE : DATA.stages[demo ? 0 : sel.stage]) }; if (df.night) stage.night = df.night;
  const zd = {}; for (const k in DATA.zombies) { const d = DATA.zombies[k]; zd[k] = { ...d, hp: d.hp * df.hp, speed: d.speed.map(v => v * df.speed) }; }
  if (daily && !demo) applyDaily(s, zd, stage); if (df.endless) stage.missions = []; const bossAt = demo || lesson || stage.explore ? 1e9 : df.bossAt || stage.bossAt || DATA.bossAt;
  setWorld(stage.w || DATA.world.w, stage.h || DATA.world.h); clean = groundOf(stage.id); loadout = lesson && !demo ? ['siren'] : [DATA.chars[sel.char].lure, ...sel.traps];
  fctx.globalAlpha = 1; fctx.drawImage(clean, 0, 0);
  G = {
    demo, stage, s, df, zd, star: 0, town: null, time: df.endless || stage.explore || lesson ? Infinity : stage.time || DATA.runTime, bossT: bossAt, bossN: 0, warn: false, rushes: stage.explore || lesson ? [] : DATA.rushes.slice(), over: false, paused: false, t: 0, freeze: 0, slow: 0, shake: 0, fade: 0, spawnAcc: 0, rushI: 0, cam: { x: 0, y: 0 },
    pl: { x: stage.start[0], y: stage.start[1], hp: s.hpMax, inv: 0, cd: .5, aim: 0, face: 1, walk: 0, flash: 0, scrap: P.scrap + s.iron, muzzle: 0 },
    zs: [], gim: [], put: [], clouds: [], shots: [], corpses: [], parts: [], rings: [], tracers: [], bolts: [], flashes: [], chains: [], pend: [], tips: {}, tipT: 1, cds: {},
    st: { kills: 0, by: { gun: 0, trap: 0 }, chain: 0, best: 0, giants: 0, gas: 0, train: 0, merry: 0, slide: 0, maw: 0, tilt: 0, kraken: 0, molten: 0, puff: 0, kt: {} }, hint: 0, xp: 0, lv: 1, need: lesson ? Infinity : DATA.xp.base, got: {}, every: daily && !demo && daily.rule.every || DATA.specialEvery,
  };
  for (const [type, x, y, more] of demo || lesson ? stage.gims : layGims(DATA.stages[sel.stage])) { const o = { type, x, y, ...more }; GIMMICK_LOGIC[type].init(o); G.gim.push(o); }
  if (stage.explore) initTown(); else if (!demo && !lesson) eventInit();
  applyLook();
  G.cam.x = G.pl.x - VW / 2; G.cam.y = G.pl.y - VH / 2;
}

// ---------- 近くの敵を速く探すためのマス目 ----------
const CELL = 16, OFF = 48; let GC, GR, head;
function setWorld(w, h) { // 戦場の広さを変える（探索ステージは広い）
  if (head && w === W && h === H) return; W = w; H = h; GC = Math.ceil((W + OFF * 2) / CELL); GR = Math.ceil((H + OFF * 2) / CELL); head = new Int32Array(GC * GR); if (floorCv.width !== W || floorCv.height !== H) { floorCv.width = W; floorCv.height = H; }
}
const next = new Int32Array(1024);
const gx = x => clamp(floor((x + OFF) / CELL), 0, GC - 1), gy = y => clamp(floor((y + OFF) / CELL), 0, GR - 1);
function buildGrid() { head.fill(-1); G.zs.forEach((z, i) => { const c = gy(z.y) * GC + gx(z.x); next[i] = head[c]; head[c] = i; }); }
function near(x, y, r, fn) {
  for (let j = gy(y - r), j1 = gy(y + r); j <= j1; j++) for (let i = gx(x - r), i1 = gx(x + r); i <= i1; i++)
    for (let k = head[j * GC + i]; k >= 0; k = next[k]) { const z = G.zs[k]; if (z.dead) continue; const dx = z.x - x, dy = z.y - y, d2 = dx * dx + dy * dy; if (d2 <= r * r) fn(z, sqrt(d2), dx, dy); }
}

// ---------- 敵 ----------
function pickType() { // ステージの mix から、今の時間に合う種類を選ぶ（同じ種類は後の行が優先）
  if (G.demo) return 'normal'; const w = {}; for (const [t, k, v] of G.df.hp > 1 && !G.town ? [...G.stage.mix, ...DATA.hardMix] : G.stage.mix) if (G.t >= t) w[k] = max(w[k] || 0, v * G.df.mix);
  let x = random(); for (const k in w) if ((x -= w[k]) < 0) return k; return 'normal';
}
const grow = () => G.df.endless ? 1 + G.t / G.df.grow : 1; // エンドレスの強くなり方
function spawn(type, x, y) {
  if (G.zs.length >= DATA.maxZombies) return;
  type = type || pickType(); let d = G.zd[type]; if (d.cap && G.zs.reduce((n, z) => n + (z.type === type && !z.idle), 0) >= d.cap) d = G.zd[type = 'normal'];
  const z = newZ(type, d, x, y); z.hp = z.max = d.hp * grow(); G.zs.push(z);
}
function newZ(type, d, x, y) {
  return { type, d, x, y, hp: d.hp, max: d.hp, sp: rnd(...d.speed), kx: 0, ky: 0, atk: 0, flash: 0, lure: false, burn: 0, burnDps: 0, hold: 0, stun: 0, slow: 1, pal: random() * ART.zombie[type].length | 0, ph: random() * 4, face: 1, dead: false };
}
function edgePoint(side) {
  return side === 0 ? [rnd(0, W), -14] : side === 1 ? [W + 14, rnd(0, H)] : side === 2 ? [rnd(0, W), H + 20] : [-14, rnd(0, H)];
}
function spawnFar(type) { // 画面の外から出す
  if (G.town) return spawnTown(type);
  for (let i = 0; i < 12; i++) { const [x, y] = edgePoint(random() * 4 | 0); if (abs(x - G.pl.x) > VW / 2 || abs(y - G.pl.y) > VH / 2) return spawn(type, x, y); }
}
function guardSpark(z) { if (z.clink > G.t) return; z.clink = G.t + .12; SND.snap(); for (let i = 0; i < 4 && G.parts.length < 400; i++) G.parts.push({ k: 2, cols: ['#ffffff', '#a8d8f0', '#ffd24a'], x: z.x + z.hx * 7, y: z.y - 10 + z.hy * 4, vx: z.hx * rnd(30, 90) + rnd(-40, 40), vy: rnd(-90, 10), g: 200, r: 1, t: 0, life: rnd(.15, .3) }); } // 盾がはじいた火花
const weak = z => z.weakT > G.t ? z.weak : 1; // 捕獲罠で縛られている間は受けるダメージが増える
function hurtZ(z, dmg, src, vx, vy, chain) {
  if (z.dead) return; z.idle = false; if (z.d.shield && src === 'gun' && z.hold <= 0 && z.stun <= 0 && vx * (z.hx || 0) + vy * (z.hy || 0) < 0) { dmg *= z.d.shield; vx = vy = 0; guardSpark(z); } z.hp -= dmg * weak(z) * (src === 'gun' && z.d.gunMul || 1); z.flash = .09; vx /= z.d.mass; vy /= z.d.mass;
  if (z.hp > 0) { z.kx += vx * .8; z.ky += vy * .8; return; }
  killZ(z, src, vx, vy, chain);
}
function dot(z, dmg, src) { if (z.dead) return; z.hp -= dmg * weak(z) * (src === 'gun' && z.d.gunMul || 1); if (z.hp <= 0) killZ(z, src, rnd(-20, 20), rnd(-20, 20)); } // 燃焼・ガス・電気柵など、続くダメージ
function killZ(z, src, vx, vy, chain) {
  z.dead = true; G.st.kills++; G.st.kt[z.type] = (G.st.kt[z.type] || 0) + 1; G.st.by[src]++; G.xp += z.d.xp * G.s.xp; G.pl.scrap = min(DATA.player.scrapMax, G.pl.scrap + z.d.scrap * G.s.scrap); if (chain) chain.kills++;
  if (z.march || z.gold) eventKill(z, src); if (z.guard) guardDown(z);
  if (z.boss) return bossDown(z); if (G.s.spark && src === 'trap' && !(chain && chain.key === 'spark') && !z.d.burst && G.pend.length < 6 && random() < G.s.spark) G.pend.push({ x: z.x, y: z.y, t: .16, key: 'spark', chain }); if (z.d.burst) G.pend.push({ x: z.x, y: z.y, t: .12, key: z.d.burst[src === 'trap' ? 0 : 1], chain: src === 'trap' ? chain : null });
  if (z.type === 'giant') { G.st.giants++; G.shake = max(G.shake, 4); G.rings.push({ x: z.x, y: z.y, r: 6, to: 34, t: 0, life: .3, c: '#ffd24a' }); }
  if (G.corpses.length < 90) G.corpses.push({ type: z.type, x: z.x, y: z.y, z: 6, vx, vy, vz: src === 'trap' && chain ? rnd(90, 190) : rnd(30, 60), rot: 0, spin: rnd(-14, 14) / z.d.mass, pal: z.pal, face: z.face });
  else stampBlood(z.x, z.y);
}
function stampBlood(x, y) { fctx.globalAlpha = .75; const s = rnd(.9, 2); fctx.drawImage(ART.blood, x - 4 * s, y - 3 * s, 8 * s, 6 * s); fctx.globalAlpha = 1; }

// ---------- 爆発と連鎖 ----------
function explode(x, y, key, chain, mod) { // mod＝固定の罠の強化 { dmg, r }
  const b0 = DATA.blasts[key], b = { ...b0, r: b0.r * G.s.blast * (mod ? mod.r : 1) }, src = b.src || 'trap', dmg = b.dmg * (mod ? mod.dmg : 1) * (src === 'gun' ? G.s.dmg : G.s.trap), link = b.chain !== false;
  chain = chain || { n: 0, kills: 0, t: 0 }; if (link && !G.chains.includes(chain)) G.chains.push(chain);
  chain.n++; chain.t = 0; chain.key = key; const k0 = G.st.kills;
  near(x, y, b.r, (z, d, dx, dy) => { const f = 1 - d / b.r, k = b.push * (.5 + f) / (d || 1) * (G.s.pull && src === 'trap' ? -.55 : 1); hurtZ(z, dmg * (.45 + .55 * f) * (key === z.d.weakTo ? 2.6 : 1), src, dx * k, dy * k, chain); });
  if (key === 'gas' || key === 'acid') G.st.gas += G.st.kills - k0;
  if (key === 'puff') G.st.puff += G.st.kills - k0;
  if (link && key !== 'boss') { // 特別カード
    if (G.s.ember && key !== 'spark' && G.clouds.length < 14) addCloud('ember', x, y); if (G.s.vamp && chain.kills >= 15 && !chain.fed && G.t > (G.fedT || 0)) { chain.fed = true; G.fedT = G.t + 5; G.pl.hp = min(G.s.hpMax, G.pl.hp + 10); for (let i = 0; i < 6; i++) G.parts.push({ k: 3, x: G.pl.x + rnd(-9, 9), y: G.pl.y - rnd(2, 20), vx: 0, vy: -26, r: 3, t: 0, life: .7 }); }
    if (G.s.haste && chain.kills >= 10 && !chain.fast) { chain.fast = true; for (const k in G.cds) if (G.cds[k] > 0) G.cds[k] = max(0, G.cds[k] - 3); }
  }
  if (G.town) { noise(x, y, 190); }
  const reach = b.r * DATA.chain.reach; // 誘爆
  if (link) {
    for (const o of G.gim) if (o.alive && o.fuse < 0 && o.z <= 0 && hypot(o.x - x, o.y - y) < reach) { o.fuse = DATA.chain.delay; o.chain = chain; }
    for (const o of G.put) if (o.type === 'mine' && !o.dead && hypot(o.x - x, o.y - y) < reach && (o.fuse < 0 || o.fuse > DATA.chain.delay)) { o.fuse = DATA.chain.delay; o.chain = chain; }
  }
  for (const o of G.clouds) if (!o.dead && DATA.clouds[o.type].blast && o.fuse < 0 && hypot(o.x - x, o.y - y) < b.r + o.r * .8) { o.fuse = DATA.chain.delay; if (link) o.chain = chain; } // ガスに引火
  if (!G.demo && b.self && hypot(G.pl.x - x, G.pl.y - y) < b.r * .7) hurtP(b.self, 'blast');
  // 見た目
  const q = G.parts.length > 260 || slowFrame ? .5 : 1;
  const skin = key === 'spark' ? 'normal' : skinNow('blast'), [few, pal] = key === 'ice' ? [1, snowPuff] : SKIN_PUFF[skin] || [1];
  for (let i = 0; i < b.puffs * q * few; i++) { const a = rnd(0, TAU), s = rnd(10, b.r * 2.6); G.parts.push({ k: 0, x: x + cos(a) * 4, y: y + sin(a) * 3 - 4, vx: cos(a) * s, vy: sin(a) * s * .8 - 12, r: rnd(b.r * .16, b.r * .3), t: 0, life: rnd(.35, .8), pal }); }
  if (skin !== 'normal' && key !== 'ice' && G.parts.length < 420) SKIN_LOGIC[skin](x, y, b.r, q, chain.n);
  else for (let i = 0; i < 14 * q; i++) { const a = rnd(0, TAU), s = rnd(90, 230); G.parts.push({ k: 1, x, y: y - 4, vx: cos(a) * s, vy: sin(a) * s - 40, r: 1 + (random() * 2 | 0), t: 0, life: rnd(.3, .8) }); }
  G.rings.push({ x, y, r: 6, to: b.r * 1.25, t: 0, life: .28, c: '#ffe9b0' }); G.flashes.push({ x, y, r: b.r * 2.6, t: 0, life: .45 });
  fctx.globalAlpha = .35; for (let i = 5; i > 0; i--) fctx.drawImage(ART.puff[5][16], x - b.r * i / 8, y - b.r * i / 11, b.r * i / 4, b.r * i / 5.5); fctx.globalAlpha = 1;
  if (!G.demo || G.peek) { G.shake = max(G.shake, b.shake + min(6, chain.n)); G.freeze = max(G.freeze, .045); if (chain.kills >= 25 && !chain.slow) { chain.slow = true; G.slow = .4; } }
  SND.boom(chain.n);
  if (!link) return;
  if (chain.n > 1 || chain.kills > 4) showChain(chain);
  if (key !== 'boss') G.st.chain = max(G.st.chain, chain.n); if (key !== 'boss') G.st.best = max(G.st.best, chain.kills);
}

// ---------- 置く・起爆する ----------
const countPut = type => G.put.reduce((n, o) => n + (o.type === type && !o.dead), 0);
const maxPut = type => DATA.places[type].max + (DATA.places[type].trap ? G.s.slots : 0);
const canPut = type => { const d = DATA.places[type]; return !!d && !(G.cds[type] > 0) && G.pl.scrap >= d.cost && countPut(type) < maxPut(type); };
function place(type) {
  if (G.demo || G.over || G.paused) return;
  if (!canPut(type) || lesson && !lessonCan(type)) return SND.no();
  const d = DATA.places[type]; G.pl.scrap -= d.cost; G.cds[type] = d.cd * G.s.cdr;
  G.put.push({ type, x: G.pl.x, y: G.pl.y + 2, life: (d.life || 0) * (d.trap ? 1 : G.s.siren), fuse: -1, chain: null, age: 0 }); if (PLACE_LOGIC[type].init) PLACE_LOGIC[type].init(G.put[G.put.length - 1]); SND.put();
  if (d.lure && G.hint === 0 && !lesson) { G.hint = 1; const s = G.stage.id === 'subway' ? '列車が来るまで引きつけよう' : type === 'abomb' ? 'はなれよう。敵を集めたあと、ひとりでに爆発する' : G.gim.some(o => DATA.gimmicks[o.type].shoot) ? '離れて、集まったら「起爆」！' : '離れて、敵を罠に集めよう'; hint(s); }
}
// 文の中の {lure}＝今おびき寄せる道具、{crash}＝ボスの突進のさばき方。持っていない道具や、置いていない缶の名前を出さないため
const canName = () => ['barrel', 'gas', 'ice'].filter(k => G.gim.some(o => o.type === k)).map(k => DATA.gimmicks[k].name)[0];
const fit = s => s.replace('{lure}', () => DATA.places[loadout[0]].name).replace('{crash}', () => canName() ? `突進を${canName()}にぶつけて気絶させよう` : '突進を壁までさそって気絶させよう');
const lureTo = at => `「${DATA.places[loadout[0]].name}」を${at}${DATA.places[loadout[0]].use}`;
const fitIcon = u => u.trap ? u.icon : { siren: loadout[0], mine: loadout[1], snare: loadout[2] }[u.icon] || u.icon; // カードの絵も、持っている道具に合わせる
const DET_TIP = { bell: 'ベルが鳴る間、群れが集まる', gas: 'ガスは爆発や炎で大爆発する', ice: '凍った敵は、受けるダメージがふえる', merry: '回っている間、群れを集めてはね飛ばす', slide: 'なだれが、下の道を流れていく', ladle: '真下に、溶けた鉄が流れる' };
const lureOf = o => DATA.places[o.type] || DATA.gimmicks[o.type]; // おびき寄せる物の数値（置く道具・非常ベル）
function shotTarget() { // 起爆ボタンで撃つ缶＝射程内で画面に見えるもののうち、近くて、まわりに敵やボス、おびき寄せる道具があるもの（照準で見える）。自分に近すぎる物は後まわし
  const p = G.pl, x0 = clamp(p.x - VW / 2, 0, W - VW) - 6, y0 = clamp(p.y - 6 - VH / 2, 0, H - VH + under) - 6; let b = null, bd = 1e9;
  for (const o of G.gim) if (DATA.gimmicks[o.type].shoot && o.alive && o.fuse < 0 && o.z <= 0) { const real = hypot(o.x - G.pl.x, o.y - G.pl.y), d = real * (o.type === 'bell' ? .45 : o.type === 'merry' || o.type === 'ladle' ? .6 : 1); if (real >= DATA.shootRange || o.x < x0 || o.x > x0 + VW + 12 || o.y < y0 || o.y > y0 + VH + 12 || G.town && !sees(G.pl.x, G.pl.y, o.x, o.y)) continue;
    if (!(G.t - o.seenT < .15)) { o.seenT = G.t; o.crowd = 0; for (const z of G.zs) if (!z.dead && abs(z.x - o.x) < 48 && abs(z.y - o.y) < 42) o.crowd += z.boss ? 40 : 1; if (G.put.some(q => DATA.places[q.type].lure && hypot(q.x - o.x, q.y - o.y) < 70)) o.crowd += 15; }
    const v = d / (1 + min(40, o.crowd) / 10) * (real < 54 ? 2.2 : 1) * (o === G.tgt ? .8 : 1) * (o.type === 'goldcan' || o.type === 'tanker' ? .6 : 1); if (v < bd) { bd = v; b = o; } }
  return G.tgt = b;
}
function detonate() {
  if (G.demo || G.over || G.paused) return;
  const o = shotTarget(); if (!o && (!lesson || lessonCan('det'))) hint(G.gim.some(q => DATA.gimmicks[q.type].shoot && q.alive) ? '遠くて撃てない。黄色いわくが出るまで近づこう' : '撃てる物がない。缶がもどるまで待とう'); if (!o || lesson && !lessonCan('det')) return SND.no();
  const p = G.pl; p.aim = atan2(o.y - 6 - p.y + 8, o.x - p.x); p.muzzle = .08; p.cd = max(p.cd, .25);
  G.tracers.push({ x: p.x + cos(p.aim) * 12, y: p.y - 8 + sin(p.aim) * 12, x2: o.x, y2: o.y - 7, t: 0, life: .12 }); SND.shot(); o.fuse = .06;
  if (G.hint < 2 && !lesson) { G.hint = 2; hint(DET_TIP[o.type] || `爆発は近くの缶${loadout.includes('mine') ? 'や地雷' : ''}に誘爆する`); }
}

// ---------- 主人公 ----------
const inp = { x: 0, y: 0, keys: {} };
const SELF_TIP = { spikes: 'トゲ床は、自分がふんでも痛い', fence: '電気柵は、自分がさわっても痛い', jet: '火炎噴射機の火は、自分にも当たる', blast: '爆発は自分にも当たる。はなれてから起爆しよう', gas: '緑のガスは爆発する。外へ出てから起爆しよう', acid: '紫の毒だまりは痛い。外へ出よう', molten: '溶けた鉄は痛い。外へ出よう' };
function selfTip(k) { if (lesson || SV.runs >= 6 || G.tips['me_' + k] || !SELF_TIP[k]) return; G.tips['me_' + k] = 1; hint(SELF_TIP[k]); } // 初めのうちだけ、自分も痛い物を教える
function hurtP(d, why = '') {
  const p = G.pl; if (p.inv > 0 || G.over || G.demo) return; G.hurtBy = why; selfTip(why);
  p.hp = max(0, p.hp - d * G.s.armor * G.df.dmg * (.5 + grow() / 2)); p.inv = DATA.player.iframe; p.flash = .12; G.shake = max(G.shake, 3); SND.hurt(); $('hurt').classList.remove('on'); void $('hurt').offsetWidth; $('hurt').classList.add('on');
  if (lesson) p.hp = max(p.hp, G.s.hpMax * .5); // 練習では倒れない
  if (p.hp <= 0) finish(false);
}
function updatePlayer(dt) {
  const p = G.pl, P = DATA.player, w0 = DATA.weapons[sel.weapon], w = { ...w0, range: w0.range * G.s.range }, sp = P.speed * G.s.speed * (G.town ? townSlow() : 1), K = inp.keys;
  let x = inp.x + ((K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0)), y = inp.y + ((K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0)); const l = hypot(x, y); if (l > 1) { x /= l; y /= l; }
  const sea = seaSide(), edge = sea ? sea + 10 : PAD; p.x = clamp(p.x + x * sp * dt, edge, W - edge); p.y = clamp(p.y + y * sp * dt, PAD + 8, H - PAD + 4);
  for (const o of G.gim) if (o.alive && o.z <= 0) { const dx = p.x - o.x, dy = p.y - o.y, d = hypot(dx, dy), m = P.r + DATA.gimmicks[o.type].r; if (d < m && d > 0) { p.x = o.x + dx / d * m; p.y = o.y + dy / d * m; } }
  if (G.town) wallPush(p, 6);
  p.moving = l > .1; if (p.moving) p.dir = atan2(y, x); if (p.moving) p.walk += dt * 9; p.inv -= dt; p.flash -= dt; p.muzzle -= dt; p.cd -= dt;
  let t = null, bd = w.range; near(p.x, p.y, w.range, (z, d) => { if (d < bd && !z.idle && (!G.town || sees(p.x, p.y, z.x, z.y))) { bd = d; t = z; } }); // 眠っている敵は撃たない
  if (t && p.muzzle <= 0) p.aim = atan2(t.y - p.y, t.x - p.x); else if (!t && p.moving) p.aim = atan2(y, x);
  p.face = cos(p.aim) >= 0 ? 1 : -1;
  if (t && p.cd <= 0) { if (G.town) noise(p.x, p.y, 84); p.cd = w.cd / G.s.rate; fireGun(sel.weapon, p, t, bd, w); }
}

// ---------- 1コマ進める ----------
const rateAt = t => { const r = DATA.rate; for (let i = 1; i < r.length; i++) if (t < r[i][0]) return r[i - 1][1] + (r[i][1] - r[i - 1][1]) * (t - r[i - 1][0]) / (r[i][0] - r[i - 1][0]); return r[r.length - 1][1]; };
function step(dt) {
  G.t += dt; const p = G.pl;
  if (G.demo) demoStep(); else if (!lesson) {
    for (G.spawnAcc += rateAt(G.t) * G.stage.rate * G.df.rate * (G.t > 180 ? .5 + grow() / 2 : 1) * (G.town && G.town.surge ? DATA.town.surge : 1) * (G.boss ? DATA.bossRate : 1) * dt; G.spawnAcc >= 1; G.spawnAcc--) spawnFar();
    if (!G.boss && G.t >= G.bossT - DATA.bossWarn) { if (!G.warn) { G.warn = true; banner('警告！ ボスが来る'); } if (floor(G.t / .8) !== floor((G.t - dt) / .8)) SND.alarm(); if (G.t >= G.bossT) spawnBoss(); }
    if (G.df.endless && !G.rushes[G.rushI]) G.rushes.push({ t: G.t + 38, n: min(90, 40 + G.t / 12) });
    const r = G.rushes[G.rushI];
    if (r && G.t >= r.t) { // 大群：主人公から遠い側の1か所からまとまって来る
      G.rushI++; const side = [p.y, W - p.x, H - p.y, p.x].reduce((b, v, i, a) => v > a[b] ? i : b, 0), [cx, cy] = side % 2 ? [side === 1 ? W + 14 : -14, 264] : [416, side ? H + 20 : -14];
      for (let i = 0; i < r.n; i++) side % 2 ? spawn(0, cx + (side === 1 ? 1 : -1) * rnd(0, 28), cy + rnd(-70, 70)) : spawn(0, cx + rnd(-70, 70), cy + (side ? 1 : -1) * rnd(0, 28));
      banner('大群が来る ' + ['↑', '→', '↓', '←'][side]); SND.rush();
    }
  }
  buildGrid(); for (const z of G.zs) z.slow = z.chill > 0 ? (z.chill -= dt, z.boss ? .7 : .5) : 1;
  if (G.ev && !G.over) eventStep(dt);
  for (const o of G.gim) GIMMICK_LOGIC[o.type].update(o, DATA.gimmicks[o.type], dt);
  for (const o of G.put) if (!o.dead) { o.age += dt; PLACE_LOGIC[o.type].update(o, DATA.places[o.type], dt); }
  for (const q of G.pend) if ((q.t -= dt) <= 0) explode(q.x, q.y, q.key, q.chain, q.mod); G.pend = G.pend.filter(q => q.t > 0); // ふくれの爆発は少し遅らせる
  updateClouds(dt); updateShots(dt);
  if (!G.demo) updatePlayer(dt);
  // 誘導：いちばん近いサイレンに引かれる。なければ主人公を追う
  const solids = G.gim.filter(o => DATA.gimmicks[o.type].solid), lures = [...G.put.filter(o => !o.dead && DATA.places[o.type].radius), ...G.gim.filter(o => o.on > 0)];
  if (!G.demo && (G.tipT -= dt) <= 0) { G.tipT = .5; if (SV.runs < 6) for (const o of G.gim) if ((o.type === 'spikes' || o.type === 'fence' || o.type === 'jet') && hypot(clamp(p.x, o.x, o.v ? o.x : o.x + (o.type === 'fence' ? o.len || 0 : 0)) - p.x, clamp(p.y, o.y, o.v ? o.y + (o.len || 0) : o.y) - p.y) < 46) selfTip(o.type); for (const z of G.zs) if (z.d.tip && !G.tips[z.type] && !z.idle && abs(z.x - p.x) < 150 && abs(z.y - p.y) < 90) { G.tips[z.type] = 1; G.tipT = 4; hint(z.d.tip); break; } } // 初めて会った敵の説明
  if (G.town && !G.over) townStep(dt, lures);
  for (const z of G.zs) {
    if (z.dead) continue;
    if (z.burn > 0) { z.burn -= dt; dot(z, z.burnDps * dt, z.burnSrc || 'gun'); if (random() < 1.1 * dt) near(z.x, z.y, z.spread, o => { if (!(o.burn > 0)) ignite(o, z.burn * .7, z.burnDps, z.spread, z.burnSrc); }); if (z.dead) continue; }
    if (z.boss) { stepBoss(z, dt, lures); continue; }
    let tx = p.x, ty = p.y, L = null, bd = 1e9;
    if (!z.d.deaf) for (const o of lures) { const d = hypot(o.x - z.x, o.y - z.y); if (d < lureOf(o).radius * G.s.siren && d < bd) { bd = d; L = o; tx = o.x; ty = o.y; } }
    z.lure = !!L; if (!L && (z.march || z.gold)) [tx, ty] = eventGoal(z); if (G.town) { z.flash -= dt; if (sleeping(z, L)) continue; z.flash += dt; const q = L || (z.guard ? guardGoal(z) : p); if (!L) { tx = q.x; ty = q.y; } [tx, ty] = steer(z, tx, ty, q); }
    if (z.d.scream && !z.yelled) screamer(z, dt, L);
    const dx = tx - z.x, dy = ty - z.y, d = hypot(dx, dy) || 1, sp = z.sp * (z.wind > 0 ? 0 : 1) * (L ? lureOf(L).haste : 1) * (z.hold > 0 || z.stun > 0 ? 0 : z.slow), stop = L ? 8 : 5 + z.d.r / 2; z.hold -= dt; z.stun -= dt;
    z.hx = dx / d; z.hy = dy / d; if (d > stop) { z.x += dx / d * sp * dt; z.y += dy / d * sp * dt; }
    z.x += z.kx * dt; z.y += z.ky * dt; const f = max(0, 1 - 7 * dt); z.kx *= f; z.ky *= f;
    if (abs(dx) > 2) z.face = dx > 0 ? 1 : -1; z.ph += dt * sp * .22; z.flash -= dt; z.atk -= dt;
    // 押し合い
    const R = z.d.r; near(z.x, z.y, R + 9, (o, e, ox, oy) => { const m = R + o.d.r; if (o === z || e >= m) return; if (e < .01) { ox = random() - .5; oy = random() - .5; e = .5; } const k = (m - e) / e * .44 * o.d.mass / (o.d.mass + z.d.mass); z.x -= ox * k; z.y -= oy * k; });
    for (const o of solids) if (o.alive && abs(o.x - z.x) < 11 && abs(o.y - z.y) < 11) { const ax = z.x - o.x, ay = z.y - o.y, e = hypot(ax, ay) || 1; if (e < 10) { z.x = o.x + ax / e * 10; z.y = o.y + ay / e * 10; if (abs(ax * dy - ay * dx) < (G.town ? 260 : 60)) { if (G.town) { const s = ax * dy - ay * dx > 0 ? .5 : -.5; z.x -= ay / e * s; z.y += ax / e * s; } else z.x += ay > 0 ? .4 : -.4; } } }
    if (G.town) wallPush(z, min(8, z.d.r + 1));
    if (!G.demo && !z.lure && z.atk <= 0 && z.stun <= 0 && hypot(p.x - z.x, p.y - z.y) < 6.5 + z.d.r) { z.atk = z.d.atkCd; hurtP(z.d.dmg); }
  }
  for (const k in G.cds) G.cds[k] -= dt;
  if (G.s.echo) for (const o of G.put) if (o.dead && DATA.places[o.type].lure) G.pend.push({ x: o.x, y: o.y, t: .05, key: 'echo', chain: null });
  G.zs = G.zs.filter(z => !z.dead); G.put = G.put.filter(o => !o.dead);
  for (const c of G.chains) if ((c.t += dt) >= 1) chainEnd(c); G.chains = G.chains.filter(c => c.t < 1);
  fx(dt);
  if (lesson && !G.demo && !G.over) return lessonStep(dt);
  if (!G.demo && !G.over) { checkMissions(); if (G.bossEnd > 0) stepBossEnd(dt); else if (G.t >= G.time) finish('time'); else if (G.xp >= G.need && !(G.fin && G.fin.t < .8)) levelUp(); /* 決め演出が見えるまで待つ */ }
}
function screamer(z, dt, L) { // 主人公を見つけると、ためてから叫ぶ（1体1回）。音に引かれている間・縛られている間は叫ばない
  const d = z.d.scream, p = G.pl; if (L || z.hold > 0 || z.stun > 0 || G.demo) { z.wind = 0; return; }
  if (!(z.wind > 0)) { if (hypot(p.x - z.x, p.y - z.y) < d.see && (!G.town || sees(z.x, z.y, p.x, p.y))) z.wind = d.wind; return; }
  if ((z.wind -= dt) > 0) return; z.wind = 0; z.yelled = true; SND.alarm(); if (G.town) noise(z.x, z.y, d.wake); for (let i = 0; i < d.call; i++) spawnFar('normal'); G.rings.push({ x: z.x, y: z.y - 8, r: 6, to: d.wake * .6, t: 0, life: .8, c: '#ff4a6a' });
}
function fx(dt) {
  for (const c of G.corpses) { c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.vz -= 420 * dt; c.rot += c.spin * dt; if (c.z <= 0) { c.dead = true; stampBlood(c.x, c.y); fctx.save(); fctx.translate(c.x, c.y); fctx.rotate(c.face * PI / 2); fctx.globalAlpha = .8; const im = G.look.dead[c.type][c.pal]; fctx.drawImage(im, -im.width / 2, -im.height / 2); fctx.restore(); } }
  G.corpses = G.corpses.filter(c => !c.dead);
  for (const o of G.parts) { o.t += dt; const f = 1 - (o.k ? 2 : 4.5) * dt; o.vx *= f; o.vy *= f; o.vy += (o.g !== undefined ? o.g : o.k === 1 ? 160 : o.k ? 0 : -22) * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
  for (const k of ['parts', 'rings', 'tracers', 'bolts', 'flashes']) { if (k !== 'parts') for (const o of G[k]) o.t += dt; G[k] = G[k].filter(o => o.t < o.life); }
  G.shake = max(0, G.shake - 22 * dt); if (G.fin) G.fin.t += dt;
  if ((G.fade += dt) > 2) { G.fade = 0; fctx.globalAlpha = .07; fctx.drawImage(clean, 0, 0); fctx.globalAlpha = 1; } // 血と死体は少しずつ消える
}
function demoStep() { // タイトルの背景
  if (G.peek) return peekStep();
  if (!G.put.length) G.put.push({ type: 'siren', x: 416, y: 276, life: 1e9, fuse: -1, age: 0 });
  if (G.zs.length < 120 && random() < .5) { const a = rnd(0, TAU); spawn('normal', 416 + cos(a) * 290, 276 + sin(a) * 200); }
  if ((G.dT = (G.dT || 0) + 1 / 60) > 5) { G.dT = 0; explode(416 + rnd(-70, 70), 276 + rnd(-36, 50), 'barrel'); explode(416 + rnd(-90, 90), 276 + rnd(-30, 50), 'barrel'); }
}

// ---------- 描く ----------
const glow = o => o.hold ? .6 * min(1, (o.life - o.t) / .2) : 1 - o.t / o.life; // 光の強さ。hold は撃ち続ける武器の、点滅しない光
const shadow = (x, y, r) => { ctx.fillStyle = 'rgba(8,6,20,.45)'; ctx.fillRect(x - r, y - 1, r * 2, 3); ctx.fillRect(x - r + 2, y - 2, r * 2 - 4, 5); };
function reticle(x, y) { const s = 11 + round(sin(G.t * 9) * 1.4); for (const [c, o] of [['#0b0a14', 1], ['#ffe66b', 0]]) { ctx.fillStyle = c; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.fillRect(x + a * s - (a > 0 ? 5 : 0) - o, y + b * s - o, 6 + o * 2, 2 + o * 2); ctx.fillRect(x + a * s - (a > 0 ? 1 : 0) - o, y + b * s - (b > 0 ? 4 : 0) - o, 2 + o * 2, 6 + o * 2); } const Y = y - s - 12 + round(sin(G.t * 9)); for (let i = 0; i < 5; i++) ctx.fillRect(x - 4 + i - o, Y + i - o, 9 - i * 2 + o * 2, 1 + o * 2); } }
function draw() {
  const p = G.pl, B = G.boss && !G.boss.dead ? G.boss : null, fx0 = G.demo ? G.peek ? 416 - VW * .25 : 416 : p.x + (B ? clamp((B.x - p.x) * .3, -44, 44) : 0), fy0 = G.demo ? 296 : p.y - 6 + (B ? clamp((B.y - (B.d.tall || 60) / 2 - (B.phase || 0) * 14 - p.y) * .38, -38 - (B.phase || 0) * 9, 30) : 0); // ボス戦では少しボスの方を映す
  G.cam.x += (clamp(fx0 - VW / 2, 0, W - VW) - G.cam.x) * .14; G.cam.y += (clamp(fy0 - VH / 2, 0, H - VH + under) - G.cam.y) * .14;
  const s = calm ? 0 : G.shake, cx = clamp(round(G.cam.x + rnd(-s, s) * .6), 0, W - VW), cy = clamp(round(G.cam.y + rnd(-s, s) * .6), 0, H - VH + under);
  const vis = (x, y, m = 24) => x > -m && y > -m && x < VW + m && y < VH + m + 20;
  const low = cy + VH - H; ctx.drawImage(floorCv, cx, cy, VW, VH - max(0, low), 0, 0, VW, VH - max(0, low)); if (low > 0) drawUnder(cx, VH - low, low);
  for (const o of G.rings) { if (o.t < 0) continue; const k = o.t / o.life, r = o.r + (o.to - o.r) * (1 - (1 - k) ** 2); ctx.globalAlpha = (1 - k) * (o.soft ? .5 : .9); ctx.strokeStyle = o.c; ctx.lineWidth = o.soft ? 1.5 : 1 + 4 * (1 - k); ctx.beginPath(); ctx.ellipse(o.x - cx, o.y - cy, r, r * .85, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
  if (lesson && !G.demo) lessonMark(cx, cy);
  drawMolten(cx, cy); if (G.ev) drawEventFlat(cx, cy); drawBossGround(cx, cy); if (G.town) townFlat(cx, cy);
  const list = [], tg = G.demo || G.over ? null : shotTarget();
  for (const o of G.gim) { const L = GIMMICK_LOGIC[o.type], d = DATA.gimmicks[o.type]; if (d.flat) { if (o.type === 'train' || o.type === 'slide' || o.type === 'belt' || o.type === 'ladle' || vis(o.x - cx, o.y - cy, 90) && o.type === 'maw' || vis(o.x - cx, o.y - cy, 30)) L.draw(o, round(o.x - cx), round(o.y - cy), d); if (L.drawTall) list.push([L.at ? L.at(o) : o.y + 12, 5, o]); } else list.push([o.v ? o.y2 : o.y, 2, o]); }
  for (const o of G.put) if (PLACE_LOGIC[o.type].flat) PLACE_LOGIC[o.type].draw(o, round(o.x - cx), round(o.y - cy), DATA.places[o.type]); else list.push([o.y, 1, o]);
  for (const z of G.zs) if (vis(z.x - cx, z.y - cy)) list.push([z.y, 0, z]);
  if (!G.demo || G.peek && G.peek.gun) list.push([p.y, 3, p]);
  for (const [x, y] of G.stage.lamps) list.push([y, 4, { x, y }]);
  if (G.town) townList(list, vis, cx, cy);
  list.sort((a, b) => a[0] - b[0]);
  for (const [, k, o] of list) {
    const x = round(o.x - cx), y = round(o.y - cy);
    if (k === 0) drawZombie(o, x, y);
    else if (k === 1) PLACE_LOGIC[o.type].draw(o, x, y, DATA.places[o.type]);
    else if (k === 2) GIMMICK_LOGIC[o.type].draw(o, x, y, DATA.gimmicks[o.type], o === tg);
    else if (k === 3) drawPlayer(o, x, y);
    else if (k === 5) GIMMICK_LOGIC[o.type].drawTall(o, cx, y, DATA.gimmicks[o.type], o === tg, cy);
    else if (k === 6) o.f(x, y);
    else ctx.drawImage(ART.lamp, x - 5, y - 49);
  }
  for (const c of G.corpses) { const x = c.x - cx, y = c.y - cy; if (!vis(x, y)) continue; shadow(round(x), round(y), 4); ctx.save(); ctx.translate(round(x), round(y - c.z - 8)); ctx.rotate(c.rot); const im = G.look.z[c.type][c.pal][1][c.face > 0 ? 'r' : 'l']; ctx.drawImage(im, -im.width >> 1, -im.height >> 1); ctx.restore(); }
  for (const o of G.shots) { ctx.save(); ctx.translate(round(o.x - cx), round(o.y - cy)); ctx.rotate(o.a); ctx.drawImage(G.look.missile, -6, -3); ctx.restore(); }
  for (const o of G.clouds) { // ガス
    if (o.type === 'molten') continue; // 地面に描いてある
    if (o.type === 'ember' || o.type === 'flame') { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = o.r * sqrt(i / 9) * .85, h = (G.t * 24 + i * 5) % 12 | 0; ctx.globalAlpha = clamp(DATA.clouds[o.type].life - o.t, 0, 1); ctx.fillStyle = h < 4 ? '#ffdc5e' : h < 8 ? '#ff9426' : '#dd4a1e'; ctx.fillRect(round(o.x - cx + cos(a) * q) - 1, round(o.y - cy + sin(a) * q * .85) - h, 3, 4); } ctx.globalAlpha = 1; continue; }
    const left = DATA.clouds[o.type].life - o.t; ctx.globalAlpha = min(.34, left * .3); for (let i = 0; i < 13; i++) { const a = i * 2.4 + G.t * (i % 2 ? .25 : -.2), q = o.r * sqrt(i / 13) * .86, im = ART.fog[i % 3]; ctx.drawImage(im, round(o.x - cx + cos(a) * q - im.width / 2), round(o.y - cy + sin(a) * q * .85 - im.height / 2)); } ctx.globalAlpha = 1;
  }
  // 夜の暗さ。光のまわりだけくり抜く
  dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, VW, VH); dctx.globalAlpha = G.stage.sight ? 1 : DATA.nightDim[G.stage.id] || .85; /* 毎回決めないと、前のコマの光の濃さが残って画面全体がちらつく */ dctx.fillStyle = G.stage.night; dctx.fillRect(0, 0, VW, VH); dctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => { x -= cx; y -= cy; if (x < -r || y < -r || x > VW + r || y > VH + r) return; dctx.globalAlpha = a; dctx.drawImage(ART.light.hole, x - r, y - r, r * 2, r * 2); };
  if (!G.demo) hole(p.x, p.y - 6, 118 * (G.stage.sight || 1), .9);
  for (const [x, y] of G.stage.lamps) hole(x + 8, y - 8, 84, .85);
  if (G.town) townLight(hole);
  for (const o of G.put) hole(o.x, o.y, DATA.places[o.type].lure ? 110 : 16, .8);
  for (const o of G.clouds) hole(o.x, o.y, o.r * 1.3, .5);
  for (const o of G.gim) { const L = GIMMICK_LOGIC[o.type]; if (L.light) L.light(o, null, hole, DATA.gimmicks[o.type]); }
  for (const o of G.flashes) hole(o.x, o.y, o.r, glow(o));
  ctx.drawImage(dark, 0, 0, dark.width * 2, dark.height * 2);
  if (!G.demo) { const x = round(p.x - cx), y = round(p.y - cy) - 29 + (floor(G.t * 3) & 1); for (const [c, o] of [['#0b0a14', 1], ['#ffb03a', 0]]) for (let i = 0; i < 4; i++) { ctx.fillStyle = c; ctx.fillRect(x - 3 + i - o, y + i - o, 7 - i * 2 + o * 2, 1 + o * 2); } } // 自分の目印
  if (!G.demo) drawBossTop(cx, cy); if (G.ev) drawEventTop(cx, cy); if (G.town && !G.demo) townTop(cx, cy);
  // 爆炎・火花・弾
  for (const o of G.parts) { const k = o.t / o.life, x = o.x - cx, y = o.y - cy; if (!vis(x, y)) continue; if (SKIN_PART[o.k]) { SKIN_PART[o.k](o, k, x, y); continue; }
    if (o.k === 2) { const c = o.cols || ['#ffffff', '#a8ecff', '#5aa8e0']; ctx.fillStyle = c[k < .4 ? 0 : k < .75 ? 1 : 2]; ctx.fillRect(round(x), round(y), o.r, o.r); }
    else if (o.k === 3) { ctx.fillStyle = '#7cf0b0'; ctx.fillRect(round(x) - 2, round(y), 5, 1); ctx.fillRect(round(x), round(y) - 2, 1, 5); }
    else if (o.k) { ctx.fillStyle = k < .4 ? '#fff3b0' : k < .7 ? '#ff9426' : '#a8321c'; ctx.fillRect(round(x), round(y), o.r, o.r); }
    else { const r = clamp(round(o.r * (k < .25 ? .5 + k * 2 : 1.15 - k * .75)), 1, 16); ctx.drawImage((o.pal || ART.puff)[min(5, floor(k * 6.2))][r], round(x) - r - 1, round(y) - r - 1); } }
  ctx.lineWidth = 1; for (const o of G.tracers) { ctx.strokeStyle = o.c || '#fff0a8'; const k = o.t / o.life * .6; ctx.beginPath(); ctx.moveTo(o.x + (o.x2 - o.x) * k - cx, o.y + (o.y2 - o.y) * k - cy); ctx.lineTo(o.x2 - cx, o.y2 - cy); ctx.stroke(); }
  for (const o of G.bolts) for (const [c, w] of [[o.c ? o.c[0] : '#4ab4ff', 3], [o.c ? o.c[1] : '#f2fbff', 1]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.globalAlpha = 1 - o.t / o.life; ctx.beginPath(); o.pts.forEach(([x, y], i) => i ? ctx.lineTo(x - cx, y - cy) : ctx.moveTo(x - cx, y - cy)); ctx.stroke(); } ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  const lit = (im, x, y, r, a) => { x -= cx; y -= cy; if (x < -r || y < -r || x > VW + r || y > VH + r) return; ctx.globalAlpha = a; ctx.drawImage(im, x - r, y - r, r * 2, r * 2); };
  for (const [x, y] of G.stage.lamps) lit(ART.light.lamp, x + 9, y - 42, 34, .42);
  for (const o of G.put) if (DATA.places[o.type].lure) lit(ART.light[o.type === 'beacon' ? 'blue' : o.type === 'rcar' ? 'warm' : 'red'], o.x, o.y - 16, 60, o.hi ? .55 : .25);
  for (const o of G.flashes) lit(ART.light[o.c || 'warm'], o.x, o.y, o.r * .8, .75 * glow(o));
  for (const o of G.gim) { const L = GIMMICK_LOGIC[o.type]; if (L.light) L.light(o, lit, null, DATA.gimmicks[o.type]); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (G.boss && !G.boss.dead && G.boss.phase) { ctx.globalCompositeOperation = 'lighter'; lit(ART.light[BOSS_FORM.aura[G.boss.phase][1]], G.boss.x, G.boss.y - 40, 110, .35 + sin(G.t * 5) * .1); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  drawFinale(); if (G.peek) drawPeek();
}
function drawMolten(cx, cy) { // 溶けた鉄のたまり。敵の足もとに描く
  for (const o of G.clouds) {
    if (o.type !== 'molten') continue; const a = min(1, (DATA.clouds.molten.life - o.t) * .8); for (const [c, k] of [['#3a1410', 1.04], ['#e2481a', .96], ['#ff8a2a', .8], ['#ffd24a', .5]]) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(round(o.x - cx), round(o.y - cy), o.r * k + sin(G.t * 3 + k * 9) * 1.5, o.r * k * .85, 0, 0, TAU); ctx.fill(); } ctx.fillStyle = '#fff6c0'; for (let i = 0; i < 9; i++) { const q = i * 2.4, r = o.r * .8 * sqrt(i / 9), h = (G.t * 1.6 + i * .37) % 1; ctx.fillRect(round(o.x - cx + cos(q) * r), round(o.y - cy + sin(q) * r * .85 - h * 10), h < .5 ? 3 : 2, 2); } ctx.globalAlpha = 1;
  }
}
function drawUnder(cx, y, h) { // マップの下の端の先。床を折り返して暗くし、ふちに柵の影をつける
  ctx.save(); ctx.translate(0, y); ctx.scale(1, -1); ctx.drawImage(floorCv, cx, H - h, VW, h, 0, -h, VW, h); ctx.restore(); ctx.fillStyle = 'rgba(8,6,18,.72)'; ctx.fillRect(0, y, VW, h); ctx.fillStyle = 'rgba(8,6,18,.9)'; ctx.fillRect(0, y, VW, 3);
  ctx.fillStyle = 'rgba(255,214,120,.5)'; for (let X = -(cx % 24); X < VW; X += 24) ctx.fillRect(X, y, 13, 2);
}
function measureUnder() { // 出撃のたびに、右下のボタンの高さから余白を決める
  const top = [...document.querySelectorAll('#acts .act, #det')].reduce((m, b) => { let y = 0; for (let e = b; e && e.id !== 'app'; e = e.offsetParent) y += e.offsetTop; return b.offsetHeight ? min(m, y) : m; }, 1e9); under = top > 1e8 ? 0 : max(0, Math.ceil(VH - top / dotPx - PAD + 14));
}
function fadeButtons() { // それでも主人公や、狙っている缶、金のドラム缶がボタンの下に来たら、ボタンをうすくする
  const r = $('acts'), in_ = o => (o.x - G.cam.x) * dotPx > r.offsetLeft - 14 && (o.y - G.cam.y) * dotPx > r.offsetTop + 4 && (o.x - G.cam.x) < VW + 8, on = in_(G.pl) || !!G.tgt && in_(G.tgt) || G.gim.some(o => o.type === 'goldcan' && o.alive && in_(o)); if (on !== fadeButtons.on) $('play').classList.toggle('ghost', fadeButtons.on = on);
}
function drawZombie(o, x, y) {
  const f = o.hold > 0 || o.stun > 0 ? 0 : floor(o.ph) & 3; let a = G.look.z[o.type][o.pal][f]; if (o.phase) a = BOSS_FORM.of(a, o.morph > .35 && floor(o.morph * 16) % 2 ? o.phase - 1 : o.phase, f); const im = o.flash > 0 && !o.boss ? (o.face > 0 ? a.wr : a.wl) : o.face > 0 ? a.r : a.l, top = y - im.height + 3;
  shadow(x, y, round(o.d.r) + 1); ctx.drawImage(im, x - (im.width >> 1) + (o.stun > 0 || o.st === 'wind' ? (floor(G.t * 30) & 1) : 0), top);
  if (o.boss && (o.flash > 0 || o.st === 'wind' && floor(G.t * 9) % 2)) { ctx.globalAlpha = .3; ctx.drawImage(o.face > 0 ? a.wr : a.wl, x - (im.width >> 1), top); ctx.globalAlpha = 1; } // ボスは大きいので、まぶしくない程度に光らせる
  if (o.guard) drawGuard(o, x, y, top); const sea = seaSide(); if (sea && !o.boss && (o.x < sea - 4 || o.x > W - sea + 4)) { ctx.fillStyle = '#1f5a8c'; ctx.fillRect(x - 9, y - 7, 18, 11); ctx.fillStyle = '#d8f4ff'; ctx.fillRect(x - 9 + (floor(G.t * 4) & 1), y - 8, 17, 1); }
  if (o.gold) { ctx.drawImage(goldOf(im), x - (im.width >> 1), top); ctx.fillStyle = '#fff6c8'; for (let i = 0; i < 2; i++) { const q = floor(G.t * 8 + i * 5); ctx.fillRect(x - 8 + q * 7 % 17, top + q * 5 % 18, 2, 2); } }
  if (o.hat) { const c = ['#ff5a8a', '#ffd24a', '#5ab4f0', '#5ae07a'][o.hat - 1]; for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#fff6e8' : c; ctx.fillRect(x - 4 + i, top + 1 - i * 2, 8 - i * 2, 2); } ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 1, top - 7, 2, 2); }
  if (o.burn > 0) for (let i = 0; i < 3; i++) { const h = (G.t * 26 + i * 5 + o.ph) % 12 | 0; ctx.fillStyle = h < 4 ? '#ffdc5e' : h < 8 ? '#ff9426' : '#dd4a1e'; ctx.fillRect(x - 5 + i * 4, y - 6 - h, 3, 3); }
  if (o.ice > G.t || o.chill > 0 && !(o.hold > 0)) { ctx.globalAlpha = o.ice > G.t ? .5 : .2; ctx.drawImage(o.face > 0 ? a.ir : a.il, x - (im.width >> 1), top); ctx.globalAlpha = 1; } // 凍っている・冷えている
  if (o.ice > G.t) { ctx.fillStyle = '#d8f6ff'; const r = round(o.d.r) + 2; ctx.fillRect(x - r, y - 3, r * 2, 4); ctx.fillStyle = '#7cc8f0'; ctx.fillRect(x - r, y, r * 2, 2); }
  else if (o.hold > 0) { ctx.fillStyle = '#dfe6f0'; const r = round(o.d.r) + 1; ctx.fillRect(x - r, y - 6, r * 2, 1); ctx.fillRect(x - r, y - 3, r * 2, 1); ctx.fillStyle = '#8e9ab0'; ctx.fillRect(x - r, y - 5, r * 2, 1); }
  if (o.d.burst && !G.demo && !o.idle && (o.hp < o.max || hypot(o.x - G.pl.x, o.y - G.pl.y) < 60) && floor(G.t * 8) % 2) { ctx.globalAlpha = .45; ctx.drawImage(o.face > 0 ? a.wr : a.wl, x - (im.width >> 1), top); ctx.globalAlpha = 1; } // 爆発の予告
  if (o.wind > 0 && !o.boss) { const k = 1 - o.wind / o.d.scream.wind; ctx.strokeStyle = '#ff4a6a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y - 14, 20 - 14 * k, 0, TAU); ctx.stroke(); ctx.fillStyle = '#ff4a6a'; ctx.fillRect(x - 1, top - 10, 3, 5); ctx.fillRect(x - 1, top - 4, 3, 2); }
  if (o.type === 'giant' && o.hp < o.max) { ctx.fillStyle = '#0b0a14'; ctx.fillRect(x - 13, top - 4, 26, 4); ctx.fillStyle = '#ff5a4a'; ctx.fillRect(x - 12, top - 3, round(24 * max(0, o.hp) / o.max), 2); }
  if (o.idle && floor(G.t * 1.2 + o.ph) % 3 === 0) { ctx.fillStyle = '#9fd4ff'; ctx.fillRect(x + 5, top - 4, 4, 1); ctx.fillRect(x + 7, top - 3, 1, 1); ctx.fillRect(x + 6, top - 2, 1, 1); ctx.fillRect(x + 5, top - 1, 4, 1); } // 眠っている
  if (o.lure && !G.demo) { ctx.fillStyle = '#ff4a3d'; ctx.fillRect(x, top - 9, 2, 3); ctx.fillRect(x, top - 5, 2, 1); }
}
function legendBack(x, y, s = 0) { // 完全クリアの服だけの、光の翼と後光
  const t = G.t || performance.now() / 1000, u = (G.peek ? performance.now() / 1000 : t) + s, f = sin(u * 3.4); ctx.save(); ctx.globalAlpha = .4; ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = u * .6 + i * TAU / 12, r = i % 2 ? 19 : 24; ctx.beginPath(); ctx.moveTo(x + cos(a) * 13, y - 10 + sin(a) * 13); ctx.lineTo(x + cos(a) * r, y - 10 + sin(a) * r); ctx.stroke(); } ctx.globalAlpha = 1;
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const L = 17 - i * 2, a = -1.05 + i * .32 + f * .14; for (const [c, o] of [['#b87a1c', 1], [i % 2 ? '#fff6c8' : '#ffd24a', 0]]) { ctx.fillStyle = c; for (let q = 3; q < L; q++) ctx.fillRect(round(x + d * (cos(a) * q + 2)) - (d < 0 ? 1 : 0), round(y - 10 + sin(a) * q + o + i * .8), 2, 2); } }
  ctx.restore();
}
const isLegend = () => !G.peek && G.look && G.look.legend;
function drawPlayer(p, x, y) {
  if (isLegend()) { legendBack(x, y); if (p.moving && random() < .5 && G.parts.length < 400) G.parts.push({ k: 'star', x: p.x + rnd(-6, 6), y: p.y + rnd(-3, 3), vx: 0, vy: -14, g: 0, c: random() < .5 ? '#ffd24a' : '#fff6c8', t: 0, life: .7 }); }
  shadow(x, y, 6); const a = G.look.p[sel.char][p.moving ? floor(p.walk) & 3 : 0], back = sin(p.aim) < -.3, wp = G.peek ? G.peek.gun : sel.weapon;
  const gun = () => { ctx.save(); ctx.translate(x, y - 8); ctx.rotate(p.aim); if (p.face < 0) ctx.scale(1, -1); drawTier(G.look.gun[wp], p.muzzle > 0 ? -3 : -1, -3, gunKind(wp), !G.peek && tierGun(wp)); if (p.muzzle > 0 && !['tesla', 'magnet', 'freeze', 'flame'].includes(wp)) ctx.drawImage((G.look.w ? G.look.w.pal : ART.puff)[1][4], 13, -6); ctx.restore(); };
  if (back) gun(); ctx.drawImage(p.flash > 0 ? (p.face > 0 ? a.wr : a.wl) : p.face > 0 ? a.r : a.l, x - 10, y - a.r.height + 3); if (isLegend()) twinkle(x - 9, y - 27, 18, 20); if (!back) gun();
}

// ---------- 画面の文字とボタン ----------
let banT, hintT, chT;
function pop(el, text, cls, ms) { el.textContent = text; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); return setTimeout(() => el.classList.remove(cls), ms); }
const banner = (s, aim) => { clearTimeout(banT); $('banner').classList.toggle('aim', !!aim); banT = pop($('banner'), s, 'on', aim ? 3600 : 2200); }; // aim＝始まりに出す「どうすればクリアか」
let lastHint = '', hintAt = 0;
const hint = s => { lastHint = s; hintAt = G.t; clearTimeout(hintT); hintT = pop($('hint'), fit(s), 'on', 4500); };
function showChain(c) { if (G.demo) return; clearTimeout(chT); finale(c); $('chN').textContent = c.label || (c.n > 1 ? c.n + '連鎖' : ''); $('chK').textContent = c.kills ? c.kills + '体撃破' : ''; $('chain').style.setProperty('--s', min(1.7, 1 + c.kills / 60)); const e = $('chain'); e.classList.toggle('big', !!G.fin); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); chT = setTimeout(() => e.classList.remove('on'), 1700); }
const icon = (el, im) => { const c = el.querySelector('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); };
const btns = {}, wrapText = (el, s) => s.split('|').forEach((t, i) => el.append(...(i ? [document.createElement('wbr'), t] : [t]))); // | は折り返してよい所
const iconOf = k => { const a = k === 'weapon' ? ART.gun : (G.look ? G.look.t : ART)[k]; const im = k === 'weapon' ? a[sel.weapon] : Array.isArray(a) ? a[1] : a; return k === 'weapon' ? gunPic(im, sel.weapon) : im; };
function buildButtons() {
  $('acts').textContent = ''; for (const k in btns) delete btns[k];
  for (const k of loadout) { const b = document.createElement('button'); b.className = 'act'; b.dataset.k = k; b.innerHTML = '<i></i><canvas></canvas><b></b><small></small>'; wrapText(b.querySelector('b'), DATA.places[k].wrap || DATA.places[k].name); $('acts').append(b); btns[k] = b; icon(b, iconOf(k)); press(b, () => place(k)); }
}
icon($('det'), ART.boom);
function press(b, fn) { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); }); }
press($('det'), detonate);
const txt = (el, s) => { if (el._s !== s) { el._s = s; el.textContent = s; } };
function hud() {
  if (G.demo) return; if (!under) measureUnder(); fadeButtons(); const p = G.pl, left = G.df.endless ? floor(G.t) : max(0, Math.ceil((G.town ? G.town.time : G.time) - G.t)); $('app').classList.toggle('warn', G.warn);
  $('hp').style.transform = `scaleX(${p.hp / G.s.hpMax})`; $('hpw').classList.toggle('low', p.hp <= 30);
  const surge = !!(G.town && G.town.surge); $('time').classList.toggle('surge', surge); txt($('time'), lesson ? '練習' : surge ? '大群！' : floor(left / 60) + ':' + String(left % 60).padStart(2, '0')); txt($('kills'), G.st.kills + '体'); txt($('scrap'), '鉄 ' + floor(p.scrap) + (p.scrap >= DATA.player.scrapMax ? ' いっぱい' : '') + (G.town ? '　荷物 ' + G.town.load : '')); txt($('lv'), 'Lv ' + G.lv); $('xp').style.transform = `scaleX(${min(1, G.xp / G.need)})`;
  for (const k in btns) { const d = DATA.places[k], b = btns[k], c = max(0, G.cds[k] || 0); b.firstChild.style.transform = `scaleY(${min(1, c / (d.cd * G.s.cdr))})`; b.classList.toggle('off', !canPut(k)); txt(b.lastChild, c > 1 ? Math.ceil(c) + '秒' : d.cost ? (countPut(k) >= maxPut(k) ? '上限' : '鉄 ' + d.cost) : 'OK'); }
  eventHud(); $('det').classList.toggle('off', !shotTarget()); if (G.boss) $('bossH').style.transform = `scaleX(${max(0, G.boss.hp / G.boss.d.hp)})`;
}

// ---------- 進行 ----------
let waitT; // カードや結果が急に出たとき、戦闘中の指でうっかり押さないように、少しの間は押せなくする
const show = s => { const a = $('app'), w = s === 'level' || s === 'result'; a.dataset.s = s; a.classList.toggle('wait', w); waitFor(w ? s === 'result' ? 1100 : 650 : 0); };
function waitFor(ms) { clearTimeout(waitT); if (ms) waitT = setTimeout(() => $('app').classList.remove('wait'), ms); }
document.addEventListener('pointerdown', () => { if ($('app').classList.contains('wait')) waitFor(600); }, true); // 連打している間は、押せないまま
// 経験値がたまったら3択
let levelAt = 0;
function levelUp() {
  G.xp -= G.need; G.lv++; G.need += DATA.xp.step; G.paused = true; stickEnd(); inp.keys = {}; levelAt = performance.now(); SND.level(); G.pl.hp = min(G.s.hpMax, G.pl.hp + G.s.lvHeal);
  const pool = DATA.upgrades.filter(u => (G.got[u.id] || 0) < u.max && (!u.needHurt || G.pl.hp < G.s.hpMax * .7)); G.cards = [];
  const sp = G.lv % G.every ? [] : DATA.specials.filter(u => !G.got[u.id] && (!u.trap || sel.traps.includes(u.trap))); $('app').classList.toggle('special', !!sp.length); $('lvS').textContent = sp.length ? '特別カードを1つ選ぼう' : '強化を1つ選ぼう'; if (sp.length) pool.length = 0;
  if (sp.length === 1) pool.push(...DATA.upgrades.filter(u => (G.got[u.id] || 0) < u.max && !u.needHurt)); // 残り1枚なら、ふつうの強化もまぜる
  while (G.cards.length < 3 && sp.length) G.cards.push(sp.splice(random() * sp.length | 0, 1)[0]);
  while (G.cards.length < 3 && pool.length) G.cards.push(pool.splice(random() * pool.length | 0, 1)[0]);
  if (!G.cards.length) G.cards.push(DATA.upgrades.find(u => u.id === 'heal')); // 全部最大なら回復だけ
  $('lvN').textContent = `レベル ${G.lv}`; $('cards').textContent = '';
  for (const u of G.cards) { const b = document.createElement('button'), n = G.got[u.id] || 0; b.className = 'card'; b.innerHTML = '<canvas></canvas><b></b><span></span><small></small>'; icon(b, iconOf(fitIcon(u))); b.children[1].textContent = u.name; b.children[2].textContent = fit(u.desc); b.children[3].textContent = !u.max ? '特別' : u.max > 9 ? '' : n ? `今 ${n}段 → ${n + 1}段${n + 1 === u.max ? '（最大）' : ''}` : '新しい強化'; b.onclick = () => { if (performance.now() - levelAt > 350) choose(u); }; $('cards').append(b); }
  show('level');
}
function choose(u) {
  if (!G.cards) return; G.cards = null; const was = tierState(); G.got[u.id] = (G.got[u.id] || 0) + 1; const s = G.s;
  for (const k in u.add) s[k] += u.add[k]; for (const k in u.mul) s[k] *= u.mul[k]; if (u.heal) G.pl.hp = min(s.hpMax, G.pl.hp + u.heal);
  G.pl.inv = max(G.pl.inv, .6); G.paused = false; show('play'); SND.put(); if (lastHint && G.t - hintAt < 4) hint(lastHint); tierUp(was); // カードの裏で見のがした案内を、もう一度出す
}
const pct = v => Math.round(v * 100) + '%';
function showStats() { const s = G.s, w = DATA.weapons[sel.weapon]; $('stats').innerHTML = [['武器', w.short || w.name], ['威力', pct(s.dmg)], ['連射', pct(s.rate)], ['射程', pct(s.range)], ['罠の威力', pct(s.trap)], ['爆発の範囲', pct(s.blast)], ['罠の待ち時間', pct(s.cdr)], [DATA.places[loadout[0]].name, pct(s.siren)], ['移動', pct(s.speed)], ['最大HP', s.hpMax], ['被ダメージ', pct(s.armor)], ['拾う鉄', pct(s.scrap)]].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join(''); const sp = DATA.specials.filter(u => G.got[u.id]).map(u => u.name); $('statS').textContent = sp.length ? '特別：' + sp.join('・') : ''; }

// 出撃準備
function start() { SND.init(); if (lesson) Object.assign(lesson, { i: 0, t: 0, sp: 0 }); stickEnd(); reset(false); buildButtons(); show('play'); G.hint = 0; $('banner').classList.remove('on'); $('app').classList.remove('boss'); $('app').classList.toggle('town', !!G.town); $('chain').classList.remove('on'); $('hint').classList.remove('on'); if (lesson) return lessonShow(); banner(G.town ? '荷物を集めて、出口から脱出！' : G.df.endless ? '倒れるまで生き残れ！' : `${floor(G.time / 60)}分生き残るか、ボスを倒せばクリア！`, true); hint(daily ? `今日の任務「${daily.rule.name}」` : { cross: canName() ? lureTo(canName() + 'のそば') : `「${DATA.places[loadout[0]].name}」で群れを罠に集めよう`, factory: G.gim.some(o => o.type === 'gas') ? 'ガスタンクを起爆 → 広がったガスに爆発で引火' : '配管の破裂に気をつけて、群れを罠に集めよう', subway: `電光板を見て、${lureTo('次の線路')}` }[G.stage.id] || G.stage.hint); }
function pause(v) { if (G.demo || G.over || $('app').dataset.s === 'level') return; if (v) { showStats(); paintAims(); } G.paused = v; stickEnd(); inp.keys = {}; show(v ? 'pause' : 'play'); }
const LOSE_TIP = ['囲まれる前に「{lure}」で、群れをよそへ集めよう', '鉄がたまったら、罠をどんどん置こう', '起爆は、缶のまわりに敵が集まるまで待とう', '立ち止まらず、広い所を大きく回ろう', '生き残るか、ボスを倒すと、評価が大きく上がる'];
function advice(win, rank) { // 結果画面の一言。次に何をすればよいか。今できる強化があれば、拠点のボタンも光らせる
  const up = Object.keys(SV.b).some(canUp) || Object.keys(DATA.facilities).some(k => !SV.b[k] && SV.res.mat >= cost(k));
  $('home').classList.toggle('rec1', up); if (G.df.endless) return ''; if (!win) return '次は：' + (SELF_TIP[G.hurtBy] || fit(LOSE_TIP[SV.runs % LOSE_TIP.length]));
  return (rank === 'S' ? '' : G.town ? '荷物をたくさん持ち帰るほど、評価が上がる' : win !== 'boss' ? '次は：ボスを倒すと、評価と報酬が上がる' : '次は：たくさん倒す・罠で倒すほど、評価が上がる');
}
function finish(win) {
  if (G.over) return; G.over = true; stickEnd(); const s = G.st, run = G, rw = (checkMissions(win), reward(win)); trySkin = {}; BGM.jingle(!!win); // 報酬は先に保存する（結果画面の前に閉じても失わない）
  setTimeout(() => {
    if (G !== run) return; const tot = max(1, s.kills), tr = round(s.by.trap / tot * 100), t = floor(min(G.t, G.time)), clock = `${floor(t / 60)}分${t % 60}秒`;
    $('rT').textContent = win === 'escape' ? '脱出成功！' : G.df.endless ? clock : win === 'boss' ? 'ボス撃破！' : win ? '生き残った！' : '力尽きた…'; $('rT').className = win === 'boss' || win === 'escape' ? 'gold' : ''; $('rS').textContent = (daily ? `任務「${daily.rule.name}」・` : '') + `${G.stage.name}・${G.df.name}・` + (G.town ? (win ? `荷物${G.town.load}を持ち帰った` + (rw.pb.load ? '（自己ベスト！）' : '') : '荷物を半分落とした') : win === 'boss' ? 'ボスを倒して制圧した' : win ? 'ボスには逃げられた' : G.df.endless ? `ボスを${G.bossN}体倒した` : clock + ' 生存');
    $('rR').textContent = rw.rank; $('rR').dataset.r = rw.rank; $('rG2').textContent = ''; for (const k in RES) { const e = el('span', k), c = el('canvas'); c.width = c.height = 16; c.getContext('2d').drawImage(ART.res[k], 0, 0); e.append(c, `${RES[k]} +${rw.got[k]}`); $('rG2').append(e); }
    if (daily) { $('rM').textContent = ''; $('rM').append(el('span', rw.daily === 'first' ? 'got new' : '', dailyText[rw.daily])); } else missionList($('rM'), sel.stage, sel.diff, rw.fresh); $('rN').textContent = [rw.opened, ...rw.medals].filter(Boolean).join('　'); for (const [id, k, t] of [['rK', 'kills', '撃破した数'], ['rB', 'best', '一度の最多撃破']]) { const e = $(id).nextSibling; e.textContent = t + (rw.pb[k] ? ' 自己ベスト！' : ''); $(id).parentNode.classList.toggle('pb', !!rw.pb[k]); }
    $('rH').textContent = advice(win, rw.rank); $('rK').textContent = s.kills; $('rB').textContent = s.best; $('rC').textContent = s.chain;
    $('rBar').style.width = tr + '%'; $('rP').textContent = `罠で ${s.by.trap}体（${s.kills ? tr : 0}%）`; $('rG').textContent = `銃で ${s.by.gun}体`; if (rw.ending) openEnding(); else show('result');
  }, 1100);
}
$('change').onclick = $('toPrep').onclick = () => { SND.init(); if (!daily) takeNext(); prep(); }; $('go').onclick = () => { SND.init(); if (SV.tut) comeBase(); else openStory(); }; $('home').onclick = () => { SND.init(); comeBase(); }; $('back').onclick = () => { SND.init(); if (pstep) goStep(pstep - 1); else comeBase(); }; $('bback').onclick = () => { if (picked) { SND.put(); picked = null; return paintBase(); } reset(true); show('title'); };
$('sortie').onclick = () => { save(); start(); }; $('again').onclick = $('retry').onclick = start; $('pz').onclick = () => pause(true); $('res').onclick = () => { SND.init(); pause(false); };
$('quit').onclick = () => comeBase();
const paintSound = () => { $('mute').textContent = '効果音：' + (SND.off ? 'なし' : 'あり'); $('bgm').textContent = '曲：' + (BGM.off ? 'なし' : 'あり'); };
$('mute').onclick = () => { SND.off = !SND.off; paintSound(); save(); }; $('bgm').onclick = () => { BGM.off = !BGM.off; paintSound(); save(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && !G.paused) pause(true); });

// ---------- 操作 ----------
let sid = null, sx = 0, sy = 0; const base = $('stick'), knob = $('knob');
function stickEnd() { sid = null; inp.x = inp.y = 0; base.classList.remove('on'); knob.style.transform = ''; }
$('pad').addEventListener('pointerdown', e => { e.preventDefault(); if (sid !== null) return; sid = e.pointerId;[sx, sy] = local(e); try { $('pad').setPointerCapture(sid); } catch (_) { } base.style.left = sx + 'px'; base.style.top = sy + 'px'; base.classList.add('on'); });
$('pad').addEventListener('pointermove', e => { if (e.pointerId !== sid) return; const [x, y] = local(e), R = 46; let dx = x - sx, dy = y - sy; const l = hypot(dx, dy), k = l > R ? R / l : 1; dx *= k; dy *= k; knob.style.transform = `translate(${dx}px,${dy}px)`; const m = min(1, l / 30); if (l < 6) inp.x = inp.y = 0; else { inp.x = dx / hypot(dx, dy) * m; inp.y = dy / hypot(dx, dy) * m; } });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('pad').addEventListener(n, e => { if (e.pointerId === sid) stickEnd(); });
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (e.repeat) return; inp.keys[k] = true; if (k === 'escape') return pause(!G.paused); if ($('app').dataset.s !== 'play') return; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if (k === ' ') detonate(); if (loadout[k - 1]) place(loadout[k - 1]); });
addEventListener('keyup', e => { inp.keys[e.key.toLowerCase()] = false; }); addEventListener('blur', () => { inp.keys = {}; });
for (const n of ['contextmenu', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { if (n !== 'touchmove' || !e.target.closest || !e.target.closest('#stages,#bpanel,#recL,#skinL,#layL')) e.preventDefault(); }, { passive: false }); // 拠点のパネルと一覧だけは指でスクロールできる

// ---------- 動かす ----------
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, DT = 1 / 60;
let prev = 0, acc = 0, slowFrame = false, avg = 16;
function frame(now) {
  requestAnimationFrame(frame); tiltScreen(); const raw = min(100, now - prev); prev = now; avg += (raw - avg) * .05; slowFrame = avg > 24; // 重い端末では爆発の粒を減らす
  if (!G.paused) {
    let dt = raw / 1000; if (G.freeze > 0) { G.freeze -= dt; dt = 0; } if (G.slow > 0) { G.slow -= dt; dt *= .35; }
    acc = min(acc + dt, .1); while (acc >= DT) { acc -= DT; if (!G.over) step(DT); else fx(DT); }
  }
  const scr = $('app').dataset.s; if (scr === 'base') drawBase(now); else if (scr === 'ending') drawEnding(now); else if (scr === 'skin' && G.peek && (G.peek.c === 'base' || G.peek.c === 'set' && G.peek.s % 4 === 0)) { drawBase(now, G.peek.c === 'base' ? G.peek.k : setOn(G.peek.k, 'base')); if (G.peek.c === 'set') drawPeek(); } else { draw(); hud(); }
}
