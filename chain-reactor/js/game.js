// CHAIN REACTOR — ゲーム処理（描画・UI・音を持たない。出来事はイベントで外へ知らせる）
window.CR = window.CR || {};
(function () {
  const C = CR.CONFIG;
  const P = C.particles;
  const CH = C.chain;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function pickTier() {
    let total = 0;
    for (let i = 0; i < P.tiers.length; i++) total += P.tiers[i].weight;
    let r = Math.random() * total;
    for (let i = 0; i < P.tiers.length; i++) {
      r -= P.tiers[i].weight;
      if (r <= 0) return i;
    }
    return 0;
  }

  const IDLE = 0, PRIMED = 1;
  const MAX_ARCS = 400;
  const MAX_K = 8;

  class Game {
    constructor() {
      this.W = C.world.width;
      this.H = 960;
      // 粒子はあらかじめ上限数だけ作っておき、使い回す（プレイ中にオブジェクトを作らない）
      this.parts = [];
      for (let i = 0; i < P.limit; i++) {
        this.parts.push({
          active: false, gen: 0, x: 0, y: 0, vx: 0, vy: 0, tier: 0, r: 0, base: 0,
          state: IDLE, fuse: 0, group: null, inside: false, phase: 0, age: 0,
        });
      }
      this.arcPool = [];
      for (let i = 0; i < MAX_ARCS; i++) {
        this.arcPool.push({ sx: 0, sy: 0, tx: 0, ty: 0, target: null, gen: 0, t: 0, dur: 0, seed: 0 });
      }
      this.arcs = [];
      this.waves = [];
      this.groups = [];
      this.listeners = {};
      this._near = new Array(MAX_K);
      this._nearD = new Array(MAX_K);
      this.reset();
    }

    on(name, fn) { (this.listeners[name] = this.listeners[name] || []).push(fn); }
    emit(name, a, b, c, d, e) {
      const ls = this.listeners[name];
      if (!ls) return;
      for (let i = 0; i < ls.length; i++) ls[i](a, b, c, d, e);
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
      this.spawnTimer = 0;
      this.tapCd = 0;
      this.count = 0;
      this.groupSeq = 0;
      for (let i = 0; i < this.parts.length; i++) this.parts[i].active = false;
      while (this.arcs.length) this.arcPool.push(this.arcs.pop());
      this.waves.length = 0;
      this.groups.length = 0;
      for (let i = 0; i < P.initial; i++) this.spawn(true);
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

    // いま一番大きい進行中の連鎖数
    get currentChain() {
      let m = 0;
      for (let i = 0; i < this.groups.length; i++) if (this.groups[i].count > m) m = this.groups[i].count;
      return m;
    }

    spawn(inside) {
      let p = null;
      for (let i = 0; i < this.parts.length; i++) if (!this.parts[i].active) { p = this.parts[i]; break; }
      if (!p) return null;
      const tier = pickTier();
      const T = P.tiers[tier];
      p.active = true; p.gen++; p.tier = tier; p.r = T.r;
      p.state = IDLE; p.fuse = 0; p.group = null; p.phase = Math.random() * 6.283; p.age = 0;
      const sp = rand(T.speedMin, T.speedMax);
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
      p.vx = Math.cos(ang) * sp;
      p.vy = Math.sin(ang) * sp;
      this.count++;
      return p;
    }

    // タップ：衝撃波を出す。受け付けたら true
    tap(x, y) {
      if (this.state !== 'playing' || this.tapCd > 0) return false;
      this.tapCd = C.tap.cooldown;
      const g = { id: ++this.groupSeq, count: 0, pending: 1, score: 0, lastX: x, lastY: y, done: false };
      this.groups.push(g);
      this.waves.push({ x: x, y: y, r: 0, group: g });
      this.emit('tap', x, y);
      return true;
    }

    detonate(p, g, fuse) {
      if (!p.active || p.state !== IDLE) return false;
      p.state = PRIMED;
      p.fuse = fuse;
      p.group = g;
      g.pending++;
      return true;
    }

    explode(p) {
      const g = p.group;
      const T = P.tiers[p.tier];
      g.count++;
      g.pending--;
      g.lastX = p.x; g.lastY = p.y;
      this.totalExploded++;
      this.explodedByTier[p.tier]++;
      const mult = Math.min(CH.multMax, 1 + (g.count - 1) * CH.multStep);
      const pts = Math.round(T.score * mult);
      this.score += pts;
      g.score += pts;
      if (g.count > this.maxChain) this.maxChain = g.count;

      p.active = false;
      this.count--;
      const px = p.x, py = p.y;
      this.emit('explode', px, py, p.tier, g.count, pts);

      // 爆風：範囲内は誘爆、その外側は吹き飛ばす
      const blast = T.blast;
      const knockR = blast * CH.knockRadiusMul;
      const near = this._near, nearD = this._nearD;
      const K = Math.min(T.arcs, MAX_K);
      let nk = 0;
      const arcR = T.arcRange;
      for (let i = 0; i < this.parts.length; i++) {
        const q = this.parts[i];
        if (!q.active || q.state !== IDLE) continue;
        const dx = q.x - px, dy = q.y - py;
        const d2 = dx * dx + dy * dy;
        const br = blast + q.r;
        if (d2 <= br * br) {
          const d = Math.sqrt(d2);
          this.detonate(q, g, CH.blastDelayMin + (d / br) * (CH.blastDelayMax - CH.blastDelayMin));
          continue;
        }
        const d = Math.sqrt(d2);
        if (d < knockR) {
          const f = CH.knockImpulse * (1 - d / knockR);
          q.vx += (dx / d) * f;
          q.vy += (dy / d) * f;
        }
        // 電撃の候補：近い順に K 個
        if (K > 0 && d <= arcR + q.r) {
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
        if (q.state !== IDLE) continue; // 吹き飛ばし判定より後に誘爆済みになった場合
        const dur = Math.max(CH.arcMinTime, nearD[k] / CH.arcSpeed);
        if (!this.detonate(q, g, dur)) continue;
        const a = this.arcPool.pop();
        if (a) {
          a.sx = px; a.sy = py; a.tx = q.x; a.ty = q.y; a.target = q; a.gen = q.gen;
          a.t = 0; a.dur = dur; a.seed = Math.random() * 1000;
          this.arcs.push(a);
        }
      }
    }

    update(dt) {
      if (this.state !== 'playing' && this.state !== 'ending') return;
      this.elapsed += dt;

      if (this.state === 'playing') {
        this.time -= dt;
        if (this.tapCd > 0) this.tapCd -= dt;
        const prog = Math.min(1, this.elapsed / C.time.total);
        const interval = P.spawnIntervalStart + (P.spawnIntervalEnd - P.spawnIntervalStart) * prog;
        this.spawnTimer += dt;
        while (this.spawnTimer >= interval) {
          this.spawnTimer -= interval;
          this.spawn(false);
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
        if (g.pending <= 0) {
          g.done = true;
          this.groups[i] = this.groups[this.groups.length - 1];
          this.groups.pop();
          this.emit('chainEnd', g.count, g.score, g.lastX, g.lastY);
        }
      }

      if (this.state === 'playing' && this.count >= P.limit) this.finish('overflow');
      else if (this.state === 'ending' && this.groups.length === 0) this.finish('time');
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
      const S = C.shockwave;
      for (let w = this.waves.length - 1; w >= 0; w--) {
        const wv = this.waves[w];
        wv.r = Math.min(S.maxRadius, wv.r + S.speed * dt);
        for (let i = 0; i < this.parts.length; i++) {
          const q = this.parts[i];
          if (!q.active || q.state !== IDLE) continue;
          const dx = q.x - wv.x, dy = q.y - wv.y, rr = wv.r + q.r;
          if (dx * dx + dy * dy <= rr * rr) this.detonate(q, wv.group, CH.waveFuse);
        }
        if (wv.r >= S.maxRadius) {
          wv.group.pending--;
          this.waves[w] = this.waves[this.waves.length - 1];
          this.waves.pop();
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
