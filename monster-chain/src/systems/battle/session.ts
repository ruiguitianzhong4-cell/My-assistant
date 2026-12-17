// バトルとパズルをつなぐ。時間はバトルが決め、パズルには同じ時間を渡す。
// スキル演出中とバトル終了後はパズルの入力も止める。

import type { GameData } from '../../data/registry';
import { formFor } from '../../data/registry';
import type { Difficulty, MonsterBase, RouteIndex, StageDef } from '../../data/types';
import { EvolutionState } from '../evolution/evolution';
import { BALANCE } from '../../data/balance';
import type { PuzzleController } from '../puzzle/controller';
import { Battle } from './battle';
import type { BattleMember, BattleSetup } from './types';

export class BattleSession {
  private unsub: () => void;

  constructor(readonly battle: Battle, readonly puzzle: PuzzleController) {
    this.unsub = puzzle.onClear(ev => battle.applyClear(ev));
  }

  /** 1フレーム進める（realDt＝実時間の秒） */
  update(realDt: number): void {
    const gameDt = this.battle.update(realDt);
    this.puzzle.inputEnabled = this.battle.running && !this.battle.paused;
    this.puzzle.update(gameDt);
  }

  dispose(): void {
    this.unsub();
  }
}

/** 編成からバトルのメンバーを作る。姿はバトル開始時に進化の状態から決まる（ここでは幼体を仮に入れる） */
export function membersFromParty(d: GameData, party: readonly MonsterBase[]): BattleMember[] {
  return party.map(m => {
    const form = formFor(d, m.id, 'baby');
    return { monsterId: m.id, name: m.name, element: m.element, form, skill: d.skills.get(form.skillId)! };
  });
}

/** ステージ挑戦1回ぶんの進化の状態を作る（ルートは挑戦前に設定したもの） */
export function evolutionForStage(d: GameData, party: readonly MonsterBase[], routes: Readonly<Record<string, RouteIndex>> = {}): EvolutionState {
  return new EvolutionState(d, party.map(m => m.id), routes);
}

/** ステージの指定した戦闘のバトル設定を作る。evolution を渡すと進化の状態を引き継ぐ */
export function setupForStage(d: GameData, stage: StageDef, party: readonly MonsterBase[], battleIndex = 0,
  difficulty: Difficulty = 'normal', evolution: EvolutionState = evolutionForStage(d, party)): BattleSetup {
  const ids = d.encounters[stage.id]?.[battleIndex];
  if (!ids) throw new Error(`${stage.id} の第${battleIndex + 1}戦がありません`);
  return {
    members: membersFromParty(d, party),
    enemies: ids.map(id => d.enemies.get(id)!),
    timeLimitSec: stage.kind === 'bigBoss' ? BALANCE.battle.timeLimitSec.bigBoss : BALANCE.battle.timeLimitSec.normal,
    difficulty,
    evolution,
  };
}
