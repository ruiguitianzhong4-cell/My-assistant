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
      this.sparkFree = makePool(F.maxSparks, { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 0, size: 0, attr: 0 });
      this.sparks = [];
      this.ringFree = makePool(F.maxRings, { x: 0, y: 0, r0: 0, r1: 0, t: 0, dur: 0, w: 0, color: '#fff' });
      this.rings = [];
      this.flashFree = makePool(120, { x: 0, y: 0, r: 0, t: 0, dur: 0, attr: 0 });
      this.flashes = [];
      this.zoom = 0;            // ランクアップ時の画面の寄り
      this.texts = [];          // 連鎖終了の表示（数が少ないので普通の配列）
      this.pops = [];           // 組み合わせ名などの小さな文字
      this.shake = 0;
      this.flash = 0;
      this.bind(game);
    }

    reset() {
      while (this.sparks.length) this.sparkFree.push(this.sparks.pop());
      while (this.rings.length) this.ringFree.push(this.rings.pop());
      while (this.flashes.length) this.flashFree.push(this.flashes.pop());
      this.zoom = 0;
      this.texts.length = 0;
      this.pops.length = 0;
      this.shake = 0;
      this.flash = 0;
      this.fw = null;
    }

    bind(game) {
      const T = C.particles.tiers;
      let AC = CR.Skin.attrColors();
      let style = CR.Skin.get('explosion').id;
      const syncSkin = () => { AC = CR.Skin.attrColors(); style = CR.Skin.get('explosion').id; this.pixel = style === 'pixel'; };
      syncSkin();
      CR.Skin.onChange(syncSkin);
      game.on('tap', (x, y, free) => {
        this.ring(x, y, 4, 30, 0.25, 3, free ? '#ffd23f' : '#ffffff');
        if (free) this.pop(x, y - 30, 'FREE', '#ffd23f');
      });
      game.on('link', (x, y, links, mul) => {
        this.ring(x, y, 10, 130, 0.4, 5, '#ffd23f');
        this.pop(x, y - 34, 'LINK ' + links, '#ffd23f');
        this.zoom = Math.min(0.06, this.zoom + 0.015);
      });
      game.on('fullShot', (x, y, k) => { this.ring(x, y, 10, 200, 0.5, 8, '#ff8f4d'); this.pop(x, y - 52, '満タン ×' + k.toFixed(1), '#ff8f4d'); });
      game.on('linkOpen', (x, y) => { this.ring(x, y, 90, 12, 0.45, 3, '#ffd23f'); });
      game.on('tapFail', (x, y) => {
        this.ring(x, y, 22, 8, 0.2, 2, '#ff3b5c');
      });
      game.on('explode', (x, y, tier, chain, pts, attr) => {
        const blast = T[tier].blast;
        const col = AC[attr];
        this.ring(x, y, T[tier].r, blast * (attr === 1 ? C.attr.redBlastMul : 1), 0.32, 2 + tier, col);
        if (tier === 2) this.ring(x, y, blast * 0.5, blast * 1.6, 0.5, 1.5, '#ffffff');
        // 爆発の見た目（コレクションの「爆発」）
        const bloom = style === 'bloom', shards = style === 'shards';
        if (bloom) this.ring(x, y, T[tier].r * 0.5, blast * 0.7, 0.45, 1.5, col);
        this.flashAt(x, y, blast * (attr === 1 ? 1.5 : 1.05) * (bloom ? 1.35 : 1), (0.2 + tier * 0.05) * (bloom ? 1.4 : 1), attr);
        const n = (6 + tier * 5) * (shards ? 1.6 : bloom ? 0.6 : 1);
        const sp = shards ? 1.45 : 1;
        for (let i = 0; i < n; i++) this.spark(x, y, (120 + Math.random() * (220 + tier * 90)) * sp, (0.3 + Math.random() * 0.45) * (shards ? 0.75 : 1), attr);
        // 連鎖が大きいほど揺れとフラッシュを強く（上限あり）
        this.shake = Math.min(F.shakeMax, this.shake + 0.5 + tier * 0.7 + Math.min(chain, 60) * 0.03);
        if (chain >= 10) this.flash = Math.min(F.flashMax, this.flash + 0.004 * Math.min(chain, 80) / 10);
      });
      game.on('combo', (x, y, ci) => {
        const c = C.combos[ci];
        // 組み合わせ名は出しすぎると見づらいので同時に 4 つまで
        if (this.pops.length < 4) this.pop(x, y - 18, c.name, '#ffffff');
      });
      game.on('aftershock', (x, y) => { this.ring(x, y, 10, 90, 0.4, 2, '#ffd23f'); });
      game.on('rank', (rank, count, x, y) => {
        this.rankPulse = 1;
        this.zoom = Math.min(0.06, this.zoom + 0.02 + rank * 0.01);
        this.ring(x, y, 20, 160 + rank * 90, 0.7, 4 + rank, C.ranks[rank].color);
        this.flash = Math.min(F.flashMax, this.flash + 0.03 + rank * 0.02);
        this.shake = Math.min(F.shakeMax, this.shake + 3 + rank * 2);
      });
      game.on('chainEnd', (count, score, x, y, rank) => {
        if (count >= 50) {
          this.ring(x, y, 30, 520, 1.0, 8, '#ffffff');
          this.ring(x, y, 10, 360, 0.8, 5, '#ff5cf0');
          this.flash = Math.min(F.flashMax, this.flash + 0.06);
          this.shake = F.shakeMax;
        }
        if (count < 3) return;
        this.texts.push({ x: x, y: y, count: count, score: score, rank: rank, t: 0, dur: 1.4 });
        if (this.texts.length > 6) this.texts.shift();
      });
    }

    // ハイスコア更新の花火（結果画面の後ろで打ち上げる）
    fireworks(W, H) {
      this.fw = { t: 0, next: 0, n: 0, W: W, H: H };
    }

    updateFireworks(dt) {
      const fw = this.fw;
      if (!fw) return;
      fw.t += dt;
      if (fw.t >= fw.next && fw.n < 10) {
        const x = fw.W * (0.15 + Math.random() * 0.7), y = fw.H * (0.12 + Math.random() * 0.45);
        const attr = (Math.random() * 4) | 0;
        for (let i = 0; i < 34; i++) this.spark(x, y, 180 + Math.random() * 160, 0.7 + Math.random() * 0.5, attr);
        this.ring(x, y, 6, 110, 0.6, 3, '#ffffff');
        this.flashAt(x, y, 70, 0.4, attr);
        fw.n++;
        fw.next = fw.t + 0.22 + Math.random() * 0.3;
      }
      if (fw.n >= 10) this.fw = null;
    }

    pop(x, y, text, color) {
      this.pops.push({ x: x, y: y, text: text, color: color, t: 0, dur: 0.8 });
    }

    flashAt(x, y, r, dur, attr) {
      const f = this.flashFree.pop();
      if (!f) return;
      f.x = x; f.y = y; f.r = r; f.t = 0; f.dur = dur; f.attr = attr;
      this.flashes.push(f);
    }

    ring(x, y, r0, r1, dur, w, color) {
      const r = this.ringFree.pop();
      if (!r) return;
      r.x = x; r.y = y; r.r0 = r0; r.r1 = r1; r.t = 0; r.dur = dur; r.w = w; r.color = color;
      this.rings.push(r);
    }

    spark(x, y, speed, life, attr) {
      const s = this.sparkFree.pop();
      if (!s) return;
      const a = Math.random() * 6.283;
      s.x = x; s.y = y; s.vx = Math.cos(a) * speed; s.vy = Math.sin(a) * speed;
      s.life = life; s.max = life; s.size = 1 + Math.random() * 1.8; s.attr = attr;
      this.sparks.push(s);
    }

    update(dt) {
      this.updateFireworks(dt);
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.sparks[i] = this.sparks[this.sparks.length - 1]; this.sparks.pop(); this.sparkFree.push(s);
          continue;
        }
        const k = Math.exp(-4 * dt);
        s.vx *= k; s.vy *= k;
        s.x += s.vx * dt; s.y += s.vy * dt;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.t += dt;
        if (r.t >= r.dur) { this.rings[i] = this.rings[this.rings.length - 1]; this.rings.pop(); this.ringFree.push(r); }
      }
      for (let i = this.flashes.length - 1; i >= 0; i--) {
        const f = this.flashes[i];
        f.t += dt;
        if (f.t >= f.dur) { this.flashes[i] = this.flashes[this.flashes.length - 1]; this.flashes.pop(); this.flashFree.push(f); }
      }
      this.zoom *= Math.exp(-5 * dt);
      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.t += dt;
        if (t.t >= t.dur) this.texts.splice(i, 1);
      }
      for (let i = this.pops.length - 1; i >= 0; i--) {
        const t = this.pops[i];
        t.t += dt;
        if (t.t >= t.dur) this.pops.splice(i, 1);
      }
      this.rankPulse = Math.max(0, (this.rankPulse || 0) - dt * 2.5);
      this.shake *= Math.exp(-8 * dt);
      if (this.shake < 0.05) this.shake = 0;
      this.flash *= Math.exp(-6 * dt);
    }
  }

  CR.Fx = Fx;
})();
