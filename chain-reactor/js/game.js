// CHAIN REACTOR — ゲーム処理（描画・UI・音を持たない。出来事はイベントで外へ知らせる）
window.CR = window.CR || {};
(function () {
  const C = CR.CONFIG;
  const P = C.particles;
  const CH = C.chain;
  const E = C.energy;
  const A = C.attr;
  const NA = C.attributes.length;
  const BLUE = 0, RED = 1, PURPLE = 2, GREEN = 3;

  function rand(a, b) { return a + Math.random() * (b - a); }

  // 組み合わせ表：comboTable[起爆した側の属性][起爆された側の属性] = combos の番号（なければ -1）
  const comboTable = [];
  for (let i = 0; i < NA; i++) { comboTable.push([]); for (let j = 0; j < NA; j++) comboTable[i].push(-1); }
  const attrIndex = {};
  C.attributes.forEach((a, i) => { attrIndex[a.key] = i; });
  C.combos.forEach((c, k) => {
    const a = attrIndex[c.a], b = attrIndex[c.b];
    comboTable[a][b] = k; comboTable[b][a] = k;
  });

  const IDLE = 0, PRIMED = 1;
  const MAX_ARCS = 400;
  const MAX_WAVES = 80;
  const MAX_K = 10;
  const NO_PHASE = { name: '', spawnMul: 1, arcRangeMul: 1, regenMul: 1, softCap: 0 };

  class Game {
    constructor() {
      this.W = C.world.width;
      this.H = 960;
      // 粒子・電撃・衝撃波はあらかじめ作っておき、使い回す（プレイ中にオブジェクトを作らない）
      this.parts = [];
      for (let i = 0; i < P.limit; i++) {
        this.parts.push({
          active: false, gen: 0, x: 0, y: 0, vx: 0, vy: 0, tier: 0, attr: 0, r: 0, base: 0,
          state: IDLE, fuse: 0, group: null, src: -1, inside: false, phase: 0, age: 0,
        });
      }
      this.arcPool = [];
      for (let i = 0; i < MAX_ARCS; i++) {
        this.arcPool.push({ sx: 0, sy: 0, tx: 0, ty: 0, target: null, gen: 0, t: 0, dur: 0, attr: 0 });
      }
      this.arcs = [];
      this.wavePool = [];
      for (let i = 0; i < MAX_WAVES; i++) this.wavePool.push({ x: 0, y: 0, r: 0, maxR: 0, speed: 0, group: null, attr: -1 });
      this.waves = [];
      this.groups = [];
      this.listeners = {};
      this._near = new Array(MAX_K);
      this._nearD = new Array(MAX_K);
      this.reset();
    }

    on(name, fn) { (this.listeners[name] = this.listeners[name] || []).push(fn); }
    emit(name, a, b, c, d, e, f) {
      const ls = this.listeners[name];
      if (!ls) return;
      for (let i = 0; i < ls.length; i++) ls[i](a, b, c, d, e, f);
    }

    reset() {
      this.state = 'ready';     // ready → playing → ending（残りの連鎖を待つ）→ over
      this.overReason = '';
      this.time = C.time.total;
      this.elapsed = 0;
      this.score = 0;
      this.maxChain = 0;
      this.totalExploded = 0;
      this.explodedByTier = [0, 0, 0];
      this.explodedByAttr = C.attributes.map(() => 0);
      this.comboCount = 0;
      this.maxRank = -1;        // このプレイで到達した最高のコンボランク
      this.maxChainFinal = 0;   // FINAL BURST 中の最大連鎖
      this.epicTaken = 0;
      this.linkCount = 0;       // 追いタップの成功回数
      this.maxLinks = 0;        // 1 回の連鎖での最大 LINK 数
      this.nextPack = 0;
      this.spawnTimer = 0;
      this.tapCd = 0;
      this.taps = 0;
      this.count = 0;
      this.groupSeq = 0;
      this.energy = E.start;
      this.mods = CR.Upgrades.defaultMods();
      this.owned = {};
      this.ownedList = [];
      this.upgradeCount = 0;
      this.nextUpgradeAt = this.thresholdFor(1);
      this.phaseIndex = -1;
      this.phase = NO_PHASE;
      for (let i = 0; i < this.parts.length; i++) this.parts[i].active = false;
      while (this.arcs.length) this.arcPool.push(this.arcs.pop());
      while (this.waves.length) this.wavePool.push(this.waves.pop());
      this.groups.length = 0;
      for (let n = P.initial; n > 0;) n -= this.spawnPack(true, n);
    }

    start() { if (this.state === 'ready') this.state = 'playing'; }

    // 画面比率が変わったときに縦の論理サイズを変える
    setHeight(h) {
      this.H = h;
      for (let i = 0; i < this.parts.length; i++) {
        const p = this.parts[i];
        if (p.active && p.inside && p.y > h - p.r) p.y = h - p.r;
      }
    }

    get fillRatio() { return this.count / P.limit; }
    get tapCost() { return E.tapCost * this.mods.tapCostMul; }
    get nextTapFree() { return this.mods.freeShot && (this.taps + 1) % 4 === 0; }
    get fullReady() { return this.energy >= E.max * C.styles.sniper.fullAt; }
    get canTap() { return this.nextTapFree || this.energy >= this.tapCost; }

    // 型による粒子 1 個ごとの得点倍率
    styleMul(p) {
      const m = this.mods;
      let k = 1;
      if (m.favAttr >= 0) k *= p.attr === m.favAttr ? m.favMul : m.otherMul;
      if (p.src >= 0) k *= p.src === p.attr ? m.sameMul : m.crossMul;
      return k;
    }

    // 追いタップ受付の残り（1→0）。受付中でなければ 0
    get linkLeft() { const g = this.groups[0]; return g && g.window > 0 ? g.window / g.windowMax : 0; }

    // いま一番大きい進行中の連鎖数
    get currentChain() {
      let m = 0;
      for (let i = 0; i < this.groups.length; i++) if (this.groups[i].count > m) m = this.groups[i].count;
      return m;
    }

    thresholdFor(n) {
      const U = C.upgrade;
      return Math.round(U.thresholdBase * Math.pow(n, U.thresholdExp) / 50) * 50;
    }

    pickTier() {
      const T = P.tiers;
      let total = 0;
      for (let i = 0; i < T.length; i++) total += T[i].weight * (i === 2 ? this.mods.largeMul : 1);
      let r = Math.random() * total;
      for (let i = 0; i < T.length; i++) {
        r -= T[i].weight * (i === 2 ? this.mods.largeMul : 1);
        if (r <= 0) return i;
      }
      return 0;
    }

    pickAttr() {
      const m = this.mods.attrMul;
      let total = 0;
      for (let i = 0; i < NA; i++) total += C.attributes[i].weight * m[i];
      let r = Math.random() * total;
      for (let i = 0; i < NA; i++) {
        r -= C.attributes[i].weight * m[i];
        if (r <= 0) return i;
      }
      return 0;
    }

    // 同じ色のまとまりを 1 つ出す。まとまりは同じ向き・近い速さで動くので、しばらく群れのまま漂う
    spawnPack(inside, max) {
      const n = Math.min(max, P.packMin + ((Math.random() * (P.packMax - P.packMin + 1)) | 0));
      const lead = this.spawn(inside);
      if (!lead) return 1;
      const m = 20;
      for (let i = 1; i < n; i++) {
        const p = this.spawn(inside);
        if (!p) break;
        const a = Math.random() * 6.283, d = P.packSpread * Math.sqrt(Math.random());
        p.attr = lead.attr;
        p.phase = lead.phase;
        p.x = lead.x + Math.cos(a) * d; p.y = lead.y + Math.sin(a) * d;
        if (inside) {
          p.x = Math.max(m, Math.min(this.W - m, p.x));
          p.y = Math.max(m, Math.min(this.H - m, p.y));
        }
        p.vx = lead.vx * rand(0.92, 1.08); p.vy = lead.vy * rand(0.92, 1.08);
        p.base = lead.base * rand(0.92, 1.08);
      }
      return n;
    }

    spawn(inside) {
      let p = null;
      for (let i = 0; i < this.parts.length; i++) if (!this.parts[i].active) { p = this.parts[i]; break; }
      if (!p) return null;
      const tier = this.pickTier();
      const T = P.tiers[tier];
      p.active = true; p.gen++; p.tier = tier; p.attr = this.pickAttr(); p.r = T.r;
      p.state = IDLE; p.fuse = 0; p.group = null; p.src = -1; p.phase = Math.random() * 6.283; p.age = 0;
      const sp = rand(T.speedMin, T.speedMax) * this.mods.speedMul;
      p.base = sp;
      let ang;
      if (inside) {
        p.x = rand(p.r + 10, this.W - p.r - 10);
        p.y = rand(p.r + 10, this.H - p.r - 10);
        p.inside = true;
        ang = Math.random() * 6.283;
      } else {
        // 画面の上下左右の外側から、画面の内側へ向かって入ってくる
        const edge = (Math.random() * 4) | 0;
        const o = p.r + 2;
        if (edge === 0) { p.x = rand(0, this.W); p.y = -o; }
        else if (edge === 1) { p.x = this.W + o; p.y = rand(0, this.H); }
        else if (edge === 2) { p.x = rand(0, this.W); p.y = this.H + o; }
        else { p.x = -o; p.y = rand(0, this.H); }
        const tx = rand(this.W * 0.2, this.W * 0.8), ty = rand(this.H * 0.2, this.H * 0.8);
        ang = Math.atan2(ty - p.y, tx - p.x) + rand(-0.4, 0.4);
        p.inside = false;
      }
      // 外から来る粒子は勢いよく飛び込ませる（すぐ画面に現れて狙えるように）
      const v0 = inside ? sp : Math.max(sp, P.entrySpeed * rand(0.85, 1.15));
      p.vx = Math.cos(ang) * v0;
      p.vy = Math.sin(ang) * v0;
      this.count++;
      return p;
    }

    // タップ：エネルギーを使って衝撃波を出す。受け付けたら true
    tap(x, y) {
      if (this.state !== 'playing' || this.tapCd > 0) return false;
      if (!this.canTap) { this.emit('tapFail', x, y); return false; }
      const free = this.nextTapFree;
      const full = this.mods.fullShot > 1 && this.fullReady;
      if (!free) this.energy -= this.tapCost;
      this.taps++;
      this.tapCd = C.tap.cooldown;
      // 進行中の連鎖があればそれに合流する。受付時間（window）内なら LINK 成功
      let g = this.groups[0];
      if (!g) {
        g = { id: ++this.groupSeq, count: 0, pending: 0, score: 0, lastX: x, lastY: y, rank: -1,
          links: 0, joins: 0, shot: 1, window: 0, windowMax: 0, tapCount: 0 };
        this.groups.push(g);
      } else if (g.window > 0) {
        g.links++;
        g.window = 0;
        this.linkCount++;
        if (g.links > this.maxLinks) this.maxLinks = g.links;
        this.emit('link', x, y, g.links, this.linkMul(g));
      }
      if (g.count > 0) g.joins++;
      g.shot = full ? this.mods.fullShot : 1; // 一撃型：満タンの 1 発が起こした爆発だけ高得点
      if (full) this.emit('fullShot', x, y, this.mods.fullShot);
      g.tapCount = g.count;
      this.addWave(x, y, C.shockwave.maxRadius * this.mods.waveMul, C.shockwave.speed, g, -1);
      this.emit('tap', x, y, free);
      return true;
    }

    // LINK と型による連鎖全体の得点倍率
    linkMul(g) {
      const m = this.mods;
      const link = Math.min(1 + (C.link.scoreMax - 1) * m.linkStepMul, 1 + g.links * C.link.scoreStep * m.linkStepMul);
      return link * (g.links === 0 ? m.unlinkedMul : 1) * Math.min(C.link.joinMax, 1 + g.joins * m.joinStep) * g.shot;
    }

    addWave(x, y, maxR, speed, g, attr) {
      const w = this.wavePool.pop();
      if (!w) return;
      w.x = x; w.y = y; w.r = 0; w.maxR = maxR; w.speed = speed; w.group = g; w.attr = attr;
      g.pending++;
      this.waves.push(w);
    }

    detonate(p, g, fuse, src) {
      if (!p.active || p.state !== IDLE) return false;
      p.state = PRIMED;
      p.fuse = fuse;
      p.group = g;
      p.src = src;
      g.pending++;
      return true;
    }

    gainEnergy(v) {
      this.energy = Math.min(E.max, this.energy + v); // 上限を超えた分は切り捨て
    }

    explode(p) {
      const g = p.group;
      const T = P.tiers[p.tier];
      const m = this.mods;
      const attr = p.attr;
      g.count++;
      g.pending--;
      g.lastX = p.x; g.lastY = p.y;
      this.totalExploded++;
      this.explodedByTier[p.tier]++;
      this.explodedByAttr[attr]++;
      if (g.count > this.maxChain) this.maxChain = g.count;
      if (this.phase.softCap && g.count > this.maxChainFinal) this.maxChainFinal = g.count;

      // 属性の組み合わせ
      const ci = p.src >= 0 ? comboTable[p.src][attr] : -1;
      const combo = ci >= 0 ? C.combos[ci] : null;
      const nova = m.nova && p.tier === 2;

      // スコア
      const mult = Math.min(CH.multMax, 1 + (g.count - 1) * CH.multStep * m.multStepMul);
      const pts = Math.round(T.score * mult * this.linkMul(g) * m.scoreMul * (combo ? combo.score : 1) * this.styleMul(p) * (nova ? 2 : 1));
      this.score += pts;
      g.score += pts;

      // エネルギー回復（緑は多い）
      let rec = (E.recoverPerParticle + g.count * E.recoverPerChain) * m.recoverMul;
      if (attr === GREEN) rec *= A.greenRecoverMul;
      if (combo && combo.effect === 'energy') rec += combo.value;
      this.gainEnergy(rec);

      // ランクが上がったら知らせる
      let rank = -1;
      for (let i = 0; i < C.ranks.length; i++) if (g.count >= C.ranks[i].min) rank = i;
      if (rank > g.rank) { g.rank = rank; if (rank > this.maxRank) this.maxRank = rank; this.emit('rank', rank, g.count, p.x, p.y); }

      p.active = false;
      this.count--;
      const px = p.x, py = p.y;
      this.emit('explode', px, py, p.tier, g.count, pts, attr);
      if (combo) { this.comboCount++; this.emit('combo', px, py, ci); }

      // 属性ごとの能力
      let blast = T.blast * m.blastMul;
      if (attr === RED) blast *= A.redBlastMul;
      if (combo && combo.effect === 'blast') blast *= combo.value;
      if (nova) blast *= 2;
      let K = T.arcs + m.arcsAdd + (m.net ? 1 : 0);
      if (attr === PURPLE) K += A.purpleArcsAdd;
      if (combo && combo.effect === 'arcs') K += combo.value;
      K = Math.min(K, MAX_K);
      const arcR = T.arcRange * m.arcRangeMul * this.phase.arcRangeMul * (m.net ? 1.35 : 1);
      if (attr === BLUE) this.addWave(px, py, blast * A.blueWaveMul, A.blueWaveSpeed, g, BLUE);
      if (m.aftershock && Math.random() < m.aftershock) {
        this.addWave(px, py, 90, 520, g, -1);
        this.emit('aftershock', px, py);
      }

      // 爆風：範囲内は誘爆、その外側は吹き飛ばす
      const knockR = blast * CH.knockRadiusMul;
      const knock = CH.knockImpulse * m.knockMul;
      const near = this._near, nearD = this._nearD;
      let nk = 0;
      const anyColor = !CH.sameColorArcs || this.phase.anyColor;
      for (let i = 0; i < this.parts.length; i++) {
        const q = this.parts[i];
        if (!q.active || q.state !== IDLE) continue;
        const dx = q.x - px, dy = q.y - py;
        const d2 = dx * dx + dy * dy;
        const br = blast + q.r;
        if (d2 <= br * br) {
          const d = Math.sqrt(d2);
          this.detonate(q, g, CH.blastDelayMin + (d / br) * (CH.blastDelayMax - CH.blastDelayMin), attr);
          continue;
        }
        const d = Math.sqrt(d2);
        if (d < knockR) {
          const f = knock * (1 - d / knockR);
          q.vx += (dx / d) * f;
          q.vy += (dy / d) * f;
        }
        // 電撃の候補：近い順に K 個
        if (K > 0 && (anyColor || q.attr === attr) && d <= arcR + q.r) {
          let j;
          if (nk < K) j = nk++;
          else { if (d >= nearD[K - 1]) continue; j = K - 1; }
          while (j > 0 && nearD[j - 1] > d) { near[j] = near[j - 1]; nearD[j] = nearD[j - 1]; j--; }
          near[j] = q; nearD[j] = d;
        }
      }
      // 電撃：近い粒子へ飛んで、届いた瞬間に起爆する
      for (let k = 0; k < nk; k++) {
        const q = near[k];
        const dur = Math.max(CH.arcMinTime, nearD[k] / CH.arcSpeed);
        if (!this.detonate(q, g, dur, attr)) continue;
        const a = this.arcPool.pop();
        if (a) {
          a.sx = px; a.sy = py; a.tx = q.x; a.ty = q.y; a.target = q; a.gen = q.gen;
          a.t = 0; a.dur = dur; a.attr = attr;
          this.arcs.push(a);
        }
      }
    }

    // 強化
    rollUpgrades() { return CR.Upgrades.roll(this.owned, C.upgrade.choices, this.mods.style); }
    applyUpgrade(u) {
      const before = this.mods.speedMul;
      u.apply(this.mods);
      this.owned[u.id] = (this.owned[u.id] || 0) + 1;
      this.ownedList.push(u);
      this.upgradeCount++;
      if (u.rarity === 'EPIC') this.epicTaken++;
      this.nextUpgradeAt = this.thresholdFor(this.upgradeCount + 1);
      // 速度の強化はいま画面にいる粒子にも反映する
      if (this.mods.speedMul !== before) {
        const k = this.mods.speedMul / before;
        for (let i = 0; i < this.parts.length; i++) {
          const p = this.parts[i];
          if (p.active) { p.base *= k; p.vx *= k; p.vy *= k; }
        }
      }
      this.emit('upgraded', u);
    }

    updatePhase() {
      let idx = -1;
      const L = C.lastSpurt;
      for (let i = 0; i < L.length; i++) if (this.time <= L[i].from) idx = i;
      if (idx !== this.phaseIndex) {
        this.phaseIndex = idx;
        this.phase = idx >= 0 ? L[idx] : NO_PHASE;
        if (idx >= 0) this.emit('phase', idx, this.phase.name);
      }
    }

    update(dt) {
      if (this.state !== 'playing' && this.state !== 'ending') return;
      this.elapsed += dt;

      if (this.state === 'playing') {
        this.time -= dt;
        this.updatePhase();
        if (this.tapCd > 0) this.tapCd -= dt;
        this.gainEnergy(E.regenPerSec * this.mods.regenMul * this.phase.regenMul * dt);
        // 出現ペース：残り 30 秒までに徐々に速くなり、ラストスパートで倍率がかかる
        const normal = C.time.total - C.time.lastSpurt;
        const prog = Math.min(1, this.elapsed / normal);
        const refill = this.count < P.refillBelow ? P.refillMul : 1;
        const interval = (P.spawnIntervalStart + (P.spawnIntervalEnd - P.spawnIntervalStart) * prog) / (this.phase.spawnMul * this.mods.spawnMul * refill);
        this.spawnTimer += dt;
        // 平均の出現ペースは変えず、まとまりの数だけ時間がたまったら一度に出す
        if (!this.nextPack) this.nextPack = P.packMin + ((Math.random() * (P.packMax - P.packMin + 1)) | 0);
        while (this.spawnTimer >= interval * this.nextPack) {
          this.spawnTimer -= interval * this.nextPack;
          if (!(this.phase.softCap && this.count >= P.limit * this.phase.softCap)) this.spawnPack(false, this.nextPack);
          this.nextPack = P.packMin + ((Math.random() * (P.packMax - P.packMin + 1)) | 0);
        }
        if (this.time <= 0) {
          this.time = 0;
          this.state = 'ending'; // 新しいタップは受け付けず、進行中の連鎖だけ最後まで見せる
          this.emit('timeup');
        }
      }

      this.moveParticles(dt);
      this.updateWaves(dt);
      this.updateArcs(dt);

      // 起爆待ちの粒子を爆発させる
      for (let i = 0; i < this.parts.length; i++) {
        const p = this.parts[i];
        if (p.active && p.state === PRIMED) {
          p.fuse -= dt;
          if (p.fuse <= 0) this.explode(p);
        }
      }

      // 終わった連鎖を片付ける
      for (let i = this.groups.length - 1; i >= 0; i--) {
        const g = this.groups[i];
        if (g.pending > 0) continue;
        // 連鎖が止まった：追いタップの受付を開く
        if (g.window === 0 && this.state === 'playing' && g.count - g.tapCount >= C.link.minGain) {
          g.window = g.windowMax = Math.max(C.link.windowMin, C.link.window * this.mods.linkWindowMul * Math.pow(C.link.windowDecay, g.links));
          this.emit('linkOpen', g.lastX, g.lastY);
          continue;
        }
        if (g.window > 0 && this.state === 'playing') g.window -= dt;
        else g.window = 0;
        if (g.window <= 0) {
          this.groups[i] = this.groups[this.groups.length - 1];
          this.groups.pop();
          this.emit('chainEnd', g.count, g.score, g.lastX, g.lastY, g.rank);
        }
      }

      if (this.state === 'playing' && this.count >= P.limit) { this.finish('overflow'); return; }
      if (this.state === 'ending' && this.groups.length === 0) { this.finish('time'); return; }

      // 強化：スコアが届いていて、連鎖が落ち着いたら選択を出す
      if (this.state === 'playing' && this.score >= this.nextUpgradeAt && this.groups.length === 0 &&
          !(C.upgrade.noUpgradeInFinal && this.phase.softCap)) {
        this.emit('upgradeReady');
      }
    }

    finish(reason) {
      this.state = 'over';
      this.overReason = reason;
      this.emit('over', reason);
    }

    moveParticles(dt) {
      const W = this.W, H = this.H;
      const dragK = Math.exp(-P.drag * dt);
      const t = this.elapsed;
      for (let i = 0; i < this.parts.length; i++) {
        const p = this.parts[i];
        if (!p.active) continue;
        p.age += dt;
        // ゆっくり向きを変えながら漂う
        const a = Math.sin(p.phase + t * 0.7) * P.wander * dt;
        const ca = Math.cos(a), sa = Math.sin(a);
        let vx = p.vx * ca - p.vy * sa;
        let vy = p.vx * sa + p.vy * ca;
        // 吹き飛ばされた勢いは徐々に元の速さへ戻す
        const sp = Math.sqrt(vx * vx + vy * vy);
        if (sp > p.base && sp > 0) {
          const target = Math.max(p.base, sp * dragK) / sp;
          vx *= target; vy *= target;
        }
        p.vx = vx; p.vy = vy;
        p.x += vx * dt;
        p.y += vy * dt;
        const r = p.r;
        if (p.inside) {
          if (p.x < r) { p.x = r; p.vx = Math.abs(p.vx); }
          else if (p.x > W - r) { p.x = W - r; p.vx = -Math.abs(p.vx); }
          if (p.y < r) { p.y = r; p.vy = Math.abs(p.vy); }
          else if (p.y > H - r) { p.y = H - r; p.vy = -Math.abs(p.vy); }
        } else if (p.x >= r && p.x <= W - r && p.y >= r && p.y <= H - r) {
          p.inside = true;
        } else if (p.age > 4) {
          // 外に出たまま戻らない粒子は中央へ向け直す
          const ang = Math.atan2(H / 2 - p.y, W / 2 - p.x);
          p.vx = Math.cos(ang) * p.base; p.vy = Math.sin(ang) * p.base;
          p.age = 0;
        }
      }
    }

    updateWaves(dt) {
      for (let w = this.waves.length - 1; w >= 0; w--) {
        const wv = this.waves[w];
        wv.r = Math.min(wv.maxR, wv.r + wv.speed * dt);
        for (let i = 0; i < this.parts.length; i++) {
          const q = this.parts[i];
          if (!q.active || q.state !== IDLE) continue;
          const dx = q.x - wv.x, dy = q.y - wv.y, rr = wv.r + q.r;
          if (dx * dx + dy * dy <= rr * rr) this.detonate(q, wv.group, CH.waveFuse, wv.attr);
        }
        if (wv.r >= wv.maxR) {
          wv.group.pending--;
          wv.group = null;
          this.waves[w] = this.waves[this.waves.length - 1];
          this.waves.pop();
          this.wavePool.push(wv);
        }
      }
    }

    updateArcs(dt) {
      for (let i = this.arcs.length - 1; i >= 0; i--) {
        const a = this.arcs[i];
        a.t += dt;
        const q = a.target;
        if (q && q.active && q.gen === a.gen) { a.tx = q.x; a.ty = q.y; }
        else a.target = null;
        if (a.t > a.dur + 0.16) {
          a.target = null;
          this.arcs[i] = this.arcs[this.arcs.length - 1];
          this.arcs.pop();
          this.arcPool.push(a);
        }
      }
    }
  }

  CR.Game = Game;
  CR.PRIMED = PRIMED;
})();
