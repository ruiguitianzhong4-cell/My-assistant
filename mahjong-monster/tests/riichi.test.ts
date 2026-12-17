import { describe, expect, it } from 'vitest';
import { expandDeck, TEST_DECK } from '../src/cards/decks';
import { expandTileDeck, TEST_TILE_DECK } from '../src/cards/tileDecks';
import { applyAction, createGame } from '../src/game/engine';
import type { GameAction, GameState, PlayerId } from '../src/game/types';
import type { Tile, TileKind } from '../src/rules/mahjong/tiles';

let n = 0;
function tiles(s: string): Tile[] {
  const out: Tile[] = [];
  for (const m of s.matchAll(/(\d+)([mpsz])/g)) {
    for (const d of m[1]) out.push({ id: `h${n++}`, kind: `${m[2]}${d === '0' ? 5 : d}` as TileKind, red: d === '0' });
  }
  return out;
}
function act(state: GameState, action: GameAction): GameState {
  const r = applyAction(state, action);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
function started(): GameState {
  let s = createGame({
    seed: 3,
    p1Deck: expandDeck(TEST_DECK),
    p2Deck: expandDeck(TEST_DECK),
    p1TileDeck: expandTileDeck(TEST_TILE_DECK),
    p2TileDeck: expandTileDeck(TEST_TILE_DECK),
    dealer: 'p1',
  });
  s = act(s, { type: 'mulligan', player: 'p1', returnInstanceIds: [], returnTileIds: [] });
  s = act(s, { type: 'mulligan', player: 'p2', returnInstanceIds: [], returnTileIds: [] });
  return s;
}
/** 手牌を13枚＋引いた牌1枚に差し替える（テスト用） */
function setHand(s: GameState, id: PlayerId, hand13: string, drawn: string): Tile {
  const p = s.players[id];
  const d = tiles(drawn)[0];
  p.tileHand = [...tiles(hand13), d];
  p.drawnTileId = d.id;
  p.doraIndicators = tiles('7z'); // ドラ表示＝中 → ドラは白（この手には関係しない）
  return d;
}
function endTurnAfterTsumogiri(s: GameState): GameState {
  const p = s.players[s.currentPlayer];
  let x = s;
  if (p.drawnTileId) x = act(x, { type: 'discardTile', player: p.id, tileId: p.drawnTileId });
  return act(x, { type: 'endTurn', player: p.id });
}

describe('立直', () => {
  it('聴牌していれば宣言でき、HPを100支払う。宣言牌は捨て牌へ', () => {
    const s0 = started();
    setHand(s0, 'p1', '123m456m789p11s35s', '7z'); // 中を引いた
    const chun = s0.players.p1.tileHand[13];
    const s = act(s0, { type: 'riichi', player: 'p1', tileId: chun.id });
    const p = s.players.p1;
    expect(p.riichi).toBe(true);
    expect(p.doubleRiichi).toBe(true); // 最初の捨て牌なのでダブル立直
    expect(p.hp).toBe(9900);
    expect(p.riichiHpHeld).toBe(100);
    expect(p.river.map((t) => t.id)).toEqual([chun.id]);
    expect(p.tileHand).toHaveLength(13);
  });
  it('聴牌にならない牌を捨てての立直・鳴きあり・HP100以下はできない', () => {
    const s = started();
    setHand(s, 'p1', '123m456m789p11s35s', '7z');
    const notTenpai = s.players.p1.tileHand.find((t) => t.kind === 's3')!;
    expect(applyAction(s, { type: 'riichi', player: 'p1', tileId: notTenpai.id }).ok).toBe(false);
    const chun = s.players.p1.tileHand[13];
    s.players.p1.hp = 100;
    expect(applyAction(s, { type: 'riichi', player: 'p1', tileId: chun.id }).ok).toBe(false);
    s.players.p1.hp = 10000;
    s.players.p1.melds = [{ type: 'pon', tiles: tiles('222z') }];
    expect(applyAction(s, { type: 'riichi', player: 'p1', tileId: chun.id }).ok).toBe(false);
  });
  it('立直後は引いた牌しか捨てられない（ツモ切り）', () => {
    let s = started();
    setHand(s, 'p1', '123m456m789p11s35s', '7z');
    s = act(s, { type: 'riichi', player: 'p1', tileId: s.players.p1.tileHand[13].id });
    s = act(s, { type: 'endTurn', player: 'p1' });
    s = endTurnAfterTsumogiri(s); // p2
    const p = s.players.p1;
    const other = p.tileHand.find((t) => t.id !== p.drawnTileId)!;
    expect(applyAction(s, { type: 'discardTile', player: 'p1', tileId: other.id }).ok).toBe(false);
    expect(applyAction(s, { type: 'discardTile', player: 'p1', tileId: p.drawnTileId! }).ok).toBe(true);
  });
});

describe('ツモ和了', () => {
  it('役がない形ではツモできない（門前ツモは役になるので、鳴いた手で確認）', () => {
    const s = started();
    // 鳴いていて役なし：ポン(南)＋ 123m 456m 789p 1s単騎 → 役なし
    const p = s.players.p1;
    const d = tiles('1s')[0];
    p.melds = [{ type: 'pon', tiles: tiles('222z') }];
    p.tileHand = [...tiles('123m456m789p1s'), d];
    p.drawnTileId = d.id;
    p.doraIndicators = tiles('1z'); // ドラは南（ポンした南が3枚＝ドラ3）でも役がないので不可
    expect(applyAction(s, { type: 'tsumo', player: 'p1' }).ok).toBe(false);
  });
  it('一発・裏ドラ・立直のHP返却 → 5枚捨て → 4枚補充 → 親は継続', () => {
    let s = started();
    setHand(s, 'p1', '123m456m789p11s35s', '7z');
    s = act(s, { type: 'riichi', player: 'p1', tileId: s.players.p1.tileHand[13].id });
    s = act(s, { type: 'endTurn', player: 'p1' });
    s = endTurnAfterTsumogiri(s); // p2 のターン
    // p1 の次のツモを 4索（和了牌）にする
    const p1 = s.players.p1;
    const drawnBefore = p1.tileHand.find((t) => t.id === p1.drawnTileId)!;
    drawnBefore.kind = 's4';
    drawnBefore.red = false;
    const wallBefore = p1.tileWall.length;
    s = act(s, { type: 'tsumo', player: 'p1' });
    const win = s.lastWin!;
    const names = win.result.yaku.map((y) => y.name);
    expect(names).toEqual(expect.arrayContaining(['ダブル立直', '一発', '門前清自摸和']));
    expect(win.uraIndicators).toHaveLength(1); // 裏ドラ表示牌を1枚めくった
    expect(s.players.p1.tileWall).toHaveLength(wallBefore - 1);
    expect(s.players.p1.hp).toBe(10000); // 立直のHPが戻る
    expect(s.players.p1.riichi).toBe(false);
    expect(s.phase).toBe('winDiscard');
    expect(s.players.p1.tileHand).toHaveLength(14);
    // 5枚捨てる前は他の操作もターン終了もできない
    expect(applyAction(s, { type: 'endTurn', player: 'p1' }).ok).toBe(false);
    expect(applyAction(s, { type: 'winDiscard', player: 'p1', tileIds: s.players.p1.tileHand.slice(0, 4).map((t) => t.id) }).ok).toBe(false);
    const five = s.players.p1.tileHand.slice(0, 5).map((t) => t.id);
    const graveBefore = s.players.p1.tileGraveyard.length;
    s = act(s, { type: 'winDiscard', player: 'p1', tileIds: five });
    expect(s.players.p1.tileHand).toHaveLength(13); // 14 − 5 + 4
    expect(s.players.p1.tileGraveyard).toHaveLength(graveBefore + 5);
    expect(s.phase).toBe('main');
    expect(s.dealer).toBe('p1'); // 親の和了なので継続
    // 和了後もそのターンは続く（13枚なので捨て牌は不要、ターン終了できる）
    expect(applyAction(s, { type: 'endTurn', player: 'p1' }).ok).toBe(true);
  });
  it('一発は次に自分が牌を捨てたら消える', () => {
    let s = started();
    setHand(s, 'p1', '123m456m789p11s35s', '7z');
    s = act(s, { type: 'riichi', player: 'p1', tileId: s.players.p1.tileHand[13].id });
    s = act(s, { type: 'endTurn', player: 'p1' });
    s = endTurnAfterTsumogiri(s);
    s = endTurnAfterTsumogiri(s); // p1 ツモ切り → 一発消える
    expect(s.players.p1.ippatsu).toBe(false);
    expect(s.players.p1.riichi).toBe(true);
  });
  it('子が和了したら親子交代。鳴いた面子は手牌に戻ってから5枚捨てる', () => {
    let s = started();
    s = endTurnAfterTsumogiri(s); // p1 → p2
    const p2 = s.players.p2;
    const d = tiles('5z')[0];
    p2.melds = [{ type: 'pon', tiles: tiles('777z') }]; // 中ポン（役牌）
    p2.tileHand = [...tiles('123m456m789p5z'), d];
    p2.drawnTileId = d.id;
    s = act(s, { type: 'tsumo', player: 'p2' });
    expect(s.lastWin!.result.yaku.map((y) => y.name)).toContain('役牌 中');
    expect(s.players.p2.melds).toHaveLength(0);
    expect(s.players.p2.tileHand).toHaveLength(14); // 11 + 中3枚
    s = act(s, { type: 'winDiscard', player: 'p2', tileIds: s.players.p2.tileHand.slice(0, 5).map((t) => t.id) });
    expect(s.players.p2.tileHand).toHaveLength(13);
    expect(s.dealer).toBe('p2');
  });
});
