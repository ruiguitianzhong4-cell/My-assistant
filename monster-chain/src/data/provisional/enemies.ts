// 仮データ：敵とステージごとの敵の構成。数値・名前・能力はすべて仮。
// 構成のルール（仕様）：第1戦＝通常敵、第2戦＝強敵、第3戦＝ステージボス（固定）。第1・2戦は一部ランダム。
// 大型ボスは専用の1戦で、予告つきの特殊攻撃を持つ。

import type { EncounterDef, EnemyDef } from '../types';

export const ENEMIES: readonly EnemyDef[] = [
  // 通常敵（基本はHPと攻撃力で差をつける。一部だけ特殊能力）
  { id: 'e_slime_fire', name: '火スライム', element: 'fire', rank: 'normal', hp: 2700, attack: 90, attackIntervalSec: 6, glyph: '火ス' },
  { id: 'e_slime_water', name: '水スライム', element: 'water', rank: 'normal', hp: 2700, attack: 90, attackIntervalSec: 6, glyph: '水ス' },
  { id: 'e_slime_wood', name: '草スライム', element: 'wood', rank: 'normal', hp: 2700, attack: 90, attackIntervalSec: 6, glyph: '草ス' },
  { id: 'e_bat_dark', name: '影コウモリ', element: 'dark', rank: 'normal', hp: 2100, attack: 70, attackIntervalSec: 4, glyph: 'コウ' },
  { id: 'e_sprite_light', name: '光の小妖精', element: 'light', rank: 'normal', hp: 2250, attack: 80, attackIntervalSec: 5, glyph: '妖精' },
  { id: 'e_imp_dark', name: 'いたずら小鬼', element: 'dark', rank: 'normal', hp: 2400, attack: 70, attackIntervalSec: 6, glyph: '小鬼',
    ability: { kind: 'jam', count: 3, durationSec: 4 } },
  { id: 'e_wisp_light', name: '吸光ウィスプ', element: 'light', rank: 'normal', hp: 2400, attack: 75, attackIntervalSec: 6, glyph: 'ウィ',
    ability: { kind: 'drain', amount: 8 } },
  // 強敵（妨害・回復・防御を多めに）
  { id: 'e_golem_wood', name: '苔のゴーレム', element: 'wood', rank: 'strong', hp: 7800, attack: 160, attackIntervalSec: 7, glyph: 'ゴレ',
    ability: { kind: 'guard', ratio: 0.3 } },
  { id: 'e_lizard_fire', name: '炎トカゲ', element: 'fire', rank: 'strong', hp: 6600, attack: 150, attackIntervalSec: 6, glyph: 'トカ',
    ability: { kind: 'drain', amount: 10 } },
  { id: 'e_shell_water', name: '鉄甲ガニ', element: 'water', rank: 'strong', hp: 6000, attack: 140, attackIntervalSec: 7, glyph: 'カニ',
    ability: { kind: 'guard', ratio: 0.4 } },
  { id: 'e_dryad_wood', name: '森のドリアード', element: 'wood', rank: 'strong', hp: 6600, attack: 130, attackIntervalSec: 6, glyph: 'ドリ',
    ability: { kind: 'regen', ratio: 0.04, intervalSec: 6 } },
  // ステージボス（各ステージ固定）
  { id: 'b_beetle', name: '大角カブト', element: 'wood', rank: 'boss', hp: 15600, attack: 220, attackIntervalSec: 7, glyph: 'カブ',
    ability: { kind: 'guard', ratio: 0.2 } },
  { id: 'b_salamander', name: '溶岩サラマンダー', element: 'fire', rank: 'boss', hp: 16800, attack: 240, attackIntervalSec: 7, glyph: 'サラ' },
  { id: 'b_kelpie', name: '霧のケルピー', element: 'water', rank: 'boss', hp: 16800, attack: 230, attackIntervalSec: 7, glyph: 'ケル',
    ability: { kind: 'jam', count: 4, durationSec: 5 } },
  { id: 'b_treant', name: '古木の番人', element: 'wood', rank: 'boss', hp: 18600, attack: 240, attackIntervalSec: 8, glyph: '番人',
    ability: { kind: 'regen', ratio: 0.03, intervalSec: 8 } },
  { id: 'b_wraith', name: '黄昏の亡霊', element: 'dark', rank: 'boss', hp: 18000, attack: 250, attackIntervalSec: 7, glyph: '亡霊',
    ability: { kind: 'drain', amount: 12 } },
  // 大型ボス
  {
    id: 'bb_elder_dragon', name: '古竜グランヴェル', element: 'light', rank: 'bigBoss', hp: 66000, attack: 320, attackIntervalSec: 8, glyph: '古竜',
    specialIntervalSec: 14,
    specials: [
      { id: 'sp_breath', name: '古竜の息吹', kind: 'strong', warnSec: 8, counter: { type: 'chain', min: 7 }, power: 3 },
      { id: 'sp_roar', name: '威圧の咆哮', kind: 'jam', warnSec: 8, counter: { type: 'pieces', count: 18 }, power: 8, durationSec: 6 },
      { id: 'sp_curse', name: '古の呪い', kind: 'weaken', warnSec: 8, counter: { type: 'chain', min: 6 }, power: 0.3, durationSec: 12 },
      { id: 'sp_devour', name: '星喰い', kind: 'energy', warnSec: 8, counter: { type: 'pieces', count: 15 }, power: 50 },
    ],
  },
];

const fixed = (...ids: string[]): EncounterDef => ({ fixed: ids });
const random = (fixedIds: string[], pool: string[], pick: number): EncounterDef => ({ fixed: fixedIds, pool, pick });

/** ステージID → 戦闘ごとの敵の構成（第1戦・第2戦・第3戦）。大型ボスは1戦 */
export const ENCOUNTERS: Readonly<Record<string, EncounterDef[]>> = {
  a1_s1: [
    random([], ['e_slime_fire', 'e_slime_water', 'e_slime_wood'], 2),
    random(['e_lizard_fire'], ['e_slime_fire', 'e_slime_water', 'e_slime_wood'], 1),
    fixed('b_beetle'),
  ],
  a1_s2: [
    random([], ['e_slime_fire', 'e_slime_wood', 'e_sprite_light'], 2),
    random(['e_lizard_fire'], ['e_sprite_light', 'e_slime_water'], 1),
    fixed('b_salamander'),
  ],
  a1_s3: [
    random(['e_bat_dark'], ['e_slime_water', 'e_slime_fire', 'e_imp_dark'], 1),
    random(['e_shell_water'], ['e_slime_water', 'e_bat_dark'], 1),
    fixed('b_kelpie'),
  ],
  a1_s4: [
    random([], ['e_sprite_light', 'e_slime_wood', 'e_bat_dark', 'e_imp_dark', 'e_wisp_light'], 3),
    random(['e_dryad_wood'], ['e_bat_dark', 'e_sprite_light'], 1),
    fixed('b_treant'),
  ],
  a1_s5: [
    random([], ['e_bat_dark', 'e_sprite_light', 'e_slime_fire', 'e_imp_dark', 'e_wisp_light'], 3),
    random(['e_golem_wood'], ['e_lizard_fire', 'e_shell_water', 'e_dryad_wood'], 1),
    fixed('b_wraith'),
  ],
  a1_boss: [fixed('bb_elder_dragon')],
};
