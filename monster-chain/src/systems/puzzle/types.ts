// パズルの型。パズルは UI にもバトルにも依存しない（座標の単位はマス）。

import type { ElementId } from '../../data/types';

export type CommonPieceType = 'energy' | 'heal' | 'evolve';

export type PieceKind =
  | { type: 'monster'; monsterId: string }
  /** 出現属性だが編成にその属性のモンスターがいないときのピース（攻撃はしない） */
  | { type: 'element'; element: ElementId }
  | { type: 'common'; common: CommonPieceType };

export interface Piece {
  /** 盤面で一意の ID（消えたピースの ID は二度と使わない） */
  readonly id: number;
  readonly kind: PieceKind;
  /** 同じ種類かどうかの比較用キー（例 "m:volg" / "c:heal"） */
  readonly key: string;
  /** 論理位置：落ち着く先のマス */
  col: number;
  row: number;
  /** 表示位置：いま画面に見えている場所（マス単位、中心）。入力判定はこちらを使う */
  x: number;
  y: number;
  /** 落下速度（マス/秒） */
  vy: number;
}

/** 消去が確定したときに出る情報（フェーズ3でバトルがこれを受け取って攻撃などに使う） */
export interface ClearEvent {
  key: string;
  kind: PieceKind;
  /** 消した個数＝チェーンの長さ */
  count: number;
  /** 連続消去の何回目か（1＝コンボなし） */
  combo: number;
  /** 消したピース（消える直前の状態のコピー） */
  pieces: Piece[];
  /** パズル内の時刻（ミリ秒） */
  time: number;
}

export const kindKey = (k: PieceKind): string =>
  k.type === 'monster' ? `m:${k.monsterId}` : k.type === 'element' ? `e:${k.element}` : `c:${k.common}`;
