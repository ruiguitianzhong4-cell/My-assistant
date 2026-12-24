// CHAIN REACTOR — Canvas 2D 描画（ゲームの状態を読むだけで、変更しない）
window.CR = window.CR || {};
(function () {
  const C = CR.CONFIG;
  const COL = C.colors;
  const TIERS = C.particles.tiers;
  let AC = C.attributes.map(a => a.color); // 属性の色（コレクションのカラーで変わる）
  let GLOW = C.colors.wave;

  function glowSprite(radius, color, res, hot) {
    return particleSprite('orb', radius, color, res, hot);
  }

  // 粒子の見た目（コレクションの「粒子」）。どれも同じ大きさの光の範囲に収める
  function particleSprite(shape, radius, color, res, hot) {
    const size = Math.ceil(radius * 6 * res);
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const g = cv.getContext('2d');
    const c = size / 2;
    const rr = radius * res;
    // 外側のぼんやりした光
    const halo = g.createRadialGradient(c, c, 0, c, c, c);
    halo.addColorStop(0, color + (hot ? 'cc' : '77'));
    halo.addColorStop(0.35, color + (hot ? '88' : '44'));
    halo.addColorStop(1, color + '00');
    g.fillStyle = halo;
    g.fillRect(0, 0, size, size);
    const core = hot ? '#ffffff' : color;
    if (shape === 'ring') {
      g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, rr * 0.28);
      g.beginPath(); g.arc(c, c, rr * 0.85, 0, 6.2832); g.stroke();
      g.strokeStyle = core; g.lineWidth = Math.max(1, rr * 0.5); g.globalAlpha = 0.6;
      g.beginPath(); g.arc(c, c, rr * 0.85, 0, 6.2832); g.stroke();
    } else if (shape === 'crystal') {
      g.fillStyle = core;
      g.beginPath(); g.moveTo(c, c - rr * 1.25); g.lineTo(c + rr * 0.85, c); g.lineTo(c, c + rr * 1.25); g.lineTo(c - rr * 0.85, c); g.closePath(); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(c, c - rr * 0.7); g.lineTo(c + rr * 0.35, c); g.lineTo(c, c + rr * 0.7); g.lineTo(c - rr * 0.35, c); g.closePath(); g.fill();
    } else if (shape === 'core') {
      g.strokeStyle = core; g.lineWidth = Math.max(1, rr * 0.18);
      g.beginPath(); g.arc(c, c, rr * 1.05, 0, 6.2832); g.stroke();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(c, c, rr * 0.42, 0, 6.2832); g.fill();
    } else {
      const grad = g.createRadialGradient(c, c, 0, c, c, rr * 1.3);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(hot ? 0.75 : 0.4, hot ? '#ffffff' : color);
      grad.addColorStop(1, color + '00');
      g.fillStyle = grad;
      g.beginPath(); g.arc(c, c, rr * 1.3, 0, 6.2832); g.fill();
    }
    return cv;
  }

  class Renderer {
    constructor(canvas) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.view = { cssW: 1, cssH: 1, dpr: 1, scale: 1, offX: 0, offY: 0, W: C.world.width, H: 960 };
      this.sprites = [];
      this.hotSprites = [];
      this.spark = null;
      this.bg = null;
      this.labelTop = 120; // 連鎖表示の上端（論理座標）。HUD の高さから決める
    }

    // 画面サイズに合わせて論理座標→画面座標の変換を決める
    resize(cssW, cssH) {
      const v = this.view;
      const dpr = Math.min(window.devicePixelRatio || 1, C.render.maxDpr, this.dprCap || 99);
      const W = C.world.width;
      const H = Math.max(C.world.minHeight, Math.min(C.world.maxHeight, W * cssH / cssW));
      const scale = Math.min(cssW / W, cssH / H);
      v.cssW = cssW; v.cssH = cssH; v.dpr = dpr; v.W = W; v.H = H; v.scale = scale;
      v.offX = (cssW - W * scale) / 2;
      v.offY = (cssH - H * scale) / 2;
      this.cv.width = Math.round(cssW * dpr);
      this.cv.height = Math.round(cssH * dpr);
      this.rebuildSkin();
      return H;
    }

    // コレクションの装備に合わせて、あらかじめ描いておく画像を作り直す
    rebuildSkin() {
      const v = this.view;
      const res = v.scale * v.dpr;
      const Sk = CR.Skin;
      AC = Sk.attrColors().slice();
      GLOW = Sk.glow();
      this.skin = { lightning: Sk.get('lightning').id, wave: Sk.get('wave').id, bg: Sk.get('bg').id };
      const shape = Sk.get('shape').id;
      // 属性 × サイズごとの光る粒子
      this.sprites = AC.map(c => TIERS.map(t => particleSprite(shape, t.r, c, res, false)));
      this.hotSprites = AC.map(c => TIERS.map(t => particleSprite(shape, t.r, c, res, true)));
      this.flashSprites = AC.map(c => glowSprite(TIERS[2].r, c, res, false));
      this.bg = this.makeBg(v.W, v.H, res, this.skin.bg);
      this.grid = this.makeGrid(v.W, v.H, res, this.skin.bg);
    }

    // HUD の下端（CSS px）を受け取り、連鎖表示をその下に置く
    setHudBottom(cssY) {
      this.labelTop = Math.max(20, (cssY - this.view.offY) / this.view.scale + 14);
    }

    // 画面座標（CSS px）→ 論理座標
    toWorld(clientX, clientY, rect) {
      const v = this.view;
      return {
        x: (clientX - rect.left - v.offX) / v.scale,
        y: (clientY - rect.top - v.offY) / v.scale,
      };
    }

    // 背景の動く層（1 マス分長く描いておき、ゆっくり流す）。背景テーマで中身が変わる
    // 背景の動く層：星の並び（45px ごとに同じ並びを繰り返すので流しても継ぎ目が出ない）。グリッドは線で描くので null
    makeGrid(W, H, res, bg) {
      if (bg !== 'space' && bg !== 'void') return null;
      const tile = [];
      const n = bg === 'space' ? 9 : 2;
      for (let i = 0; i < n; i++) {
        const b = Math.random();
        tile.push({ x: Math.random() * W, y: Math.random() * 45, r: 0.6 + b * 1.1,
          c: 'rgba(' + (bg === 'space' ? '200,220,255,' : '120,140,170,') + (0.25 + b * 0.6).toFixed(2) + ')' });
      }
      return tile;
    }

    makeBg(W, H, res, bg) {
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(W * res); cv.height = Math.ceil(H * res);
      const g = cv.getContext('2d');
      g.scale(res, res);
      if (bg === 'void') {
        g.fillStyle = '#020306';
        g.fillRect(0, 0, W, H);
        return cv;
      }
      if (bg === 'synth') {
        const lin = g.createLinearGradient(0, 0, 0, H);
        lin.addColorStop(0, '#0a0114'); lin.addColorStop(0.55, '#1a0424'); lin.addColorStop(1, '#05010c');
        g.fillStyle = lin; g.fillRect(0, 0, W, H);
        // 地平線の太陽
        const sun = g.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, W * 0.45);
        sun.addColorStop(0, 'rgba(255,90,160,0.18)'); sun.addColorStop(1, 'rgba(255,90,160,0)');
        g.fillStyle = sun; g.fillRect(0, 0, W, H);
        return cv;
      }
      const grad = g.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, H * 0.75);
      if (bg === 'space') { grad.addColorStop(0, '#0d0a26'); grad.addColorStop(0.6, '#050414'); grad.addColorStop(1, '#010108'); }
      else { grad.addColorStop(0, '#0b1530'); grad.addColorStop(1, COL.bg); }
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      if (bg === 'space') {
        // 遠くの星雲
        const neb = g.createRadialGradient(W * 0.3, H * 0.3, 0, W * 0.3, H * 0.3, W * 0.6);
        neb.addColorStop(0, 'rgba(120,60,200,0.18)'); neb.addColorStop(1, 'rgba(120,60,200,0)');
        g.fillStyle = neb; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 120; i++) {
          g.fillStyle = 'rgba(255,255,255,' + (0.1 + Math.random() * 0.4) + ')';
          g.fillRect(Math.random() * W, Math.random() * H, 1, 1);
        }
      }
      return cv;
    }

    draw(game, fx, now, beat) {
      const ctx = this.ctx, v = this.view;
      const W = v.W, H = v.H;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#01030a';
      ctx.fillRect(0, 0, this.cv.width, this.cv.height);

      const set = CR.Save.get().settings;
      let sx = 0, sy = 0;
      if (fx.shake > 0 && set.shake) { sx = (Math.random() * 2 - 1) * fx.shake; sy = (Math.random() * 2 - 1) * fx.shake; }
      this.flashK = set.flash === 'low' ? 0.35 : 1;
      const k = v.scale * v.dpr;
      // ランクアップ時に画面中央へ少し寄る
      const z = 1 + (set.shake ? (fx.zoom || 0) : 0);
      const zx = W / 2 * (1 - z), zy = H / 2 * (1 - z);
      // 背景は拡大縮小せず画素ぴったりに写す（スマホで一番重い全画面の描画を軽くする）
      const bx = Math.round((v.offX + sx * v.scale) * v.dpr), by = Math.round((v.offY + sy * v.scale) * v.dpr);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.bg, bx, by);
      // グリッドは BGM のキックに合わせて明るくなる
      const gy = (game.elapsed * (this.skin.bg === 'space' ? 30 : 12)) % 45;
      ctx.globalAlpha = 0.45 + (beat || 0) * 0.45 + Math.min(0.4, game.currentChain * 0.006);
      ctx.setTransform(k * z, 0, 0, k * z, (v.offX + (sx + zx) * v.scale) * v.dpr, (v.offY + (sy + zy) * v.scale) * v.dpr);
      if (this.grid) {
        // 星：数百個の小さな四角を描くだけ（全画面の画像を重ねるより軽い）
        const t = this.grid;
        for (let y = -gy; y < H; y += 45) {
          for (let i = 0; i < t.length; i++) {
            const st = t[i];
            ctx.fillStyle = st.c;
            ctx.fillRect(st.x - st.r / 2, y + st.y - st.r / 2, st.r, st.r);
          }
        }
      } else {
        // グリッド：線で描く（全画面の画像を重ねるより軽い）
        const synth = this.skin.bg === 'synth';
        ctx.strokeStyle = synth ? 'rgba(255,80,220,0.14)' : 'rgba(80,140,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 45) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = 45 - gy; y <= H; y += 45) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
        ctx.fillStyle = synth ? 'rgba(255,150,240,0.4)' : 'rgba(120,200,255,0.35)';
        for (let x = 0; x <= W; x += 90) for (let y = 90 - gy; y <= H; y += 90) ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      ctx.globalAlpha = 1;

      this.drawPhase(ctx, game, W, H, now);
      this.drawWarning(ctx, game, W, H, now);

      ctx.globalCompositeOperation = 'lighter';
      this.drawWaves(ctx, game);
      this.drawArcs(ctx, game);
      this.drawParticles(ctx, game, now);
      this.drawFx(ctx, fx);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.setTransform(k, 0, 0, k, v.offX * v.dpr, v.offY * v.dpr); // 文字は揺らさない・寄せない
      this.drawLabels(ctx, game, fx);

      if (fx.flash * this.flashK > 0.003) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = fx.flash * this.flashK;
        ctx.fillStyle = '#cfefff';
        ctx.fillRect(0, 0, this.cv.width, this.cv.height);
        ctx.globalAlpha = 1;
      }
    }

    // ラストスパートの雰囲気（段階が上がるほど強く。画面が見づらくならない程度）
    drawPhase(ctx, game, W, H, now) {
      const i = game.phaseIndex;
      if (i < 0 || game.state === 'over') return;
      const strength = [0.05, 0.08, 0.13][i] || 0.05;
      const speed = [2, 3.5, 6][i] || 2;
      const a = strength * (0.6 + 0.4 * Math.sin(now * speed));
      const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
      grad.addColorStop(0, 'rgba(255,40,160,0)');
      grad.addColorStop(1, i === 2 ? 'rgba(255,60,200,1)' : 'rgba(170,60,255,1)');
      ctx.globalAlpha = a;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    drawWarning(ctx, game, W, H, now) {
      const f = game.fillRatio;
      if (f < C.particles.warnYellow || game.state === 'ready') return;
      const red = f >= C.particles.warnRed;
      const speed = red ? 9 : 5;
      const a = (0.35 + 0.35 * Math.sin(now * speed)) * (red ? 1 : 0.8);
      ctx.globalAlpha = Math.max(0, a);
      ctx.strokeStyle = red ? COL.warnRed : COL.warnYellow;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);
      ctx.globalAlpha = Math.max(0, a * 0.4);
      ctx.lineWidth = 26;
      ctx.strokeRect(13, 13, W - 26, H - 26);
      ctx.globalAlpha = 1;
    }

    // 衝撃波（コレクションの「衝撃波」で形が変わる。青属性の衝撃波も同じ形）
    drawWaves(ctx, game) {
      const style = this.skin.wave;
      for (let i = 0; i < game.waves.length; i++) {
        const w = game.waves[i];
        const p = w.r / w.maxR;
        const col = w.attr >= 0 ? AC[w.attr] : GLOW;
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.9 * (1 - p * 0.6);
        ctx.lineWidth = 5 * (1 - p) + 1.5;
        ctx.beginPath();
        if (style === 'hex') {
          for (let k = 0; k <= 6; k++) {
            const a = k / 6 * 6.2832 + 0.5236;
            const x = w.x + Math.cos(a) * w.r, y = w.y + Math.sin(a) * w.r;
            if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
        } else {
          ctx.arc(w.x, w.y, w.r, 0, 6.2832);
        }
        ctx.stroke();
        ctx.globalAlpha = 0.12 * (1 - p);
        ctx.fill();
        if (style === 'double' && w.r > 12) {
          ctx.globalAlpha = 0.6 * (1 - p);
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(w.x, w.y, w.r * 0.72, 0, 6.2832); ctx.stroke();
        } else if (style === 'burst') {
          ctx.globalAlpha = 0.7 * (1 - p);
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 12; k++) {
            const a = k / 12 * 6.2832 + p;
            ctx.moveTo(w.x + Math.cos(a) * w.r * 0.85, w.y + Math.sin(a) * w.r * 0.85);
            ctx.lineTo(w.x + Math.cos(a) * w.r * 1.15, w.y + Math.sin(a) * w.r * 1.15);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 電撃：太い光・色の芯・白い芯の 3 層＋ときどき枝分かれ
    drawArcs(ctx, game) {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      const pts = this._pts || (this._pts = new Float32Array(16));
      const style = this.skin.lightning;
      const wMul = style === 'thick' ? 1.8 : 1;
      const straight = style === 'laser';
      const tNow = performance.now() / 1000;
      for (let i = 0; i < game.arcs.length; i++) {
        const a = game.arcs[i];
        const prog = Math.min(1, a.t / a.dur);
        const fade = a.t > a.dur ? 1 - (a.t - a.dur) / 0.16 : 1;
        if (fade <= 0) continue;
        const ex = a.sx + (a.tx - a.sx) * prog, ey = a.sy + (a.ty - a.sy) * prog;
        const dx = ex - a.sx, dy = ey - a.sy;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const jag = straight ? 0 : Math.min(16, len * 0.13);
        const seg = 7;
        pts[0] = a.sx; pts[1] = a.sy;
        for (let s = 1; s < seg; s++) {
          const t = s / seg;
          const off = (Math.random() * 2 - 1) * jag;
          pts[s * 2] = a.sx + dx * t + nx * off;
          pts[s * 2 + 1] = a.sy + dy * t + ny * off;
        }
        pts[seg * 2] = ex; pts[seg * 2 + 1] = ey;
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        for (let s = 1; s <= seg; s++) ctx.lineTo(pts[s * 2], pts[s * 2 + 1]);
        // 枝分かれ
        if (len > 50 && !straight) {
          const b = 2 + ((Math.random() * (seg - 3)) | 0);
          const bx = pts[b * 2], by = pts[b * 2 + 1];
          const bl = len * (0.15 + Math.random() * 0.15);
          const ang = Math.atan2(dy, dx) + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6);
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(ang) * bl * 0.5 + nx * jag * 0.5, by + Math.sin(ang) * bl * 0.5 + ny * jag * 0.5);
          ctx.lineTo(bx + Math.cos(ang) * bl, by + Math.sin(ang) * bl);
        }
        ctx.strokeStyle = style === 'prism' ? 'hsl(' + (((tNow * 240 + i * 47) % 360) | 0) + ',100%,62%)' : AC[a.attr];
        ctx.globalAlpha = 0.22 * fade;
        ctx.lineWidth = 10 * wMul;
        ctx.stroke();
        ctx.globalAlpha = 0.7 * fade;
        ctx.lineWidth = 3.2 * wMul;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.95 * fade;
        ctx.lineWidth = (straight ? 2 : 1.3) * wMul;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.lineCap = 'butt';
    }

    drawParticles(ctx, game, now) {
      const parts = game.parts;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (!p.active) continue;
        const primed = p.state === CR.PRIMED;
        const spr = primed ? this.hotSprites[p.attr][p.tier] : this.sprites[p.attr][p.tier];
        // ゆっくり明滅させる（起爆中は大きく光る）
        // 速く動いている粒子（飛び込み・吹き飛び）は光の尾を引く
        const v2 = p.vx * p.vx + p.vy * p.vy;
        if (v2 > 6400) {
          const v = Math.sqrt(v2), k = Math.min(1, (v - 80) / 200);
          const len = Math.min(70, v * 0.16);
          ctx.strokeStyle = AC[p.attr];
          ctx.globalAlpha = 0.55 * k;
          ctx.lineWidth = p.r * 1.1;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / v * len, p.y - p.vy / v * len); ctx.stroke();
          ctx.globalAlpha = 1;
        }
        const pulse = primed ? 1.35 : 1 + 0.08 * Math.sin(now * 3 + p.phase);
        const s = p.r * 6 * pulse;
        ctx.drawImage(spr, p.x - s / 2, p.y - s / 2, s, s);
        // 大型粒子は回る輪で目立たせる
        if (p.tier === 2) {
          const rot = now * 2 + p.phase;
          ctx.strokeStyle = AC[p.attr];
          ctx.globalAlpha = 0.7;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.9, rot, rot + 4.2); ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }

    drawFx(ctx, fx) {
      for (let i = 0; i < fx.rings.length; i++) {
        const r = fx.rings[i];
        const p = r.t / r.dur;
        const e = 1 - (1 - p) * (1 - p);
        ctx.globalAlpha = (1 - p) * 0.9;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.w * (1 - p) + 0.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, 6.2832); ctx.stroke();
      }
      // 爆発の閃光（重なっても白飛びしないよう控えめに）
      for (let i = 0; i < fx.flashes.length; i++) {
        const f = fx.flashes[i];
        const p = f.t / f.dur;
        const r = f.r * (0.5 + p * 0.7) * 1.4;
        ctx.globalAlpha = (1 - p) * 0.45 * this.flashK;
        ctx.drawImage(this.flashSprites[f.attr], f.x - r, f.y - r, r * 2, r * 2);
      }
      // 火花：速さに応じた尾を引く線。属性 × 明るさ 3 段階でまとめて描く（描画回数を抑える）
      ctx.lineCap = 'round';
      for (let at = 0; at < AC.length; at++) {
        ctx.strokeStyle = AC[at];
        for (let band = 0; band < 3; band++) {
          const lo = band / 3, hi = (band + 1) / 3;
          let any = false;
          if (fx.pixel) {
            // PIXEL：四角いドット
            ctx.fillStyle = AC[at];
            ctx.globalAlpha = 0.35 + band * 0.3;
            const z = 2 + band * 1.5;
            for (let i = 0; i < fx.sparks.length; i++) {
              const s = fx.sparks[i];
              if (s.attr !== at) continue;
              const l = s.life / s.max;
              if (l < lo || l >= hi) continue;
              ctx.fillRect(s.x - z / 2, s.y - z / 2, z, z);
            }
            continue;
          }
          ctx.beginPath();
          for (let i = 0; i < fx.sparks.length; i++) {
            const s = fx.sparks[i];
            if (s.attr !== at) continue;
            const l = s.life / s.max;
            if (l < lo || l >= hi) continue;
            ctx.moveTo(s.x - s.vx * 0.045, s.y - s.vy * 0.045);
            ctx.lineTo(s.x, s.y);
            any = true;
          }
          if (!any) continue;
          ctx.globalAlpha = 0.35 + band * 0.3;
          ctx.lineWidth = 1.2 + band * 0.9;
          ctx.stroke();
        }
      }
      ctx.lineCap = 'butt';
      ctx.globalAlpha = 1;
    }

    drawLabels(ctx, game, fx) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // 組み合わせ名などの小さな文字
      for (let i = 0; i < fx.pops.length; i++) {
        const t = fx.pops[i];
        const p = t.t / t.dur;
        this.text(ctx, t.text, t.x, t.y - p * 24, 15, p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4, t.color);
      }
      // 連鎖数は HUD のすぐ下に固定して大きく出す（位置が動かないので読みやすい）
      const cx = this.view.W / 2;
      const top = this.labelTop;
      let g = null;
      if (game.state !== 'over') for (let i = 0; i < game.groups.length; i++) if (!g || game.groups[i].count > g.count) g = game.groups[i];
      if (g && g.count >= 3) {
        const pulse = 1 + (fx.rankPulse || 0) * 0.25;
        const size = Math.min(72, 30 + g.count * 0.5) * pulse;
        this.text(ctx, g.count + ' CHAIN', cx, top + size * 0.6, size, 1);
        if (g.rank >= 0) {
          const R = C.ranks[g.rank];
          this.text(ctx, R.name, cx, top + size * 1.35, size * 0.55, 1, R.color);
        }
        // 追いタップ（LINK）の受付：残り時間のバー。ここで別の群れをタップすると連鎖が続く
        const left = game.linkLeft;
        const y = top + size * 1.75 + 14;
        if (left > 0) {
          const w = 220;
          this.text(ctx, 'TAP!', cx, y, 26, 1, '#ffd23f');
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(0,10,30,0.8)';
          ctx.fillRect(cx - w / 2 - 2, y + 18, w + 4, 12);
          ctx.fillStyle = left < 0.35 ? COL.warnRed : '#ffd23f';
          ctx.fillRect(cx - w * left / 2, y + 20, w * left, 8);
        } else if (g.links > 0) {
          this.text(ctx, 'LINK ' + g.links + '  ×' + game.linkMul(g).toFixed(2), cx, y, 20, 1, '#ffd23f');
        }
        ctx.globalAlpha = 1;
        return;
      }
      const t = fx.texts[fx.texts.length - 1];
      if (t) {
        const p = t.t / t.dur;
        const a = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        const size = Math.min(72, 30 + t.count * 0.5) * (p < 0.08 ? 1 + (0.08 - p) * 4 : 1);
        const y = top + size * 0.6 - p * 20;
        this.text(ctx, t.count + ' CHAIN', cx, y, size, a);
        let y2 = y + size * 0.8;
        if (t.rank >= 0) {
          const R = C.ranks[t.rank];
          y2 = y + size * 0.75;
          this.text(ctx, R.name, cx, y2, size * 0.55, a, R.color);
          y2 += size * 0.6;
        }
        this.text(ctx, '+' + t.score.toLocaleString(), cx, y2, size * 0.45, a);
      }
      ctx.globalAlpha = 1;
    }

    text(ctx, str, x, y, size, alpha, color) {
      ctx.globalAlpha = alpha;
      ctx.font = '900 ' + Math.round(size) + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.lineWidth = Math.max(3, size * 0.12);
      ctx.strokeStyle = 'rgba(0,10,30,0.85)';
      ctx.strokeText(str, x, y);
      ctx.fillStyle = color || '#ffffff';
      ctx.fillText(str, x, y);
    }
  }

  CR.Renderer = Renderer;
})();
