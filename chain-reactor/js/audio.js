// CHAIN REACTOR — 音（Web Audio API でその場で合成する。音声ファイルは使わない）
// 最初のユーザー操作（PLAY ボタン）で init() を呼ぶまで何も鳴らさない
window.CR = window.CR || {};
CR.Audio = (function () {
  let ctx = null, master = null, sfx = null, bgmBus = null, noiseBuf = null;
  const vol = { bgm: 0.6, se: 0.8 };
  const last = {};

  function init() {
    if (ctx) { resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    // 爆発が重なっても音割れしないよう、最後にコンプレッサーを通す
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 6;
    comp.attack.value = 0.003; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.connect(master);
    bgmBus = ctx.createGain(); bgmBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyVolume();
    resume();
  }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }
  function suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); }
  function setVolume(kind, v) { vol[kind] = Math.max(0, Math.min(1, v)); applyVolume(); }
  function applyVolume() {
    if (!ctx) return;
    sfx.gain.value = vol.se;
    bgmBus.gain.value = vol.bgm * 0.55;
  }
  function ok() { return ctx && ctx.state === 'running'; }
  // 同じ音が短時間に重なりすぎないようにする
  function limit(key, gap) {
    const t = ctx.currentTime;
    if (last[key] !== undefined && t - last[key] < gap) return false;
    last[key] = t;
    return true;
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function tone(type, f0, f1, t, dur, peak, dest, a) {
    a = a || 0.004;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, a, peak, dur);
    o.connect(g); g.connect(dest || sfx);
    o.start(t); o.stop(t + a + dur + 0.05);
  }
  function noise(t, dur, peak, type, f0, f1, q, dest) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = type; f.Q.value = q || 0.8;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.003, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest || sfx);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function filtered(type, freq, cutoff, t, dur, peak, dest) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.3), t + dur);
    env(g, t, 0.005, peak, dur);
    o.connect(f); f.connect(g); g.connect(dest || sfx);
    o.start(t); o.stop(t + dur + 0.06);
  }

  // ---- 効果音 ----
  const se = {
    // 粒子爆発：重低音（大きいほど低く長い。連鎖が進むと少しずつ高くなって高揚感を出す）
    explode(tier, chain) {
      if (!ok() || !limit('ex', 0.032)) return;
      const t = ctx.currentTime;
      const k = 1 + Math.min(chain, 80) * 0.006;
      tone('sine', (150 - tier * 25) * k, 38, t, 0.22 + tier * 0.12, 0.38 + tier * 0.14);
      noise(t, 0.1 + tier * 0.07, 0.16 + tier * 0.06, 'lowpass', 2400, 180);
    },
    // 電撃連鎖：電子音
    zap() {
      if (!ok() || !limit('zap', 0.045)) return;
      const t = ctx.currentTime;
      tone('square', 1400 + Math.random() * 1800, 260, t, 0.05, 0.035);
      noise(t, 0.04, 0.05, 'highpass', 5000, 0, 0.7);
    },
    tap(free) {
      if (!ok()) return;
      const t = ctx.currentTime;
      noise(t, 0.2, 0.22, 'bandpass', 500, 2600, 1.2);
      tone('sine', 320, 70, t, 0.16, 0.25);
      if (free) tone('triangle', 1320, 1760, t, 0.15, 0.08);
    },
    tapFail() {
      if (!ok() || !limit('fail', 0.15)) return;
      const t = ctx.currentTime;
      tone('square', 120, 90, t, 0.09, 0.07);
      tone('square', 120, 90, t + 0.1, 0.09, 0.07);
    },
    combo() {
      if (!ok() || !limit('combo', 0.09)) return;
      const t = ctx.currentTime;
      tone('triangle', 1046, 0, t, 0.1, 0.09);
      tone('triangle', 1568, 0, t + 0.05, 0.14, 0.08);
    },
    // 追いタップ成功：つながるほど音が高くなる
    link(n) {
      if (!ok()) return;
      const t = ctx.currentTime;
      const f = mtof(72 + Math.min(n, 12) * 2);
      tone('square', f, 0, t, 0.08, 0.07);
      tone('triangle', f * 1.5, 0, t + 0.06, 0.18, 0.12);
    },
    // コンボランク：ランクが上がるほど長く高い上昇音
    rank(i) {
      if (!ok()) return;
      const t = ctx.currentTime;
      const notes = [0, 4, 7, 12, 16, 19];
      const n = 3 + i;
      for (let k = 0; k < n; k++) {
        const f = mtof(72 + notes[k % notes.length] + 12 * Math.floor(k / notes.length));
        tone('triangle', f, 0, t + k * 0.06, 0.22, 0.12);
        tone('sine', f * 2, 0, t + k * 0.06, 0.12, 0.04);
      }
    },
    // 大規模連鎖：迫力のある低音
    bigBoom(count) {
      if (!ok()) return;
      const t = ctx.currentTime;
      const s = Math.min(1, count / 120);
      tone('sine', 70, 28, t, 1.0 + s * 0.6, 0.55 + s * 0.25);
      noise(t, 0.9 + s * 0.5, 0.3, 'lowpass', 900, 50);
      tone('sawtooth', 55, 30, t, 0.6, 0.08);
    },
    upgradeOpen() {
      if (!ok()) return;
      const t = ctx.currentTime;
      [84, 88, 91, 96, 100].forEach((m, k) => tone('sine', mtof(m), 0, t + k * 0.045, 0.25, 0.07));
    },
    upgradeSelect(epic) {
      if (!ok()) return;
      const t = ctx.currentTime;
      tone('triangle', mtof(76), 0, t, 0.12, 0.12);
      tone('triangle', mtof(83), 0, t + 0.07, 0.25, 0.12);
      if (epic) { tone('sine', mtof(88), 0, t + 0.14, 0.4, 0.1); noise(t, 0.5, 0.08, 'highpass', 3000, 9000); }
    },
    // ラストスパートの段階：上昇するうねり
    phase(i) {
      if (!ok()) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(440 * (1 + i * 0.5), t + 0.7);
      f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5000, t + 0.7);
      env(g, t, 0.3, 0.14, 0.6);
      o.connect(f); f.connect(g); g.connect(sfx);
      o.start(t); o.stop(t + 1);
      noise(t, 0.8, 0.12, 'bandpass', 400, 6000, 2);
    },
    warn() {
      if (!ok() || !limit('warn', 0.5)) return;
      const t = ctx.currentTime;
      tone('square', 880, 0, t, 0.07, 0.05);
      tone('square', 660, 0, t + 0.1, 0.07, 0.05);
    },
    // ゲーム終了：スコアランクが高いほど華やかに
    result(rank) {
      if (!ok()) return;
      const t = ctx.currentTime;
      const scale = [0, 4, 7, 11, 12, 16, 19, 24];
      const n = 2 + rank;
      for (let k = 0; k < n; k++) tone('triangle', mtof(64 + scale[k]), 0, t + k * 0.1, 0.35, 0.12);
      tone('sine', mtof(64 + scale[n - 1] - 12), 0, t + n * 0.1, 0.9, 0.15);
      if (rank >= 4) noise(t + n * 0.1, 0.8, 0.07, 'highpass', 4000, 10000);
    },
    over() {
      if (!ok()) return;
      const t = ctx.currentTime;
      tone('sawtooth', 220, 55, t, 0.9, 0.12);
      noise(t, 0.8, 0.2, 'lowpass', 1200, 60);
    },
    click() {
      if (!ok()) return;
      tone('sine', 880, 1320, ctx.currentTime, 0.05, 0.06);
    },
  };

  // ---- BGM：16 分音符の簡易シーケンサー。段階（level 0〜3）でテンポと楽器が増える ----
  const TEMPO = [116, 126, 138, 154];
  const ROOTS = [45, 41, 48, 43];          // A F C G（ベースの音）
  const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const bgm = { on: false, timer: null, step: 0, nextT: 0, level: 0, lastKick: -1 };

  function bgmStep(s, t) {
    const L = bgm.level;
    const bar = (s >> 4) & 3, pos = s & 15;
    const root = ROOTS[bar], chord = CHORDS[bar];
    const B = bgmBus;
    // キック
    if (pos % 4 === 0 || (L >= 2 && pos === 14) || (L >= 3 && pos % 4 === 2 && pos > 8)) {
      tone('sine', 150, 42, t, 0.2, 0.55, B, 0.002);
      if (pos % 4 === 0) bgm.lastKick = t;
    }
    // スネア（クラップ）
    if (pos === 4 || pos === 12 || (L >= 3 && pos === 15)) noise(t, 0.12, 0.22, 'bandpass', 1700, 900, 1.2, B);
    // ハイハット
    if (pos % 2 === 0 || L >= 2) noise(t, pos % 4 === 2 ? 0.06 : 0.03, L >= 1 ? 0.07 : 0.05, 'highpass', 7500, 0, 0.7, B);
    // ベース
    if (pos % 2 === 0) {
      const oct = (pos === 6 || pos === 14) ? 12 : 0;
      filtered('sawtooth', mtof(root + oct), 600 + L * 350, t, 0.16, 0.16, B);
    }
    // パッド（小節の頭）
    if (pos === 0) chord.forEach(m => filtered('triangle', mtof(m), 1400, t, 1.6, 0.035, B));
    // アルペジオ（ラストスパートから）
    if (L >= 1 && pos % 2 === 1) {
      const m = chord[(pos >> 1) % 3] + 12 + (L >= 3 && pos > 8 ? 12 : 0);
      filtered('square', mtof(m), 2600, t, 0.09, 0.035 + L * 0.008, B);
    }
  }
  function schedule() {
    if (!bgm.on || !ok()) return;
    const spb = 60 / TEMPO[bgm.level] / 4;
    while (bgm.nextT < ctx.currentTime + 0.12) {
      bgmStep(bgm.step, bgm.nextT);
      bgm.nextT += spb;
      bgm.step = (bgm.step + 1) & 63;
    }
  }
  function startBgm() {
    if (!ctx) return;
    stopBgm();
    bgm.on = true; bgm.step = 0; bgm.level = 0;
    bgm.nextT = ctx.currentTime + 0.08;
    bgm.timer = setInterval(schedule, 25);
  }
  function stopBgm() {
    bgm.on = false;
    if (bgm.timer) clearInterval(bgm.timer);
    bgm.timer = null;
  }
  function setLevel(l) { bgm.level = Math.max(0, Math.min(3, l)); }
  // 再開時は予定時刻を今に合わせる（止めていた間の音をまとめて鳴らさない）
  function resync() { if (ctx) bgm.nextT = ctx.currentTime + 0.05; }
  // キックからの経過で 1→0 になる値（背景の脈動に使う）
  function beat() {
    if (!ok() || !bgm.on || bgm.lastKick < 0) return 0;
    const d = ctx.currentTime - bgm.lastKick;
    return d < 0 ? 0 : Math.max(0, 1 - d * 5);
  }

  return { init, resume, suspend, setVolume, vol, se, startBgm, stopBgm, setLevel, resync, beat };
})();
