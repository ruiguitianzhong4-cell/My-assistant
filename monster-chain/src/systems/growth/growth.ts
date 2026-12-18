// 育成のルール（熟練度・進化ルートと開始進化段階の解放・専用レベル・モンスター解放）。
// セーブデータの形とゲームデータだけに依存する純粋な関数。セーブを変える関数は引数の save を書きかえる。

import type { GameData } from '../../data/registry';
import type { EvolutionStage, RouteIndex } from '../../data/types';
import { BALANCE } from '../../data/balance';
import { GROWTH, LEVEL_MILESTONES, type LevelMilestone, type StartStageRequirement } from '../../data/provisional/growth';
import type { MonsterProgress, SaveData } from '../../save/schema';

const MAX_LEVEL = BALANCE.growth.maxExclusiveLevel;

export function progressOf(save: Readonly<SaveData>, monsterId: string): MonsterProgress {
  return save.monsters[monsterId] ?? { mastery: 0, level: 1 };
}

function ensureProgress(save: SaveData, monsterId: string): MonsterProgress {
  return (save.monsters[monsterId] ??= { mastery: 0, level: 1 });
}

/** どれかの難易度でクリアしたか（アカウントの進行度） */
export function clearedAny(save: Readonly<SaveData>, stageId: string): boolean {
  const c = save.stageClears[stageId];
  return !!c && Object.values(c).some(Boolean);
}

// ---- 熟練度 ----

export function addMastery(save: SaveData, monsterIds: readonly string[], amount: number): void {
  for (const id of monsterIds) ensureProgress(save, id).mastery += amount;
}

/** 進化ルートが解放されているか（ルートAは最初から） */
export function isRouteUnlocked(save: Readonly<SaveData>, monsterId: string, route: RouteIndex): boolean {
  return progressOf(save, monsterId).mastery >= GROWTH.routeMastery[route];
}

/** 実際に使うルート：選んだルートが未解放ならルートA */
export function effectiveRoute(save: Readonly<SaveData>, monsterId: string, wanted: RouteIndex | undefined): RouteIndex {
  const r = wanted ?? 0;
  return isRouteUnlocked(save, monsterId, r) ? r : 0;
}

export interface StartStageCheck {
  req: StartStageRequirement;
  masteryOk: boolean;
  accountOk: boolean;
}

export function startStageChecks(save: Readonly<SaveData>, monsterId: string): StartStageCheck[] {
  const mastery = progressOf(save, monsterId).mastery;
  return GROWTH.startStages.map(req => ({ req, masteryOk: mastery >= req.mastery, accountOk: clearedAny(save, req.clearedStage) }));
}

/** 開始進化段階：アカウントの進行度と熟練度の両方を満たした最高段階（どれも満たさなければ幼体） */
export function startStageOf(save: Readonly<SaveData>, monsterId: string): EvolutionStage {
  let stage: EvolutionStage = 'baby';
  for (const c of startStageChecks(save, monsterId)) if (c.masteryOk && c.accountOk) stage = c.req.stage;
  return stage;
}

// ---- 専用レベル ----

export type LevelUpCheck =
  | { ok: true; cost: { coin: number; shards: number } }
  | { ok: false; reason: 'max' | 'coin' | 'shards' | 'locked'; cost?: { coin: number; shards: number } };

export function checkLevelUp(save: Readonly<SaveData>, monsterId: string): LevelUpCheck {
  if (!save.unlockedMonsters.includes(monsterId)) return { ok: false, reason: 'locked' };
  const level = progressOf(save, monsterId).level;
  if (level >= MAX_LEVEL) return { ok: false, reason: 'max' };
  const cost = GROWTH.levelCost(level);
  if (save.currency.coin < cost.coin) return { ok: false, reason: 'coin', cost };
  if ((save.shards[monsterId] ?? 0) < cost.shards) return { ok: false, reason: 'shards', cost };
  return { ok: true, cost };
}

export interface LevelUpResult {
  level: number;
  reward: { gem: number; skinId?: string };
  milestone?: LevelMilestone;
}

/** 専用レベルを1つ上げる（コインと欠片を使い、報酬をもらう）。できなければ null */
export function levelUp(save: SaveData, monsterId: string, d?: GameData): LevelUpResult | null {
  const chk = checkLevelUp(save, monsterId);
  if (!chk.ok) return null;
  save.currency.coin -= chk.cost.coin;
  save.shards[monsterId] = (save.shards[monsterId] ?? 0) - chk.cost.shards;
  if (save.shards[monsterId] <= 0) delete save.shards[monsterId];
  const p = ensureProgress(save, monsterId);
  p.level++;
  const reward: LevelUpResult['reward'] = { ...GROWTH.levelReward(p.level) };
  save.currency.gem += reward.gem;
  const milestone = LEVEL_MILESTONES.find(m => m.level === p.level);
  if (milestone?.feature === 'skinReward' && d) {
    // そのモンスターのスキンで、まだ持っていないものを1つ
    const sk = [...d.skins.values()].find(x => x.monsterId === monsterId && !save.skins.includes(x.id));
    if (sk) { save.skins.push(sk.id); reward.skinId = sk.id; }
  }
  return { level: p.level, reward, milestone };
}

/** そのレベルで使える機能 */
export function hasFeature(level: number, feature: LevelMilestone['feature']): boolean {
  return LEVEL_MILESTONES.some(m => m.feature === feature && level >= m.level);
}

/** アイコンの枠（専用レベルで解放） */
export function iconFrame(level: number): 'gold' | 'silver' | 'bronze' | undefined {
  if (hasFeature(level, 'frameGold')) return 'gold';
  if (hasFeature(level, 'frameSilver')) return 'silver';
  if (hasFeature(level, 'frameBronze')) return 'bronze';
  return undefined;
}

// ---- モンスター解放（欠片） ----

export function unlockShardCost(d: GameData, monsterId: string): number {
  return GROWTH.unlockShards[d.monsters.get(monsterId)!.rarity];
}

export function canUnlock(save: Readonly<SaveData>, d: GameData, monsterId: string): boolean {
  return d.monsters.has(monsterId) && !save.unlockedMonsters.includes(monsterId)
    && (save.shards[monsterId] ?? 0) >= unlockShardCost(d, monsterId);
}

/** 欠片を使ってモンスターを仲間にする。できたら true */
export function unlockMonster(save: SaveData, d: GameData, monsterId: string): boolean {
  if (!canUnlock(save, d, monsterId)) return false;
  save.shards[monsterId] -= unlockShardCost(d, monsterId);
  if (save.shards[monsterId] <= 0) delete save.shards[monsterId];
  save.unlockedMonsters.push(monsterId);
  ensureProgress(save, monsterId);
  return true;
}

/** そのモンスターの欠片が手に入るステージ */
export function shardSources(d: GameData, monsterId: string): string[] {
  return [...d.stages.values()].filter(s => (s.clearReward.shards[monsterId] ?? 0) > 0).map(s => s.id);
}

export function addShards(save: SaveData, shards: Readonly<Record<string, number>>): void {
  for (const [id, n] of Object.entries(shards)) if (n > 0) save.shards[id] = (save.shards[id] ?? 0) + n;
}
