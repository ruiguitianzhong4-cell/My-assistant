// ステージ挑戦（StageRun）を始める。挑戦中の状態は画面をまたいで ctx.run に置く。
// 進化ルートは解放済みのものだけ使い（未解放ならルートA）、開始進化段階は育成の状況から決める。

import type { Difficulty, EvolutionStage, RouteIndex, StageDef } from '../data/types';
import { StageRun } from '../systems/stage/stageRun';
import { isCleared } from '../systems/stage/progress';
import { effectiveRoute, startStageOf } from '../systems/growth/growth';
import { activeParty } from './party';
import type { AppContext } from './context';

export function startStageRun(ctx: AppContext, stage: StageDef, difficulty: Difficulty, rng?: () => number): StageRun | null {
  const party = activeParty(ctx).filter(m => m !== null);
  if (party.length === 0) return null;
  const s = ctx.store.save;
  const saved = s.evolutionRoutes[stage.id] ?? {};
  const routes: Record<string, RouteIndex> = {};
  const startStages: Record<string, EvolutionStage> = {};
  for (const m of party) {
    routes[m.id] = effectiveRoute(s, m.id, saved[m.id]);
    startStages[m.id] = startStageOf(s, m.id);
  }
  ctx.run = new StageRun(ctx.data, stage, party, {
    difficulty,
    routes,
    startStages,
    alreadyCleared: isCleared(s, stage.id, difficulty),
    rng,
  });
  return ctx.run;
}
