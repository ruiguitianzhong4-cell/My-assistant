'use strict';
// 後から足したステージの仕掛け。感染の巣＝大口、豪華客船＝大波と大ダコ、溶鉱炉＝大なべとコンベアと炉の息。数値は data.js の gimmicks と events。
// 動きの形は things.js の GIMMICK_LOGIC、予告は event.js の notice と同じものを使う。
const ovalPx = (p, c, x, y, rx, ry) => { for (let j = -ry; j <= ry; j++) { const w = round(rx * sqrt(max(0, 1 - j * j / (ry * ry + .5)))); if (w) p(c, x - w, y + j, w * 2, 1); } };
const EX = (() => { // 絵
  const S = ART.sprite;
  const maw = [0, .3, .65, 1].map((k, f) => S(116, 84, p => { // 大口。0:とじている → 3:全開
    ovalPx(p, '#3a1230', 58, 50, 54, 30); ovalPx(p, '#7c3258', 58, 47, 52, 28); ovalPx(p, '#a14a72', 56, 43, 46, 22); ovalPx(p, '#c86a92', 48, 34, 26, 8);
    for (const [x, y, r] of [[14, 50, 5], [102, 50, 5], [26, 66, 4], [90, 66, 4], [58, 73, 4]]) { ovalPx(p, '#3a1230', x, y, r + 1, r + 1); ovalPx(p, '#ffb03a', x, y, r, r); ovalPx(p, '#fff0a8', x - 1, y - 1, r >> 1, r >> 1); }
    if (!f) { ovalPx(p, '#3a0a1e', 58, 46, 40, 4); for (let i = 0; i < 10; i++) p('#f4ead0', 22 + i * 7, 43 + (i % 2 ? 2 : 0), 4, 5); }
    else { const rx = 38 + f, ry = round(7 + 14 * k); ovalPx(p, '#5a1030', 58, 47, rx + 3, ry + 3); ovalPx(p, '#2a0616', 58, 47, rx, ry); ovalPx(p, '#8a1a34', 58, 49, rx - 9, max(3, ry - 6)); ovalPx(p, '#14020a', 58, 51, rx - 16, max(2, ry - 10)); if (f > 1) { ovalPx(p, '#e2506a', 58, 47 + ry - 4, 14, 4); ovalPx(p, '#ff8a9a', 55, 46 + ry - 4, 6, 1); }
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, X = 58 + cos(a) * rx, Y = 47 + sin(a) * ry, h = 5 + f * 2; for (let j = 0; j < h; j++) { const w = max(1, 5 - j * 5 / h | 0); p(j < 2 ? '#d8c8a0' : '#fff8e4', round(X - cos(a) * j) - (w >> 1), round(Y - sin(a) * j * .8) - (w >> 1), w, w); } } }
    for (const x of [30, 78]) { ovalPx(p, '#3a1230', x + 4, 20, 9, 9); ovalPx(p, f ? '#ffe66b' : '#c9a03a', x + 4, 20, 7, f ? 7 : 3); if (f) p('#1c0410', x + 3, 15, 3, 11); p('#7c3258', x - 4, 10, 17, f ? 4 : 8); } // まぶたと目
  }));
  const ladle = [0, 1, 2].map(t => S(60, 58, p => { // 大なべ。0:満タン 1:かたむく 2:空
    p('#8b93a5', 28, 0, 3, 12); p('#c4ccda', 28, 0, 1, 12); p('#ffc93c', 22, 10, 15, 5); p('#c98a1c', 22, 13, 15, 2); for (const x of [8, 48]) { p('#5a6274', x, 16, 4, 20); p('#8b93a5', x, 16, 1, 20); } p('#5a6274', 8, 14, 44, 4); p('#8b93a5', 8, 14, 44, 1);
    const o = t === 1 ? 4 : 0; for (let j = 0; j < 28; j++) { const w = 20 - (j * j / 78 | 0); p(j % 9 === 5 ? '#2c3240' : '#4a5264', 30 - w + (o * j / 28 | 0), 24 + j, w * 2, 1); p('#6d7588', 30 - w + (o * j / 28 | 0), 24 + j, 4, 1); p('#333a4a', 30 + w - 5 + (o * j / 28 | 0), 24 + j, 5, 1); } p('#7c8798', 8, 23, 44, 3); if (t < 2) { p('#ff7a2a', 11, 20, 38, 4); p('#ffd24a', 14, 20, 30, 2); p('#fff8c8', 20, 20, 12, 1); p('#ff7a2a', 16, 26, 4, 9); p('#ffd24a', 17, 26, 1, 6); }
  }));
  const wheel = S(18, 10, p => { p('#3c4252', 1, 2, 16, 6); p('#ffc93c', 2, 3, 14, 2); p('#8b93a5', 3, 6, 4, 3); p('#8b93a5', 11, 6, 4, 3); });
  return { maw, ladle, wheel };
})();
Object.assign(MISSION_TEST, { maw: { ok: n => G.st.maw >= n }, tilt: { ok: n => G.st.tilt >= n }, kraken: { ok: n => G.st.kraken >= n }, molten: { ok: n => G.st.molten >= n } });

Object.assign(GIMMICK_LOGIC, {
  // ---------- 感染の巣：大口。予告のあと開いて吸いこみ、かみくだき、食べた数だけ大きなげっぷで爆発する ----------
  maw: {
    init(o) { Object.assign(o, { st: 'sleep', tm: 0, k: 0, eat: 0 }); }, // いつ開くかは mawStep が決める
    update(o, d, dt) {
      o.k += ((o.st === 'open' ? 1 : 0) - o.k) * min(1, dt * 9); if (o.st === 'sleep') return; o.tm -= dt; const p = G.pl;
      if (o.st === 'wait') { if (o.tm < d.warn) { G.shake = max(G.shake, .8); if ((o.tick = (o.tick || 0) - dt) <= 0) { o.tick = .45; SND.growl(); dust(o.x + rnd(-50, 50), o.y + rnd(-24, 24)); } } if (o.tm <= 0) { o.st = 'open'; o.tm = d.open; o.eat = 0; o.chain = { n: 0, kills: 0, t: 0, label: '大口で' }; G.chains.push(o.chain); SND.roar(); } return; }
      if (o.st === 'open') {
        const c = o.chain, k0 = c.kills; c.t = 0; G.shake = max(G.shake, 1.5); if (!G.chains.includes(c)) G.chains.push(c);
        near(o.x, o.y, d.r, (z, e, dx, dy) => { const v = (z.boss ? d.pull * .5 : d.pull / Math.pow(z.d.mass, .25)) * (1.25 - e / d.r * .5) / (e || 1); z.x -= dx * v * dt; z.y -= dy * v * dt; z.slow = min(z.slow, .3); if (e > d.bite + (z.boss ? z.d.r : 0) || z.hitT > G.t) return; z.hitT = G.t + (z.boss ? 1.3 : .3); if (z.boss) { hurtZ(z, d.dmg * G.s.trap * (z.d.maw || 1), 'trap', 0, 0); G.shake = 9; SND.boom(2); if (!z.dead) bossRest(z, d.stun, true); } else hurtZ(z, d.dmg * G.s.trap, 'trap', -dx * 3, -dy * 3, c); });
        o.eat = c.kills; G.st.maw += c.kills - k0; G.st.best = max(G.st.best, c.kills); if (c.kills > k0) { SND.snap(); showChain(c); }
        const dx = p.x - o.x, dy = p.y - o.y, e = hypot(dx, dy) || 1; if (!G.demo && e < d.r) { p.x -= dx / e * d.me * dt; p.y -= dy / e * d.me * dt; if (e < d.bite) { hurtP(d.self); p.x = o.x + dx / e * (d.bite + 14); p.y = o.y + dy / e * (d.bite + 14); } }
        if (random() < 40 * dt && G.parts.length < 380) { const a = rnd(0, TAU), r = rnd(.6, 1) * d.r; G.parts.push({ k: 2, cols: ['#ffd0dc', '#e08aa8', '#7c3258'], x: o.x + cos(a) * r, y: o.y + sin(a) * r * .85, vx: -cos(a) * r * 2.2, vy: -sin(a) * r * 2, g: 0, r: 2, t: 0, life: .42 }); }
        if (o.tm <= 0) { o.st = 'chew'; o.tm = d.chew; G.shake = 8; SND.boom(1); } return;
      }
      if (o.st === 'chew' && o.tm <= 0) { o.st = 'sleep'; if (o.eat < 3) return; const n = min(30, o.eat); explode(o.x, o.y - 4, 'belch', o.chain, { dmg: .7 + n * .02, r: .75 + n * .02 }); if (o.eat >= 12 && !G.demo) banner('げっぷ！'); }
    },
    draw(o, x, y, d) {
      if (o.st === 'wait') { const hot = o.tm < d.warn; ctx.globalAlpha = floor(G.t * (hot ? 9 : 3)) % 2 ? .3 : .14; ctx.fillStyle = hot ? '#ff3c32' : '#ffbe3c'; ctx.beginPath(); ctx.ellipse(x, y, d.r, d.r * .85, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      if (o.st === 'open') { ctx.strokeStyle = 'rgba(255,138,170,.6)'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { const r = d.r * (1 - (G.t * 1.4 + i / 3) % 1); ctx.beginPath(); ctx.ellipse(x, y, r, r * .85, 0, 0, TAU); ctx.stroke(); } }
      const f = o.st === 'chew' ? floor(o.tm * 12) % 2 : clamp(round(o.k * 3), 0, 3), sh = o.st === 'wait' && o.tm < d.warn ? floor(G.t * 24) & 1 : 0; ctx.drawImage(EX.maw[f], x - 58 + sh, y - 50 - (o.st === 'chew' ? floor(o.tm * 12) % 2 * 2 : 0));
    },
    light(o, lit, hole) { const on = o.st !== 'sleep'; if (hole) hole(o.x, o.y, on ? 110 : 60, on ? .9 : .6); else if (on) lit(ART.light.red, o.x, o.y, 80, .4); },
  },

  // ---------- 溶鉱炉：大なべ。天井のレールを行ったり来たりする。起爆で、真下に溶けた鉄を流す ----------
  ladle: {
    init(o) { Object.assign(o, { x0: o.x, alive: true, fuse: -1, chain: null, wait: 0, z: 0, pour: -1, dir: o.dir || 1 }); }, at: o => o.y + 60,
    update(o, d, dt) {
      if (o.pour >= 0) { const was = o.pour; o.pour += dt; if (was < d.warn && o.pour >= d.warn) { const c = o.chain || { n: 0, kills: 0, t: 0, label: '溶けた鉄で' }, k0 = G.st.kills; explode(o.x, o.y, 'molten', c); addCloud('molten', o.x, o.y); G.st.molten += G.st.kills - k0; SND.gas(); } if (o.pour > d.warn + .7) { o.pour = -1; o.wait = d.respawn / G.s.refill; o.chain = null; } return; }
      if (o.alive && o.fuse >= 0) { if ((o.fuse -= dt) <= 0) { o.alive = false; o.pour = 0; SND.rush(); } return; }
      if (!o.alive && (o.wait -= dt) <= 0) Object.assign(o, { alive: true, fuse: -1, chain: null });
      o.x += o.dir * d.speed * dt; if (abs(o.x - o.x0) > d.span) { o.dir = o.x > o.x0 ? -1 : 1; o.x = o.x0 + clamp(o.x - o.x0, -d.span, d.span); }
    },
    draw(o, x, y, d) { // 落ちる場所の印
      const hot = o.fuse >= 0 || o.pour >= 0 && o.pour < d.warn, r = DATA.clouds.molten.r; if (!o.alive && !hot) return; ctx.globalAlpha = hot ? (floor(G.t * 14) % 2 ? .4 : .2) : .16; ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.ellipse(x, y, r, r * .85, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = .55; ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 1; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.ellipse(x, y, r, r * .85, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    },
    drawTall(o, cx, y, d, tg, cy) {
      const x = round(o.x - cx), Y = round(o.y - cy), top = Y - 104; ctx.fillStyle = '#14121e'; ctx.fillRect(round(o.x0 - d.span - 30 - cx), top - 2, d.span * 2 + 60, 7); ctx.fillStyle = '#7c8798'; ctx.fillRect(round(o.x0 - d.span - 30 - cx), top - 1, d.span * 2 + 60, 2); ctx.fillStyle = '#4a5264'; ctx.fillRect(round(o.x0 - d.span - 30 - cx), top + 1, d.span * 2 + 60, 3);
      const on = o.pour >= 0; if (on) { const a = min(1, o.pour / d.warn), h = round(52 * a), e = o.pour > d.warn ? max(0, 1 - (o.pour - d.warn) / .7) : 1; for (const [c, w] of [['#ff5a1a', 11], ['#ffb03a', 7], ['#fff6c0', 3]]) { ctx.fillStyle = c; ctx.fillRect(x - (round(w * e) >> 1), top + 50, max(1, round(w * e)), h); } }
      ctx.globalAlpha = o.alive || on ? 1 : .75; ctx.drawImage(EX.ladle[on ? 1 : o.alive ? 0 : 2], x - 30, top + 2); ctx.drawImage(EX.wheel, x - 9, top - 6); ctx.globalAlpha = 1; if (tg) reticle(x, top + 38);
    },
    light(o, lit, hole) { const on = o.alive || o.pour >= 0; if (hole) { hole(o.x, o.y - 66, on ? 64 : 34, .8); if (on) hole(o.x, o.y, 60, .5); } else if (on) lit(ART.light.warm, o.x, o.y - 70, 46, .55); },
  },
  belt: { // コンベア：上に乗ったものを運ぶ
    init(o) { o.dir = o.dir || 1; o.a = 0; },
    update(o, d, dt) { const v = d.v * o.dir * dt; o.a += v; for (const z of G.zs) if (!z.dead && !z.boss && abs(z.y - o.y) < d.half) z.x += v; const p = G.pl; if (!G.demo && abs(p.y - o.y) < d.half) p.x = clamp(p.x + v * .7, PAD, W - PAD); },
    draw(o, x, y, d) { ctx.fillStyle = 'rgba(255,200,90,.34)'; const s = ((o.a % 48) + 48) % 48, off = ((x % 48) + 48) % 48; for (let X = -48 + s + off; X < VW + 48; X += 48) for (let i = 0; i < 6; i++) { const q = round(X + (o.dir > 0 ? i : -i)); ctx.fillRect(q, y - 6 + i, 3, 1); ctx.fillRect(q, y + 5 - i, 3, 1); } ctx.fillStyle = 'rgba(10,10,20,.3)'; for (let X = -24 + (s % 24) + (off % 24); X < VW + 24; X += 24) ctx.fillRect(round(X), y - d.half + 3, 1, d.half * 2 - 6); },
  },
});

// ---------- 大口の順番。どれが開くかは、数秒前に電光板で知らせる ----------
function mawStep(E, dt) {
  const R = E.mawR, D = EVD.maw, L = E.maws; if (L.some(o => o.st !== 'sleep') || (R.wait -= dt) > 0) return;
  const list = L.filter(o => o !== R.last), a = list[random() * list.length | 0], two = G.t > D.from && random() < D.two ? list.find(o => o !== a) : null, go = two ? [a, two] : [a]; R.last = a; R.wait = rnd(...D.gap);
  for (const o of go) { o.st = 'wait'; o.tm = D.notice; } notice(`大口がひらく　${go.map(o => mapSide(o.x, o.y)).join('と')}`, D.notice, go.map(o => [o.x, o.y]), two ? '#ff6a4d' : '#ff9ab8'); SND.chime(); SND.growl();
}
// ---------- 大波：船がかたむき、みんなが低い方へすべる。手すりの外へ落ちると、海へどぼん ----------
function tiltStep(E, dt) {
  const T = E.tilt, d = EVD.tilt; T.t -= dt;
  for (const z of G.zs) if (!z.deck && z.x > d.sea + 8 && z.x < W - d.sea - 8) z.deck = true; // 甲板に上がった敵だけがすべる。海からのぼる途中の敵は落ちない
  if (T.st === 'calm') { T.a += (0 - T.a) * min(1, dt * 4); if (T.t > 0 || E.kr.st !== 'calm') return; T.dir = T.dir && T.same >= 2 ? -T.dir : random() < .5 ? 1 : -1; T.same = T.dir === T.was ? T.same + 1 : 1; T.was = T.dir; T.st = 'wait'; T.t = d.notice; const n = T.dir > 0; notice(`大波　${n ? '右へかたむく →' : '← 左へかたむく'}`, T.t, [[n ? W - 24 : 24, H / 2]], '#8ae8ff'); SND.chime(); return; }
  if (T.st === 'wait') { if (T.t < 1) T.a += (-T.dir * .35 - T.a) * min(1, dt * 3); if (T.t > 0) return; T.st = 'on'; T.t = d.time; T.c = { n: 0, kills: 0, t: 0, label: 'どぼんで' }; SND.rush(); SND.gas(); return; }
  T.a += (T.dir - T.a) * min(1, dt * 3); const c = T.c, k0 = c.kills; if (!G.chains.includes(c)) G.chains.push(c); c.t = 0; G.shake = max(G.shake, 1);
  for (const z of G.zs) { if (z.dead || !z.boss && !z.deck) continue; const v = z.boss ? .55 : 1 / Math.pow(z.d.mass, .22); z.x += T.dir * d.push * v * max(0, T.a * T.dir) * dt; const out = T.dir > 0 ? z.x > W - d.sea + 6 : z.x < d.sea - 6; if (!out) continue; splash(z.x, z.y); if (!z.boss) { killZ(z, 'trap', T.dir * 30, 0, c); continue; } if (z.hitT > G.t) continue; z.hitT = G.t + 6; hurtZ(z, d.dmg * G.s.trap * (z.d.tilt || 1), 'trap', 0, 0); if (!z.dead) { z.x -= T.dir * 46; bossRest(z, 2, true); } G.shake = 9; SND.boom(2); }
  if (c.kills > k0) { G.st.tilt += c.kills - k0; G.st.best = max(G.st.best, c.kills); showChain(c); }
  const p = G.pl; p.x += T.dir * d.me * dt; if (T.t <= 0) { T.st = 'calm'; T.t = rnd(...d.gap); }
}
function splash(x, y) { if (G.parts.length < 400) for (let i = 0; i < 7; i++) G.parts.push({ k: 2, cols: ['#ffffff', '#a8e4ff', '#4a9ad8'], x: x + rnd(-6, 6), y, vx: rnd(-50, 50), vy: rnd(-130, -50), g: 260, r: 2 + (i & 1), t: 0, life: rnd(.4, .7) }); if (random() < .4) SND.gas(); }
const seaSide = () => G.ev && G.ev.tilt ? EVD.tilt.sea : 0; // 船の外（海）の幅。主人公は手すりの内側だけ歩ける

// ---------- 大ダコ：予告した帯に、大きな足が並んで落ちる。大波とは順番に来る ----------
function krakenStep(E, dt) {
  const K = E.kr, d = EVD.kraken, S = EVD.tilt.sea; K.t -= dt;
  if (K.st === 'calm') {
    if (K.t > 0 || E.tilt.st !== 'calm' || E.tilt.t < 1 && G.t > EVD.tilt.first || G.bossEnd > 0) return; const Y = d.ys.filter(y => y !== K.last), y = K.last = Y[random() * Y.length | 0], dir = random() < .5 ? 1 : -1, both = G.t > d.from && random() < d.two;
    K.st = 'wait'; K.t = d.notice; K.k = 0; K.y = y; K.dirs = both ? [dir, -dir] : [dir]; K.legs = K.dirs.flatMap(q => [-1, 1].map(s => ({ x: q > 0 ? S - 22 : W - S + 22, y: y + s * d.apart, dir: q, ph: s + q })));
    const mid = q => q > 0 ? S + d.n * d.step / 2 : W - S - d.n * d.step / 2; notice(`大ダコが来る　${both ? '左右の' : dir > 0 ? '左の' : '右の'}${y < H * .4 ? '上' : y > H * .6 ? '下' : 'まん中'}`, K.t, K.dirs.map(q => [mid(q), y]), '#ff9ad8'); SND.growl(); return;
  }
  if (K.st === 'wait') { K.k = min(1, K.k + dt / 1.2); if (K.t > 0) return; K.st = 'hit'; K.t = d.stay; krakenHit(K, d, S); return; }
  K.k = min(1, K.t / .6); if (K.t <= 0) { K.st = 'calm'; K.legs = []; K.t = rnd(...d.gap); }
}
function krakenHit(K, d, S) {
  const c = { n: 1, kills: 0, t: 0, label: '大ダコで' }; G.chains.push(c); G.shake = 14; SND.boom(3); SND.gas();
  for (const A of K.legs) for (let i = 0; i < d.n; i++) { const x = A.x + A.dir * (22 + d.step * (i + .5)), y = A.y; near(x, y, d.r, (z, e, dx, dy) => { if (z.dead || z.hitT > G.t) return; z.hitT = G.t + .5; hurtZ(z, d.dmg * G.s.trap * (z.d.kraken || 1), 'trap', A.dir * rnd(20, 120), (dy > 0 ? 1 : -1) * rnd(120, 240), c); if (z.boss && !z.dead) bossRest(z, 1.6, true); }); bossBump(x, y, d.r - 6); dust(x, y - 14); dust(x, y + 14); if (i % 2) splash(x, y); }
  const p = G.pl; if (K.legs.some(A => abs(p.y - A.y) < d.r - 6 && (p.x - A.x) * A.dir < 22 + d.step * d.n)) hurtP(d.self); if (c.kills) { G.st.kraken += c.kills; G.st.best = max(G.st.best, c.kills); showChain(c); }
}
function drawKrakenZone(cx, cy) { // 足が落ちる帯。落ちる直前は速く点滅する
  const K = G.ev.kr, d = EVD.kraken; if (!K || K.st !== 'wait') return; const L = d.n * d.step, h = (d.apart + d.r) * 2 - 12, y = round(K.y - h / 2 - cy), hot = K.t < 1.2;
  for (const q of K.dirs) { const x = round((q > 0 ? EVD.tilt.sea : W - EVD.tilt.sea - L) - cx); ctx.globalAlpha = floor(G.t * (hot ? 12 : 4)) % 2 ? .3 : .18; ctx.fillStyle = hot ? '#ff4a7a' : '#ff8ac8'; ctx.fillRect(x, y, L, h); ctx.globalAlpha = .9; ctx.strokeStyle = '#ffc0e4'; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -G.t * 14; ctx.strokeRect(x + 1, y + 1, L - 2, h - 2); ctx.setLineDash([]);
    ctx.globalAlpha = .34 * (1 - max(0, K.t) / d.notice); ctx.fillStyle = '#1a0818'; for (const A of K.legs) if (A.dir === q) ctx.fillRect(x, round(A.y - 20 - cy), L, 40); ctx.globalAlpha = 1; } // 足の影がこくなる
}
function drawKraken(cx, cy) {
  const K = G.ev.kr; if (!K || !K.legs.length) return; const d = EVD.kraken, down = K.st === 'hit', k = K.k, C = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(round(x), round(y), max(1, r), 0, TAU); ctx.fill(); };
  for (const q of K.dirs) { // 海から出る頭
    const x = (q > 0 ? 20 : W - 20) - cx, y = K.y + 16 - k * 22 + sin(G.t * 2.4) * 3 - cy; if (x < -70 || x > VW + 70) continue; ctx.save(); ctx.beginPath(); ctx.rect(x - 60, y - 90, 120, K.y + 24 - cy - y + 90); ctx.clip();
    C(x - q * 6, y - 14, 40, '#3a0f2c'); C(x - q * 6, y - 14, 37, '#b03a6a'); C(x - q * 9, y - 20, 29, '#d8588a'); C(x - q * 14, y - 30, 11, '#ff9ac0'); for (const [a, b, r] of [[-20, 4, 4], [-8, -40, 3], [4, -36, 4]]) C(x + q * a, y + b, r, '#8c2a54');
    for (const e of [6, 24]) { C(x + q * e, y - 8, 9, '#3a0f2c'); C(x + q * e, y - 8, 7, '#ffe066'); ctx.fillStyle = '#1a0818'; ctx.fillRect(round(x + q * e) - 5, round(y) - 9, 11, 4); ctx.fillStyle = '#8c2a54'; ctx.fillRect(round(x + q * e) - 8, round(y) - 17, 17, down ? 8 : 5); } ctx.restore(); ctx.fillStyle = 'rgba(216,244,255,.8)'; ctx.fillRect(round(x) - 42, round(K.y + 24 - cy), 84, 2); ctx.fillRect(round(x) - 34 + (floor(G.t * 4) & 1) * 4, round(K.y + 28 - cy), 60, 1);
  }
  const N = 34, L = d.n * d.step + 22; for (const A of K.legs) { const P = []; for (let i = 0; i < N; i++) { const q = i / (N - 1), w = sin(q * 6 + G.t * 3 + A.ph * 2); P.push(down ? [A.x + A.dir * L * q * k - cx, A.y + sin(q * 8 + A.ph) * 3 - 8 - cy, 27 - q * 15] : [A.x + A.dir * (q * 74 + sin(q * 3.1) * 34) * k + w * 5 * q - cx, A.y - q * 128 * k + w * 5 - cy, (25 - q * 16) * min(1, k * 1.4)]); }
    for (const [x, y, r] of P) C(x, y, r + 2, '#3a0f2c'); for (const [x, y, r] of P) C(x, y, r, '#b03a6a'); for (const [x, y, r] of P) C(x, y - r * .3, r * .62, '#e2688f'); P.forEach(([x, y, r], i) => { if (i % 2 || i > N - 3) return; const u = down ? r * .62 : 0, v = down ? 0 : A.dir * -r * .5; C(x + v, y + u, r * .26, '#ffe0ec'); C(x + v, y + u, r * .12, '#8c2a54'); }); P.forEach(([x, y, r], i) => { if (i % 5 === 2) C(x, y - r * .55, r * .2, '#ffb0cc'); }); }
}

Object.assign(STAGE_EVENT, {
  forge() { // 炉の息：上の炉のふたが開き、まっすぐ下へ炎を吹く
    const d = EVD.breath, x = d.xs[random() * d.xs.length | 0]; let t = EVD.notice, on = false; const c = { n: 1, kills: 0, t: 0, label: '炉の炎で' };
    notice(`炉がひらく　${x < W * .4 ? '左' : x > W * .6 ? '右' : 'まん中'}`, t, [[x, 90]], '#ff9a3a'); SND.alarm();
    return { spot: [0, 1, 2, 3].map(i => [x, 80 + i * 72, d.half]), fire: null, step(dt) {
      t -= dt; if (!on) { if (t > 0) return; on = true; t = d.time; this.spot = null; this.fire = { x }; G.chains.push(c); SND.rush(); } G.shake = max(G.shake, 2.5); SND.flame(); c.t = 0; const k0 = c.kills;
      for (const z of G.zs) if (!z.dead && abs(z.x - x) < d.half && z.y < d.bottom) { ignite(z, 2, 10 * G.s.trap, 9, 'trap'); if (!(z.hitT > G.t)) { z.hitT = G.t + .25; hurtZ(z, d.dps * .25 * G.s.trap, 'trap', 0, 26, c); } }
      for (const o of G.gim) if (o.alive && o.fuse < 0 && o.z <= 0 && DATA.gimmicks[o.type].solid && abs(o.x - x) < d.half && o.y < d.bottom) { o.fuse = .1; o.chain = c; } const p = G.pl; if (abs(p.x - x) < d.half - 4 && p.y < d.bottom) hurtP(d.self); if (c.kills > k0) { G.st.best = max(G.st.best, c.kills); showChain(c); }
      if (G.parts.length < 380) for (let i = 0; i < 4; i++) G.parts.push({ k: 0, x: x + rnd(-d.half, d.half) * .8, y: rnd(30, d.bottom - 40), vx: rnd(-14, 14), vy: rnd(160, 320), r: rnd(7, 14), t: 0, life: rnd(.25, .5) }); if (t <= 0) return false;
    } };
  },
});

// ---------- 描く（event.js の drawEventFlat・drawEventTop から呼ぶ） ----------
function drawStage2(cx, cy) {
  const E = G.ev, T = E.tilt; if (T) { // 海の波と、低い側にかぶる水しぶき
    for (const s of [-1, 1]) { const x0 = (s < 0 ? 0 : W - EVD.tilt.sea) - cx, low = max(0, T.a * s); if (x0 > VW || x0 + EVD.tilt.sea < 0) continue; for (let i = 0; i < 26; i++) { const y = ((i * 43 + G.t * 14 + s * 9) % (H + 20)) - 10 - cy, x = x0 + (i * 29 + sin(G.t * 1.3 + i) * 6) % (EVD.tilt.sea - 14); if (y < -4 || y > VH) continue; ctx.fillStyle = i % 3 ? 'rgba(168,228,255,.35)' : 'rgba(255,255,255,.55)'; ctx.fillRect(round(x), round(y), 7 + i % 5, 1); }
      if (low > .1) for (let y = -(cy % 9); y < VH; y += 9) { const w = round((14 + sin(y * .3 + G.t * 9) * 5) * low), X = round(s < 0 ? x0 + EVD.tilt.sea - 4 : x0 + 4 - w); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(X, y, w, 3); ctx.fillStyle = 'rgba(120,200,240,.45)'; ctx.fillRect(X, y + 3, w, 4); } }
  }
  drawKraken(cx, cy);
}
function tiltScreen() { // 船がかたむくと画面も少しかたむく（「ゆれをおさえる」では動かさない）
  const a = G && !G.demo && !G.over && !calm && G.ev && G.ev.tilt ? G.ev.tilt.a : 0, s = abs(a) < .02 ? '' : `rotate(${(a * 2.2).toFixed(2)}deg) scale(${(1 + abs(a) * .085).toFixed(3)})`; if (tiltScreen.s !== s) cv.style.transform = tiltScreen.s = s;
}

// ---------- 感染の母の3つの姿。どの着せかえの絵にも、上から重ねて作る ----------
const BOSS_FORM = (() => {
  const S = ART.sprite, memo = new WeakMap(), flipOf = c => { const o = ART.mk(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; }, tint = (c, col) => { const o = ART.mk(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, o.width, o.height); return o; };
  const sway = (f, i) => [0, 2, 0, -2][(f + i) & 3];
  // 座標は、体のまん中が x=0、足もとが y=0（上がマイナス）
  const FORM = [null,
    { w: 176, h: 128, col: ['#1f9a4a', .46], // 毒の姿：緑の体、うねる触手、毒の袋ときのこ
      back(p, f) { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let i = 0; i < 26; i++) { const q = i / 25, x = s * (22 + k * 9 + q * (24 + k * 14) + sin(q * 5 + k) * 6 + sway(f, k) * q), y = -34 + k * 12 - q * (64 - k * 20), r = max(2, 7 - q * 5); ovalPx(p, i % 5 === 2 ? '#a8f06a' : '#2f7a42', x | 0, y | 0, r | 0, r | 0); if (i === 25) { ovalPx(p, '#c8ff6a', x | 0, y | 0, 5, 5); ovalPx(p, '#ffffff', (x | 0) - 1, (y | 0) - 1, 1, 1); } } },
      front(p, f) { for (const [x, y, r] of [[-30, -34, 10], [30, -34, 10], [-16, -18, 7], [18, -16, 8], [0, -44, 6]]) { ovalPx(p, '#16502a', x, y, r + 1, r + 1); ovalPx(p, '#8af03a', x, y, r, r); ovalPx(p, '#d8ff9a', x - 2, y - 3, r >> 1, r >> 1); if ((f + r) % 2) p('#8af03a', x, y + r + 1, 2, 5); } for (const [x, y] of [[-40, -46], [40, -44], [-26, -56]]) { p('#e8e0c8', x - 2, y, 5, 8); ovalPx(p, '#c04a9a', x, y - 2, 9, 5); p('#ffd0f0', x - 5, y - 4, 3, 2); p('#ffd0f0', x + 2, y - 5, 3, 2); }
        p('#8af03a', -5, -72, 4, 4); p('#8af03a', 3, -72, 4, 4); p('#ffffff', -4, -72, 1, 2); p('#ffffff', 4, -72, 1, 2); for (const x of [-14, -8, 0, 8]) { p('#1c6a34', x, -100 + abs(x) / 2, 5, 14); p('#a8f06a', x + 1, -102 + abs(x) / 2, 2, 10); } } },
    { w: 232, h: 156, col: ['#5a0014', .56], // 怒りの姿：赤黒い体、骨の大きな羽、炎の冠、むき出しの心臓
      back(p, f) { const u = sway(f, 0); for (const s of [-1, 1]) { const tip = [[108, -128], [112, -92], [98, -62], [76, -42]].map(([x, y]) => [x, y + u * 3]); // 羽の膜
          for (let y = -128; y < -34; y++) { const k = (y + 128) / 94, x1 = 24 + sin(k * 3.1) * 2, x2 = 24 + 84 * sqrt(max(0, sin(.35 + k * 2.55))) - (abs(sin(k * 12)) * 10); if (x2 > x1) { const X = round(s > 0 ? x1 : -x2); p('#7a0a1e', X, y + u * 2, round(x2 - x1), 1); if (y % 3 === 0) p('#a81a2c', X, y + u * 2, round(x2 - x1), 1); } }
          for (const [tx, ty] of tip) for (let i = 0; i < 30; i++) { const q = i / 29, x = s * (20 + (tx - 20) * q), y = -58 + (ty + 58) * q - sin(q * 3.14) * 12; p('#f4ead0', x | 0, y | 0, q < .5 ? 4 : 3, q < .5 ? 4 : 3); p('#a89878', x | 0, (y | 0) + 3, 3, 1); } p('#ff4a3d', s * 106 - 2, -134 + u * 3, 5, 7); } },
      front(p, f) { const b = [0, 1, 2, 1][f]; ovalPx(p, '#2a0008', 0, -26, 19, 17); ovalPx(p, '#ff2a3a', 0, -26, 15 - (f === 2) * 2, 13 - (f === 2) * 2); ovalPx(p, '#ffb03a', -1, -28, 9, 7); ovalPx(p, '#fff6c0', -3, -30, 4, 3); for (const [x, y, w, h] of [[-26, -30, 9, 3], [18, -30, 9, 3], [-22, -44, 3, 10], [20, -44, 3, 10], [-20, -14, 8, 3], [13, -14, 8, 3]]) p('#ff6a3a', x, y, w, h);
        for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { p('#1c0208', s * (28 + i * 5) - 3, -52 + i * 8 + b, 7, 11); p('#f4ead0', s * (30 + i * 5) - 1, -60 + i * 8 + b, 3, 10); }
        for (let i = 0; i < 7; i++) { const x = -21 + i * 7, h = 17 + [0, 7, 13, 18, 13, 7, 0][i] + (f + i) % 3 * 3; p('#e2341a', x, -84 - h + b, 7, h); p('#ff9426', x + 1, -84 - h + 6 + b, 5, h - 6); p('#fff0a8', x + 2, -84 - h + 13 + b, 3, max(1, h - 13)); } p('#ffd24a', -15, -85 + b, 30, 4); p('#fff6c0', -15, -85 + b, 30, 1);
        for (const x of [-7, 2]) { p('#fff6c0', x, -73 + b, 6, 4); p('#ff2a3a', x + 1, -72 + b, 4, 3); } p('#fff6c0', -5, -66 + b, 12, 5); for (let i = 0; i < 4; i++) p('#5a0014', -4 + i * 3, -66 + b, 1, 5); } }];
  function make(im, n, f) { const F = FORM[n], c = ART.mk(F.w, F.h), g = c.getContext('2d'), at = fn => S(F.w, F.h, q => fn((col, x, y, w = 1, h = 1) => q(col, round(x + F.w / 2), round(y + F.h - 3), w, h), f)), body = ART.mk(im.width, im.height), b = body.getContext('2d');
    b.drawImage(im, 0, 0); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = F.col[1]; b.fillStyle = F.col[0]; b.fillRect(0, 0, im.width, im.height); g.drawImage(at(F.back), 0, 0); g.drawImage(body, (F.w - im.width) >> 1, F.h - im.height); g.drawImage(at(F.front), 0, 0); return c; }
  return { of(a, n, f) { if (!n) return a; let m = memo.get(a); if (!m) memo.set(a, m = []); if (!m[n]) { const r = make(a.r, n, f), l = flipOf(r); m[n] = { r, l, wr: tint(r, '#fff'), wl: tint(l, '#fff'), ir: tint(r, '#8fdcff'), il: tint(l, '#8fdcff') }; } return m[n]; },
    warm(z) { const L = G.look.z[z.type][z.pal]; for (let n = 1; n < 3; n++) for (let f = 0; f < 4; f++) this.of(L[f], n, f); }, // 戦いの途中で引っかからないよう、出てきたときに作っておく
    name: ['', '【毒の姿】', '【怒りの姿】'], aura: [null, ['#8af03a', 'blue'], ['#ff3a2a', 'red']] };
})();
