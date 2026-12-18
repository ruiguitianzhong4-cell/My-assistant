// ゲームバランスの数値はすべてここに集める（コードに直接書かない）。
// 「仕様」= 仕様書で決まっている値。変えるときは仕様書から。
// 「仮」 = 仕様書に数字がない値。プレイテストで調整する。

import type { Difficulty, ElementId, EnemyRank } from './types';

export const BALANCE = {
  team: {
    /** 1編成の人数（仕様） */
    size: 5,
    /** 編成プリセットの数（仕様） */
    presetCount: 5,
  },
  board: {
    /** 盤面の幅・高さ（仕様：9×9 の81マス。パズル変更仕様書） */
    cols: 9,
    rows: 9,
    /** 属性玉を消せる最小チェーン数（仕様：3個以上） */
    minChain: 3,
    /** 共通ピース（回復・エネルギー・進化）を消せる最小数（決定：1個＝タップでも消せる） */
    minChainCommon: 1,
    /** 仮：共通ピースの出現率に掛ける倍率（決定：共通ピースは少なめ）。ステージの割合 × これ */
    commonRateScale: 0.5,
    // 以下は仮（手触りの調整用。単位はマス）
    /** 落下の加速度（マス/秒²）と最高速度（マス/秒） */
    fallGravity: 60,
    fallMaxSpeed: 22,
    /** なぞり始めの当たり判定の半径（ピース中心から）。すき間を押しても近いピースを拾う */
    startHitRadius: 0.62,
    /** なぞり中の当たり判定の半径。小さめにして斜めに動かしたとき縦横の隣を拾いにくくする（補正判定） */
    moveHitRadius: 0.42,
    /** 隣接とみなす中心間の距離（縦横それぞれ）。落下中で位置がずれていても隣ならつなげる */
    adjacentMax: 1.45,
    /** これより上（盤面外）にいるピースは選べない */
    selectableMinY: -0.5,
    /** 指の移動を細かく分けて判定する間隔（速くなぞっても飛ばさない） */
    pointerStep: 0.2,
    /** 消去演出の長さ（ミリ秒）。短く */
    clearEffectMs: 160,
  },
  combo: {
    /** 前のチェーン終了からこの秒数以内なら連続消去が続く（仕様：5秒） */
    windowSec: 5,
  },
  battle: {
    /** 制限時間（仕様：通常90秒、大型ボス120秒） */
    timeLimitSec: { normal: 90, bigBoss: 120 },
    // 以下は仮（プレイテストで調整）
    /** 共通スキルエネルギーの上限 */
    energyMax: 100,
    /** スキル1回の演出時間（秒）。この間はバトル時間・敵の攻撃タイマー・パズルが止まる */
    skillPauseSec: 1.2,
    /** 属性玉を消したときの攻撃：攻撃力 ×（消した数 ÷ この数）× ボーナス × 同属性の人数の倍率 */
    piecesPerAttack: 3,
    /** チェーンボーナス：3個を超えた1個ごとに +この割合（上限あり）。攻撃・エネルギー・進化ゲージに掛かる */
    chainBonusPerPiece: 0.05,
    chainBonusMax: 2.0,
    /** コンボボーナス：2コンボ目から1コンボごとに +この割合（上限あり）。攻撃・エネルギー・進化ゲージに掛かる */
    comboBonusPerCombo: 0.1,
    comboBonusMax: 2.0,
    /** 消した属性玉1個あたりのエネルギー（その属性のモンスターが編成にいるとき。人数によらず1回） */
    energyPerMonsterPiece: 2,
    /**
     * 仕様（テスト用の仮設定）：同じ属性のモンスターが何体いるかで決まる、1体あたりの倍率。
     * 添字＝その属性の人数。攻撃（memberAttack の scale）と進化ゲージに1回だけ掛ける。4体以上は最後の値
     */
    sameElementRatio: [0, 1.0, 0.75, 0.625, 0.625] as readonly number[],
    /** 仮：編成にいない属性のピース1個で増えるエネルギー（攻撃はしない） */
    energyPerElementPiece: 2,
    energyPerEnergyPiece: 8,
    /** 回復ピース1個あたりの回復（チーム最大HPの割合） */
    healPerPiece: 0.03,
    /** 援護攻撃：この長さ以上のチェーン、またはこのコンボ数以上で、消していない仲間も攻撃する */
    assistMinChain: 6,
    assistMinCombo: 8,
    /** 援護攻撃の強さ（その仲間の攻撃力に対する割合） */
    assistRatio: 0.3,
    /** 強化・弱体化の上限（割合） */
    buffCap: 0.6,
    /** 敵の攻撃タイマーが最初に何割たまった状態で始まるか（開幕すぐ攻撃されないように 0） */
    enemyTimerStart: 0,
  },
  evolution: {
    // 以下は仮（プレイテストで調整）
    /** 幼体→成体、成体→最終進化に必要な進化ゲージ */
    gaugeToAdult: 100,
    gaugeToFinal: 150,
    /** 最終進化後、必殺技（固有スキル）を1段階強化するのに必要なゲージ（最大 BALANCE.growth.maxSpecialBoost 段階） */
    gaugePerBoost: 200,
    /** その属性の玉1個で、その属性のモンスターに増えるゲージ（チェーン・コンボのボーナスと同属性の人数の倍率が掛かる） */
    gaugePerMonsterPiece: 6,
    /** 進化ピース1個で、編成の全員に増えるゲージ（チェーン・コンボのボーナスが掛かる） */
    gaugePerEvolvePiece: 5,
    /** 必殺技の強化1段階ごとのスキル威力アップ */
    boostSkillPerLevel: 0.2,
    /** 進化演出の長さ（秒）。この間はスキルと同じく時間が止まる */
    pauseSec: 1.3,
  },
  element: {
    /** 属性倍率（仕様） */
    advantage: 1.25,
    disadvantage: 0.8,
    neutral: 1.0,
    /** 同属性の人数ごとのスキルエネルギー獲得ボーナス（仕様：1体0%〜5体+40%） */
    sameElementEnergyBonus: [0, 0, 0.1, 0.2, 0.3, 0.4] as readonly number[],
  },
  stage: {
    /** 通常ステージの戦闘数（仕様） */
    normalBattleCount: 3,
    /** 第1戦後・第2戦後の回復（仕様：最大HPの30%） */
    interBattleHealRatio: 0.3,
    stagesPerArea: 6,
  },
  reward: {
    /** 仮：倒した敵1体ぶんのコイン（勝ったバトルのぶんだけもらえる） */
    enemyCoin: { normal: 10, strong: 30, boss: 80, bigBoss: 300 } satisfies Record<EnemyRank, number>,
  },
  enemy: {
    /** 仮：大型ボスの特殊攻撃。阻止条件をこの割合以上満たすと「弱体化」（効果が weakenedRatio 倍） */
    counterWeakenAt: 0.5,
    weakenedRatio: 0.5,
    /** 仮：最初の特殊攻撃の予告までの秒数 */
    firstSpecialSec: 10,
  },
  growth: {
    /** 専用レベルの上限（仕様） */
    maxExclusiveLevel: 20,
    /** 必殺技強化の段階数（仕様） */
    maxSpecialBoost: 3,
  },
  difficulty: {
    // 仮：敵HP・攻撃力・報酬の倍率
    normal: { enemyHp: 1.0, enemyAttack: 1.0, reward: 1.0 },
    hard: { enemyHp: 1.8, enemyAttack: 1.5, reward: 2.0 },
  } satisfies Record<Difficulty, { enemyHp: number; enemyAttack: number; reward: number }>,
  newGame: {
    // 仮：はじめから使えるモンスター（各属性1体ずつ、5体でちょうど1編成）
    starterMonsters: ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'] as readonly string[],
    // 仮：はじめの所持通貨
    coin: 0,
    gem: 0,
  },
} as const;

export const DIFFICULTIES: readonly Difficulty[] = ['normal', 'hard'];

export const ELEMENT_ORDER: readonly ElementId[] = ['fire', 'water', 'wood', 'light', 'dark'];
