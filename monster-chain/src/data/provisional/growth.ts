// 仮データ：育成（熟練度・専用レベル・モンスター解放）。数値はすべて仮。
//
// 熟練度（仕様）：バトル参加で獲得（勝敗・活躍に関係なし）。モンスターごと。開始進化段階と進化ルートの解放に使う。
// 専用レベル（仕様）：上限20。レベルアップで報酬。一定レベルごとに新機能。能力値は上げない。
// 開始進化段階（仕様）：アカウントの進行度とモンスターの熟練度の両方で解放。両方を満たした最高段階から始める。

import type { EvolutionStage, Rarity } from '../types';

export interface StartStageRequirement {
  stage: Exclude<EvolutionStage, 'baby'>;
  /** モンスターの熟練度 */
  mastery: number;
  /** アカウントの進行度：このステージをクリア済み（難易度は問わない） */
  clearedStage: string;
}

export interface LevelMilestone {
  level: number;
  /** 解放される機能のキー（画面側で使う） */
  feature: 'frameBronze' | 'frameSilver' | 'skinSlot' | 'frameGold';
  label: string;
}

export const GROWTH = {
  /** 1戦に参加するたびに増える熟練度（大型ボスは bigBoss） */
  masteryPerBattle: { normal: 10, bigBoss: 20 },
  /** 進化ルートの解放に必要な熟練度（ルートA・B・C） */
  routeMastery: [0, 30, 60] as const,
  startStages: [
    { stage: 'adult', mastery: 120, clearedStage: 'a1_s3' },
    { stage: 'final', mastery: 300, clearedStage: 'a1_boss' },
  ] satisfies StartStageRequirement[],
  /** 専用レベル L → L+1 に必要なもの */
  levelCost: (level: number) => ({ coin: 100 * level, shards: level < 5 ? 2 : level < 10 ? 4 : level < 15 ? 6 : 8 }),
  /** 専用レベルが L になったときの報酬 */
  levelReward: (level: number) => ({ gem: LEVEL_MILESTONES.some(m => m.level === level) ? 30 : 5 }),
  /** モンスターの解放に必要な欠片 */
  unlockShards: { common: 10, rare: 20, legend: 30 } satisfies Record<Rarity, number>,
  /** ステージクリアで、編成の全員がもらえる欠片 */
  clearShardsPerMember: 1,
};

export const LEVEL_MILESTONES: readonly LevelMilestone[] = [
  { level: 5, feature: 'frameBronze', label: 'アイコンに銅の枠' },
  { level: 10, feature: 'frameSilver', label: 'アイコンに銀の枠' },
  { level: 15, feature: 'skinSlot', label: 'スキンの着せかえ（フェーズ7で実装）' },
  { level: 20, feature: 'frameGold', label: 'アイコンに金の枠' },
];
