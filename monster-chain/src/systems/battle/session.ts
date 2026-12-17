// バトルとパズルをつなぐ。時間はバトルが決め、パズルには同じ時間を渡す。
// スキル演出中とバトル終了後はパズルの入力も止める。敵の妨害（ピース封じ）もここでパズルに伝える。

import type { GameData } from '../../data/registry';
import { formFor } from '../../data/registry';
import type { Difficulty, EncounterDef, EnemyDef, MonsterBase, RouteIndex, StageDef } from '../../data/types';
import { EvolutionState } from '../evolution/evolution';
import { BALANCE } from '../../data/balance';
import type { PuzzleController } from '../puzzle/controller';
import { Battle } from './battle';
import type { BattleMember, BattleSetup } from './types';

export class BattleSession {
  private unsubs: (() => void)[];

  constructor(readonly battle: Battle, readonly puzzle: PuzzleController, rng: () => number = Math.random) {
    this.unsubs = [
      puzzle.onClear(ev => battle.applyClear(ev)),
      battle.on(ev => { if (ev.type === 'jam') puzzle.lockRandom(ev.count, ev.seconds, rng); }),
    ];
  }

  /** 1フレーム進める（realDt＝実時間の秒） */
  update(realDt: number): void {
    const gameDt = this.battle.update(realDt);
    this.puzzle.inputEnabled = this.battle.running && !this.battle.paused;
    this.puzzle.update(gameDt);
  }

  dispose(): void {
    for (const u of this.unsubs) u();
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

/** 敵の構成を決める：固定の敵＋候補からランダムに選んだ敵（重複なし） */
export function rollEncounter(d: GameData, enc: EncounterDef, rng: () => number = Math.random): EnemyDef[] {
  const pool = [...new Set(enc.pool ?? [])];
  const picked: string[] = [];
  for (let i = 0; i < (enc.pick ?? 0) && pool.length > 0; i++) picked.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return [...enc.fixed, ...picked].map(id => d.enemies.get(id)!);
}

/** ステージの指定した戦闘のバトル設定を作る。evolution を渡すと進化の状態を引き継ぐ。enemies を渡すとその敵で戦う */
export function setupForStage(d: GameData, stage: StageDef, party: readonly MonsterBase[], battleIndex = 0,
  difficulty: Difficulty = 'normal', evolution: EvolutionState = evolutionForStage(d, party),
  enemies?: EnemyDef[], startHp?: number): BattleSetup {
  const enc = d.encounters[stage.id]?.[battleIndex];
  if (!enc) throw new Error(`${stage.id} の第${battleIndex + 1}戦がありません`);
  return {
    members: membersFromParty(d, party),
    enemies: enemies ?? rollEncounter(d, enc),
    timeLimitSec: stage.kind === 'bigBoss' ? BALANCE.battle.timeLimitSec.bigBoss : BALANCE.battle.timeLimitSec.normal,
    difficulty,
    evolution,
    startHp,
  };
}
