// ゲーム全体の数値設定。
// 仕様書で「暫定」「後から調整」とされている数値はここにまとめる。
// 数値を変えたいときは、このファイルだけ直せばよい。

export const GAME_CONFIG = {
  /** プレイヤーの初期HP */
  startingPlayerHp: 10_000,

  /** 開始時の最大エネルギー・保有エネルギー */
  startingMaxEnergy: 2,
  startingEnergy: 2,
  /** ターン開始時に増える量 */
  maxEnergyGainPerTurn: 1,
  energyGainPerTurn: 1,
  /** 通常の上限 */
  maxEnergyCap: 10,
  energyCap: 20,

  /** モンスターカード */
  monsterDeckSize: 50,
  startingHandSize: 6,
  handLimit: 7,
  maxCopiesPerCard: 3,
  maxCopiesLegend: 1,

  /** フィールド */
  fieldLimit: 5,
  normalSummonsPerTurn: 1,

  /** ATK/HP の通常上限 */
  statCap: 5_000,

  /**
   * 最大ターン数（暫定 40）。
   * 【未確定】「1ターン」を各プレイヤーの手番1回と数えている（＝それぞれ20回ずつ）。
   * 仕様確認後に変更する可能性あり。
   */
  maxTurns: 40,
} as const;

export type GameConfig = typeof GAME_CONFIG;
