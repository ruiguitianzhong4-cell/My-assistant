// ステージの進行をセーブデータに反映する（報酬・クリア記録・解放）。セーブの形だけに依存する純粋な関数。

import type { AreaDef, Difficulty, StageDef } from '../../data/types';
import type { SaveData } from '../../save/schema';
import type { BattleReport } from './stageRun';
import { addMastery, addShards } from '../growth/growth';

/** その難易度で挑戦できるか。ハードはノーマルをクリアしたステージだけ（仮） */
export function canChallenge(save: SaveData, stageId: string, difficulty: Difficulty): boolean {
  if (!save.unlockedStages.includes(stageId)) return false;
  return difficulty === 'normal' || save.stageClears[stageId]?.normal === true;
}

/** エリアが解放されているか（エリアのステージが1つでも解放されていれば） */
export function isAreaUnlocked(save: SaveData, area: AreaDef): boolean {
  return area.stageIds.some(id => save.unlockedStages.includes(id));
}

export function isCleared(save: SaveData, stageId: string, difficulty: Difficulty): boolean {
  return save.stageClears[stageId]?.[difficulty] === true;
}

/**
 * バトル1回の結果（報酬・欠片・熟練度・クリア）をセーブに書く。新しく解放したステージIDを返す。
 * 報酬はバトルごとに書くので、途中で負けたりやめたりしても、それまでの報酬は残る。
 */
export function applyBattleReport(save: SaveData, stage: StageDef, difficulty: Difficulty, report: BattleReport, partyIds: readonly string[]): string[] {
  save.currency.coin += report.reward.coin + (report.clearReward?.coin ?? 0);
  save.currency.gem += report.reward.gem + (report.clearReward?.gem ?? 0);
  addShards(save, report.reward.shards);
  if (report.clearReward) addShards(save, report.clearReward.shards);
  addMastery(save, partyIds, report.mastery);
  const unlocked: string[] = [];
  if (report.status === 'cleared') {
    (save.stageClears[stage.id] ??= {})[difficulty] = true;
    for (const id of report.unlocks) {
      if (!save.unlockedStages.includes(id)) {
        save.unlockedStages.push(id);
        unlocked.push(id);
      }
    }
  }
  return unlocked;
}
