'use strict';
// ボスの動き。数値は data.js の bosses。攻撃を増やすときは BOSS_MOVES に足して、bosses の moves に名前を書く。
// 攻撃は「予告（wind）→ 実行（act）→ すき（rest）」の順。予告は地面に赤く出る。
function bossKey() { // エンドレスでは、ステージのボスから順番に出る
  if (!G.df.endless) return G.stage.boss; const own = G.stage.boss, all = own === 'mother' ? ['brute', 'toxic', 'captain', 'mother'] : own === 'master' ? ['master', 'brute', 'toxic'] : ['clown', 'yeti', 'captain', 'smith'].includes(own) ? [own, 'brute', 'toxic', 'master'] : own === 'toxic' ? ['toxic', 'brute'] : ['brute', 'toxic'];
  return all[G.bossN % all.length];
}
function spawnBoss() {
  const d0 = DATA.bosses[bossKey()], d = { ...d0, hp: d0.hp * G.df.boss * grow(), gap: d0.gap.map(v => v * G.df.gap) }; let x = 0, y = 264;
  x = G.pl.x > W / 2 ? 40 : W - 40; // 主人公から遠い側に出る
  if (G.stage.bossPos && G.stage.boss === bossKey()) [x, y] = G.stage.bossPos;
  const z = newZ(d.art, d, x, y); G.warn = false; Object.assign(z, { boss: true, phase: 0, thorns: [], st: 'walk', cd: 2.5, tm: 0, mv: null, n: 0, dir: 0 });
  G.zs.push(z); G.boss = z; txt($('bossN'), d.name); $('bossb').className = d.phases ? 'ph' : ''; if (d.phases) BOSS_FORM.warm(z); $('app').classList.add('boss');
  banner(d.name + ' 出現！'); hint(d.home && d.home !== G.stage.id ? '突進をドラム缶にぶつけて気絶させよう' : d.hint); SND.roar(); G.shake = 8;
}
const bossRest = (z, t, stun) => { z.st = stun ? 'stun' : 'rest'; z.tm = t; if (stun) { z.weakT = G.t + t; z.weak = z.d.stunWeak; } };
const hitPl = (x, y, r, dmg) => { if (hypot(G.pl.x - x, G.pl.y - y) < r + DATA.player.r) hurtP(dmg); };
// 近くのドラム缶・ガスタンクに火をつける（ボスの攻撃も連鎖の始まりになる）
const bossBump = (x, y, r) => { let n = 0; for (const o of G.gim) if (DATA.gimmicks[o.type].shoot && o.alive && o.fuse < 0 && o.z <= 0 && hypot(o.x - x, o.y - y) < r) { o.fuse = .05; n++; } return n; };

const BOSS_MOVES = {
  charge: { // 突進。向きは予告の終わりまで狙う相手（サイレンがあればサイレン）を追う
    ok: (z, d) => d > 50, wind(z, m, tx, ty) { if (z.tm > .22) z.dir = atan2(ty - z.y, tx - z.x); },
    act(z, m, dt) {
      z.x += cos(z.dir) * m.speed * dt; z.y += sin(z.dir) * m.speed * dt; z.ph += dt * 14; hitPl(z.x, z.y - 2, z.d.r + 2, m.dmg);
      near(z.x, z.y, z.d.r + 10, (o, e, dx, dy) => { if (o !== z) { o.kx += dx * 14; o.ky += dy * 14; } }); if (random() < .5) dust(z.x, z.y);
      if (bossBump(z.x, z.y, z.d.r + 9)) { G.shake = 8; bossRest(z, m.stun, true); hurtZ(z, z.d.crash, 'trap', 0, 0); return true; } // 缶にぶつかると気絶して大ダメージ
      if (z.x < PAD || z.x > W - PAD || z.y < PAD + 10 || z.y > H - PAD) { z.x = clamp(z.x, PAD, W - PAD); z.y = clamp(z.y, PAD + 10, H - PAD); G.shake = 6; SND.boom(0); bossRest(z, m.stun * .5, true); return true; }
    },
    draw(z, m, x, y, k) { ctx.save(); ctx.translate(x, y - 4); ctx.rotate(z.dir); const L = m.speed * m.time; ctx.fillStyle = 'rgba(255,60,50,.22)'; ctx.fillRect(0, -z.d.r, L, z.d.r * 2); ctx.fillStyle = 'rgba(255,90,70,.4)'; ctx.fillRect(0, -z.d.r, L * k, z.d.r * 2); ctx.restore(); },
  },
  slam: { // 地面をたたく。まわりの円
    ok: (z, d, m) => d < m.r, wind() { },
    act(z, m) { hitPl(z.x, z.y, m.r - 6, m.dmg); bossBump(z.x, z.y, m.r); G.shake = 9; SND.boom(3); G.rings.push({ x: z.x, y: z.y, r: 10, to: m.r, t: 0, life: .3, c: '#ffb08a' }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; dust(z.x + cos(a) * m.r * .6, z.y + sin(a) * m.r * .5); } return true; },
    draw(z, m, x, y, k) { for (const [r, a] of [[m.r, .2], [m.r * k, .32]]) { ctx.fillStyle = `rgba(255,60,50,${a})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * .9, 0, 0, TAU); ctx.fill(); } },
  },
  spit: { // 毒ガスを主人公の足もとへ。燃やせば逆にダメージを与えられる
    ok: () => true, wind(z, m, tx, ty) { if (!z.spots || z.tm > m.wind - .05) z.spots = Array.from({ length: m.n }, (_, i) => [clamp(G.pl.x + (i ? rnd(-75, 75) : 0), PAD, W - PAD), clamp(G.pl.y + (i ? rnd(-55, 55) : 0), PAD, H - PAD)]); },
    act(z) { for (const [x, y] of z.spots) addCloud('acid', x, y); z.spots = null; SND.gas(); return true; },
    draw(z, m, x, y, k, cx, cy) { if (z.spots) for (const [a, b] of z.spots) { ctx.fillStyle = `rgba(150,235,90,${.15 + .25 * k})`; ctx.beginPath(); ctx.ellipse(a - cx, b - cy, 34, 30, 0, 0, TAU); ctx.fill(); } },
  },
  roar: { // 雄叫びで仲間を呼ぶ
    ok: () => G.zs.length < DATA.maxZombies - 30, wind() { },
    act(z, m) { for (let i = 0; i < m.n; i++) spawnFar(); SND.roar(); G.shake = 5; for (let i = 0; i < 3; i++) G.rings.push({ x: z.x, y: z.y - 20, r: 8 + i * 8, to: 120, t: -i * .08, life: .6, c: '#ff7a5a', soft: true }); return true; },
    draw(z, m, x, y, k) { ctx.strokeStyle = `rgba(255,120,90,${k * .8})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 20, 34 * (1 - k) + 8, 30 * (1 - k) + 7, 0, 0, TAU); ctx.stroke(); },
  },
};
BOSS_MOVES.roots = { // 地面から根が一列に突き出す。主人公のいる方へ伸びる
  ok: () => true, wind(z, m) { if (z.tm > .3 || !z.line) { const a = atan2(G.pl.y - z.y, G.pl.x - z.x); z.line = Array.from({ length: m.n }, (_, i) => [z.x + cos(a) * (34 + i * 31), z.y + sin(a) * (34 + i * 31)]); z.out = 0; } },
  act(z, m) { while (z.out < m.n && z.out <= (m.time - z.tm) / m.time * m.n) { const [x, y] = z.line[z.out++]; z.thorns.push({ x, y, t: 0 }); hitPl(x, y, m.r - 3, m.dmg); bossBump(x, y, m.r); dust(x, y); G.shake = max(G.shake, 3); SND.snap(); } if (z.tm <= 0) z.line = null; },
  draw(z, m, x, y, k, cx, cy) { if (z.line) for (const [a, b] of z.line) for (const [r, c] of [[m.r, .2], [m.r * k, .32]]) { ctx.fillStyle = `rgba(255,60,50,${c})`; ctx.beginPath(); ctx.ellipse(a - cx, b - cy, r, r * .85, 0, 0, TAU); ctx.fill(); } },
};
BOSS_MOVES.toss = { // 大玉や雪玉を投げる。落ちる場所は地面に出る。缶に当たると爆発する
  ok: (z, d) => d > 40, wind: (z, m, tx, ty) => BOSS_MOVES.spit.wind(z, m, tx, ty),
  act(z, m) { for (const [x, y] of z.spots) { hitPl(x, y, m.r - 4, m.dmg); bossBump(x, y, m.r); G.rings.push({ x, y, r: 6, to: m.r, t: 0, life: .3, c: m.c[0] }); for (let i = 0; i < 9; i++) { const a = rnd(0, TAU), s = rnd(40, 130); G.parts.push({ k: 2, cols: m.c, x, y: y - 4, vx: cos(a) * s, vy: sin(a) * s - 30, r: 2 + (i & 1), g: 160, t: 0, life: rnd(.3, .6) }); } } z.spots = null; G.shake = 7; SND.boom(1); return true; },
  draw(z, m, x, y, k, cx, cy) { if (z.spots) for (const [a, b] of z.spots) { for (const [r, c] of [[m.r, .2], [m.r * k, .32]]) { ctx.fillStyle = `rgba(255,60,50,${c})`; ctx.beginPath(); ctx.ellipse(a - cx, b - cy, r, r * .85, 0, 0, TAU); ctx.fill(); } } },
  air(z, m, k, cx, cy) { if (z.spots) for (const [a, b] of z.spots) { const q = min(1, k * 1.15), X = z.x + (a - z.x) * q - cx, Y = z.y - 40 + (b - z.y + 34) * q - sin(q * PI) * 70 - cy; m.c.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(round(X) - i * 2, round(Y) - i * 2, 8 - i * 3, 0, TAU); ctx.fill(); }); } },
};
function nextPhase(z, ph) { // 形態が変わる：雄叫びで仲間を呼び、攻撃の種類が変わる
  bossRest(z, 1.5); G.pl.hp = min(G.s.hpMax, G.pl.hp + (z.d.heal || 0)); z.hold = 0; z.mv = null; z.line = z.spots = null; for (let i = 0; i < ph.n; i++) spawnFar(); banner('姿が変わった！' + BOSS_FORM.name[z.phase]); hint(ph.hint); z.morph = 1.2; txt($('bossN'), z.d.name + BOSS_FORM.name[z.phase]); $('bossb').className = 'ph f' + z.phase; G.flashes.push({ x: z.x, y: z.y - 30, r: 190, t: 0, life: .9 }); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, s = rnd(80, 190); G.parts.push({ k: 2, cols: z.phase > 1 ? ['#fff6c0', '#ff5a2a', '#7a0a1e'] : ['#e8ffc0', '#8af03a', '#1f6a34'], x: z.x, y: z.y - 34, vx: cos(a) * s, vy: sin(a) * s - 50, g: 180, r: 3, t: 0, life: rnd(.6, 1.1) }); } SND.roar(); G.shake = 10; z.flash = .3;
  for (let i = 0; i < 3; i++) G.rings.push({ x: z.x, y: z.y - 20, r: 8 + i * 8, to: 150, t: -i * .08, life: .7, c: '#ff5a9a', soft: true });
}
const dust = (x, y) => G.parts.push({ k: 0, x, y, vx: rnd(-20, 20), vy: rnd(-16, 4), r: rnd(3, 6), t: .7, life: 1.1 });

function stepBoss(z, dt, lures) {
  const p = G.pl, d = z.d; z.flash -= dt; z.atk -= dt; z.stun -= dt; if (z.morph > 0) z.morph -= dt; if (z.phase && random() < 9 * dt) G.parts.push({ k: 2, cols: z.phase > 1 ? ['#fff0a8', '#ff6a2a', '#a81a2c'] : ['#d8ff9a', '#8af03a', '#2f7a42'], x: z.x + rnd(-40, 40), y: z.y - rnd(10, 80), vx: 0, vy: z.phase > 1 ? -46 : -20, g: 0, r: 2, t: 0, life: .8 }); z.x += z.kx * dt; z.y += z.ky * dt; z.kx *= 1 - 7 * dt; z.ky *= 1 - 7 * dt;
  let tx = p.x, ty = p.y; z.lure = false; for (const o of lures) if (hypot(o.x - z.x, o.y - z.y) < lureOf(o).radius * G.s.siren) { tx = o.x; ty = o.y; z.lure = true; }
  const dx = tx - z.x, dy = ty - z.y, dist = hypot(dx, dy) || 1; z.tm -= dt; const ph = d.phases && d.phases[z.phase + 1]; for (const o of z.thorns) o.t += dt; z.thorns = z.thorns.filter(o => o.t < .5);
  if (ph && z.hp / d.hp <= ph.at) { z.phase++; nextPhase(z, ph); }
  near(z.x, z.y, d.r + 4, (o, e, ox, oy) => { if (o !== z) { const k = (d.r + 4 - e) / (e || 1) * .3; o.x += ox * k; o.y += oy * k; } });
  if (z.hold > 0) { z.hold -= dt; if (z.st !== 'stun') { z.st = 'walk'; z.mv = null; } return; } // 縛られると攻撃も止まる
  if (z.st === 'walk') {
    if (dist > 10) { z.x += dx / dist * z.sp * z.slow * dt; z.y += dy / dist * z.sp * z.slow * dt; } z.ph += dt * 4; if (abs(dx) > 3) z.face = dx > 0 ? 1 : -1;
    if (z.atk <= 0 && !z.lure && hypot(p.x - z.x, p.y - z.y) < d.r + 7) { z.atk = d.atkCd; hurtP(d.dmg); }
    if ((z.cd -= dt) <= 0) { const own = d.phases ? d.phases[z.phase].moves : Object.keys(d.moves), list = own.filter(k => k !== z.last && BOSS_MOVES[k].ok(z, dist, d.moves[k])), k = list[random() * list.length | 0]; if (k) { z.mv = k; z.last = own.length > 2 ? k : null; z.st = 'wind'; z.tm = d.moves[k].wind; z.n = d.moves[k].times || 1; SND.growl(); } else z.cd = .3; }
  } else if (z.st === 'wind') {
    const m = d.moves[z.mv]; BOSS_MOVES[z.mv].wind(z, m, tx, ty); if (z.mv === 'charge') z.face = cos(z.dir) >= 0 ? 1 : -1; if (z.tm <= 0) { z.st = 'act'; z.tm = m.time || 0; }
  } else if (z.st === 'act') {
    const m = d.moves[z.mv], done = BOSS_MOVES[z.mv].act(z, m, dt); if (z.st !== 'act') return;
    if (done || z.tm <= 0) { if (--z.n > 0) { z.st = 'wind'; z.tm = m.wind * .75; } else bossRest(z, d.rest); }
  } else if (z.tm <= 0) { z.st = 'walk'; z.cd = rnd(...d.gap); z.mv = null; }
}
function drawBossGround(cx, cy) { const z = G.boss; if (!z || z.dead) return; if (z.phase) { const x = round(z.x - cx), y = round(z.y - cy); ctx.strokeStyle = BOSS_FORM.aura[z.phase][0]; for (let i = 0; i < 3; i++) { const q = (G.t * .7 + i / 3) % 1; ctx.globalAlpha = (1 - q) * .7; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 34 + q * 34, 20 + q * 22, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; } for (const o of z.thorns) { const h = round(26 * min(1, o.t * 12) * min(1, (.5 - o.t) * 6)); if (h > 0) ctx.drawImage(ART.root, 0, 0, 18, h, round(o.x - cx) - 9, round(o.y - cy) + 4 - h, 18, h); } if (z.st !== 'wind') return; const m = z.d.moves[z.mv]; BOSS_MOVES[z.mv].draw(z, m, round(z.x - cx), round(z.y - cy), clamp(1 - z.tm / m.wind, 0, 1), cx, cy); }
function drawBossTop(cx, cy) { // 気絶の星と、画面の外にいるときの矢印
  const z = G.boss; if (!z || z.dead) return; const x = z.x - cx, y = z.y - cy, mv = z.st === 'wind' && BOSS_MOVES[z.mv]; if (mv && mv.air) mv.air(z, z.d.moves[z.mv], clamp(1 - z.tm / z.d.moves[z.mv].wind, 0, 1), cx, cy);
  const tall = (z.d.tall || 58) + (z.phase || 0) * 16; if (z.st === 'stun') for (let i = 0; i < 4; i++) { const a = G.t * 5 + i * PI / 2; ctx.fillStyle = i % 2 ? '#fff6d0' : '#ffd24a'; ctx.fillRect(round(x + cos(a) * 15) - 1, round(y - tall + sin(a) * 5) - 1, 3, 3); }
  if (x < -10 || y < 0 || x > VW + 10 || y > VH + 40) { const a = atan2(y - VH / 2, x - VW / 2), r = min((VW / 2 - 16) / max(.01, abs(cos(a))), (VH / 2 - 16) / max(.01, abs(sin(a)))); ctx.save(); ctx.translate(round(VW / 2 + cos(a) * r), round(VH / 2 + sin(a) * r)); ctx.rotate(a); for (const [c, o] of [['#0b0a14', 2], ['#ff4a3d', 0]]) { ctx.fillStyle = c; for (let i = 0; i < 9; i++) ctx.fillRect(-4 + i - o, -8 + i - o, 1 + o * 2, 17 - i * 2 + o * 2); } ctx.restore(); }
}
function bossDown(z) { G.bossEnd = 1.9; G.slow = .7; G.shake = 12; G.pl.inv = 9; $('banner').classList.remove('on'); bossDownLook(); SND.roar(); G.end = { x: z.x, y: z.y, n: 0 }; }
function stepBossEnd(dt) { // 倒すと大爆発が広がり、まわりのゾンビも吹き飛ぶ
  buildGrid(); // 直前に倒れた敵が消えて番号がずれているので、作り直してから爆発させる
  G.bossEnd -= dt; const e = G.end; finishFx(e, 1.9 - G.bossEnd); if (1.9 - G.bossEnd > e.n * .16 && e.n < 9) { const a = e.n * 2.4, r = e.n * 13; e.n++; explode(e.x + cos(a) * r, e.y + sin(a) * r * .8, 'boss', e.chain = e.chain || { n: 0, kills: 0, t: 0, label: 'ボス撃破' }); } if (G.bossEnd > 0) return;
  if (!G.df.endless) return finish('boss');
  G.boss = null; G.bossN++; G.bossT = G.t + G.df.bossEvery; G.pl.inv = 1; G.pl.hp = min(G.s.hpMax, G.pl.hp + 25); $('app').classList.remove('boss'); banner('さらに強くなる…'); // エンドレスは続く
}
