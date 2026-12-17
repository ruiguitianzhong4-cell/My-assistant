import { GAME_CONFIG } from '../game/config';
import type { PlayerState } from '../game/types';

/**
 * ターン開始時のエネルギー増加（仕様書 8・17）。
 * 1. 最大エネルギー +1（上限 10）
 * 2. 保有エネルギー +1（上限 20）
 * 未使用分は持ち越す。上限を超える分は獲得しない。
 */
export function gainTurnEnergy(player: PlayerState): void {
  player.maxEnergy = Math.min(player.maxEnergy + GAME_CONFIG.maxEnergyGainPerTurn, GAME_CONFIG.maxEnergyCap);
  player.energy = Math.min(player.energy + GAME_CONFIG.energyGainPerTurn, GAME_CONFIG.energyCap);
}

export function canPay(player: PlayerState, cost: number): boolean {
  return player.energy >= cost;
}

export function pay(player: PlayerState, cost: number): void {
  if (!canPay(player, cost)) throw new Error('エネルギーが足りません');
  player.energy -= cost;
}
