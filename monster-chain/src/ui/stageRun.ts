// ステージ挑戦（StageRun）を始める。挑戦中の状態は画面をまたいで ctx.run に置く。

import type { Difficulty, StageDef } from '../data/types';
import { StageRun } from '../systems/stage/stageRun';
import { isCleared } from '../systems/stage/progress';
import { activeParty } from './party';
import type { AppContext } from './context';

export function startStageRun(ctx: AppContext, stage: StageDef, difficulty: Difficulty, rng?: () => number): StageRun | null {
  const party = activeParty(ctx).filter(m => m !== null);
  if (party.length === 0) return null;
  const s = ctx.store.save;
  ctx.run = new StageRun(ctx.data, stage, party, {
    difficulty,
    routes: s.evolutionRoutes[stage.id] ?? {},
    alreadyCleared: isCleared(s, stage.id, difficulty),
    rng,
  });
  return ctx.run;
}
