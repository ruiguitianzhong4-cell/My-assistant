// ゲームで使うデータの「形」を定義するファイル。
// 画面（React）からは独立している。

import type { Meld } from '../rules/mahjong/hand';
import type { Tile } from '../rules/mahjong/tiles';
import type { WinResult } from '../rules/mahjong/yaku';

export type PlayerId = 'p1' | 'p2';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'superRare' | 'legend';

/** カードの定義（カード図鑑に載る情報。対戦中に変化しない） */
export interface MonsterCardDef {
  id: string;
  name: string;
  type: 'monster';
  rarity: Rarity;
  cost: number;
  attribute: string; // 属性（Phase 1 では表示のみ）
  tribe: string; // 種族（Phase 1 では表示のみ）
  atk: number;
  hp: number;
  text?: string; // フレーバーテキスト。Phase 1 では効果なし
}

/** 対戦中の1枚1枚のカード（同じカードが3枚あっても instanceId で区別する） */
export interface CardInstance {
  instanceId: string;
  cardId: string;
}

/** フィールドに出ているモンスター */
export interface FieldMonster {
  instanceId: string;
  cardId: string;
  atk: number;
  maxHp: number;
  hp: number;
  /** 攻撃してタップ（横向き）になっているか */
  tapped: boolean;
  /** このターンに場に出た（召喚酔い） */
  summonedThisTurn: boolean;
}

export interface PlayerState {
  id: PlayerId;
  name: string;
  hp: number;
  /** 毎ターンの回復量（仕様書の「最大エネルギー」。上限 10） */
  energyPerTurn: number;
  /** 自分のターンを何回迎えたか（今のターンを含む） */
  turnsTaken: number;
  energy: number;
  deck: CardInstance[]; // 先頭がデッキの一番上
  hand: CardInstance[];
  field: FieldMonster[];
  graveyard: CardInstance[]; // モンスターカード墓地
  normalSummonsUsed: number;

  // ── 麻雀牌（プレイヤーごとに自分の牌デッキを使う） ──
  /** 牌山（先頭から引く。嶺上牌は Phase 2c で最後尾から引く予定） */
  tileWall: Tile[];
  /** 手牌（鳴いた面子は Phase 2c で別に管理する） */
  tileHand: Tile[];
  /** 捨て牌（河）。ずっと残り、相手も見られる */
  river: Tile[];
  /** 牌墓地。和了後に捨てた牌などが入る。牌山が尽きたらここを山に戻す（捨て牌とは別） */
  tileGraveyard: Tile[];
  /** 自分の牌山から出したドラ表示牌（相手にも公開）。カンで増える（Phase 2c） */
  doraIndicators: Tile[];
  /** このターンに引いた牌（画面で右端に離して表示するため）。ツモ和了の判定にも使う */
  drawnTileId: string | null;
  /** 鳴き・カンの面子（Phase 2c で作られる。今は常に空） */
  melds: Meld[];

  // ── 立直 ──
  riichi: boolean;
  doubleRiichi: boolean;
  /** 一発の権利が残っているか */
  ippatsu: boolean;
  /** 立直宣言牌（捨て牌で横向きに表示する） */
  riichiTileId: string | null;
  /** 立直で支払って預けているHP（和了したら戻る） */
  riichiHpHeld: number;

  /** 初期手札の引き直しが済んだか */
  mulliganDone: boolean;
}

export type GamePhase =
  | 'mulligan' // 初期手札の引き直し
  | 'main' // メインフェイズ
  | 'discard' // 手札上限を超えたので捨てる
  | 'winDiscard' // 和了後、手牌から5枚捨てる
  | 'gameOver';

export interface GameResult {
  winner: PlayerId | 'draw';
  reason: 'hp' | 'maxTurns';
}

export interface WinRecord {
  player: PlayerId;
  isTsumo: boolean;
  winTile: Tile;
  /** 和了形（手牌＋面子）。表示用 */
  hand: Tile[];
  result: WinResult;
  uraIndicators: Tile[];
}

export interface LogEntry {
  turn: number;
  text: string;
}

export interface GameState {
  players: Record<PlayerId, PlayerState>;
  /** 親（＝先攻）。Phase 1 では麻雀がないので先攻を表すだけ */
  dealer: PlayerId;
  currentPlayer: PlayerId;
  /** 通算ターン数（各プレイヤーの手番1回で +1） */
  turn: number;
  phase: GamePhase;
  /** 引き直し中のプレイヤー（phase === 'mulligan' のとき） */
  mulliganPlayer: PlayerId | null;
  result: GameResult | null;
  /** 直前の和了（画面で結果を表示するため） */
  lastWin: WinRecord | null;
  log: LogEntry[];
  /** 乱数の状態（同じ種なら同じ展開になる＝テストや不具合調査がしやすい） */
  rngSeed: number;
  /** instanceId を作るための通し番号 */
  nextInstanceNo: number;
}

/** プレイヤーが行える操作。ゲーム状態はこの操作を通してだけ変わる */
export type GameAction =
  | { type: 'mulligan'; player: PlayerId; returnInstanceIds: string[]; returnTileIds: string[] }
  | { type: 'discardTile'; player: PlayerId; tileId: string }
  | { type: 'riichi'; player: PlayerId; tileId: string }
  | { type: 'tsumo'; player: PlayerId }
  | { type: 'winDiscard'; player: PlayerId; tileIds: string[] }
  | { type: 'summon'; player: PlayerId; handInstanceId: string }
  | {
      type: 'attack';
      player: PlayerId;
      attackerId: string;
      target: { kind: 'player' } | { kind: 'monster'; instanceId: string };
    }
  | { type: 'discard'; player: PlayerId; handInstanceId: string }
  | { type: 'endTurn'; player: PlayerId };

/** 操作の結果。不正な操作は ok:false で理由を返し、状態は変えない */
export type ActionResult =
  | { ok: true; state: GameState }
  | { ok: false; error: string };
