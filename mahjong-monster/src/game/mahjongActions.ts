// 麻雀の行動（立直・ツモ和了・和了後の処理）。engine.ts から呼ばれる。
// それぞれ、不正なら理由（文字列）を返す。正しければ状態を書き換えて undefined を返す。

import { waitingKinds, type Meld } from '../rules/mahjong/hand';
import { tileName, type Tile } from '../rules/mahjong/tiles';
import { evaluateWin, type WinContext } from '../rules/mahjong/yaku';
import { GAME_CONFIG } from './config';
import { drawTile, isMenzen, mustDiscardTile } from './tileOps';
import type { GameState, PlayerId, PlayerState } from './types';

type Logger = (s: GameState, text: string) => void;

function other(id: PlayerId): PlayerId {
  return id === 'p1' ? 'p2' : 'p1';
}

/** 立直できるか。できなければ理由 */
export function riichiBlockReason(s: GameState, p: PlayerState, tileId: string): string | undefined {
  if (p.riichi) return 'すでに立直しています';
  if (!isMenzen(p)) return '鳴いていると立直できません';
  if (!mustDiscardTile(p)) return '牌を引いた後（捨てる前）に宣言してください';
  if (p.hp <= GAME_CONFIG.riichiHpCost) return `立直にはHPが ${GAME_CONFIG.riichiHpCost} より多く必要です`;
  const tile = p.tileHand.find((t) => t.id === tileId);
  if (!tile) return 'その牌は手牌にありません';
  const rest = p.tileHand.filter((t) => t.id !== tileId);
  if (waitingKinds(rest, p.melds).length === 0) return 'その牌を捨てると聴牌になりません';
  void s;
  return undefined;
}

/** 立直宣言：HPを支払い、選んだ牌を捨てる */
export function doRiichi(s: GameState, p: PlayerState, tileId: string, log: Logger): string | undefined {
  const reason = riichiBlockReason(s, p, tileId);
  if (reason) return reason;
  const tile = p.tileHand.find((t) => t.id === tileId)!;
  const foe = s.players[other(p.id)];
  // ダブル立直：自分の最初の捨て牌で、それまでに誰も鳴いていない
  const isFirstDiscard = p.river.length === 0 && p.turnsTaken === 1 && p.melds.length === 0 && foe.melds.length === 0;

  p.hp -= GAME_CONFIG.riichiHpCost;
  p.riichiHpHeld = GAME_CONFIG.riichiHpCost;
  p.riichi = true;
  p.doubleRiichi = isFirstDiscard;
  p.ippatsu = true;
  p.riichiTileId = tile.id;
  p.tileHand = p.tileHand.filter((t) => t.id !== tile.id);
  p.river.push(tile);
  p.drawnTileId = null;
  log(s, `${p.name} が${isFirstDiscard ? 'ダブル' : ''}立直！（HP ${GAME_CONFIG.riichiHpCost} を支払い）${tileName(tile.kind, tile.red)} を捨てました`);
  return undefined;
}

/** ツモ和了の評価に使う状況をまとめる */
export function buildTsumoContext(s: GameState, p: PlayerState, uraIndicators: Tile[]): WinContext | null {
  const winTile = p.tileHand.find((t) => t.id === p.drawnTileId);
  if (!winTile) return null;
  const foe = s.players[other(p.id)];
  const isDealer = s.dealer === p.id;
  return {
    concealed: p.tileHand,
    melds: p.melds,
    winTile,
    isTsumo: true,
    isRiichi: p.riichi,
    isDoubleRiichi: p.doubleRiichi,
    isIppatsu: p.ippatsu,
    isDealer,
    seatWind: isDealer ? 'z1' : 'z3', // 親＝東・子＝西
    roundWind: 'z1', // 場風は東で固定
    isFirstDrawNoCalls: p.turnsTaken === 1 && p.river.length === 0 && p.melds.length === 0 && foe.melds.length === 0,
    isRinshan: false, // Phase 2c
    isChankan: false, // Phase 2c
    doraIndicators: p.doraIndicators.map((t) => t.kind),
    uraIndicators: uraIndicators.map((t) => t.kind),
  };
}

/** 今ツモ和了できるか（裏ドラは見ずに判定。裏ドラは役ではないので和了の可否に影響しない） */
export function canTsumoNow(s: GameState, p: PlayerState): boolean {
  if (!p.drawnTileId || !mustDiscardTile(p)) return false;
  const ctx = buildTsumoContext(s, p, []);
  return !!ctx && evaluateWin(ctx) !== null;
}

/** ツモ和了 */
export function doTsumo(s: GameState, p: PlayerState, log: Logger): string | undefined {
  if (!p.drawnTileId || !mustDiscardTile(p)) return '引いた牌で和了するときだけツモできます';
  if (!canTsumoNow(s, p)) return '和了の形になっていないか、役がありません（ドラだけでは和了できません）';

  // 裏ドラ：立直していれば、自分の牌山からドラ表示牌と同じ枚数をめくる【暫定】
  const ura: Tile[] = p.riichi ? p.tileWall.splice(0, p.doraIndicators.length) : [];
  const ctx = buildTsumoContext(s, p, ura)!;
  const result = evaluateWin(ctx)!;
  const winTile = ctx.winTile;

  s.lastWin = {
    player: p.id,
    isTsumo: true,
    winTile,
    hand: [...p.tileHand, ...p.melds.flatMap((m) => m.tiles)],
    result,
    uraIndicators: ura,
  };
  const yakuText = result.yakuman.length
    ? result.yakuman.map((y) => (y.mult > 1 ? `${y.name}（ダブル役満）` : y.name)).join('・')
    : `${result.yaku.map((y) => `${y.name}${y.han}`).join('・')}${result.dora ? `・ドラ${result.dora}` : ''}${result.aka ? `・赤${result.aka}` : ''}${result.ura ? `・裏${result.ura}` : ''}（${result.han}翻${result.isKazoeYakuman ? '・数え役満' : ''}）`;
  log(s, `${p.name} がツモ和了！ ${tileName(winTile.kind, winTile.red)}：${yakuText}`);
  log(s, '（役ダメージは Phase 2d で実装予定。今はまだダメージは入りません）');

  // 裏ドラ表示に使った牌は牌墓地へ
  p.tileGraveyard.push(...ura);

  // 立直で支払ったHPが戻る
  if (p.riichiHpHeld > 0) {
    p.hp += p.riichiHpHeld;
    log(s, `${p.name} の立直のHP ${p.riichiHpHeld} が戻りました`);
  }
  resetRiichi(p);

  // 鳴いた面子は手元（手牌）に戻し、そこから5枚捨てる
  p.tileHand.push(...p.melds.flatMap((m: Meld) => m.tiles));
  p.melds = [];
  p.drawnTileId = null;
  s.phase = 'winDiscard';
  return undefined;
}

/** 和了後：手牌から必ず5枚捨て（牌墓地へ）、4枚補充する。その後、親子交代を判定 */
export function doWinDiscard(s: GameState, p: PlayerState, tileIds: string[], log: Logger): string | undefined {
  if (s.phase !== 'winDiscard' || s.lastWin?.player !== p.id) return '今は和了後の捨て牌の時間ではありません';
  const ids = new Set(tileIds);
  if (ids.size !== GAME_CONFIG.winDiscardCount) return `ちょうど ${GAME_CONFIG.winDiscardCount} 枚選んでください`;
  const chosen = p.tileHand.filter((t) => ids.has(t.id));
  if (chosen.length !== ids.size) return '手牌にない牌が選ばれています';

  p.tileHand = p.tileHand.filter((t) => !ids.has(t.id));
  p.tileGraveyard.push(...chosen);
  log(s, `${p.name} は和了後に ${chosen.map((t) => tileName(t.kind, t.red)).join('・')} を牌墓地へ捨てました`);
  for (let i = 0; i < GAME_CONFIG.winRefillCount; i++) drawTile(s, p, log);
  p.drawnTileId = null;

  // 親子：子が和了したら交代、親が和了したら継続（処理がすべて終わった時点で）
  if (s.dealer !== p.id) {
    s.dealer = p.id;
    log(s, `子の和了なので親子交代。${p.name} が親（東）になりました`);
  } else {
    log(s, `親の和了なので ${p.name} が親を続けます`);
  }
  s.phase = 'main';
  return undefined;
}

function resetRiichi(p: PlayerState): void {
  p.riichi = false;
  p.doubleRiichi = false;
  p.ippatsu = false;
  p.riichiTileId = null;
  p.riichiHpHeld = 0;
}
