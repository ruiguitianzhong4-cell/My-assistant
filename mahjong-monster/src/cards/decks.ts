import { GAME_CONFIG } from '../game/config';
import { getMonsterCard } from './monsters';

// 【仮データ】Phase 1 の動作確認用デッキ（50枚）。
// デッキ編集は Phase 5 で作るので、今は固定。
export interface DeckList {
  name: string;
  /** cardId → 枚数 */
  cards: Record<string, number>;
}

export const TEST_DECK: DeckList = {
  name: 'テストデッキ',
  cards: {
    m001: 3, m002: 3, m003: 3, m004: 3, m005: 3, m006: 3,
    m007: 3, m008: 3, m009: 3, m010: 3, m011: 3, m012: 3,
    m013: 3, m014: 3, m015: 3, m016: 2, m017: 2, m018: 1,
  },
};

/** デッキがルール（枚数・同名制限）を守っているかを調べる。問題があれば理由の一覧を返す */
export function validateDeck(deck: DeckList): string[] {
  const errors: string[] = [];
  let total = 0;
  for (const [cardId, count] of Object.entries(deck.cards)) {
    const card = getMonsterCard(cardId);
    total += count;
    const limit = card.rarity === 'legend' ? GAME_CONFIG.maxCopiesLegend : GAME_CONFIG.maxCopiesPerCard;
    if (count > limit) errors.push(`${card.name} は ${limit} 枚までです（${count} 枚）`);
  }
  if (total !== GAME_CONFIG.monsterDeckSize) {
    errors.push(`デッキは ${GAME_CONFIG.monsterDeckSize} 枚にしてください（${total} 枚）`);
  }
  return errors;
}

/** デッキリストを cardId の配列に展開する */
export function expandDeck(deck: DeckList): string[] {
  return Object.entries(deck.cards).flatMap(([cardId, count]) => Array<string>(count).fill(cardId));
}
