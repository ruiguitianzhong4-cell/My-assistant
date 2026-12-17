// ゲーム全体の数値設定。
// 仕様書で「暫定」「後から調整」とされている数値はここにまとめる。
// 数値を変えたいときは、このファイルだけ直せばよい。

export const GAME_CONFIG = {
  /** プレイヤーの初期HP */
  startingPlayerHp: 10_000,

  /**
   * エネルギー（2026-12-17 確定）
   * - 自分の最初のターンは 2 エネルギーで始まる（回復なし）
   * - 2回目の自分のターンに 1 回復、3回目に 2 回復、4回目に 3 回復…と増え、回復量は最大 10
   * - 使わなかった分は持ち越す。保有エネルギーの上限は 20
   */
  startingEnergy: 2,
  /** 最初の回復量（2回目のターンで +1 されて 1 になる） */
  startingEnergyPerTurn: 0,
  energyPerTurnGain: 1,
  /** 毎ターンの回復量の上限（＝仕様書の「最大エネルギー 10」） */
  energyPerTurnCap: 10,
  /** 保有エネルギーの上限 */
  energyCap: 20,

  /** モンスターカード */
  monsterDeckSize: 50,
  startingHandSize: 6,
  handLimit: 7,
  maxCopiesPerCard: 3,
  maxCopiesLegend: 1,

  /** 麻雀牌 */
  tileDeckSize: 48,
  maxCopiesPerTile: 4,
  maxRedFives: 3,
  startingTileHandSize: 13,
  maxTileMulligan: 3,
  /** 立直で支払うHP（和了したら戻る） */
  riichiHpCost: 100,
  /** 和了後に手牌から捨てる枚数・補充する枚数 */
  winDiscardCount: 5,
  winRefillCount: 4,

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
