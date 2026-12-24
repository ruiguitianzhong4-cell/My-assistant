'use strict';
// DEAD RUSH 本体。数値は data.js、絵は art.js。
const $ = id => document.getElementById(id);
const { sqrt, min, max, abs, floor, round, random, atan2, cos, sin, PI, hypot } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + random() * (b - a), TAU = PI * 2;
const W = DATA.world.w, H = DATA.world.h, PAD = DATA.world.pad;

// ---------- 画面 ----------
const cv = $('cv'), ctx = cv.getContext('2d', { alpha: false }), dark = ART.mk(8, 8), dctx = dark.getContext('2d');
let VW = 480, VH = 224, rotated = false;
function layout() {
  let w = innerWidth, h = innerHeight, app = $('app').style;
  rotated = matchMedia('(pointer:coarse)').matches && h > w;          // スマホを縦に持っていても横画面で出す
  if (rotated) { [w, h] = [h, w]; app.transform = 'rotate(90deg)'; app.left = innerWidth + 'px'; app.top = 0; }
  else { app.transform = 'none'; const hh = w / h < 1.25 ? round(w / 1.5) : h; app.left = 0; app.top = (h - hh) / 2 + 'px'; h = hh; }
  app.width = w + 'px'; app.height = h + 'px';
  $('app').style.setProperty('--u', clamp(h / 390, .72, 1.6));
  const dpr = devicePixelRatio || 1, k = max(1, round(h * dpr / 224));  // 1ドット＝整数ピクセルにして、くっきり見せる
  VW = min(W, Math.ceil(w * dpr / k)); VH = min(H, Math.ceil(h * dpr / k));
  cv.width = VW; cv.height = VH; cv.style.width = VW * k / dpr + 'px'; cv.style.height = VH * k / dpr + 'px';
  dark.width = Math.ceil(VW / 2); dark.height = Math.ceil(VH / 2); dctx.scale(.5, .5); ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', layout);
const local = e => rotated ? [e.clientY, innerWidth - e.clientX] : [e.clientX - $('app').offsetLeft, e.clientY - $('app').offsetTop];

// ---------- 音（合成。ファイルなし） ----------
const SND = (() => {
  let ac, out, noise, mute = false; const last = {};
  const ok = (k, gap) => { if (!ac || mute || G.demo) return false; const t = ac.currentTime; if (t - (last[k] || -9) < gap) return false; last[k] = t; return true; };
  const env = (v, d, t = ac.currentTime) => { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(out); return g; };
  const nz = (v, d, f0, f1, type = 'lowpass') => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), t = ac.currentTime; s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f).connect(env(v, d)); s.start(t, random()); s.stop(t + d); };
  const tone = (type, v, d, f0, f1) => { const o = ac.createOscillator(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(env(v, d)); o.start(t); o.stop(t + d); };
  return {
    init() {
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = .7; out.connect(c).connect(ac.destination);
          noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
        }
        ac.resume();
      } catch (e) { ac = null; }
    },
    toggle() { mute = !mute; return mute; },
    shot() { if (ok('s', .05)) { nz(.35, .16, 3800, 300); tone('square', .12, .08, 220, 60); } },
    boom(s) { if (ok('b', .04)) { nz(.5 + s * .05, .7, 1400, 50); tone('sine', .8, .5, 120, 28); } },
    siren(hi) { if (ok('w', .2)) tone('sawtooth', .07, .34, hi ? 620 : 430, hi ? 820 : 600); },
    beep() { if (ok('p', .08)) tone('square', .1, .06, 1500, 1500); },
    put() { if (ok('u', .05)) tone('triangle', .3, .1, 300, 520); },
    no() { if (ok('n', .1)) tone('square', .07, .12, 150, 110); },
    hurt() { if (ok('h', .15)) { tone('sawtooth', .22, .2, 240, 70); nz(.2, .1, 900, 200); } },
    rush() { if (ok('r', 1)) { tone('sawtooth', .16, 1.1, 90, 55); nz(.18, 1.2, 500, 90); } },
  };
})();

// ---------- 状態 ----------
const clean = ART.ground(W, H), floorCv = ART.mk(W, H), fctx = floorCv.getContext('2d');
let G;
function reset(demo) {
  const P = DATA.player;
  fctx.globalAlpha = 1; fctx.drawImage(clean, 0, 0);
  G = {
    demo, over: false, paused: false, t: 0, freeze: 0, slow: 0, shake: 0, fade: 0, spawnAcc: 0, rushI: 0, cam: { x: 0, y: 0 },
    pl: { x: DATA.stage.start[0], y: DATA.stage.start[1], hp: P.hp, inv: 0, cd: .5, aim: 0, face: 1, walk: 0, flash: 0, scrap: P.scrap, muzzle: 0 },
    zs: [], gim: [], put: [], corpses: [], parts: [], rings: [], tracers: [], flashes: [], chains: [], cds: {},
    st: { kills: 0, by: { gun: 0, trap: 0 }, chain: 0, best: 0 }, hint: 0,
  };
  for (const [x, y] of DATA.stage.barrels) G.gim.push({ type: 'barrel', x, y, alive: true, fuse: -1, chain: null, wait: 0, z: 0 });
  G.cam.x = G.pl.x - VW / 2; G.cam.y = G.pl.y - VH / 2;
}

// ---------- 近くの敵を速く探すためのマス目 ----------
const CELL = 16, OFF = 48, GC = Math.ceil((W + OFF * 2) / CELL), GR = Math.ceil((H + OFF * 2) / CELL);
const head = new Int32Array(GC * GR), next = new Int32Array(1024);
const gx = x => clamp(floor((x + OFF) / CELL), 0, GC - 1), gy = y => clamp(floor((y + OFF) / CELL), 0, GR - 1);
function buildGrid() { head.fill(-1); G.zs.forEach((z, i) => { const c = gy(z.y) * GC + gx(z.x); next[i] = head[c]; head[c] = i; }); }
function near(x, y, r, fn) {
  for (let j = gy(y - r), j1 = gy(y + r); j <= j1; j++) for (let i = gx(x - r), i1 = gx(x + r); i <= i1; i++)
    for (let k = head[j * GC + i]; k >= 0; k = next[k]) { const z = G.zs[k]; if (z.dead) continue; const dx = z.x - x, dy = z.y - y, d2 = dx * dx + dy * dy; if (d2 <= r * r) fn(z, sqrt(d2), dx, dy); }
}

// ---------- 敵 ----------
function spawn(type, x, y) {
  if (G.zs.length >= DATA.maxZombies) return;
  const d = DATA.zombies[type];
  G.zs.push({ type, d, x, y, hp: d.hp, sp: rnd(...d.speed), kx: 0, ky: 0, atk: 0, flash: 0, lure: false, pal: random() * ART.zombie.length | 0, ph: random() * 4, face: 1, dead: false });
}
function edgePoint(side) {
  return side === 0 ? [rnd(0, W), -14] : side === 1 ? [W + 14, rnd(0, H)] : side === 2 ? [rnd(0, W), H + 20] : [-14, rnd(0, H)];
}
function spawnFar(type) { // 画面の外から出す
  for (let i = 0; i < 12; i++) { const [x, y] = edgePoint(random() * 4 | 0); if (abs(x - G.pl.x) > VW / 2 || abs(y - G.pl.y) > VH / 2) return spawn(type, x, y); }
}
function hurtZ(z, dmg, src, vx, vy, chain) {
  z.hp -= dmg; z.flash = .09;
  if (z.hp > 0) { z.kx += vx * .8; z.ky += vy * .8; return; }
  z.dead = true;
  G.st.kills++; G.st.by[src]++; G.pl.scrap = min(DATA.player.scrapMax, G.pl.scrap + z.d.scrap);
  if (chain) chain.kills++;
  if (G.corpses.length < 90) G.corpses.push({ x: z.x, y: z.y, z: 6, vx, vy, vz: src === 'trap' ? rnd(90, 190) : rnd(30, 60), rot: 0, spin: rnd(-14, 14), pal: z.pal, face: z.face });
  else stampBlood(z.x, z.y);
}
function stampBlood(x, y) { fctx.globalAlpha = .75; const s = rnd(.9, 2); fctx.drawImage(ART.blood, x - 4 * s, y - 3 * s, 8 * s, 6 * s); fctx.globalAlpha = 1; }

// ---------- 爆発と連鎖 ----------
function explode(x, y, key, chain) {
  const b = DATA.blasts[key];
  chain = chain || { n: 0, kills: 0, t: 0 }; if (!G.chains.includes(chain)) G.chains.push(chain);
  chain.n++; chain.t = 0;
  near(x, y, b.r, (z, d, dx, dy) => { const f = 1 - d / b.r, k = b.push * (.5 + f) / (d || 1); hurtZ(z, b.dmg * (.45 + .55 * f), 'trap', dx * k, dy * k, chain); });
  const reach = b.r * DATA.chain.reach; // 誘爆
  for (const o of G.gim) if (o.alive && o.fuse < 0 && o.z <= 0 && hypot(o.x - x, o.y - y) < reach) { o.fuse = DATA.chain.delay; o.chain = chain; }
  for (const o of G.put) if (o.type === 'mine' && !o.dead && hypot(o.x - x, o.y - y) < reach && (o.fuse < 0 || o.fuse > DATA.chain.delay)) { o.fuse = DATA.chain.delay; o.chain = chain; }
  if (!G.demo && hypot(G.pl.x - x, G.pl.y - y) < b.r * .7) hurtP(b.self);
  // 見た目
  const q = G.parts.length > 260 || slowFrame ? .5 : 1;
  for (let i = 0; i < b.puffs * q; i++) { const a = rnd(0, TAU), s = rnd(10, b.r * 2.6); G.parts.push({ k: 0, x: x + cos(a) * 4, y: y + sin(a) * 3 - 4, vx: cos(a) * s, vy: sin(a) * s * .8 - 12, r: rnd(b.r * .16, b.r * .3), t: 0, life: rnd(.35, .8) }); }
  for (let i = 0; i < 14 * q; i++) { const a = rnd(0, TAU), s = rnd(90, 230); G.parts.push({ k: 1, x, y: y - 4, vx: cos(a) * s, vy: sin(a) * s - 40, r: 1 + (random() * 2 | 0), t: 0, life: rnd(.3, .8) }); }
  G.rings.push({ x, y, r: 6, to: b.r * 1.25, t: 0, life: .28, c: '#ffe9b0' }); G.flashes.push({ x, y, r: b.r * 2.6, t: 0, life: .45 });
  fctx.globalAlpha = .35; for (let i = 5; i > 0; i--) fctx.drawImage(ART.puff[5][16], x - b.r * i / 8, y - b.r * i / 11, b.r * i / 4, b.r * i / 5.5); fctx.globalAlpha = 1;
  if (!G.demo) { G.shake = max(G.shake, b.shake + min(6, chain.n)); G.freeze = max(G.freeze, .045); if (chain.kills >= 25 && !chain.slow) { chain.slow = true; G.slow = .4; } }
  SND.boom(chain.n);
  if (chain.n > 1 || chain.kills > 4) showChain(chain);
  G.st.chain = max(G.st.chain, chain.n); G.st.best = max(G.st.best, chain.kills);
}

// ---------- 固定ギミック（種類を増やすときはここに足す） ----------
const GIMMICK_LOGIC = {
  barrel: {
    update(o, d, dt) {
      if (o.alive) { if (o.z > 0) o.z = max(0, o.z - 260 * dt); if (o.fuse >= 0 && (o.fuse -= dt) <= 0) { o.alive = false; o.wait = d.respawn; explode(o.x, o.y, d.blast, o.chain); } }
      else if ((o.wait -= dt) <= 0) Object.assign(o, { alive: true, fuse: -1, chain: null, z: 90 });
    },
    draw(o, x, y, tg) {
      if (!o.alive) return; if (o.z > 0) { shadow(x, y, 5); y -= o.z; } else shadow(x, y, 7);
      ctx.drawImage(ART.barrel, x - 8, y - 17); if (o.fuse >= 0) { ctx.globalAlpha = .7; ctx.drawImage(ART.puff[0][7], x - 8, y - 16); ctx.globalAlpha = 1; }
      if (tg) reticle(x, y - 8);
    },
  },
};
// ---------- 自分で置くもの（種類を増やすときはここに足す） ----------
const PLACE_LOGIC = {
  siren: {
    update(o, d, dt) {
      if ((o.life -= dt) <= 0) { o.dead = true; return; }
      if ((o.tick = (o.tick || 0) - dt) <= 0) { o.tick = .4; o.hi = !o.hi; SND.siren(o.hi); G.rings.push({ x: o.x, y: o.y, r: 8, to: d.radius * .6, t: 0, life: .9, c: '#ff5a4a', soft: true }); }
    },
    draw(o, x, y, d) { shadow(x, y, 6); if (o.life < 1.2 && floor(o.life * 12) % 2) return; ctx.drawImage(ART.siren[o.hi ? 1 : 0], x - 10, y - 25); ctx.fillStyle = '#0b0a14'; ctx.fillRect(x - 9, y + 3, 18, 3); ctx.fillStyle = '#ff5a4a'; ctx.fillRect(x - 8, y + 4, round(16 * o.life / d.life), 1); },
  },
  mine: {
    update(o, d, dt) {
      o.age = (o.age || 0) + dt;
      if (o.fuse < 0) { if (o.age > d.arm) near(o.x, o.y, d.touch, () => { if (o.fuse < 0) o.fuse = d.fuse; }); }
      else { SND.beep(); if ((o.fuse -= dt) <= 0) { o.dead = true; explode(o.x, o.y, d.blast, o.chain); } }
    },
    draw(o, x, y) { ctx.drawImage(ART.mine[o.fuse >= 0 ? floor(o.fuse * 20) % 2 : floor(o.age * 2) % 2], x - 7, y - 6); },
  },
};
const countPut = type => G.put.reduce((n, o) => n + (o.type === type && !o.dead), 0);
const canPut = type => { const d = DATA.places[type]; return !(G.cds[type] > 0) && G.pl.scrap >= d.cost && countPut(type) < d.max; };
function place(type) {
  if (G.demo || G.over || G.paused) return;
  if (!canPut(type)) return SND.no();
  const d = DATA.places[type]; G.pl.scrap -= d.cost; G.cds[type] = d.cd;
  G.put.push({ type, x: G.pl.x, y: G.pl.y + 2, life: d.life, fuse: -1, chain: null, age: 0 }); SND.put();
  if (type === 'siren' && G.hint === 0) { G.hint = 1; hint('離れて、集まったら「起爆」！'); }
}
function shotTarget() { // 起爆ボタンで撃つドラム缶＝射程内でいちばん近いもの（照準で見える）
  let b = null, bd = DATA.gimmicks.barrel.shootRange;
  for (const o of G.gim) if (o.type === 'barrel' && o.alive && o.fuse < 0 && o.z <= 0) { const d = hypot(o.x - G.pl.x, o.y - G.pl.y); if (d < bd) { bd = d; b = o; } }
  return b;
}
function detonate() {
  if (G.demo || G.over || G.paused) return;
  const o = shotTarget(); if (!o) return SND.no();
  const p = G.pl; p.aim = atan2(o.y - 6 - p.y + 8, o.x - p.x); p.muzzle = .08; p.cd = max(p.cd, .25);
  G.tracers.push({ x: p.x + cos(p.aim) * 12, y: p.y - 8 + sin(p.aim) * 12, x2: o.x, y2: o.y - 7, t: 0, life: .12 }); SND.shot(); o.fuse = .06;
  if (G.hint < 2) { G.hint = 2; hint('地雷でも誘爆する。つないで大連鎖！'); }
}

// ---------- 主人公 ----------
const inp = { x: 0, y: 0, keys: {} };
function hurtP(d) {
  const p = G.pl; if (p.inv > 0 || G.over || G.demo) return;
  p.hp = max(0, p.hp - d); p.inv = DATA.player.iframe; p.flash = .12; G.shake = max(G.shake, 3); SND.hurt(); $('hurt').classList.remove('on'); void $('hurt').offsetWidth; $('hurt').classList.add('on');
  if (p.hp <= 0) finish(false);
}
function updatePlayer(dt) {
  const p = G.pl, P = DATA.player, w = DATA.weapons[P.weapon], K = inp.keys;
  let x = inp.x + ((K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0)), y = inp.y + ((K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0)); const l = hypot(x, y); if (l > 1) { x /= l; y /= l; }
  p.x = clamp(p.x + x * P.speed * dt, PAD, W - PAD); p.y = clamp(p.y + y * P.speed * dt, PAD + 8, H - PAD + 4);
  for (const o of G.gim) if (o.alive && o.z <= 0) { const dx = p.x - o.x, dy = p.y - o.y, d = hypot(dx, dy), m = P.r + DATA.gimmicks[o.type].r; if (d < m && d > 0) { p.x = o.x + dx / d * m; p.y = o.y + dy / d * m; } }
  p.moving = l > .1; if (p.moving) p.walk += dt * 9; p.inv -= dt; p.flash -= dt; p.muzzle -= dt; p.cd -= dt;
  let t = null, bd = w.range; near(p.x, p.y, w.range, (z, d) => { if (d < bd) { bd = d; t = z; } });
  if (t && p.muzzle <= 0) p.aim = atan2(t.y - p.y, t.x - p.x); else if (!t && p.moving) p.aim = atan2(y, x);
  p.face = cos(p.aim) >= 0 ? 1 : -1;
  if (t && p.cd <= 0) { // 自動攻撃：近い順に扇の中の敵へ
    p.cd = w.cd; p.muzzle = .07; const a = p.aim, hit = [];
    near(p.x, p.y, w.range, (z, d, dx, dy) => { let e = abs(atan2(dy, dx) - a); if (e > PI) e = TAU - e; if (e < w.arc || d < 12) hit.push([d, z, dx, dy]); });
    hit.sort((m, n) => m[0] - n[0]).slice(0, w.maxHit).forEach(([d, z, dx, dy]) => hurtZ(z, w.dmg * (d < w.range * .5 ? 1.4 : 1), 'gun', dx / (d || 1) * w.knock, dy / (d || 1) * w.knock));
    for (let i = 0; i < 6; i++) { const b = a + rnd(-w.arc, w.arc) * .8, r = w.range * rnd(.7, 1); G.tracers.push({ x: p.x + cos(b) * 13, y: p.y - 8 + sin(b) * 13, x2: p.x + cos(b) * r, y2: p.y - 8 + sin(b) * r, t: 0, life: .07 }); }
    G.flashes.push({ x: p.x + cos(a) * 14, y: p.y - 6 + sin(a) * 14, r: 46, t: 0, life: .1 }); G.shake = max(G.shake, 1.2); SND.shot();
  }
}

// ---------- 1コマ進める ----------
const rateAt = t => { const r = DATA.rate; for (let i = 1; i < r.length; i++) if (t < r[i][0]) return r[i - 1][1] + (r[i][1] - r[i - 1][1]) * (t - r[i - 1][0]) / (r[i][0] - r[i - 1][0]); return r[r.length - 1][1]; };
function step(dt) {
  G.t += dt; const p = G.pl;
  if (G.demo) demoStep(); else {
    for (G.spawnAcc += rateAt(G.t) * dt; G.spawnAcc >= 1; G.spawnAcc--) spawnFar('normal');
    const r = DATA.rushes[G.rushI];
    if (r && G.t >= r.t) { // 大群：主人公から遠い側の1か所からまとまって来る
      G.rushI++; const side = [p.y, W - p.x, H - p.y, p.x].reduce((b, v, i, a) => v > a[b] ? i : b, 0), [cx, cy] = side % 2 ? [side === 1 ? W + 14 : -14, 264] : [416, side ? H + 20 : -14];
      for (let i = 0; i < r.n; i++) side % 2 ? spawn('normal', cx + (side === 1 ? 1 : -1) * rnd(0, 28), cy + rnd(-70, 70)) : spawn('normal', cx + rnd(-70, 70), cy + (side ? 1 : -1) * rnd(0, 28));
      banner('大群が来る ' + ['↑', '→', '↓', '←'][side]); SND.rush();
    }
  }
  buildGrid();
  if (!G.demo) updatePlayer(dt);
  // 誘導：いちばん近いサイレンに引かれる。なければ主人公を追う
  const lures = G.put.filter(o => !o.dead && DATA.places[o.type].radius);
  for (const z of G.zs) {
    let tx = p.x, ty = p.y, L = null, bd = 1e9;
    for (const o of lures) { const d = hypot(o.x - z.x, o.y - z.y); if (d < DATA.places[o.type].radius && d < bd) { bd = d; L = o; tx = o.x; ty = o.y; } }
    z.lure = !!L;
    const dx = tx - z.x, dy = ty - z.y, d = hypot(dx, dy) || 1, sp = z.sp * (L ? DATA.places[L.type].haste : 1), stop = L ? 8 : 7;
    if (d > stop) { z.x += dx / d * sp * dt; z.y += dy / d * sp * dt; }
    z.x += z.kx * dt; z.y += z.ky * dt; const f = max(0, 1 - 7 * dt); z.kx *= f; z.ky *= f;
    if (abs(dx) > 2) z.face = dx > 0 ? 1 : -1; z.ph += dt * sp * .22; z.flash -= dt; z.atk -= dt;
    // 押し合い
    const m = z.d.r * 2; near(z.x, z.y, m, (o, e, ox, oy) => { if (o === z) return; if (e < .01) { ox = random() - .5; oy = random() - .5; e = .5; } const k = (m - e) / e * .22; z.x -= ox * k; z.y -= oy * k; });
    for (const o of G.gim) if (o.alive && abs(o.x - z.x) < 11 && abs(o.y - z.y) < 11) { const ax = z.x - o.x, ay = z.y - o.y, e = hypot(ax, ay) || 1; if (e < 10) { z.x = o.x + ax / e * 10; z.y = o.y + ay / e * 10; if (abs(ax * dy - ay * dx) < 60) z.x += ay > 0 ? .4 : -.4; } }
    if (!G.demo && !z.lure && z.atk <= 0 && hypot(p.x - z.x, p.y - z.y) < 11) { z.atk = z.d.atkCd; hurtP(z.d.dmg); }
  }
  for (const o of G.gim) GIMMICK_LOGIC[o.type].update(o, DATA.gimmicks[o.type], dt);
  for (const o of G.put) if (!o.dead) PLACE_LOGIC[o.type].update(o, DATA.places[o.type], dt);
  for (const k in G.cds) G.cds[k] -= dt;
  G.zs = G.zs.filter(z => !z.dead); G.put = G.put.filter(o => !o.dead);
  for (const c of G.chains) c.t += dt; G.chains = G.chains.filter(c => c.t < 1);
  fx(dt);
  if (!G.demo && !G.over && G.t >= DATA.runTime) finish(true);
}
function fx(dt) {
  for (const c of G.corpses) { c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.vz -= 420 * dt; c.rot += c.spin * dt; if (c.z <= 0) { c.dead = true; stampBlood(c.x, c.y); fctx.save(); fctx.translate(c.x, c.y); fctx.rotate(c.face * PI / 2); fctx.globalAlpha = .8; fctx.drawImage(ART.dead[c.pal], -10, -12); fctx.restore(); } }
  G.corpses = G.corpses.filter(c => !c.dead);
  for (const o of G.parts) { o.t += dt; const f = 1 - (o.k ? 2 : 4.5) * dt; o.vx *= f; o.vy *= f; o.vy += (o.k ? 160 : -22) * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
  for (const k of ['parts', 'rings', 'tracers', 'flashes']) { if (k !== 'parts') for (const o of G[k]) o.t += dt; G[k] = G[k].filter(o => o.t < o.life); }
  G.shake = max(0, G.shake - 22 * dt);
  if ((G.fade += dt) > 2) { G.fade = 0; fctx.globalAlpha = .07; fctx.drawImage(clean, 0, 0); fctx.globalAlpha = 1; } // 血と死体は少しずつ消える
}
function demoStep() { // タイトルの背景
  if (!G.put.length) G.put.push({ type: 'siren', x: 416, y: 276, life: 1e9, fuse: -1 });
  if (G.zs.length < 120 && random() < .5) { const a = rnd(0, TAU); spawn('normal', 416 + cos(a) * 290, 276 + sin(a) * 200); }
  if ((G.dT = (G.dT || 0) + 1 / 60) > 5) { G.dT = 0; explode(416 + rnd(-70, 70), 276 + rnd(-36, 50), 'barrel'); explode(416 + rnd(-90, 90), 276 + rnd(-30, 50), 'barrel'); }
}

// ---------- 描く ----------
const shadow = (x, y, r) => { ctx.fillStyle = 'rgba(8,6,20,.45)'; ctx.fillRect(x - r, y - 1, r * 2, 3); ctx.fillRect(x - r + 2, y - 2, r * 2 - 4, 5); };
function reticle(x, y) { const s = 11 + round(sin(G.t * 9) * 1.4); ctx.fillStyle = '#ffe66b'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.fillRect(x + a * s - (a > 0 ? 4 : 0), y + b * s, 5, 1); ctx.fillRect(x + a * s, y + b * s - (b > 0 ? 4 : 0), 1, 5); } }
function draw() {
  const p = G.pl, fx0 = G.demo ? 416 : p.x, fy0 = G.demo ? 296 : p.y - 6;
  G.cam.x += (clamp(fx0 - VW / 2, 0, W - VW) - G.cam.x) * .14; G.cam.y += (clamp(fy0 - VH / 2, 0, H - VH) - G.cam.y) * .14;
  const s = calm ? 0 : G.shake, cx = clamp(round(G.cam.x + rnd(-s, s) * .6), 0, W - VW), cy = clamp(round(G.cam.y + rnd(-s, s) * .6), 0, H - VH);
  const vis = (x, y, m = 24) => x > -m && y > -m && x < VW + m && y < VH + m + 20;
  ctx.drawImage(floorCv, cx, cy, VW, VH, 0, 0, VW, VH);
  for (const o of G.rings) { const k = o.t / o.life, r = o.r + (o.to - o.r) * (1 - (1 - k) ** 2); ctx.globalAlpha = (1 - k) * (o.soft ? .5 : .9); ctx.strokeStyle = o.c; ctx.lineWidth = o.soft ? 1.5 : 1 + 4 * (1 - k); ctx.beginPath(); ctx.ellipse(o.x - cx, o.y - cy, r, r * .85, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
  const list = [], tg = G.demo || G.over ? null : shotTarget();
  for (const o of G.put) if (o.type === 'mine') PLACE_LOGIC.mine.draw(o, round(o.x - cx), round(o.y - cy)); else list.push([o.y, 1, o]);
  for (const o of G.gim) list.push([o.y, 2, o]);
  for (const z of G.zs) if (vis(z.x - cx, z.y - cy)) list.push([z.y, 0, z]);
  if (!G.demo) list.push([p.y, 3, p]);
  for (const [x, y] of DATA.stage.lamps) list.push([y, 4, { x, y }]);
  list.sort((a, b) => a[0] - b[0]);
  for (const [, k, o] of list) {
    const x = round(o.x - cx), y = round(o.y - cy);
    if (k === 0) { shadow(x, y, 5); const a = ART.zombie[o.pal][floor(o.ph) & 3]; ctx.drawImage(o.flash > 0 ? (o.face > 0 ? a.wr : a.wl) : o.face > 0 ? a.r : a.l, x - 10, y - 21); if (o.lure && !G.demo) { ctx.fillStyle = '#ff4a3d'; ctx.fillRect(x, y - 27, 2, 3); ctx.fillRect(x, y - 23, 2, 1); } }
    else if (k === 1) PLACE_LOGIC[o.type].draw(o, x, y, DATA.places[o.type]);
    else if (k === 2) GIMMICK_LOGIC[o.type].draw(o, x, y, o === tg);
    else if (k === 3) drawPlayer(o, x, y);
    else ctx.drawImage(ART.lamp, x - 5, y - 49);
  }
  for (const c of G.corpses) { const x = c.x - cx, y = c.y - cy; if (!vis(x, y)) continue; shadow(round(x), round(y), 4); ctx.save(); ctx.translate(round(x), round(y - c.z - 8)); ctx.rotate(c.rot); ctx.drawImage(ART.zombie[c.pal][1][c.face > 0 ? 'r' : 'l'], -10, -12); ctx.restore(); }
  // 夜の暗さ。光のまわりだけくり抜く
  dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, VW, VH); dctx.fillStyle = 'rgba(10,8,38,.62)'; dctx.fillRect(0, 0, VW, VH); dctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => { x -= cx; y -= cy; if (x < -r || y < -r || x > VW + r || y > VH + r) return; dctx.globalAlpha = a; dctx.drawImage(ART.light.hole, x - r, y - r, r * 2, r * 2); };
  if (!G.demo) hole(p.x, p.y - 6, 118, .9);
  for (const [x, y] of DATA.stage.lamps) hole(x + 8, y - 8, 84, .85);
  for (const o of G.put) hole(o.x, o.y, o.type === 'siren' ? 110 : 16, .8);
  for (const o of G.flashes) hole(o.x, o.y, o.r, 1 - o.t / o.life);
  ctx.drawImage(dark, 0, 0, dark.width * 2, dark.height * 2);
  if (!G.demo) { const x = round(p.x - cx), y = round(p.y - cy) - 29 + (floor(G.t * 3) & 1); for (const [c, o] of [['#0b0a14', 1], ['#ffb03a', 0]]) for (let i = 0; i < 4; i++) { ctx.fillStyle = c; ctx.fillRect(x - 3 + i - o, y + i - o, 7 - i * 2 + o * 2, 1 + o * 2); } } // 自分の目印
  // 爆炎・火花・弾
  for (const o of G.parts) { const k = o.t / o.life, x = o.x - cx, y = o.y - cy; if (!vis(x, y)) continue;
    if (o.k) { ctx.fillStyle = k < .4 ? '#fff3b0' : k < .7 ? '#ff9426' : '#a8321c'; ctx.fillRect(round(x), round(y), o.r, o.r); }
    else { const r = clamp(round(o.r * (k < .25 ? .5 + k * 2 : 1.15 - k * .75)), 1, 16); ctx.drawImage(ART.puff[min(5, floor(k * 6.2))][r], round(x) - r - 1, round(y) - r - 1); } }
  ctx.strokeStyle = '#fff0a8'; ctx.lineWidth = 1; for (const o of G.tracers) { const k = o.t / o.life * .6; ctx.beginPath(); ctx.moveTo(o.x + (o.x2 - o.x) * k - cx, o.y + (o.y2 - o.y) * k - cy); ctx.lineTo(o.x2 - cx, o.y2 - cy); ctx.stroke(); }
  ctx.globalCompositeOperation = 'lighter';
  const lit = (im, x, y, r, a) => { x -= cx; y -= cy; if (x < -r || y < -r || x > VW + r || y > VH + r) return; ctx.globalAlpha = a; ctx.drawImage(im, x - r, y - r, r * 2, r * 2); };
  for (const [x, y] of DATA.stage.lamps) lit(ART.light.lamp, x + 9, y - 42, 34, .42);
  for (const o of G.put) if (o.type === 'siren') lit(ART.light.red, o.x, o.y - 16, 60, o.hi ? .55 : .25);
  for (const o of G.flashes) lit(ART.light.warm, o.x, o.y, o.r * .8, .75 * (1 - o.t / o.life));
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawPlayer(p, x, y) {
  shadow(x, y, 6); const a = ART.player[p.moving ? floor(p.walk) & 3 : 0], back = sin(p.aim) < -.3;
  const gun = () => { ctx.save(); ctx.translate(x, y - 8); ctx.rotate(p.aim); if (p.face < 0) ctx.scale(1, -1); ctx.drawImage(ART.gun, p.muzzle > 0 ? -3 : -1, -3); if (p.muzzle > 0) ctx.drawImage(ART.puff[1][4], 13, -6); ctx.restore(); };
  if (back) gun(); ctx.drawImage(p.flash > 0 ? (p.face > 0 ? a.wr : a.wl) : p.face > 0 ? a.r : a.l, x - 10, y - 21); if (!back) gun();
}

// ---------- 画面の文字とボタン ----------
let banT, hintT, chT;
function pop(el, text, cls, ms) { el.textContent = text; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); return setTimeout(() => el.classList.remove(cls), ms); }
const banner = s => { clearTimeout(banT); banT = pop($('banner'), s, 'on', 2200); };
const hint = s => { clearTimeout(hintT); hintT = pop($('hint'), s, 'on', 4500); };
function showChain(c) { if (G.demo) return; clearTimeout(chT); $('chN').textContent = c.n > 1 ? c.n + '連鎖' : ''; $('chK').textContent = c.kills + '体撃破'; $('chain').style.setProperty('--s', min(1.7, 1 + c.kills / 60)); const e = $('chain'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); chT = setTimeout(() => e.classList.remove('on'), 1700); }
const icon = (el, im) => { const c = el.querySelector('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); };
const btns = {};
function buildButtons() {
  for (const k of DATA.loadout) { const d = DATA.places[k], b = document.createElement('button'); b.className = 'act'; b.dataset.k = k; b.innerHTML = '<i></i><canvas></canvas><b></b><small></small>'; b.querySelector('b').textContent = d.name; $('acts').append(b); btns[k] = b; const a = ART[k]; icon(b, Array.isArray(a) ? a[1] : a); press(b, () => place(k)); }
  icon($('det'), ART.boom); press($('det'), detonate);
}
const press = (b, fn) => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
const txt = (el, s) => { if (el._s !== s) { el._s = s; el.textContent = s; } };
function hud() {
  if (G.demo) return; const p = G.pl, left = max(0, Math.ceil(DATA.runTime - G.t));
  $('hp').style.transform = `scaleX(${p.hp / DATA.player.hp})`; $('hpw').classList.toggle('low', p.hp <= 30);
  txt($('time'), floor(left / 60) + ':' + String(left % 60).padStart(2, '0')); txt($('kills'), G.st.kills + '体'); txt($('scrap'), '資材 ' + p.scrap);
  for (const k in btns) { const d = DATA.places[k], b = btns[k], c = max(0, G.cds[k] || 0); b.firstChild.style.transform = `scaleY(${min(1, c / d.cd)})`; b.classList.toggle('off', !canPut(k)); txt(b.lastChild, c > 1 ? Math.ceil(c) + '秒' : d.cost ? (countPut(k) >= d.max ? '上限' : '資材' + d.cost) : 'OK'); }
  $('det').classList.toggle('off', !shotTarget());
}

// ---------- 進行 ----------
const show = s => { $('app').dataset.s = s; };
function start() { SND.init(); stickEnd(); reset(false); show('play'); G.hint = 0; $('banner').classList.remove('on'); $('chain').classList.remove('on'); hint('ドラム缶のそばで「サイレン」を置こう'); }
function pause(v) { if (G.demo || G.over) return; G.paused = v; stickEnd(); inp.keys = {}; show(v ? 'pause' : 'play'); }
function finish(win) {
  if (G.over) return; G.over = true; stickEnd(); const s = G.st, run = G;
  setTimeout(() => {
    if (G !== run) return; const tot = max(1, s.kills), tr = round(s.by.trap / tot * 100), t = floor(min(G.t, DATA.runTime));
    $('rT').textContent = win ? '生き残った！' : '力尽きた…'; $('rS').textContent = win ? '3分間を耐えきった' : `${floor(t / 60)}分${t % 60}秒 生存`;
    $('rK').textContent = s.kills; $('rB').textContent = s.best; $('rC').textContent = s.chain;
    $('rBar').style.width = tr + '%'; $('rP').textContent = `罠で ${s.by.trap}体（${s.kills ? tr : 0}%）`; $('rG').textContent = `銃で ${s.by.gun}体`; show('result');
  }, 1100);
}
$('go').onclick = $('again').onclick = $('retry').onclick = start; $('pz').onclick = () => pause(true); $('res').onclick = () => { SND.init(); pause(false); };
$('home').onclick = $('quit').onclick = () => { reset(true); show('title'); };
$('mute').onclick = e => { e.currentTarget.textContent = SND.toggle() ? '音：なし' : '音：あり'; };
document.addEventListener('visibilitychange', () => { if (document.hidden && !G.paused) pause(true); });

// ---------- 操作 ----------
let sid = null, sx = 0, sy = 0; const base = $('stick'), knob = $('knob');
function stickEnd() { sid = null; inp.x = inp.y = 0; base.classList.remove('on'); knob.style.transform = ''; }
$('pad').addEventListener('pointerdown', e => { e.preventDefault(); if (sid !== null) return; sid = e.pointerId;[sx, sy] = local(e); try { $('pad').setPointerCapture(sid); } catch (_) { } base.style.left = sx + 'px'; base.style.top = sy + 'px'; base.classList.add('on'); });
$('pad').addEventListener('pointermove', e => { if (e.pointerId !== sid) return; const [x, y] = local(e), R = 46; let dx = x - sx, dy = y - sy; const l = hypot(dx, dy), k = l > R ? R / l : 1; dx *= k; dy *= k; knob.style.transform = `translate(${dx}px,${dy}px)`; const m = min(1, l / 30); if (l < 6) inp.x = inp.y = 0; else { inp.x = dx / hypot(dx, dy) * m; inp.y = dy / hypot(dx, dy) * m; } });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('pad').addEventListener(n, e => { if (e.pointerId === sid) stickEnd(); });
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (e.repeat) return; inp.keys[k] = true; if (k === 'escape') return pause(!G.paused); if ($('app').dataset.s !== 'play') return; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if (k === ' ') detonate(); for (const t of DATA.loadout) if (DATA.places[t].key === k) place(t); });
addEventListener('keyup', e => { inp.keys[e.key.toLowerCase()] = false; }); addEventListener('blur', () => { inp.keys = {}; });
for (const n of ['contextmenu', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });

// ---------- 動かす ----------
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, DT = 1 / 60;
let prev = 0, acc = 0, slowFrame = false, avg = 16;
function frame(now) {
  requestAnimationFrame(frame); const raw = min(100, now - prev); prev = now; avg += (raw - avg) * .05; slowFrame = avg > 24; // 重い端末では爆発の粒を減らす
  if (!G.paused) {
    let dt = raw / 1000; if (G.freeze > 0) { G.freeze -= dt; dt = 0; } if (G.slow > 0) { G.slow -= dt; dt *= .35; }
    acc = min(acc + dt, .1); while (acc >= DT) { acc -= DT; if (!G.over) step(DT); else fx(DT); }
  }
  draw(); hud();
}
{ const l = ART.logo(), c = $('logo'); c.width = l.width; c.height = l.height; c.getContext('2d').drawImage(l, 0, 0); }
layout(); buildButtons(); reset(true); show('title'); requestAnimationFrame(frame);
