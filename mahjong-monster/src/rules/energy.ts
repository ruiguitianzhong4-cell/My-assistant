import { GAME_CONFIG } from '../game/config';
import type { PlayerState } from '../game/types';

/**
 * ターン開始時のエネルギー回復（2026-12-17 確定ルール）。
 * - 自分の最初のターン：回復なし（開始時の 2 のまま）
 * - 2回目以降：回復量を +1（上限 10）してから、その回復量だけ保有エネルギーを増やす（上限 20）
 *   → 1回目 2、2回目 +1、3回目 +2、4回目 +3 … 11回目以降は毎回 +10
 * 未使用分は持ち越す。上限を超える分は獲得しない。
 */
export function gainTurnEnergy(player: PlayerState): void {
  if (player.turnsTaken <= 1) return; // この関数を呼ぶ時点で今のターンを数え済み
  player.energyPerTurn = Math.min(player.energyPerTurn + GAME_CONFIG.energyPerTurnGain, GAME_CONFIG.energyPerTurnCap);
  player.energy = Math.min(player.energy + player.energyPerTurn, GAME_CONFIG.energyCap);
}

export function canPay(player: PlayerState, cost: number): boolean {
  return player.energy >= cost;
}

export function pay(player: PlayerState, cost: number): void {
  if (!canPay(player, cost)) throw new Error('エネルギーが足りません');
  player.energy -= cost;
}
