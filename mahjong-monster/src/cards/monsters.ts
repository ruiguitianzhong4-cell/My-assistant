import type { MonsterCardDef } from '../game/types';

// 【仮データ】Phase 1 用のモンスターカード。
// 能力（効果）はまだなく、コスト・ATK・HP だけの「通常モンスター」。
// 数値は動作確認用で、バランス調整はしていない。
// カードを追加するときは、この配列に1行足すだけでよい。

export const MONSTER_CARDS: MonsterCardDef[] = [
  { id: 'm001', name: '竹林のこだま', type: 'monster', rarity: 'common', cost: 1, attribute: '風', tribe: '精霊', atk: 600, hp: 800 },
  { id: 'm002', name: '火打ちトカゲ', type: 'monster', rarity: 'common', cost: 1, attribute: '火', tribe: '獣', atk: 900, hp: 500 },
  { id: 'm003', name: '石ころ兵', type: 'monster', rarity: 'common', cost: 1, attribute: '地', tribe: '人形', atk: 400, hp: 1200 },
  { id: 'm004', name: '波乗りガニ', type: 'monster', rarity: 'common', cost: 2, attribute: '水', tribe: '獣', atk: 1000, hp: 1300 },
  { id: 'm005', name: '紙ふうせん鳥', type: 'monster', rarity: 'common', cost: 2, attribute: '風', tribe: '鳥', atk: 1300, hp: 800 },
  { id: 'm006', name: '灯籠ぼうや', type: 'monster', rarity: 'common', cost: 2, attribute: '火', tribe: '精霊', atk: 1100, hp: 1100 },
  { id: 'm007', name: '苔むし亀', type: 'monster', rarity: 'uncommon', cost: 3, attribute: '地', tribe: '獣', atk: 800, hp: 2400 },
  { id: 'm008', name: '朱雀のひな', type: 'monster', rarity: 'uncommon', cost: 3, attribute: '火', tribe: '鳥', atk: 1700, hp: 1300 },
  { id: 'm009', name: '霧の番人', type: 'monster', rarity: 'uncommon', cost: 3, attribute: '水', tribe: '精霊', atk: 1400, hp: 1700 },
  { id: 'm010', name: '牌守りの狛犬', type: 'monster', rarity: 'uncommon', cost: 4, attribute: '地', tribe: '獣', atk: 1800, hp: 2200 },
  { id: 'm011', name: '雷鳴オオカミ', type: 'monster', rarity: 'uncommon', cost: 4, attribute: '雷', tribe: '獣', atk: 2300, hp: 1600 },
  { id: 'm012', name: '青磁の騎士', type: 'monster', rarity: 'rare', cost: 5, attribute: '水', tribe: '人形', atk: 2200, hp: 2800 },
  { id: 'm013', name: '紅蓮の鬼', type: 'monster', rarity: 'rare', cost: 5, attribute: '火', tribe: '鬼', atk: 2800, hp: 2100 },
  { id: 'm014', name: '翡翠の大蛇', type: 'monster', rarity: 'rare', cost: 6, attribute: '地', tribe: '竜', atk: 2700, hp: 3200 },
  { id: 'm015', name: '嵐を呼ぶ天狗', type: 'monster', rarity: 'rare', cost: 6, attribute: '風', tribe: '鬼', atk: 3200, hp: 2500 },
  { id: 'm016', name: '白虎', type: 'monster', rarity: 'superRare', cost: 7, attribute: '風', tribe: '獣', atk: 3400, hp: 3300 },
  { id: 'm017', name: '玄武', type: 'monster', rarity: 'superRare', cost: 8, attribute: '水', tribe: '獣', atk: 2600, hp: 4800 },
  { id: 'm018', name: '九蓮の龍王', type: 'monster', rarity: 'legend', cost: 10, attribute: '雷', tribe: '竜', atk: 4500, hp: 4500 },
];

const byId = new Map(MONSTER_CARDS.map((c) => [c.id, c]));

export function getMonsterCard(cardId: string): MonsterCardDef {
  const card = byId.get(cardId);
  if (!card) throw new Error(`カードが見つかりません: ${cardId}`);
  return card;
}
