'use strict';
// 武器・置く罠・固定ギミックの動き。数値は data.js。名前をそろえてここに足せば増やせる。
// G.s は強化で変わるステータス（data.js の stats）。

// ---------- ★の課題 ----------
// win が true のものは結果が出てから、それ以外は戦闘中に達成した時点で決まる
const MISSION_TEST = {
  boss: { win: true, ok: (n, r) => r === 'boss' }, hp: { win: true, ok: (n, r) => !!r && G.pl.hp / G.s.hpMax * 100 >= n },
  haul: { win: true, ok: (n, r) => r === 'escape' && G.town.load >= n }, early: { win: true, ok: (n, r) => r === 'escape' && !G.town.surge },
  chain: { ok: n => G.st.chain >= n }, best: { ok: n => G.st.best >= n }, gas: { ok: n => G.st.gas >= n }, train: { ok: n => G.st.train >= n }, merry: { ok: n => G.st.merry >= n }, slide: { ok: n => G.st.slide >= n },
};
function checkMissions(result) { // 達成ぐあいを G.star（ビット）に入れる
  if (G.df.endless) return;
  G.stage.missions.forEach(([k, n, text], i) => { const t = MISSION_TEST[k]; if (G.star & 1 << i || t.win && result === undefined || !t.ok(n, result)) return; G.star |= 1 << i; if (result === undefined && !(starsOf(sel.stage, sel.diff) & 1 << i)) { hint('★ 達成！ ' + text); SND.level(); } });
}

// 一時停止の画面に出す、★の条件と今の進みぐあい
const MISSION_NOW = {
  boss: () => G.boss ? `ボスのHP あと${Math.ceil(max(0, G.boss.hp) / G.boss.max * 100)}%` : 'ボスはまだ来ていない', hp: () => `今のHP ${floor(G.pl.hp / G.s.hpMax * 100)}%`, haul: n => `今の荷物 ${G.town.load}/${n}`,
  early: () => { const t = Math.ceil(G.town.time - G.t); return G.town.surge ? '大群が来てしまった' : `大群まで あと${floor(t / 60)}分${t % 60}秒`; },
};
function paintAims() {
  const B = $('aims'); B.textContent = ''; if (lesson) return; const row = (s, a, b, c) => { const e = el('div', c); e.append(el('b', '', s + a), el('span', '', b)); B.append(e); };
  if (daily) return row('', '達成の条件：' + dailyGoal(sel.stage), '今日の任務に★はない', ''); if (G.df.endless) return row('', '倒れるまで生き残れ！', 'エンドレスに★はない', '');
  G.stage.missions.forEach(([k, n, text], i) => { const had = starsOf(sel.stage, sel.diff) & 1 << i, now = G.star & 1 << i; row(had || now ? '★' : '☆', text, had ? '達成ずみ' : now ? '達成！ 戦闘が終わると記録' : MISSION_NOW[k] ? MISSION_NOW[k](n) : `今 ${G.st[k]}/${n}`, had || now ? 'got' : ''); });
}

// ---------- 武器 ----------
// fire(p, t, d, w) : p=主人公 t=狙う敵 d=距離 w=数値（射程は強化ずみ）
const inCone = (p, w, fn) => near(p.x, p.y, w.range, (z, d, dx, dy) => { let e = abs(atan2(dy, dx) - p.aim); if (e > PI) e = TAU - e; if (e < w.arc || d < 12) fn(z, d, dx, dy); });
const muzzle = (p, r = 46) => { p.muzzle = .07; G.flashes.push({ x: p.x + cos(p.aim) * 14, y: p.y - 6 + sin(p.aim) * 14, r, t: 0, life: .1 }); };
const muzzleOn = (p, r) => { // 火炎放射器・冷凍銃用。撃っている間は同じ光を続ける（1発ごとに光らせるとチカチカする）
  p.muzzle = .07; let o = G.flashes.find(o => o.hold); if (!o) G.flashes.push(o = { hold: true, life: .3 }); Object.assign(o, { x: p.x + cos(p.aim) * 14, y: p.y - 6 + sin(p.aim) * 14, r, t: 0 });
};
function ignite(z, t, dps, spread, src = 'gun') { z.burnSrc = src; if (z.dead) return; z.burn = max(z.burn, t); z.burnDps = dps; z.spread = spread; }
function zap(x, y, x2, y2) { // 稲妻のギザギザ
  const n = max(2, round(hypot(x2 - x, y2 - y) / 9)), pts = [[x, y]]; for (let i = 1; i < n; i++) pts.push([x + (x2 - x) * i / n + rnd(-4, 4), y + (y2 - y) * i / n + rnd(-4, 4)]); pts.push([x2, y2]); G.bolts.push({ pts, t: 0, life: .16 });
}
const WEAPON_LOGIC = {
  shotgun(p, t, d, w) {
    muzzle(p); const hit = []; inCone(p, w, (z, d, dx, dy) => hit.push([d, z, dx, dy]));
    hit.sort((m, n) => m[0] - n[0]).slice(0, w.maxHit).forEach(([d, z, dx, dy]) => hurtZ(z, w.dmg * G.s.dmg * (d < w.range * .5 ? 1.4 : 1), 'gun', dx / (d || 1) * w.knock, dy / (d || 1) * w.knock));
    for (let i = 0; i < 6; i++) { const b = p.aim + rnd(-w.arc, w.arc) * .8, r = w.range * rnd(.7, 1); G.tracers.push({ x: p.x + cos(b) * 13, y: p.y - 8 + sin(b) * 13, x2: p.x + cos(b) * r, y2: p.y - 8 + sin(b) * r, t: 0, life: .07 }); }
    G.shake = max(G.shake, 1.2); SND.shot();
  },
  flame(p, t, d, w) {
    muzzleOn(p, 60); const hit = []; inCone(p, w, (z, d) => hit.push([d, z]));
    hit.sort((m, n) => m[0] - n[0]).slice(0, w.maxHit).forEach(([, z]) => { ignite(z, w.burn, w.burnDps * G.s.dmg, w.spread); dot(z, w.dmg * G.s.dmg, 'gun'); });
    if ((p.trail = (p.trail || 0) - w.cd) <= 0 && G.clouds.length < 24) { p.trail = w.trail; const r = min(d + 6, w.range * .9), b = p.aim + rnd(-.2, .2); addCloud('flame', p.x + cos(b) * r, p.y + sin(b) * r); } // 地面に火が残る
    for (let i = 0; i < 3; i++) { const b = p.aim + rnd(-w.arc, w.arc) * .7, s = w.range * rnd(2.6, 3.4); G.parts.push({ k: 0, x: p.x + cos(p.aim) * 14, y: p.y - 7 + sin(p.aim) * 14, vx: cos(b) * s, vy: sin(b) * s, r: rnd(3, 6), t: .05, life: rnd(.3, .48) }); }
    SND.flame();
  },
  rocket(p, t, d, w) {
    muzzle(p, 60); G.shots.push({ x: p.x + cos(p.aim) * 14, y: p.y - 7 + sin(p.aim) * 14, vx: cos(p.aim) * w.speed, vy: sin(p.aim) * w.speed, a: p.aim, left: w.range * 1.15, blast: w.blast, min: w.minRange });
    G.shake = max(G.shake, 1.5); SND.shot();
  },
  tesla(p, t, d, w) {
    muzzle(p); let x = p.x + cos(p.aim) * 16, y = p.y - 8 + sin(p.aim) * 16, cur = t, dmg = w.dmg * G.s.dmg; const seen = new Set();
    for (let i = 0; i <= w.jumps && cur; i++) {
      seen.add(cur); zap(x, y, cur.x, cur.y - 9); x = cur.x; y = cur.y - 9; if (!cur.boss) cur.stun = max(cur.stun, w.stun); hurtZ(cur, dmg, 'gun', 0, 0); dmg *= .92; G.flashes.push({ x, y, r: 26, t: 0, life: .16, c: 'blue' });
      let nx = null, bd = w.jump * G.s.range; near(cur.x, cur.y, bd, (z, e) => { if (!seen.has(z) && e < bd) { bd = e; nx = z; } }); cur = nx;
    }
    SND.zap();
  },
};
Object.assign(WEAPON_LOGIC, {
  magnet(p, t, d, w) { // まわりの敵を、狙った敵の所へ寄せ集める
    muzzle(p); let x = 0, y = 0, c = 0; near(t.x, t.y, w.pull, z => { x += z.x; y += z.y; c++; }); x /= c; y /= c; zap(p.x + cos(p.aim) * 16, p.y - 8 + sin(p.aim) * 16, x, y - 8); let n = 0;
    near(x, y, w.pull, (z, e, dx, dy) => { if (!z.boss) { const k = 6.6 / max(1, z.d.mass * .8); z.kx = -dx * k; z.ky = -dy * k; z.stun = max(z.stun, .2); } if (n++ < 9 || z === t) hurtZ(z, w.dmg * G.s.dmg, 'gun', 0, 0); });
    G.rings.push({ x, y, r: w.pull, to: 5, t: 0, life: .32, c: '#c79bff' }); G.flashes.push({ x, y, r: 40, t: 0, life: .2, c: 'blue' }); SND.zap(.7);
  },
  freeze(p, t, d, w) {
    muzzleOn(p, 40); const hit = []; inCone(p, w, (z, e) => hit.push([e, z]));
    hit.sort((m, n) => m[0] - n[0]).slice(0, w.maxHit).forEach(([, z]) => {
      z.chill = .5; z.burn = 0; if (!z.boss && !(z.ice > G.t)) { z.cold = (z.cold || 0) + w.cold / sqrt(z.d.mass); if (z.cold >= 1) { z.cold = 0; z.ice = G.t + w.hold; z.hold = max(z.hold, w.hold); z.weakT = z.ice; z.weak = w.weak; } } dot(z, w.dmg * G.s.dmg, 'gun');
    });
    for (let i = 0; i < 3; i++) { const b = p.aim + rnd(-w.arc, w.arc) * .7, s = w.range * rnd(2, 3); G.parts.push({ k: 2, x: p.x + cos(p.aim) * 14, y: p.y - 7 + sin(p.aim) * 14, vx: cos(b) * s, vy: sin(b) * s, r: 1 + (random() * 3 | 0), t: .05, life: rnd(.3, .5) }); }
    SND.flame();
  },
});
function updateShots(dt) { // ロケット弾
  for (const o of G.shots) {
    o.x += o.vx * dt; o.y += o.vy * dt; const m = hypot(o.vx, o.vy) * dt; o.left -= m; o.min -= m;
    if (random() < .6) G.parts.push({ k: 0, x: o.x - o.vx * .03, y: o.y - o.vy * .03, vx: 0, vy: 0, r: 2.6, t: .1, life: .4, pal: G.look.w && G.look.w.pal });
    let hit = o.left <= 0; if (o.min <= 0) near(o.x, o.y + 6, 9, () => { hit = true; });
    if (hit) { o.dead = true; explode(o.x, o.y + 5, o.blast); }
  }
  G.shots = G.shots.filter(o => !o.dead);
}

// ---------- ガスの雲。爆発か燃えている敵に触れると引火する ----------
function addCloud(type, x, y, chain) { G.clouds.push({ type, x, y, t: 0, fuse: -1, chain: chain || null }); }
function updateClouds(dt) {
  for (const o of G.clouds) {
    const d = DATA.clouds[o.type]; o.t += dt; o.r = d.r * (o.mod ? o.mod.r : 1) * G.s.blast * min(1, .35 + o.t * 1.6);
    const k0 = G.st.kills; near(o.x, o.y, o.r, z => { z.slow = min(z.slow, d.slow); if (d.blast && z.burn > 0 && o.t > d.arm && o.fuse < 0) o.fuse = .05; dot(z, d.dps * (o.dps || 1) * (d.src ? G.s.dmg : G.s.trap) * dt, d.src || 'trap'); }); if (d.blast) G.st.gas += G.st.kills - k0; if (o.type === 'molten') { G.st.molten += G.st.kills - k0; for (const q of G.gim) if (q.alive && q.fuse < 0 && q.z <= 0 && DATA.gimmicks[q.type].solid && hypot(q.x - o.x, q.y - o.y) < o.r) q.fuse = .1; }
    if (!G.demo && (d.self || o.type === 'gas') && hypot(G.pl.x - o.x, G.pl.y - o.y) < o.r * .85) { if (d.self) hurtP(d.self, o.type); else selfTip('gas'); } // ボスの毒は主人公にも効く
    if (o.fuse >= 0 && (o.fuse -= dt) <= 0) { o.dead = true; explode(o.x, o.y, d.blast, o.chain, o.mod); } else if (o.t > d.life) o.dead = true;
  }
  G.clouds = G.clouds.filter(o => !o.dead);
}

// ---------- 自分で置くもの ----------
function stepOn(o, d, dt, fn) { // 踏まれたら、敵が集まるまで少し待ってから発動
  if (o.age < d.arm) return;
  if (!(o.wake > 0)) { let hit = false; near(o.x, o.y, d.touch, () => { hit = true; }); if (hit) o.wake = d.wait; return; }
  let n = 0; near(o.x, o.y, 34, () => { n++; }); o.wake -= dt; if (n >= d.crowd || o.wake <= 0) { o.wake = 0; fn(); }
}
const wail = (o, d, dt, c, gap = .4) => { if ((o.tick = (o.tick || 0) - dt) <= 0) { o.tick = gap; o.hi = !o.hi; SND.siren(o.hi); G.rings.push({ x: o.x, y: o.y, r: 8, to: d.radius * G.s.siren * .6, t: 0, life: .9, c, soft: true }); } };
const PLACE_LOGIC = {
  siren: {
    update(o, d, dt) {
      if ((o.life -= dt) <= 0) { o.dead = true; return; }
      wail(o, d, dt, '#ff5a4a');
    },
    draw(o, x, y, d) { shadow(x, y, 6); if (o.life < 1.2 && floor(o.life * 12) % 2) return; ctx.drawImage(G.look.t.siren[o.hi ? 1 : 0], x - 10, y - 25); lifeBar(x, y, o.life / (d.life * G.s.siren), '#ff5a4a'); },
  },
  rcar: { // 走るサイレン。缶や端に当たると止まる
    init(o) { o.dir = G.pl.dir || 0; },
    update(o, d, dt) {
      if ((o.life -= dt) <= 0) { o.dead = true; return; } wail(o, d, dt, '#ffb03a'); if (o.stop || o.age > d.run) { o.stop = true; return; }
      const x = o.x + cos(o.dir) * d.speed * dt, y = o.y + sin(o.dir) * d.speed * dt;
      if (x < PAD || x > W - PAD || y < PAD + 8 || y > H - PAD || G.town && block[cellOf(x, y)] || o.age > .3 && G.gim.some(q => DATA.gimmicks[q.type].solid && q.alive && hypot(q.x - x, q.y - y) < 15)) { o.stop = true; return; } o.x = x; o.y = y;
    },
    draw(o, x, y, d) { shadow(x, y, 7); if (o.life < 1.2 && floor(o.life * 12) % 2) return; const im = G.look.t.rcar[o.hi ? 1 : 0], b = o.stop ? 0 : floor(G.t * 14) % 2; ctx.save(); ctx.translate(x, y - 15 - b); if (cos(o.dir) < 0) ctx.scale(-1, 1); ctx.drawImage(im, -11, 0); ctx.restore(); lifeBar(x, y, o.life / (d.life * G.s.siren), '#ffb03a'); },
  },
  beacon: { // そばにいると回復
    update(o, d, dt) { if ((o.life -= dt) <= 0) { o.dead = true; return; } wail(o, d, dt, '#7cf0b0', .5); const p = G.pl; if (hypot(p.x - o.x, p.y - o.y) < d.healR && p.hp < G.s.hpMax) { p.hp = min(G.s.hpMax, p.hp + d.heal * dt); if (random() < 5 * dt) G.parts.push({ k: 3, x: p.x + rnd(-7, 7), y: p.y - rnd(4, 18), vx: 0, vy: -26, r: 3, t: 0, life: .6 }); } },
    draw(o, x, y, d) { ctx.strokeStyle = 'rgba(124,240,176,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, d.healR, d.healR * .85, 0, 0, TAU); ctx.stroke(); shadow(x, y, 6); if (o.life < 1.2 && floor(o.life * 12) % 2) return; ctx.drawImage(G.look.t.beacon[o.hi ? 1 : 0], x - 9, y - 25); lifeBar(x, y, o.life / (d.life * G.s.siren), '#7cf0b0'); },
  },
  abomb: { // 投げて、集めて、爆発
    init(o) { const a = G.pl.dir || 0, L0 = DATA.places.abomb.toss; let L = L0; if (G.town) while (L > 0 && !sees(o.x, o.y, o.x + cos(a) * (L + 8), o.y + sin(a) * (L + 8))) L -= 8; o.x0 = o.x; o.y0 = o.y; o.x = clamp(o.x + cos(a) * L, PAD, W - PAD); o.y = clamp(o.y + sin(a) * L, PAD + 8, H - PAD); },
    update(o, d, dt) { if ((o.life -= dt) <= 0) { o.dead = true; explode(o.x, o.y, d.blast); return; } if (o.age > .35) wail(o, d, dt, '#ff7ad0', o.life < 1.2 ? .15 : .4); },
    draw(o, x, y, d) { const k = min(1, o.age / .35), X = round(x + (o.x0 - o.x) * (1 - k)), Y = round(y + (o.y0 - o.y) * (1 - k)); shadow(X, Y, 5); ctx.drawImage(G.look.t.abomb[o.hi ? 1 : 0], X - 8, Y - 15 - round(sin(k * PI) * 30)); if (k === 1) lifeBar(x, y, o.life / (d.life * G.s.siren), '#ff7ad0'); },
  },
  mine: {
    flat: true,
    update(o, d, dt) { if (o.fuse < 0) stepOn(o, d, dt, () => { o.fuse = d.fuse; }); else { SND.beep(); if ((o.fuse -= dt) <= 0) { o.dead = true; const c = o.chain || { n: 0, kills: 0, t: 0 }; explode(o.x, o.y, d.blast, c); if (G.s.twin) G.pend.push({ x: o.x, y: o.y, t: .5, key: 'mine', chain: c }); } } },
    draw(o, x, y) { ctx.drawImage(G.look.t.mine[o.fuse >= 0 ? floor(o.fuse * 20) % 2 : floor(o.age * (o.wake > 0 ? 9 : 2)) % 2], x - 7, y - 6); },
  },
  snare: {
    flat: true,
    update(o, d, dt) { if (o.fuse < 0) return stepOn(o, d, dt, () => { o.fuse = d.fuse; }); if ((o.fuse -= dt) <= 0) { o.dead = true; const r = d.r * G.s.blast; near(o.x, o.y, r, z => { const t = d.hold * (z.d.hold || 1); z.hold = max(z.hold, t); if (z.st !== 'stun') { z.weakT = G.t + t; z.weak = d.weak; } }); G.rings.push({ x: o.x, y: o.y, r: 6, to: r, t: 0, life: .4, c: '#cfe6ff' }); SND.snap(); } },
    draw(o, x, y) { ctx.drawImage(ART.snare, x - 9, y - 7 - (o.fuse >= 0 || o.wake > 0 ? floor(o.age * 16) % 2 : 0)); },
  },
  decoy: { // 小さな誘導。まわりの敵の数だけ早く壊れ、壊れるときに爆発する
    update(o, d, dt) { let n = 0; near(o.x, o.y, 22, () => { n++; }); o.life -= dt * (1 + n * d.bite); if (o.life <= 0) { o.dead = true; explode(o.x, o.y, d.blast); return; } if (o.life < 1.2) SND.beep(); if ((o.tick = (o.tick || 0) - dt) <= 0) { o.tick = .8; G.rings.push({ x: o.x, y: o.y, r: 6, to: d.radius * G.s.siren * .5, t: 0, life: .7, c: '#ffd24a', soft: true }); } },
    draw(o, x, y, d) { shadow(x, y, 5); if (o.life < 1.2 && floor(o.life * 12) % 2) return; ctx.drawImage(G.look.t.decoy, x - 9 + round(sin(G.t * 14)), y - 24); lifeBar(x, y, o.life / (d.life * G.s.siren), '#ffd24a'); },
  },
  pfence: {
    init(o) { o.own = true; const p = G.pl, v = abs(cos(p.aim)) > .7, L = DATA.places.pfence.len; o.v = v; o.len = L; if (v) { o.x += p.face * 12; o.y -= L / 2; } else { o.y += sin(p.aim) * 12; o.x -= L / 2; } GIMMICK_LOGIC.fence.init(o); },
    update(o, d, dt) { if ((o.life -= dt) <= 0) { o.dead = true; return; } GIMMICK_LOGIC.fence.update(o, d, dt); },
    draw(o, x, y) { if (o.life > 1.5 || floor(o.life * 12) % 2) GIMMICK_LOGIC.fence.draw(o, x, y); },
  },
  turret: {
    update(o, d, dt) {
      if ((o.life -= dt) <= 0) { o.dead = true; return; }
      let t = null, bd = d.range; near(o.x, o.y, d.range, (z, e) => { if (e < bd) { bd = e; t = z; } }); o.cd = (o.cd || 0) - dt; if (!t) return;
      o.aim = atan2(t.y - 2 - o.y, t.x - o.x); if (o.cd > 0) return; o.cd = d.rate;
      G.tracers.push({ x: o.x + cos(o.aim) * 13, y: o.y - 11 + sin(o.aim) * 13, x2: t.x, y2: t.y - 9, t: 0, life: .06 }); G.flashes.push({ x: o.x, y: o.y - 8, r: 30, t: 0, life: .07 }); SND.tick(); hurtZ(t, d.dmg * G.s.trap, 'trap', cos(o.aim) * 25, sin(o.aim) * 25);
    },
    draw(o, x, y, d) { shadow(x, y, 7); if (o.life < 1.5 && floor(o.life * 12) % 2) return; ctx.drawImage(ART.turret, x - 10, y - 16); ctx.save(); ctx.translate(x, y - 11); ctx.rotate(o.aim || 0); ctx.drawImage(ART.tgun, 0, -3); ctx.restore(); lifeBar(x, y, o.life / d.life, '#6fd4ff'); },
  },
};
const lifeBar = (x, y, k, c) => { ctx.fillStyle = '#0b0a14'; ctx.fillRect(x - 9, y + 3, 18, 3); ctx.fillStyle = c; ctx.fillRect(x - 8, y + 4, round(16 * clamp(k, 0, 1)), 1); };

// ---------- 固定ギミック ----------
// 起爆や誘爆で反応する缶（ドラム缶・ガスタンク）は共通の動き
const canister = (art, w, h, onBlow) => ({
  init(o) { Object.assign(o, { alive: true, fuse: -1, chain: null, wait: 0, z: 0 }); },
  update(o, d, dt) {
    if (o.alive) { if (o.z > 0) o.z = max(0, o.z - 260 * dt); if (o.fuse >= 0 && (o.fuse -= dt) <= 0) { o.alive = false; o.wait = d.respawn / G.s.refill * (1 - gup(o.type, 'wait')); onBlow(o, d); } }
    else if ((o.wait -= dt) <= 0) Object.assign(o, { alive: true, fuse: -1, chain: null, z: 90 });
  },
  draw(o, x, y, d, tg) {
    if (!o.alive) return; if (o.z > 0) { shadow(x, y, 5); y -= o.z; } else shadow(x, y, 7);
    ctx.drawImage(G.look.t[art], x - (w >> 1), y - h + 3); if (o.fuse >= 0) { ctx.globalAlpha = .7; ctx.drawImage(ART.puff[0][7], x - 8, y - 16); ctx.globalAlpha = 1; } if (tg) reticle(x, y - 8);
  },
});
const gup = (k, f) => glv(k) * ((DATA.fixTraps[k] || { up: {} }).up[f] || 0); // 固定の罠の強化の伸び
const GIMMICK_LOGIC = {
  barrel: canister('barrel', 16, 20, (o, d) => { const c = o.chain || { n: 0, kills: 0, t: 0 }, mod = { dmg: 1 + gup('barrel', 'dmg'), r: 1 + gup('barrel', 'r') }; explode(o.x, o.y, d.blast, c, mod); if (glv('barrel') >= 5) G.pend.push({ x: o.x, y: o.y, t: .45, key: d.blast, chain: c, mod }); }),
  ice: canister('ice', 18, 22, (o, d) => { // 凍らせて、受けるダメージをふやす
    const r = 1 + gup('ice', 'r'), hold = d.hold + gup('ice', 'hold'), R = DATA.blasts.ice.r * r * G.s.blast; explode(o.x, o.y, d.blast, o.chain, { dmg: 1, r }); SND.gas();
    near(o.x, o.y, R, z => { z.burn = 0; z.chill = hold; if (z.boss) return; z.ice = G.t + hold; z.hold = max(z.hold, hold); z.weakT = z.ice; z.weak = glv('ice') >= 5 ? 2.2 : d.weak; }); G.rings.push({ x: o.x, y: o.y, r: 6, to: R, t: 0, life: .5, c: '#a8ecff' });
  }),
  jet: { // いちばん近い敵の方へ炎を吹く
    init(o) { o.t = random() * 2; o.a = -PI / 2; o.fire = 0; },
    update(o, d, dt) {
      const R = d.range * (1 + gup('jet', 'r')), y = o.y - 6; if (o.fire <= 0) { if ((o.t += dt * (glv('jet') >= 5 ? 1.85 : 1)) < d.cycle - d.on) return; let b = null, bd = R * .95; near(o.x, y, R, (z, e) => { if (e < bd) { bd = e; b = z; } }); if (!b) return; o.a = atan2(b.y - y, b.x - o.x); o.fire = d.on; o.t = 0; }
      o.fire -= dt; const inside = (dx, dy, e) => { let a = abs(atan2(dy, dx) - o.a); if (a > PI) a = TAU - a; return a < d.arc || e < 10; }; near(o.x, y, R, (z, e, dx, dy) => { if (!inside(dx, dy, e)) return; ignite(z, d.burn, d.burnDps * G.s.trap, d.spread, 'trap'); dot(z, d.dps * (1 + gup('jet', 'dps')) * G.s.trap * dt, 'trap'); });
      const px = G.pl.x - o.x, py = G.pl.y - y, e = hypot(px, py); if (!G.demo && e < R * .85 && inside(px, py, e)) hurtP(d.self, 'jet'); if (random() < 26 * dt && G.parts.length < 380) { const a = o.a + rnd(-d.arc, d.arc) * .7, s = R * rnd(2.3, 3); G.parts.push({ k: 0, x: o.x + cos(o.a) * 9, y: y + sin(o.a) * 9, vx: cos(a) * s, vy: sin(a) * s, r: rnd(3, 6), t: .05, life: rnd(.3, .48) }); } SND.flame();
    },
    draw(o, x, y) { shadow(x, y, 8); ctx.drawImage(ART.jet[o.fire > 0 || o.t > 2 && floor(G.t * 8) % 2 ? 1 : 0], x - 11, y - 17); },
    light(o, lit, hole) { if (o.fire > 0) { if (hole) hole(o.x + cos(o.a) * 36, o.y + sin(o.a) * 36, 70, .9); else lit(ART.light.warm, o.x + cos(o.a) * 34, o.y + sin(o.a) * 34, 52, .6); } else if (hole) hole(o.x, o.y - 8, 20, .7); },
  },
  magnet: { // 音にだまされない敵も引き寄せる
    init(o) { o.t = random() * 4; o.pow = 0; },
    update(o, d, dt) {
      const R = d.radius * (1 + gup('magnet', 'r')); if (o.pow <= 0) { if ((o.t += dt) < d.cycle - d.on) return; let n = 0; near(o.x, o.y, R, () => { n++; }); if (n < 3) return; o.pow = d.on; o.t = 0; }
      o.pow -= dt; const v = d.pull * (1 + gup('magnet', 'pull')); near(o.x, o.y, R, (z, e, dx, dy) => { if (z.boss || e < 13) return; const k = v / sqrt(z.d.mass) / (e || 1); z.x -= dx * k * dt; z.y -= dy * k * dt; z.slow = min(z.slow, .35); });
      if ((o.tick = (o.tick || 0) - dt) <= 0) { o.tick = .35; G.rings.push({ x: o.x, y: o.y, r: R, to: 8, t: 0, life: .5, c: '#c79bff', soft: true }); SND.zap(.3); } if (o.pow <= 0 && glv('magnet') >= 5) explode(o.x, o.y, 'magnet');
    },
    draw(o, x, y) { shadow(x, y, 8); ctx.drawImage(ART.magnet[o.pow > 0 ? 1 : 0], x - 12 + (o.pow > 0 ? floor(G.t * 30) & 1 : 0), y - 23); },
    light(o, lit, hole) { if (hole) hole(o.x, o.y - 10, o.pow > 0 ? 60 : 22, .7); else if (o.pow > 0) lit(ART.light.blue, o.x, o.y - 12, 50, .5); },
  },
  wreck: canister('wreck', 34, 24, (o, d) => explode(o.x, o.y, d.blast, o.chain)),
  bell: { // 撃つ（または爆風を受ける）と鳴り、群れを集める
    init(o) { Object.assign(o, { alive: true, fuse: -1, chain: null, wait: 0, on: 0, z: 0 }); },
    update(o, d, dt) {
      if (o.alive) { if (o.fuse >= 0 && (o.fuse -= dt) <= 0) { o.alive = false; o.on = d.ring; } }
      else if (o.on > 0) { o.on -= dt; wail(o, d, dt, '#ffd24a', .3); if (o.on <= 0) o.wait = d.respawn; }
      else if ((o.wait -= dt) <= 0) Object.assign(o, { alive: true, fuse: -1, chain: null });
    },
    draw(o, x, y, d, tg) { shadow(x, y, 5); const s = o.on > 0 ? (floor(G.t * 24) & 1) : 0; ctx.globalAlpha = o.alive || o.on > 0 ? 1 : .45; ctx.drawImage(ART.bell[o.on > 0 && o.hi ? 1 : 0], x - 9 + s, y - 27); ctx.globalAlpha = 1; if (o.on > 0) lifeBar(x, y, o.on / d.ring, '#ffd24a'); if (tg) reticle(x, y - 18); },
  },
  gas: canister('gas', 18, 22, (o, d) => { // 誘爆で割れたときは、連鎖を引き継いですぐ引火する
    addCloud(d.cloud, o.x, o.y, o.chain); const c = G.clouds[G.clouds.length - 1]; c.mod = { dmg: 1 + gup('gas', 'dmg'), r: 1 + gup('gas', 'r') }; if (glv('gas') >= 5) c.dps = 4; if (o.chain) c.fuse = .3; SND.gas();
  }),
  fence: { // 触れている間ダメージと足止め。主人公もしびれる
    init(o) { o.x2 = o.x + (o.v ? 0 : o.len); o.y2 = o.y + (o.v ? o.len : 0); o.tick = 0; },
    update(o, d, dt) {
      const on = (z, m) => o.v ? abs(z.x - o.x) < m && z.y > o.y - 3 && z.y < o.y2 + 3 : abs(z.y - o.y) < m && z.x > o.x - 3 && z.x < o.x2 + 3;
      let n = 0; for (const z of G.zs) if (!z.dead && on(z, 6)) { n++; z.slow = min(z.slow, d.slow); dot(z, d.dps * (1 + (o.own ? 0 : gup('fence', 'dps'))) * G.s.trap * dt, 'trap'); if (!z.boss && glv('fence') >= 5 && random() < .9 * dt) z.stun = max(z.stun, .6); if (random() < 5 * dt) { zap(z.x, z.y - 14, z.x + rnd(-6, 6), z.y); } }
      if (n && (o.tick -= dt) <= 0) { o.tick = .35; SND.zap(.4); }
      if (n && (o.arc = (o.arc || 0) - dt) <= 0) { // 放電：柵にふれた敵から、近くの敵へ電気が飛ぶ
        o.arc = d.arcEvery; const mx = (o.x + o.x2) / 2, my = (o.y + o.y2) / 2, k = d.arcDmg * (1 + (o.own ? 0 : gup('fence', 'dps'))) * G.s.trap; let m = 0;
        for (const z of G.zs) { if (m >= d.arcN) break; const X = clamp(z.x, o.x, o.x2), Y = clamp(z.y, o.y, o.y2), e = hypot(z.x - X, z.y - Y); if (z.dead || e < 6 || e > d.arcR) continue; m++; zap(X, Y - 11, z.x, z.y - 8); if (!z.boss) z.stun = max(z.stun, d.stun); hurtZ(z, k, 'trap', 0, 0); }
        if (m) { G.flashes.push({ x: mx, y: my - 8, r: 60, t: 0, life: .18, c: 'blue' }); SND.zap(.8); }
      } if (!G.demo && d.self && on(G.pl, 5)) hurtP(d.self, 'fence');
    },
    draw(o, x, y) {
      const q = (a, b) => { shadow(a, b, 3); ctx.drawImage(ART.post, a - 4, b - 16); }, X = round(x + o.x2 - o.x), Y = round(y + o.y2 - o.y), f = floor(G.t * 14 + o.x) % 5;
      q(x, y); ctx.lineWidth = 1; for (const h of [13, 8]) { ctx.strokeStyle = f === h % 5 ? '#ffffff' : '#6fd4ff'; ctx.beginPath(); ctx.moveTo(x, y - h); const n = 7; for (let i = 1; i < n; i++) ctx.lineTo(x + (X - x) * i / n + (o.v ? rnd(-1.6, 1.6) : 0), y - h + (Y - y) * i / n + (o.v ? 0 : rnd(-1.6, 1.6))); ctx.lineTo(X, Y - h); ctx.stroke(); } q(X, Y);
    },
    light(o, lit, hole) { const n = 2; for (let i = 0; i <= n; i++) { const x = o.x + (o.x2 - o.x) * i / n, y = o.y + (o.y2 - o.y) * i / n; if (hole) hole(x, y - 6, 34, .7); else lit(ART.light.blue, x, y - 8, 26, .3); } },
  },
  spikes: { // 決まった間隔で飛び出す。出る直前に赤く光る
    init(o) { o.t = random() * DATA.gimmicks.spikes.cycle; },
    update(o, d, dt) {
      o.t += dt * (glv('spikes') >= 5 && o.t > d.up ? 2 : 1); if (o.t < d.cycle) return; o.t -= d.cycle; let n = 0; const inside = z => abs(z.x - o.x) < d.w / 2 + 2 && abs(z.y - o.y) < d.h / 2 + 2;
      near(o.x, o.y, 32, z => { if (inside(z)) { n++; if (!z.boss) z.hold = max(z.hold, d.hold); hurtZ(z, d.dmg * (1 + gup('spikes', 'dmg')) * G.s.trap, 'trap', rnd(-10, 10), -20); } }); if (n) SND.snap(); if (inside(G.pl)) hurtP(d.self, 'spikes');
    },
    draw(o, x, y, d) { ctx.drawImage(ART.spikes[o.t < d.up ? 2 : o.t > d.cycle - .55 ? 1 : 0], x - 22, y - 19); },
  },
  merry: { // メリーゴーランド。撃つ（または爆風を受ける）と音楽で群れを集めながら回り、近くの敵をはね飛ばす
    init(o) { Object.assign(o, { alive: true, fuse: -1, chain: null, wait: 0, on: 0, z: 0, a: 0, v: 0 }); },
    update(o, d, dt) {
      if (o.alive) { if (o.fuse >= 0 && (o.fuse -= dt) <= 0) { o.alive = false; o.on = d.run; o.chain = o.chain || { n: 1, kills: 0, t: 0, label: 'メリーゴーランドで' }; } }
      else if (o.on > 0) {
        o.on -= dt; wail(o, d, dt, '#ff9ad8', .3); let n = 0; const c = o.chain; if (!G.chains.includes(c)) G.chains.push(c); c.t = 0; const k0 = c.kills;
        near(o.x, o.y, d.hit, (z, e, dx, dy) => { if (z.hitT > G.t) return; z.hitT = G.t + .45; n++; const q = 1 / (e || 1), s = rnd(130, 230); hurtZ(z, d.dmg * G.s.trap * (z.d.merry || 1), 'trap', (dx * q * .8 - dy * q) * s, (dy * q * .8 + dx * q) * s, c); });
        if (n) { G.st.merry += c.kills - k0; G.st.best = max(G.st.best, c.kills); G.shake = max(G.shake, 3); SND.snap(); }
        if (o.on <= 0) { showChain(c); o.wait = d.respawn / G.s.refill; o.chain = null; }
      } else if ((o.wait -= dt) <= 0) Object.assign(o, { alive: true, fuse: -1, chain: null });
      o.v += ((o.on > 0 ? 7 : 0) - o.v) * dt * 2.5; o.a += o.v * dt;
      const R = d.body, safe = o.on > 0 ? d.hit : R; near(o.x, o.y, R, (z, e, dx, dy) => { const m = R / (e || 1); z.x = o.x + dx * m; z.y = o.y + dy * m; const s = dx * (G.pl.y - o.y) - dy * (G.pl.x - o.x) > 0 ? .5 : -.5; z.x -= dy / R * s; z.y += dx / R * s; });
      const p = G.pl, dx = p.x - o.x, dy = p.y - o.y, e = hypot(dx, dy); if (!G.demo && e < safe && e > 0) { const m = max(R, min(safe, e + 90 * dt)) / e; p.x = o.x + dx * m; p.y = o.y + dy * m; } // 主人公はけがをせず、外へ押し出される
    },
    draw(o, x, y, d, tg) {
      ctx.fillStyle = 'rgba(8,6,20,.45)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 34, 17, 0, 0, TAU); ctx.fill(); if (o.on > 0) { ctx.strokeStyle = 'rgba(255,154,216,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, d.hit, d.hit * .85, 0, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = o.alive || o.on > 0 ? 1 : .6; ctx.drawImage(ART.merry[1], x - 32, y - 12); const h = [0, 1, 2, 3, 4, 5].map(i => { const a = o.a + i * PI / 3; return [sin(a), cos(a), i]; }).sort((a, b) => a[0] - b[0]);
      for (const [s, c, i] of h) { const X = round(x + c * 23), Y = round(y - 6 + s * 8 + sin(o.a * 3 + i * 2) * 3); ctx.fillStyle = '#ffd24a'; ctx.fillRect(X, y - 38 + round(s * 5), 1, Y - y + 38 - round(s * 5)); ctx.drawImage(ART.horse[(i % 3) * 2 + (s > 0 ? 0 : 1)], X - 8, Y - 15); }
      ctx.drawImage(ART.merry[2], x - 36, y - 62); if (o.on > 0) for (let i = 0; i < 9; i++) { ctx.fillStyle = (i + floor(G.t * 8)) % 2 ? '#fff6c8' : '#ff5a8a'; ctx.fillRect(x - 33 + i * 8, y - 35, 2, 2); } ctx.globalAlpha = 1; if (o.on > 0) lifeBar(x, y + 10, o.on / d.run, '#ff9ad8'); if (tg) reticle(x, y - 22);
    },
    light(o, lit, hole) { if (hole) hole(o.x, o.y - 20, o.on > 0 ? 130 : 56, o.on > 0 ? 1 : .7); else if (o.on > 0) lit(ART.light.warm, o.x, o.y - 24, 80, .4); },
  },
  slide: { // 雪庇（せり出した雪）。撃つか爆風で崩れ、下の通り道をなだれが流れる
    init(o) { Object.assign(o, { alive: true, fuse: -1, chain: null, wait: 0, z: 0, run: -1 }); }, at: o => o.run >= 0 ? o.run + 8 : o.y,
    update(o, d, dt) {
      if (o.alive) { if (o.fuse >= 0 && (o.fuse -= dt) <= 0) { o.alive = false; o.warn = d.warn; o.run = o.y; o.chain = o.chain || { n: 1, kills: 0, t: 0, label: 'なだれで' }; SND.rush(); if (!G.demo) banner('なだれが来る ↓'); } return; }
      if (o.run < 0) { if ((o.wait -= dt) <= 0) Object.assign(o, { alive: true, fuse: -1, chain: null }); return; }
      if (o.warn > 0) { o.warn -= dt; G.shake = max(G.shake, 1.5); return; }
      o.run += d.speed * dt; const y1 = o.run + 14, y0 = y1 - d.len, c = o.chain, k0 = c.kills; if (!G.chains.includes(c)) G.chains.push(c); c.t = 0; let n = 0; G.shake = max(G.shake, 3); SND.train();
      for (const z of G.zs) if (!z.dead && abs(z.x - o.x) < d.half + z.d.r && z.y > y0 && z.y < y1 && !(z.hitT > G.t)) { z.hitT = G.t + 1; n++; z.burn = 0; z.chill = 3; hurtZ(z, d.dmg * G.s.trap * (z.d.slide || 1), 'trap', rnd(-60, 60), rnd(160, 300), c); }
      for (const q of G.gim) if (q !== o && DATA.gimmicks[q.type].solid && q.alive && q.fuse < 0 && q.z <= 0 && abs(q.x - o.x) < d.half + 4 && q.y > y0 && q.y < y1) { q.fuse = .05; q.chain = c; }
      if (n) { G.st.slide += c.kills - k0; G.st.best = max(G.st.best, c.kills); showChain(c); }
      const p = G.pl; if (!G.demo && abs(p.x - o.x) < d.half + 3 && p.y > y0 && p.y < y1) { hurtP(d.self); p.x = p.x < o.x ? o.x - d.half - 6 : o.x + d.half + 6; }
      if (G.parts.length < 330) for (let i = 0; i < 2; i++) G.parts.push({ k: 0, pal: snowPuff, x: o.x + rnd(-d.half, d.half), y: min(o.run + rnd(-20, 10), H), vx: rnd(-40, 40), vy: rnd(-30, 60), r: rnd(5, 11), t: 0, life: rnd(.4, .8) });
      if (y0 > H) { o.run = -1; o.wait = d.respawn / G.s.refill; o.chain = null; }
    },
    draw(o, x, y, d) { // 通り道の印。崩れる直前は赤く点滅する
      const hot = o.fuse >= 0 || o.run >= 0 && o.warn > 0; if (hot && floor(G.t * 10) % 2) { ctx.fillStyle = 'rgba(255,60,50,.28)'; ctx.fillRect(x - d.half, y, d.half * 2, H); }
      if (o.alive) { ctx.fillStyle = 'rgba(40,70,120,.35)'; for (let i = 1; i < 9; i++) { const Y = y + i * 52 + 6; for (let j = 0; j < 6; j++) { ctx.fillRect(x - 7 + j, Y + j, 2, 2); ctx.fillRect(x + 6 - j, Y + j, 2, 2); } } }
    },
    drawTall(o, cx, y, d, tg, cy) {
      const x = round(o.x - cx); if (o.alive || o.warn > 0 && o.run >= 0) { ctx.drawImage(ART.cornice, x - 50 + (o.alive ? 0 : round(rnd(-1, 1))), round(o.y - cy) - 26); if (tg) reticle(x, round(o.y - cy) - 8); return; } if (o.run < 0) return;
      const Y = round(o.run - cy); for (let i = 0; i < 26; i++) { const k = i % 13, r = 13 - (i > 12 ? 4 : 0) + round(sin(G.t * 20 + i * 2) * 2), X = x - d.half + 5 + k * (d.half * 2 - 10) / 12, q = Y - (i > 12 ? 12 : 34) + round(sin(k * 1.7) * 5); ctx.fillStyle = i > 12 ? '#ffffff' : '#a8c4e4'; ctx.beginPath(); ctx.arc(round(X), q, r, 0, TAU); ctx.fill(); }
    },
    light(o, lit, hole, d) { if (!hole) return; if (o.run >= 0) hole(o.x, o.run - 10, 110, .9); else hole(o.x, o.y, 60, o.alive ? .6 : .3); },
  },
  train: { // 線路にいるものをまとめてひく。来る前に警告が光る
    init(o) { o.wait = 999; o.run = -1; }, // いつ来るかは event.js の railStep が決める
    update(o, d, dt) {
      if (o.run < 0) { const was = o.wait; o.wait -= dt; if (was > d.warn && o.wait <= d.warn) { SND.rush(); } if (o.wait <= d.warn && (o.tick = (o.tick || 0) - dt) <= 0) { o.tick = .4; o.hi = !o.hi; SND.bell(o.hi); } if (o.wait <= 0) { o.run = 0; o.cnt = 0; o.chain = { n: 1, kills: 0, t: 0, label: '列車で' }; G.chains.push(o.chain); } return; }
      o.run += (o.speed || d.speed) * dt; const nose = o.run, tail = o.run - (o.len || d.len), a = o.back ? W - nose : tail, b = o.back ? W - tail : nose; o.a = a; o.b = b; let n = 0;
      for (const z of G.zs) if (!z.dead && abs(z.y - o.y + 2) < d.half + z.d.r && z.x > a && z.x < b && !(z.hitT > G.t)) { z.hitT = G.t + 1; n++; hurtZ(z, d.dmg * G.s.trap * (z.d.train || 1), 'trap', (o.back ? -1 : 1) * rnd(160, 330), rnd(-90, 90), o.chain); }
      G.st.train += o.chain.kills - (o.cnt || 0); o.cnt = o.chain.kills;
      if (n) { o.chain.t = 0; G.shake = max(G.shake, 6); G.st.best = max(G.st.best, o.chain.kills); showChain(o.chain); SND.boom(1); } if (tail < W && nose > 0) { G.shake = max(G.shake, 2.5); SND.train(); }
      const p = G.pl; if (!G.demo && abs(p.y - o.y + 2) < d.half + 3 && p.x > a && p.x < b) { hurtP(d.self); p.y = p.y < o.y ? o.y - d.half - 6 : o.y + d.half + 4; }
      if (tail > W) { o.run = -1; o.wait = 999; }
    },
    draw(o, x, y, d) { // 警告：線路が赤く点滅
      if (o.run >= 0 || o.wait > 900) return; const near = o.wait <= d.warn; if (near ? floor(o.wait * 5) % 2 : floor(o.wait * 2) % 2) { ctx.fillStyle = near ? 'rgba(255,60,50,.28)' : 'rgba(255,190,60,.16)'; ctx.fillRect(0, y - 26, VW, 48); }
      ctx.fillStyle = '#ffe66b'; for (let i = -1; i < VW / 60 + 1; i++) { const X = round(i * 60 + (o.back ? -1 : 1) * (G.t * 90 % 60)); for (let j = 0; j < 7; j++) ctx.fillRect(X + (o.back ? j : -j), y - 2 - j, 3, 1), ctx.fillRect(X + (o.back ? j : -j), y - 2 + j, 3, 1); }
    },
    drawTall(o, cx, y, d) { if (o.run < 0) return; for (let i = 0, n = round((o.len || d.len) / 133); i < n; i++) ctx.drawImage(ART.car, round(o.a + i * 133 - cx), y - 30); },
    light(o, lit, hole, d) { if (o.run < 0) return; const x = o.back ? o.a : o.b; if (hole) { hole(x, o.y, 120, 1); for (let q = o.a + 100; q < o.b; q += 200) hole(q, o.y - 6, 150, .8); } else lit(ART.light.lamp, x + (o.back ? -20 : 20), o.y - 8, 70, .7); },
  },
};
