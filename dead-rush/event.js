'use strict';
// 戦場の出来事。数値は data.js の events。戦場だけで動く（練習・探索・題名の画面では G.ev が無い）。
// 1) 電光板の予告：来る場所を数秒前に知らせて、そこへ集めさせる　2) ステージだけの仕掛け（STAGE_EVENT）　3) ひと騒ぎ（TWIST）　4) おかわり補充
const EVD = DATA.events;
function eventInit() {
  const trains = G.gim.filter(o => o.type === 'train'), kinds = Object.keys(TWIST).sort(() => random() - .5);
  G.ev = { trains, maws: G.gim.filter(o => o.type === 'maw'), mawR: { wait: EVD.maw.first, last: null }, tilt: G.stage.tilt ? { st: 'calm', t: EVD.tilt.first, a: 0, dir: 0, was: 0, same: 0 } : null, kr: G.stage.tilt ? { st: 'calm', t: EVD.kraken.first, legs: [], last: 0 } : null, rail: { wait: DATA.gimmicks.train.first - EVD.train.notice, last: null, same: 0 }, own: STAGE_EVENT[G.stage.id] || null, next: EVD.first, job: null, notes: [], kinds, twist: 0, twistT: rnd(...EVD.twist.at[0]), parade: null, again: 0 };
}
// 電光板に出す。x,y が関数でもよい（動く相手）。画面の外なら、端に矢印も出る
function notice(text, t, spots, c = '#ffb03a') { const n = { text, t, spots, c }; G.ev.notes = G.ev.notes.filter(o => o.t > 0).slice(-1); G.ev.notes.push(n); return n; }
const mapSide = (x, y) => ((x < W * .4 ? '左' : x > W * .6 ? '右' : '') + (y < H * .4 ? '上' : y > H * .6 ? '下' : '')) || '中央';

function eventStep(dt) {
  const E = G.ev; for (const n of E.notes) n.t -= dt; E.notes = E.notes.filter(n => n.t > 0 && !n.off);
  if (E.trains.length) railStep(E, dt); if (E.maws.length) mawStep(E, dt); if (E.tilt) { tiltStep(E, dt); krakenStep(E, dt); }
  if (E.job) { if (E.job.step(dt) === false) E.job = null; } else if (E.own && G.t >= E.next && !(G.bossEnd > 0)) { E.next = G.t + EVD.every; E.job = E.own(); }
  if (G.t >= E.twistT && !G.boss && !G.warn && !(G.bossEnd > 0)) { TWIST[E.kinds[E.twist++ % E.kinds.length]](); const a = EVD.twist.at[E.twist]; E.twistT = a ? rnd(...a) : G.t + EVD.twist.more; }
  for (const o of G.gim) if (o.gone) { G.gim = G.gim.filter(q => !q.gone); break; }
  for (const z of G.zs) if (z.gold) goldStep(z, dt); else if (z.march && (z.march > 0 ? z.x > W + 20 : z.x < -20)) z.dead = true; // 行列は、通りすぎたら消える
}

// ---------- 列車。どの線路に、どちらから来るかは毎回くじで決まる ----------
function railStep(E, dt) {
  const R = E.rail, D = EVD.train, T = E.trains; if ((R.wait -= dt) > 0 || T.some(o => o.run >= 0 || o.wait < 900)) return;
  const both = T.length > 1 && G.t > D.from && random() < D.both, fast = !both && G.t > D.from && random() < D.fast; let o = T[random() * T.length | 0];
  if (o === R.last && ++R.same >= 3) { o = T.find(q => q !== o) || o; } if (o !== R.last) R.same = 1; R.last = o; // 同じ線路は3回まで続く
  const go = both ? T : [o], dir = random() < .5; go.forEach((q, i) => Object.assign(q, { wait: D.notice, back: i ? !dir : dir, speed: fast ? D.fastSpeed : 0, len: fast ? D.fastLen : 0 }));
  const where = both ? '両方の線路' : T.length < 2 ? '線路' : o.y < H / 2 ? '上の線路' : '下の線路';
  notice(`${fast ? '特急' : 'まもなく'}　${both ? '⇄ ' + where : dir ? '← ' + where : where + ' →'}`, D.notice, go.map(q => [null, q.y]), both || fast ? '#ff6a4d' : '#ffb03a'); SND.chime(); SND.bell(1);
  R.wait = rnd(...(T.length > 1 ? D.gap : D.gapOne));
}

// ---------- ステージだけの仕掛け。作ると { step(dt) } を返す。step が false を返すと終わり ----------
const STAGE_EVENT = {
  cross() { // タンクローリー：止まってクラクションで群れを呼ぶ。起爆すると特大の爆発
    const d = EVD.tanker, dir = random() < .5 ? 1 : -1, x = d.stops[random() * d.stops.length | 0], y = dir > 0 ? 292 : 222; let t = EVD.notice, o = null;
    notice(`タンクローリー　${mapSide(x, 264)}に止まる`, t, [[x, y]]); SND.alarm();
    return { spot: [[x, y, 60]], step(dt) { if (!o) { if ((t -= dt) > 1.6) return; o = { type: 'tanker', x: dir > 0 ? -50 : W + 50, y, dir, to: x }; GIMMICK_LOGIC.tanker.init(o); G.gim.push(o); this.spot = null; hint('タンクローリーに群れが集まる。「起爆」で特大の爆発'); } return !o.gone; } };
  },
  factory() { // 配管のガス漏れ：広がったあと、火花で引火する。先に起爆してもよい
    const d = EVD.leak, [x, y] = d.at[random() * 4 | 0], sx = x < W / 2 ? 1 : -1, sy = y < H / 2 ? 1 : -1, P = d.spread.map(([a, b]) => [x + a * sx, y + b * sy]), name = (x < W / 2 ? '左' : '右') + (y < H / 2 ? '上' : '下'); let t = EVD.notice, on = null; const c = { n: 0, kills: 0, t: 0 };
    notice(`配管が破裂　${name}`, t, [[x + 30 * sx, y + 30 * sy]], '#8af06a'); SND.alarm();
    return { spot: P.map(([a, b]) => [a, b, 50]), step(dt) {
      t -= dt; if (!on) { if (t > 0) return; on = P.map(([a, b]) => { addCloud('gas', a, b); return G.clouds[G.clouds.length - 1]; }); t = d.wait; SND.gas(); G.shake = max(G.shake, 4); this.n = notice(`引火する　${name}`, t, [[x + 30 * sx, y + 30 * sy]], '#ff6a4d'); hint('緑のガスは、もうすぐ爆発する。外へ出よう'); return; }
      if (on.every(q => q.dead || q.fuse >= 0)) { this.n.off = true; return false; } if (t < 1.2 && random() < 9 * dt) { const q = on[random() * on.length | 0]; zap(q.x, q.y - 20, q.x + rnd(-14, 14), q.y); SND.zap(.4); }
      if (t <= 0) { on.forEach((q, i) => { if (!q.dead && q.fuse < 0) { q.fuse = .05 + i * .1; q.chain = c; } }); return false; }
    } };
  },
  park() { // 花火：予告の円の中に、続けて落ちる。缶にも引火する
    const d = EVD.fire, [x, y] = d.at[random() * d.at.length | 0]; let t = EVD.notice, n = 0; const c = { n: 0, kills: 0, t: 0, label: '花火で' };
    notice(`花火が落ちる　${mapSide(x, y)}`, t, [[x, y]], '#ff9ad8'); SND.chime();
    return { spot: [[x, y, d.r]], step(dt) {
      if ((t -= dt) > 0) { if (t < 1.2 && !this.up) { this.up = true; SND.rush(); } return; } if (n >= d.n) return false; t = d.gap;
      const a = n * 2.4, r = d.r * .82 * sqrt(n / d.n), X = x + cos(a) * r, Y = y + sin(a) * r * .85; c.n = max(0, c.n - 1); explode(X, Y, 'fire', c); if (G.parts.length < 400) SKIN_LOGIC.hanabi(X, Y - 10, 44, .5, n); n++; // 花火そのものは、連鎖の数に足さない
    } };
  },
  snow() { // 吹雪：風下の「なだれの道」へ、群れを吹き寄せる
    const d = EVD.wind, dir = random() < .5 ? 1 : -1, x = dir > 0 ? 622 : 210; let t = EVD.notice; notice(`吹雪　${dir > 0 ? '右の道へ寄る →' : '← 左の道へ寄る'}`, t, [[x, 90]], '#a8ecff'); SND.rush();
    return { spot: [[x, 250, 48]], dir, step(dt) {
      t -= dt; if (!this.on) { if (t > 0) return; this.on = true; t = d.time; notice(`吹雪　${dir > 0 ? '右' : '左'}の雪をくずせ`, t, [[x, 62]], '#a8ecff'); }
      for (const z of G.zs) if (!z.dead && !z.boss && (x - z.x) * dir > 0) { z.x += dir * min(d.push / sqrt(z.d.mass) * dt, abs(x - z.x)); z.slow = min(z.slow, d.slow); }
      const p = G.pl; p.x = clamp(p.x + dir * d.me * dt, PAD, W - PAD); if (floor(t * 2) !== floor((t + dt) * 2)) SND.gas(); if (t <= 0) return false;
    } };
  },
};

// 絵を金色にする（1枚ごとに1回だけ作る）
const goldArt = new Map(), goldOf = im => { let c = goldArt.get(im); if (!c) { c = ART.mk(im.width, im.height); const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,200,40,.5)'; g.fillRect(0, 0, c.width, c.height); if (goldArt.size > 80) goldArt.clear(); goldArt.set(im, c); } return c; };
const tankArt = ART.sprite(70, 34, p => {
  p('#15131c', 2, 5, 48, 22); p('#c9ced8', 3, 6, 46, 18); p('#f2f5fa', 3, 8, 46, 3); p('#8e98aa', 3, 19, 46, 5); for (const x of [14, 26, 38]) p('#7a8496', x, 6, 1, 18); p('#e2362c', 3, 13, 46, 4); p('#ffd24a', 21, 9, 10, 11); p('#1c1420', 25, 11, 2, 5); p('#1c1420', 25, 17, 2, 2); p('#5a6274', 20, 3, 12, 3);
  p('#15131c', 50, 7, 18, 20); p('#d8443a', 51, 8, 16, 17); p('#ff7a6a', 51, 8, 16, 2); p('#1f2a3a', 58, 11, 8, 7); p('#8fc4e4', 59, 12, 3, 3); p('#fff2b8', 66, 20, 2, 3); p('#3a3f50', 3, 24, 64, 3); for (const x of [8, 18, 38, 56]) { p('#0f0e16', x, 24, 9, 9); p('#7c8798', x + 3, 27, 3, 3); } p('#ffb03a', 54, 4, 5, 4);
});
Object.assign(GIMMICK_LOGIC, {
  tanker: {
    init(o) { Object.assign(o, { alive: false, fuse: -1, chain: null, wait: 0, z: 0, on: 0, st: 'in' }); },
    update(o, d, dt) {
      if (o.st === 'stay') {
        if (o.fuse >= 0) { if ((o.fuse -= dt) <= 0) { o.alive = false; o.on = 0; o.gone = true; explode(o.x, o.y - 4, d.blast, o.chain); for (const [a, b] of [[-26, 0], [26, 0], [0, 18], [0, -18]]) addCloud('ember', o.x + a, o.y + b); } return; }
        o.on -= dt; wail(o, d, dt, '#ffd24a', .5); if (o.on <= 0) { o.alive = false; o.st = 'out'; } return;
      }
      const v = d.speed * (o.st === 'in' ? clamp(abs(o.to - o.x) / 70, .15, 1) : min(1, o.v = (o.v || 0) + dt)); o.x += o.dir * v * dt; SND.train();
      for (const z of G.zs) if (!z.dead && abs(z.y - o.y + 4) < 14 + z.d.r && abs(z.x - o.x) < 36 && !(z.hitT > G.t)) { z.hitT = G.t + 1; hurtZ(z, d.dmg * G.s.trap, 'trap', o.dir * 220, (z.y < o.y - 6 ? -1 : 1) * 140); }
      const p = G.pl; if (abs(p.y - o.y + 4) < 16 && abs(p.x - o.x) < 36 && v > 40) { hurtP(d.self); p.y = p.y < o.y - 4 ? o.y - 21 : o.y + 13; }
      if (o.st === 'in' && (o.to - o.x) * o.dir <= 1) { o.x = o.to; o.st = 'stay'; o.alive = true; o.on = d.stay; } if (o.x < -60 || o.x > W + 60) o.gone = o.st === 'out' || o.gone;
    },
    draw(o, x, y, d, tg) { shadow(x, y, 32); ctx.save(); ctx.translate(x, y - 31 - (o.st !== 'stay' ? floor(G.t * 14) & 1 : 0)); if (o.dir < 0) ctx.scale(-1, 1); ctx.drawImage(tankArt, -35, 0); ctx.restore(); if (o.st === 'stay') lifeBar(x, y, o.on / d.stay, '#ffd24a'); if (tg) reticle(x, y - 14); },
    light(o, lit, hole) { if (hole) hole(o.x, o.y - 12, 84, .9); else lit(ART.light.warm, o.x + o.dir * 36, o.y - 10, 46, .6); },
  },
  goldcan: Object.assign(canister('barrel', 16, 20, (o, d) => { o.gone = true; G.pl.scrap = min(DATA.player.scrapMax, G.pl.scrap + EVD.twist.can.iron); explode(o.x, o.y, d.blast, o.chain); burst(16, o.x, o.y - 6, i => ({ k: 'coin', s: rnd(40, 150), up: 120, g: 260, life: rnd(.8, 1.2) })); }), {
    draw(o, x, y, d, tg) { shadow(x, y, 7); const Y = y - round(o.z); if (o.z > 0) { ctx.fillStyle = 'rgba(255,220,110,.3)'; ctx.fillRect(x - 9, 0, 18, y); } ctx.drawImage(goldOf(G.look.t.barrel), x - 8, Y - 17); if (floor(G.t * 5) % 3 === 0) { ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 5 + floor(G.t * 7) % 9, Y - 14 + floor(G.t * 3) % 8, 2, 2); } if (tg) reticle(x, Y - 8); },
    light(o, lit, hole) { if (hole) hole(o.x, o.y - 8, 54, .9); else lit(ART.light.warm, o.x, o.y - 8, 34, .5); },
  }),
});

// ---------- ひと騒ぎ。1回の戦闘に2回（最終ステージは3回）、ちがうものが起きる ----------
const TWIST = {
  parade() { // 仮装パレード：主人公を無視してまっすぐ横切る。サイレンで曲がる
    const d = EVD.twist.parade, dir = random() < .5 ? 1 : -1, ys = G.gim.filter(o => ['train', 'fence', 'maw'].includes(o.type)).map(o => o.y); let y = 264; for (let i = 0; i < 20; i++) { y = rnd(120, 420); if (ys.every(v => abs(v - y) > 34)) break; }
    G.ev.parade = { n: 0 }; const zd = { ...G.zd.normal, scrap: G.zd.normal.scrap * 2 }; for (let i = 0; i < d.n && G.zs.length < DATA.maxZombies; i++) { const z = newZ('normal', zd, (dir > 0 ? -14 : W + 14) - dir * (i >> 1) * 15, y + (i & 1 ? 9 : -9)); z.max = z.hp = zd.hp * grow(); Object.assign(z, { march: dir, ly: z.y, sp: d.speed, hat: 1 + i % 4 }); G.zs.push(z); }
    banner('仮装パレード ' + (dir > 0 ? '→' : '←')); hint('「{lure}」でパレードの列が曲がる。罠の方へ引きこもう'); SND.fan(2); notice('仮装パレードが通る', 9, [[dir > 0 ? 60 : W - 60, y]], '#ff9ad8');
  },
  can() { // 金のドラム缶が空から落ちる
    const p = G.pl, d = EVD.twist.can; let x = 416, y = 264; for (let i = 0; i < 60; i++) { const a = rnd(0, TAU), r = rnd(80, 170), X = p.x + cos(a) * r, Y = p.y + sin(a) * r; if (X < 70 || X > W - 70 || Y < 90 || Y > H - 60 || G.gim.some(o => o.type === 'train' ? abs(o.y - Y) < 48 : o.type !== 'slide' && hypot(o.x - X, o.y - Y) < (o.type === 'merry' ? 70 : 34))) continue; x = X; y = Y; break; }
    const o = { type: 'goldcan', x, y }; GIMMICK_LOGIC.goldcan.init(o); o.z = 420; G.gim.push(o); banner('金のドラム缶！'); hint('特大の爆発。集めてから起爆しよう'); SND.coin(); notice('金のドラム缶', d.show, [[x, y]], '#ffd24a').while = () => !o.gone;
  },
  gold() { // 金ぴかゾンビ：缶から缶へ逃げ回る。爆発や罠で倒すとレベルアップ
    const d = EVD.twist.gold, z = newZ('normal', { ...G.zd.normal, hp: d.hp, gunMul: d.gunMul, dmg: 0, mass: 1.4 }, G.pl.x > W / 2 ? 20 : W - 20, rnd(140, 400)); z.hp = z.max = d.hp * grow(); z.sp = d.speed; z.gold = { t: d.time, x: z.x, y: z.y, wait: 0 }; G.zs.push(z);
    banner('金ぴかゾンビ！'); hint('矢印の先にいる。爆発か罠で倒すとレベルアップ'); SND.coin(); const n = notice('金ぴかゾンビ', d.time, [[z.x, z.y]], '#ffd24a'); n.follow = z; n.while = () => !z.dead;
  },
};
function goldStep(z, dt) {
  const g = z.gold, p = G.pl; if ((g.t -= dt) <= 0) { z.dead = true; burst(10, z.x, z.y - 8, () => ({ k: 'star', s: rnd(30, 90), g: 0, c: '#ffd24a', life: .6 })); hint('金ぴかゾンビに逃げられた…'); return; }
  if (hypot(g.x - z.x, g.y - z.y) > 24 && !(g.wait > 0)) return; if (!(g.wait > 0)) { g.wait = EVD.twist.gold.rest; return; } if ((g.wait -= dt) > 0) return;
  const c = G.gim.filter(o => o.alive && DATA.gimmicks[o.type].solid && hypot(o.x - z.x, o.y - z.y) > 60 && hypot(o.x - p.x, o.y - p.y) > 70), o = c[random() * c.length | 0]; g.x = o ? o.x : rnd(60, W - 60); g.y = o ? o.y + 14 : rnd(80, H - 60); g.wait = 0;
}
const eventGoal = z => z.gold ? z.gold.wait > 0 ? [z.x, z.y] : [z.gold.x, z.gold.y] : [z.x + z.march * 60, z.ly]; // 音に引かれていないときの行き先
function eventKill(z, src) { // killZ から呼ぶ
  if (z.march && G.ev.parade && src === 'trap' && ++G.ev.parade.n === EVD.twist.parade.goal) { G.pl.scrap = min(DATA.player.scrapMax, G.pl.scrap + EVD.twist.parade.iron); hint(`パレードを一掃！ 鉄 +${EVD.twist.parade.iron}`); SND.level(); }
  if (z.gold) { const d = EVD.twist.gold; G.pl.scrap = min(DATA.player.scrapMax, G.pl.scrap + d.iron); burst(22, z.x, z.y - 8, i => ({ k: 'coin', s: rnd(40, 170), up: 130, g: 260, life: rnd(.8, 1.3) })); SND.coin(); if (src === 'trap') { G.xp = max(G.xp, G.need); hint('金ぴかを撃破！ レベルアップ'); } else hint(`金ぴかを撃破！ 鉄 +${d.iron}`); }
}

// ---------- おかわり：大連鎖が終わると、使った缶が戻り、おびき寄せる道具もすぐ使える ----------
function chainEnd(c) {
  if (!G.ev || !c.tier || c.again || G.over || G.bossEnd > 0 || G.t < G.ev.again) return; c.again = true; const L = G.gim.filter(o => !o.alive && ['barrel', 'gas', 'ice'].includes(o.type)); if (!L.length) return;
  G.ev.again = G.t + EVD.again; for (const o of L) { Object.assign(o, { alive: true, fuse: -1, chain: null, wait: 0, z: 90 }); G.rings.push({ x: o.x, y: o.y, r: 4, to: 26, t: 0, life: .6, c: '#ffd24a' }); } G.cds[loadout[0]] = 0; banner('おかわり！ 缶が復活'); SND.level();
}

// ---------- 描く ----------
function drawEventFlat(cx, cy) { // 地面の予告の円
  drawKrakenZone(cx, cy);
  const J = G.ev.job; if (J && J.spot) for (const [x, y, r] of J.spot) { const X = round(x - cx), Y = round(y - cy); ctx.globalAlpha = floor(G.t * 5) % 2 ? .3 : .16; ctx.fillStyle = '#ffb03a'; ctx.beginPath(); ctx.ellipse(X, Y, r, r * .85, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = .8; ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(X, Y, r, r * .85, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
}
function drawEventTop(cx, cy) { // 吹雪と、画面の外にある予告の矢印
  drawStage2(cx, cy);
  const J = G.ev.job; if (J && J.on && J.dir) { ctx.fillStyle = 'rgba(240,248,255,.6)'; const n = slowFrame ? 24 : 54; for (let i = 0; i < n; i++) { const v = 240 + i * 37 % 160, x = ((i * 97 + J.dir * G.t * v) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = (i * 53 + G.t * 40) % VH; ctx.fillRect(round(x), round(y), 5 + i % 6, 1); } }
  for (const n of G.ev.notes) { if (n.while && !n.while()) { n.off = true; continue; } if (n.follow) n.spots = [[n.follow.x, n.follow.y]]; for (const [tx, ty] of n.spots) {
    const x = (tx === null ? G.pl.x : tx) - cx, y = ty - cy, m = 16; const seen = x > 0 && x < VW && y > 6 && y < VH - 2; if (seen && n.while) { const b = round(y) - 38 - round(abs(sin(G.t * 6)) * 4); for (const [c, o] of [['#0b0a14', 1], [n.c, 0]]) { ctx.fillStyle = c; for (let i = 0; i < 7; i++) ctx.fillRect(round(x) - 6 + i - o, b + i - o, 13 - i * 2 + o * 2, 1 + o * 2); } } if (seen || floor(G.t * 5) % 3 === 0) continue; const X = round(clamp(x, m, VW - m)), Y = round(clamp(y, 58, VH - m)), a = atan2(clamp(y, -400, 900) - Y, x - X);
    ctx.save(); ctx.translate(X, Y); ctx.rotate(round(a / (PI / 4)) * PI / 4); for (const [c, o] of [['#0b0a14', 2], [n.c, 0]]) { ctx.fillStyle = c; ctx.beginPath(); const q = n.while ? 1.5 : 1; ctx.moveTo(9 * q + o * 1.5, 0); ctx.lineTo(-5 * q - o, -8 * q - o); ctx.lineTo(-5 * q - o, 8 * q + o); ctx.fill(); } ctx.restore();
  } }
}
function eventHud() { // 左上の電光板
  const n = G.ev && !G.over ? G.ev.notes[G.ev.notes.length - 1] : null, b = $('board'); b.classList.toggle('on', !!n); if (!n) return; txt($('boardT'), n.text); txt($('boardN'), `あと${Math.ceil(n.t)}秒`); b.style.color = n.c;
}
