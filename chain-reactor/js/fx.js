// CHAIN REACTOR — 見た目だけの演出（ゲームの結果には影響しない）。すべて使い回しの入れ物で管理する
window.CR = window.CR || {};
(function () {
  const C = CR.CONFIG;
  const F = C.fx;

  function makePool(n, proto) {
    const free = [];
    for (let i = 0; i < n; i++) free.push(Object.assign({}, proto));
    return free;
  }

  class Fx {
    constructor(game) {
      this.sparkFree = makePool(F.maxSparks, { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 0, size: 0 });
      this.sparks = [];
      this.ringFree = makePool(F.maxRings, { x: 0, y: 0, r0: 0, r1: 0, t: 0, dur: 0, w: 0, white: false });
      this.rings = [];
      this.texts = [];          // 連鎖終了の表示（数が少ないので普通の配列）
      this.shake = 0;
      this.flash = 0;
      this.bind(game);
    }

    reset() {
      while (this.sparks.length) this.sparkFree.push(this.sparks.pop());
      while (this.rings.length) this.ringFree.push(this.rings.pop());
      this.texts.length = 0;
      this.shake = 0;
      this.flash = 0;
    }

    bind(game) {
      const T = C.particles.tiers;
      game.on('tap', (x, y) => {
        this.ring(x, y, 4, 30, 0.25, 3, true);
      });
      game.on('explode', (x, y, tier, chain) => {
        const blast = T[tier].blast;
        this.ring(x, y, T[tier].r, blast, 0.32, 2 + tier, false);
        if (tier === 2) this.ring(x, y, blast * 0.5, blast * 1.6, 0.5, 1.5, true);
        const n = 6 + tier * 4;
        for (let i = 0; i < n; i++) this.spark(x, y, 80 + Math.random() * (140 + tier * 60), 0.35 + Math.random() * 0.4);
        // 連鎖が大きいほど揺れとフラッシュを強く（上限あり）
        this.shake = Math.min(F.shakeMax, this.shake + 0.6 + tier * 0.8 + Math.min(chain, 60) * 0.03);
        if (chain >= 10) this.flash = Math.min(F.flashMax, this.flash + 0.004 * Math.min(chain, 80) / 10);
      });
      game.on('chainEnd', (count, score, x, y) => {
        if (count < 3) return;
        this.texts.push({ x: x, y: y, count: count, score: score, t: 0, dur: 1.3 });
        if (this.texts.length > 6) this.texts.shift();
      });
    }

    ring(x, y, r0, r1, dur, w, white) {
      const r = this.ringFree.pop();
      if (!r) return;
      r.x = x; r.y = y; r.r0 = r0; r.r1 = r1; r.t = 0; r.dur = dur; r.w = w; r.white = white;
      this.rings.push(r);
    }

    spark(x, y, speed, life) {
      const s = this.sparkFree.pop();
      if (!s) return;
      const a = Math.random() * 6.283;
      s.x = x; s.y = y; s.vx = Math.cos(a) * speed; s.vy = Math.sin(a) * speed;
      s.life = life; s.max = life; s.size = 1 + Math.random() * 1.8;
      this.sparks.push(s);
    }

    update(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.sparks[i] = this.sparks[this.sparks.length - 1]; this.sparks.pop(); this.sparkFree.push(s);
          continue;
        }
        const k = Math.exp(-3 * dt);
        s.vx *= k; s.vy *= k;
        s.x += s.vx * dt; s.y += s.vy * dt;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.t += dt;
        if (r.t >= r.dur) { this.rings[i] = this.rings[this.rings.length - 1]; this.rings.pop(); this.ringFree.push(r); }
      }
      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.t += dt;
        if (t.t >= t.dur) this.texts.splice(i, 1);
      }
      this.shake *= Math.exp(-8 * dt);
      if (this.shake < 0.05) this.shake = 0;
      this.flash *= Math.exp(-6 * dt);
    }
  }

  CR.Fx = Fx;
})();
