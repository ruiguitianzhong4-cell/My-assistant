import { GAME_CONFIG } from '../game/config';
import { ALL_TILE_KINDS, RED_FIVE_KINDS, tileName, type TileKind } from '../rules/mahjong/tiles';

// 麻雀牌デッキ（48枚）。仕様書 5。
// counts：通常牌の枚数　reds：赤ドラにする五（1種につき1枚まで）
export interface TileDeckList {
  name: string;
  counts: Partial<Record<TileKind, number>>;
  reds: TileKind[];
}

/** 牌デッキ内の牌1枚分の情報（赤ドラかどうか付き） */
export interface TileSpec {
  kind: TileKind;
  red: boolean;
}

// 【仮データ】Phase 2 の動作確認用。萬子寄せのデッキ。
export const TEST_TILE_DECK: TileDeckList = {
  name: '萬子寄せ（テスト）',
  counts: {
    m1: 3, m2: 3, m3: 3, m4: 3, m5: 2, m6: 3, m7: 3, m8: 3, m9: 3,
    p3: 2, p4: 2, p5: 1, p6: 2, p7: 2,
    z1: 2, z2: 1, z3: 2, z5: 2, z6: 2, z7: 2,
  },
  reds: ['m5', 'p5'],
};

/** デッキがルールを守っているか。問題があれば理由の一覧を返す */
export function validateTileDeck(deck: TileDeckList): string[] {
  const errors: string[] = [];
  let total = 0;
  for (const kind of ALL_TILE_KINDS) {
    const normal = deck.counts[kind] ?? 0;
    const red = deck.reds.filter((r) => r === kind).length;
    total += normal + red;
    // 赤五と通常の五の合計も同じ牌種として4枚まで（仕様書 5）
    if (normal + red > GAME_CONFIG.maxCopiesPerTile) {
      errors.push(`${tileName(kind)} は ${GAME_CONFIG.maxCopiesPerTile} 枚までです（${normal + red} 枚）`);
    }
    if (red > 1) errors.push(`赤${tileName(kind)} は1枚までです`);
  }
  for (const r of deck.reds) {
    if (!RED_FIVE_KINDS.includes(r)) errors.push(`${tileName(r)} は赤ドラにできません`);
  }
  if (deck.reds.length > GAME_CONFIG.maxRedFives) errors.push(`赤ドラは合計 ${GAME_CONFIG.maxRedFives} 枚までです`);
  if (total !== GAME_CONFIG.tileDeckSize) errors.push(`牌デッキは ${GAME_CONFIG.tileDeckSize} 枚にしてください（${total} 枚）`);
  return errors;
}

export function expandTileDeck(deck: TileDeckList): TileSpec[] {
  const list: TileSpec[] = [];
  for (const kind of ALL_TILE_KINDS) {
    for (let i = 0; i < (deck.counts[kind] ?? 0); i++) list.push({ kind, red: false });
  }
  for (const kind of deck.reds) list.push({ kind, red: true });
  return list;
}
