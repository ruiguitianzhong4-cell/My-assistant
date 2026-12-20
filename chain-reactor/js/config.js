// CHAIN REACTOR — 調整用の数値はすべてここに集める（プレイテストでここだけ触ればよい）
window.CR = window.CR || {};
CR.CONFIG = {
  world: {
    width: 540,        // 論理座標の横幅（固定）
    minHeight: 800,    // 縦の論理サイズは画面比率から決める（この範囲に収める）
    maxHeight: 1170,
  },
  render: { maxDpr: 2 },

  time: { total: 180, lastSpurt: 30 },

  // 第1段階：エネルギー（第2段階）の代わりに、連打防止の短いクールダウンだけ置く
  tap: { cooldown: 0.35 },

  shockwave: { maxRadius: 115, speed: 650 },

  particles: {
    limit: 150,         // 粒子数上限（到達でゲーム終了）
    initial: 28,        // 開始時の粒子数
    warnYellow: 0.8,    // 80%：画面端が黄色く点滅
    warnRed: 0.9,       // 90%：警告表示
    spawnIntervalStart: 0.70, // 出現間隔（秒）開始時
    spawnIntervalEnd: 0.28,   // 出現間隔（秒）終了時
    drag: 2.2,          // 吹き飛んだ後に元の速度へ戻る速さ
    wander: 0.7,        // ふらふら漂う強さ
    // サイズ：小・中・大（大きいほど爆発範囲・電撃の到達距離が大きい。どれも一撃で爆発）
    tiers: [
      { name: 'S', r: 7,  weight: 60, blast: 34, arcRange: 130, arcs: 2, score: 10, speedMin: 18, speedMax: 36 },
      { name: 'M', r: 10, weight: 30, blast: 46, arcRange: 150, arcs: 2, score: 20, speedMin: 14, speedMax: 30 },
      { name: 'L', r: 14, weight: 10, blast: 64, arcRange: 180, arcs: 3, score: 40, speedMin: 10, speedMax: 24 },
    ],
  },

  chain: {
    waveFuse: 0.02,       // 衝撃波に触れてから爆発までの時間
    blastDelayMin: 0.05,  // 爆風で誘爆するまでの時間（近いほど速い）
    blastDelayMax: 0.13,
    arcSpeed: 1500,       // 電撃の飛ぶ速さ（論理px/秒）
    arcMinTime: 0.07,
    multStep: 0.08,       // 連鎖1つごとのスコア倍率の増加
    multMax: 12,
    knockRadiusMul: 2.4,  // 爆風で吹き飛ばす範囲（爆発範囲の倍率）
    knockImpulse: 170,
  },

  fx: {
    maxSparks: 500,
    maxRings: 140,
    shakeMax: 12,
    flashMax: 0.14,       // 大連鎖の画面フラッシュの上限（まぶしすぎないように）
  },

  colors: {
    bg: '#050914',
    grid: 'rgba(60,110,200,0.07)',
    particle: '#3fe6ff',  // 第2段階で属性ごとの色に分ける
    wave: '#9ff3ff',
    arc: '#bfe9ff',
    warnYellow: '#ffd23f',
    warnRed: '#ff3b5c',
  },
};
