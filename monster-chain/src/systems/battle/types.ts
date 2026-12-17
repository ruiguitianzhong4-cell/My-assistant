import type { BossSpecialDef, Difficulty, ElementId, EnemyDef, MonsterForm, SkillDef } from '../../data/types';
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
  /** 自己回復のタイマー（秒） */
  regenTimer: number;
  /** 次の特殊攻撃の予告までのタイマー（秒） */
  specialTimer: number;
  /** 次に使う特殊攻撃の番号 */
  specialIndex: number;
}

/** 大型ボスの特殊攻撃の予告中の状態 */
export interface SpecialWarning {
  enemy: number;
  def: BossSpecialDef;
  /** 発動までの残り秒数 */
  remaining: number;
  /** 阻止条件の進み具合（chain：いちばん長いチェーン／pieces：消した合計） */
  progress: number;
}

/** 特殊攻撃の結果：阻止・弱体化（効果が弱まる）・命中・中断（ボスを倒した） */
export type SpecialResult = 'blocked' | 'weakened' | 'hit' | 'cancelled';

export interface BattleSetup {
  members: BattleMember[];
  enemies: EnemyDef[];
  timeLimitSec: number;
  difficulty: Difficulty;
  /** 開始時のチームHP（省略で最大）。3連戦の引き継ぎ用 */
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
  | { type: 'enemyHeal'; enemy: number; amount: number }
  | { type: 'jam'; enemy: number; count: number; seconds: number }
  | { type: 'drain'; enemy: number; amount: number }
  | { type: 'specialWarn'; enemy: number; special: BossSpecialDef }
  | { type: 'specialResolve'; enemy: number; special: BossSpecialDef; result: SpecialResult; damage?: number }
  | { type: 'end'; outcome: BattleOutcome };
