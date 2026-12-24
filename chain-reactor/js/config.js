// CHAIN REACTOR — 調整用の数値はすべてここに集める（プレイテストでここだけ触ればよい）
// 強化の効果量は js/upgrades.js にまとめてある
window.CR = window.CR || {};
CR.CONFIG = {
  world: {
    width: 540,        // 論理座標の横幅（固定）
    minHeight: 800,    // 縦の論理サイズは画面比率から決める（この範囲に収める）
    maxHeight: 1170,
  },
  render: {
    maxDpr: 2,
    // 重い端末では描画の解像度を自動で下げる：プレイ中の平均 fps が lowFps 未満の状態が checkSec 秒続いたら 1 段下げる
    autoQuality: { lowFps: 45, checkSec: 3, dprSteps: [2, 1.5, 1.25, 1] },
  },

  time: { total: 180, lastSpurt: 30 },

  tap: { cooldown: 0.12 }, // 多重発火防止だけ（連打の制限はエネルギーで行う）

  shockwave: { maxRadius: 115, speed: 650 },

  // 追いタップ（LINK）：連鎖が途切れた直後の受付時間内にタップすると、連鎖数を引き継いで続けられる
  link: {
    window: 1.1,          // 最初の受付時間（秒）
    windowDecay: 0.88,    // LINK するたびに受付時間がこの倍率で短くなる
    windowMin: 0.3,
    minGain: 3,           // 直前のタップでこの数以上爆発していないと受付が開かない（空打ちで延命させない）
    scoreStep: 0.15,      // LINK 1 回ごとのスコア倍率の増加
    scoreMax: 3,
    joinMax: 1.7,           // 連打型の倍率の上限
  },

  energy: {
    max: 100,
    start: 100,
    tapCost: 20,
    regenPerSec: 7,           // 自然回復（0 から 1 回分まで約 3 秒）
    recoverPerParticle: 0.3,  // 爆発 1 個ごとの回復
    recoverPerChain: 0.005,    // 連鎖数 × これ を追加で回復（大連鎖ほど多く回復）
  },

  particles: {
    packMin: 3,         // 新しい粒子は同じ色のまとまりで入ってくる（この数の範囲）
    packMax: 6,
    packSpread: 48,     // まとまりの広がり
    limit: 150,         // 粒子数上限（到達でゲーム終了）
    initial: 45,        // 開始時の粒子数
    warnYellow: 0.8,    // 80%：画面端が黄色く点滅
    warnRed: 0.9,       // 90%：警告表示
    spawnIntervalStart: 0.42, // 出現間隔（秒）開始時
    spawnIntervalEnd: 0.30,   // 出現間隔（秒）残り 30 秒の時点（その後はラストスパートの倍率がかかる）
    refillBelow: 25,    // 粒子がこれより少ないときは出現を速めて、画面が空にならないようにする
    refillMul: 2,
    entrySpeed: 300,    // 新しい粒子が画面の外から飛び込んでくる速さ（入った後は drag で普段の速さへ落ちる）
    drag: 2.2,          // 吹き飛んだ後に元の速度へ戻る速さ
    wander: 0.7,        // ふらふら漂う強さ
    // サイズ：小・中・大（大きいほど爆発範囲・電撃の到達距離が大きい。どれも一撃で爆発）
    tiers: [
      { name: 'S', r: 7,  weight: 60, blast: 34, arcRange: 130, arcs: 2, score: 10, speedMin: 30, speedMax: 56 },
      { name: 'M', r: 10, weight: 30, blast: 46, arcRange: 150, arcs: 2, score: 20, speedMin: 24, speedMax: 46 },
      { name: 'L', r: 14, weight: 10, blast: 64, arcRange: 180, arcs: 3, score: 40, speedMin: 18, speedMax: 36 },
    ],
  },

  // 属性（出現率は weight の比。強化で変わる）
  attributes: [
    { key: 'blue',   name: '青', label: '拡散', color: '#3aa8ff', weight: 1 },
    { key: 'red',    name: '赤', label: '爆発', color: '#ff3d5a', weight: 1 },
    { key: 'purple', name: '紫', label: '分岐', color: '#b65cff', weight: 1 },
    { key: 'green',  name: '緑', label: '回復', color: '#3dff8a', weight: 1 },
  ],
  attr: {
    blueWaveMul: 1.8,     // 青（色をまたぐ橋渡し役。衝撃波は全色に当たる）：爆発時に「爆発範囲 × これ」まで広がる衝撃波を出す
    blueWaveSpeed: 420,
    redBlastMul: 1.6,     // 赤：爆発範囲の倍率
    purpleArcsAdd: 2,     // 紫：電撃の本数 +
    greenRecoverMul: 4,   // 緑：エネルギー回復の倍率
  },

  // 属性の組み合わせ：属性 a の爆発・電撃・衝撃波が属性 b を起爆したとき（順不同）に発動
  // effect: 'arcs'（電撃 +value 本） / 'energy'（エネルギー +value） / 'blast'（爆発範囲 ×value） / 'none'
  // ここに行を足すだけで組み合わせを増やせる
  combos: [
    { a: 'blue',   b: 'purple', name: 'STORM',    score: 1.5, effect: 'arcs',   value: 1 },
    { a: 'red',    b: 'green',  name: 'BLOOM',    score: 1.5, effect: 'energy', value: 4 },
    { a: 'red',    b: 'purple', name: 'OVERLOAD', score: 1.5, effect: 'blast',  value: 1.35 },
    { a: 'blue',   b: 'green',  name: 'FLOW',     score: 2.0, effect: 'none',   value: 0 },
  ],

  chain: {
    waveFuse: 0.02,       // 衝撃波に触れてから爆発までの時間
    blastDelayMin: 0.05,  // 爆風で誘爆するまでの時間（近いほど速い）
    blastDelayMax: 0.13,
    sameColorArcs: true,  // 電撃は同じ色の粒子にだけ飛ぶ（FINAL BURST 中は全色に飛ぶ）
    arcSpeed: 1500,       // 電撃の飛ぶ速さ（論理px/秒）
    arcMinTime: 0.07,
    multStep: 0.08,       // 連鎖1つごとのスコア倍率の増加
    multMax: 12,
    knockRadiusMul: 2.4,  // 爆風で吹き飛ばす範囲（爆発範囲の倍率）
    knockImpulse: 170,
  },

  // コンボランク（連鎖数がこの数以上で表示）
  ranks: [
    { min: 10,  name: 'GOOD',      color: '#7ff0ff' },
    { min: 25,  name: 'GREAT',     color: '#5cff9d' },
    { min: 50,  name: 'AMAZING',   color: '#ffd23f' },
    { min: 100, name: 'LEGENDARY', color: '#ff5cf0' },
  ],

  // 強化選択：n 回目の強化は スコア base × n^exp で発生
  upgrade: {
    thresholdBase: 1800,
    thresholdExp: 1.7,
    rarity: { COMMON: 65, RARE: 25, EPIC: 10 },
    choices: 3,
    styleChance: 0.6,     // 2 回目以降、型を伸ばす強化が 1 枚混ざる確率
    inputLock: 0.6,       // 表示直後の誤タップ防止（秒）
    noUpgradeInFinal: true, // FINAL BURST 中は止めない
  },

  // 型（最初の強化で選ぶ）。向いた打ち方をしたときにどれも同じくらい伸びるように調整する
  styles: {
    mono:   { fav: 1.8, other: 0.6, spawn: 1.6 },            // 単色特化：1 色だけ高得点
    rapid:  { cost: 0.8, wave: 0.75, joinStep: 0.02 },     // 連打型：連鎖中のタップすべてで倍率が伸びる
    sniper: { full: 2.8, cost: 1.7, fullAt: 0.97 },            // 一撃型：満タンの 1 発が高得点
    link:   { step: 1.25, window: 1.25, unlinked: 0.7 },       // リンク型：LINK の倍率が大きく伸びる
    prism:  { cross: 1.9, same: 0.8 },                       // 混色型：色をまたぐ誘爆が高得点
  },

  // ラストスパート：残り時間 from 秒から適用（出現ペース倍率・電撃距離倍率・自然回復倍率）
  lastSpurt: [
    { from: 30, name: 'LAST SPURT',  spawnMul: 1.35, arcRangeMul: 1.0,  regenMul: 1.0 },
    { from: 20, name: 'RUSH',        spawnMul: 1.7,  arcRangeMul: 1.15, regenMul: 1.4 },
    // softCap：FINAL BURST 中は粒子数がこの割合以上なら新しく出さない（理不尽な終了と処理負荷を防ぐ）
    { from: 10, name: 'FINAL BURST', spawnMul: 2.8,  arcRangeMul: 1.3,  regenMul: 2.2, softCap: 0.85, anyColor: true },
  ],

  // スコアランク（結果画面）。sim の目安：中級≒A〜S、型に合った上手い打ち方≒S〜SS
  scoreRanks: [
    { min: 0,      name: 'D',  color: '#8aa0b8' },
    { min: 20000,  name: 'C',  color: '#7ff0ff' },
    { min: 45000,  name: 'B',  color: '#5cff9d' },
    { min: 80000,  name: 'A',  color: '#3aa8ff' },
    { min: 120000,  name: 'S',  color: '#ffd23f' },
    { min: 180000, name: 'SS', color: '#ff5cf0' },
  ],

  // ゲーム内通貨（見た目アイテムの購入専用。ゲームの強さには使えない）
  economy: {
    name: 'CORE',
    perScore: 100,                          // スコア 100 点ごとに 1
    rankBonus: [0, 20, 50, 100, 200, 300],  // スコアランク D〜SS のボーナス
  },

  fx: {
    maxSparks: 500,
    maxRings: 140,
    shakeMax: 12,
    flashMax: 0.14,       // 大連鎖の画面フラッシュの上限（まぶしすぎないように）
  },

  colors: {
    bg: '#050914',
    wave: '#9ff3ff',
    warnYellow: '#ffd23f',
    warnRed: '#ff3b5c',
  },
};
