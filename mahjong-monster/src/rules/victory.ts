import type { GameResult, GameState } from '../game/types';

/** HP による勝敗（仕様書 4）。両者とも0以下なら引き分け */
export function checkHpVictory(state: GameState): GameResult | null {
  const p1Dead = state.players.p1.hp <= 0;
  const p2Dead = state.players.p2.hp <= 0;
  if (p1Dead && p2Dead) return { winner: 'draw', reason: 'hp' };
  if (p1Dead) return { winner: 'p2', reason: 'hp' };
  if (p2Dead) return { winner: 'p1', reason: 'hp' };
  return null;
}

/** 最大ターン数に到達したとき：残りHPが多い方の勝ち、同じなら引き分け */
export function judgeByHp(state: GameState): GameResult {
  const { p1, p2 } = state.players;
  if (p1.hp > p2.hp) return { winner: 'p1', reason: 'maxTurns' };
  if (p2.hp > p1.hp) return { winner: 'p2', reason: 'maxTurns' };
  return { winner: 'draw', reason: 'maxTurns' };
}
