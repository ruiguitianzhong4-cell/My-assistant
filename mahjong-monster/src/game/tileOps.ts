// 麻雀牌の操作（引く・山の作り直し）。engine.ts から呼ばれる。

import { GAME_CONFIG } from './config';
import { shuffle } from './rng';
import type { GameState, PlayerState } from './types';

type Logger = (s: GameState, text: string) => void;

/**
 * 牌山から1枚引く（仕様書 10）。
 * 牌山が空なら、牌墓地を山に戻してシャッフルしてから引く。捨て牌（河）・手牌・ドラ表示牌は戻さない。
 * それでも牌がなければ引けない。
 */
export function drawTile(s: GameState, p: PlayerState, log: Logger): void {
  if (p.tileWall.length === 0 && p.tileGraveyard.length > 0) {
    const [wall, seed] = shuffle(p.tileGraveyard, s.rngSeed);
    s.rngSeed = seed;
    p.tileWall = wall;
    p.tileGraveyard = [];
    log(s, `${p.name} の牌山が尽きたので、牌墓地の ${wall.length} 枚を山に戻してシャッフルしました`);
  }
  const tile = p.tileWall.shift();
  if (!tile) {
    p.drawnTileId = null;
    log(s, `${p.name} は牌を引けませんでした（牌山も牌墓地も空）`);
    return;
  }
  p.tileHand.push(tile);
  p.drawnTileId = tile.id;
  // 引いた牌の中身は相手に見せないので、ログには枚数だけ書く
  log(s, `${p.name} は牌を1枚引きました`);
}

/** 手牌が基本枚数（13枚。鳴いた面子1つにつき3枚減る）より多い＝1枚捨てる必要がある */
export function mustDiscardTile(p: PlayerState): boolean {
  return p.tileHand.length > GAME_CONFIG.startingTileHandSize - 3 * p.melds.length;
}

/** 門前（鳴いていない。暗槓は門前のまま） */
export function isMenzen(p: PlayerState): boolean {
  return p.melds.every((m) => m.type === 'ankan');
}
