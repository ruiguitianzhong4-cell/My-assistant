// 仮データ：敵とステージごとの敵の並び。
// フェーズ3では各ステージの「第1戦」だけを使う。3連戦・ランダム構成・特殊能力・ボス特殊攻撃はフェーズ5。

import type { EnemyDef } from '../types';

export const ENEMIES: readonly EnemyDef[] = [
  // 通常敵
  { id: 'e_slime_fire', name: '火スライム', element: 'fire', rank: 'normal', hp: 2700, attack: 90, attackIntervalSec: 6, glyph: '火ス' },
  { id: 'e_slime_water', name: '水スライム', element: 'water', rank: 'normal', hp: 2700, attack: 90, attackIntervalSec: 6, glyph: '水ス' },
  { id: 'e_slime_wood', name: '草スライム', element: 'wood', rank: 'normal', hp: 2700, attack: 90, attackIntervalSec: 6, glyph: '草ス' },
  { id: 'e_bat_dark', name: '影コウモリ', element: 'dark', rank: 'normal', hp: 2100, attack: 70, attackIntervalSec: 4, glyph: 'コウ' },
  { id: 'e_sprite_light', name: '光の小妖精', element: 'light', rank: 'normal', hp: 2250, attack: 80, attackIntervalSec: 5, glyph: '妖精' },
  // 強敵
  { id: 'e_golem_wood', name: '苔のゴーレム', element: 'wood', rank: 'strong', hp: 7800, attack: 160, attackIntervalSec: 7, glyph: 'ゴレ' },
  { id: 'e_lizard_fire', name: '炎トカゲ', element: 'fire', rank: 'strong', hp: 6600, attack: 150, attackIntervalSec: 6, glyph: 'トカ' },
  // ステージボス
  { id: 'b_beetle', name: '大角カブト', element: 'wood', rank: 'boss', hp: 15600, attack: 220, attackIntervalSec: 7, glyph: 'カブ' },
  { id: 'b_salamander', name: '溶岩サラマンダー', element: 'fire', rank: 'boss', hp: 16800, attack: 240, attackIntervalSec: 7, glyph: 'サラ' },
  { id: 'b_kelpie', name: '霧のケルピー', element: 'water', rank: 'boss', hp: 16800, attack: 230, attackIntervalSec: 7, glyph: 'ケル' },
  { id: 'b_treant', name: '古木の番人', element: 'wood', rank: 'boss', hp: 18600, attack: 240, attackIntervalSec: 8, glyph: '番人' },
  { id: 'b_wraith', name: '黄昏の亡霊', element: 'dark', rank: 'boss', hp: 18000, attack: 250, attackIntervalSec: 7, glyph: '亡霊' },
  // 大型ボス
  { id: 'bb_elder_dragon', name: '古竜グランヴェル', element: 'light', rank: 'bigBoss', hp: 66000, attack: 320, attackIntervalSec: 8, glyph: '古竜' },
];

/** ステージID → 戦闘ごとの敵ID（第1戦・第2戦・第3戦）。大型ボスは1戦 */
export const ENCOUNTERS: Readonly<Record<string, string[][]>> = {
  a1_s1: [['e_slime_fire', 'e_slime_water'], ['e_slime_wood', 'e_lizard_fire'], ['b_beetle']],
  a1_s2: [['e_slime_wood', 'e_slime_fire'], ['e_lizard_fire'], ['b_salamander']],
  a1_s3: [['e_slime_water', 'e_bat_dark'], ['e_golem_wood', 'e_slime_water'], ['b_kelpie']],
  a1_s4: [['e_sprite_light', 'e_slime_wood', 'e_bat_dark'], ['e_golem_wood'], ['b_treant']],
  a1_s5: [['e_bat_dark', 'e_sprite_light', 'e_slime_fire'], ['e_lizard_fire', 'e_golem_wood'], ['b_wraith']],
  a1_boss: [['bb_elder_dragon']],
};
