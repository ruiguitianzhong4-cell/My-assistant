// ゲームバランスの数値はすべてここに集める（コードに直接書かない）。
// 「仕様」= 仕様書で決まっている値。変えるときは仕様書から。
// 「仮」 = 仕様書に数字がない値。プレイテストで調整する。

import type { Difficulty, ElementId } from './types';

export const BALANCE = {
  team: {
    /** 1編成の人数（仕様） */
    size: 5,
    /** 編成プリセットの数（仕様） */
    presetCount: 5,
  },
  board: {
    /** 盤面の幅・高さ（仕様：7×7） */
    cols: 7,
    rows: 7,
    /** 消せる最小チェーン数（仕様：3個以上） */
    minChain: 3,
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
