import type { Difficulty, ElementId, EnemyDef, MonsterForm, SkillDef } from '../../data/types';
import type { EvolutionState } from '../evolution/evolution';

export interface BattleMember {
  monsterId: string;
  name: string;
  element: ElementId;
  form: MonsterForm;
  skill: SkillDef;
}

export interface BattleEnemy {
  def: EnemyDef;
  hp: number;
  maxHp: number;
  attack: number;
  /** 攻撃タイマー（秒）。attackIntervalSec に達したら攻撃して 0 に戻る */
  timer: number;
}

export interface BattleSetup {
  members: BattleMember[];
  enemies: EnemyDef[];
  timeLimitSec: number;
  difficulty: Difficulty;
  /** 開始時のチームHP（省略で最大）。3連戦の引き継ぎ用（フェーズ5） */
  startHp?: number;
  /** 進化の状態（ステージの3戦で引き継ぐ）。メンバーの姿はここから決まる */
  evolution: EvolutionState;
}

export type BattleOutcome = 'win' | 'lose' | 'timeout';

export type BattleEvent =
  | { type: 'attack'; member: number; enemy: number; damage: number; multiplier: number; assist: boolean }
  | { type: 'skillDamage'; member: number; enemy: number; damage: number; multiplier: number }
  | { type: 'enemyAttack'; enemy: number; damage: number }
  | { type: 'heal'; amount: number }
  | { type: 'energy'; amount: number }
  | { type: 'gauge'; member: number; amount: number }
  | { type: 'evolve'; member: number; from: MonsterForm; to: MonsterForm }
  | { type: 'specialBoost'; member: number; level: number }
  | { type: 'evolutionShow'; members: number[] }
  | { type: 'evolutionShowEnd'; members: number[] }
  | { type: 'buff'; effect: string; value: number; durationSec: number }
  | { type: 'enemyDelay'; seconds: number }
  | { type: 'skillQueued'; member: number }
  | { type: 'skillStart'; member: number }
  | { type: 'skillEnd'; member: number }
  | { type: 'enemyDefeated'; enemy: number }
  | { type: 'end'; outcome: BattleOutcome };
