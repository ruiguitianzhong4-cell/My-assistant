import type { FieldMonster } from '../game/types';

// モンスター戦闘の計算（仕様書 21）。
// ここは「計算だけ」をする関数で、ゲーム状態は書き換えない。

export interface MonsterAttackOutcome {
  /** 対象モンスターに与えたダメージ（残りHPを超えた分は含まない） */
  damageToMonster: number;
  /** 対象の攻撃後のHP（0未満にはしない） */
  targetHpAfter: number;
  destroyed: boolean;
  /** 貫通：破壊したとき、ATK − 残りHP の余剰分を相手プレイヤーへ */
  pierceDamage: number;
}

/**
 * モンスターがモンスターを攻撃したときの結果。
 * - 攻撃側だけがダメージを与える（防御側は反撃しない）
 * - 破壊した場合だけ、余剰分が貫通して相手プレイヤーへ
 */
export function resolveMonsterAttack(attacker: FieldMonster, target: FieldMonster): MonsterAttackOutcome {
  const atk = Math.max(0, attacker.atk);
  const destroyed = atk >= target.hp;
  return {
    damageToMonster: destroyed ? target.hp : atk,
    targetHpAfter: destroyed ? 0 : target.hp - atk,
    destroyed,
    pierceDamage: destroyed ? atk - target.hp : 0,
  };
}

/** 攻撃できる状態か（タップしていない・召喚酔いでない） */
export function canMonsterAttack(monster: FieldMonster): boolean {
  return !monster.tapped && !monster.summonedThisTurn;
}
