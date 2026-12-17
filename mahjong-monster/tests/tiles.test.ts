import { describe, expect, it } from 'vitest';
import { expandDeck, TEST_DECK } from '../src/cards/decks';
import { expandTileDeck, TEST_TILE_DECK, validateTileDeck } from '../src/cards/tileDecks';
import { applyAction, createGame } from '../src/game/engine';
import type { GameAction, GameState } from '../src/game/types';
import { doraFromIndicator, sortTiles, tileName, type Tile } from '../src/rules/mahjong/tiles';

function newGame(seed = 7): GameState {
  return createGame({
    seed,
    p1Deck: expandDeck(TEST_DECK),
    p2Deck: expandDeck(TEST_DECK),
    p1TileDeck: expandTileDeck(TEST_TILE_DECK),
    p2TileDeck: expandTileDeck(TEST_TILE_DECK),
    dealer: 'p1',
  });
}
function act(state: GameState, action: GameAction): GameState {
  const r = applyAction(state, action);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
function started(seed = 7): GameState {
  let s = newGame(seed);
  s = act(s, { type: 'mulligan', player: 'p1', returnInstanceIds: [], returnTileIds: [] });
  s = act(s, { type: 'mulligan', player: 'p2', returnInstanceIds: [], returnTileIds: [] });
  return s;
}
/** そのプレイヤーの牌を全部（山・手・捨て・ドラ表示）集めた id 一覧 */
function allTileIds(s: GameState, id: 'p1' | 'p2'): string[] {
  const p = s.players[id];
  return [...p.tileWall, ...p.tileHand, ...p.river, ...p.tileGraveyard, ...p.doraIndicators].map((t) => t.id);
}

describe('牌デッキ', () => {
  it('テスト用牌デッキは48枚で、ルールを守っている', () => {
    expect(validateTileDeck(TEST_TILE_DECK)).toEqual([]);
    expect(expandTileDeck(TEST_TILE_DECK)).toHaveLength(48);
    expect(expandTileDeck(TEST_TILE_DECK).filter((t) => t.red)).toHaveLength(2);
  });
  it('同じ牌5枚・赤五と通常五で合計5枚・赤ドラ4枚・五以外の赤は不正', () => {
    expect(validateTileDeck({ ...TEST_TILE_DECK, counts: { ...TEST_TILE_DECK.counts, m1: 5, m2: 1 } })).toContain('一萬 は 4 枚までです（5 枚）');
    expect(validateTileDeck({ ...TEST_TILE_DECK, counts: { ...TEST_TILE_DECK.counts, m5: 4, m6: 1 } }).join()).toContain('五萬 は 4 枚まで');
    expect(validateTileDeck({ ...TEST_TILE_DECK, reds: ['m5', 'p5', 's5', 'm5'] }).join()).toContain('赤ドラは合計 3 枚まで');
    expect(validateTileDeck({ ...TEST_TILE_DECK, reds: ['m5', 'm6'] }).join()).toContain('六萬 は赤ドラにできません');
  });
});

describe('ドラ', () => {
  it('ドラ表示牌の次の牌がドラ（9→1、北→東、中→白）', () => {
    expect(doraFromIndicator('m3')).toBe('m4');
    expect(doraFromIndicator('p9')).toBe('p1');
    expect(doraFromIndicator('z1')).toBe('z2'); // 東→南
    expect(doraFromIndicator('z4')).toBe('z1'); // 北→東
    expect(doraFromIndicator('z5')).toBe('z6'); // 白→發
    expect(doraFromIndicator('z7')).toBe('z5'); // 中→白
  });
  it('対戦開始時、それぞれ自分の牌山からドラ表示牌を1枚めくる', () => {
    const s = newGame();
    for (const id of ['p1', 'p2'] as const) {
      const p = s.players[id];
      expect(p.doraIndicators).toHaveLength(1);
      expect(p.tileHand).toHaveLength(13);
      expect(p.tileWall).toHaveLength(48 - 13 - 1);
      expect(new Set(allTileIds(s, id)).size).toBe(48);
    }
  });
});

describe('配牌・引き直し', () => {
  it('牌は最大3枚まで引き直せる（山に戻してシャッフル後に補充）', () => {
    let s = newGame();
    const back = s.players.p1.tileHand.slice(0, 3).map((t) => t.id);
    s = act(s, { type: 'mulligan', player: 'p1', returnInstanceIds: [], returnTileIds: back });
    expect(s.players.p1.tileHand).toHaveLength(13);
    expect(new Set(allTileIds(s, 'p1')).size).toBe(48);
  });
  it('4枚以上の引き直しはできず、そのときはカードの引き直しも行われない', () => {
    const s = newGame();
    const back = s.players.p1.tileHand.slice(0, 4).map((t) => t.id);
    const card = s.players.p1.hand[0].instanceId;
    const r = applyAction(s, { type: 'mulligan', player: 'p1', returnInstanceIds: [card], returnTileIds: back });
    expect(r.ok).toBe(false);
    expect(s.players.p1.hand[0].instanceId).toBe(card);
  });
});

describe('ツモ・捨て牌', () => {
  it('ターン開始時に牌を1枚引く（先攻の最初のターンも引く）', () => {
    const s = started();
    expect(s.players.p1.tileHand).toHaveLength(14);
    expect(s.players.p1.drawnTileId).not.toBeNull();
    expect(s.players.p2.tileHand).toHaveLength(13);
  });
  it('牌を1枚捨てるまでターンを終えられない。2枚目は捨てられない', () => {
    let s = started();
    expect(applyAction(s, { type: 'endTurn', player: 'p1' }).ok).toBe(false);
    const [a, b] = s.players.p1.tileHand;
    s = act(s, { type: 'discardTile', player: 'p1', tileId: a.id });
    expect(s.players.p1.tileHand).toHaveLength(13);
    expect(s.players.p1.river.map((t) => t.id)).toEqual([a.id]);
    expect(applyAction(s, { type: 'discardTile', player: 'p1', tileId: b.id }).ok).toBe(false);
    s = act(s, { type: 'endTurn', player: 'p1' });
    expect(s.currentPlayer).toBe('p2');
    expect(s.players.p2.tileHand).toHaveLength(14);
  });
  it('相手の番には牌を捨てられない', () => {
    const s = started();
    expect(applyAction(s, { type: 'discardTile', player: 'p2', tileId: s.players.p2.tileHand[0].id }).ok).toBe(false);
  });
  it('牌山が尽きたら牌墓地を山に戻してシャッフルしてから引く（捨て牌・手牌・ドラ表示牌は戻さない）', () => {
    let s = started();
    s = act(s, { type: 'discardTile', player: 'p1', tileId: s.players.p1.tileHand[0].id });
    s = act(s, { type: 'endTurn', player: 'p1' });
    s = act(s, { type: 'discardTile', player: 'p2', tileId: s.players.p2.tileHand[0].id });
    // p1 の山を空にして、その分を牌墓地に移しておく
    const p1 = s.players.p1;
    p1.tileGraveyard.push(...p1.tileWall);
    p1.tileWall = [];
    const graveCount = p1.tileGraveyard.length;
    s = act(s, { type: 'endTurn', player: 'p2' });
    expect(s.players.p1.tileHand).toHaveLength(14);
    expect(s.players.p1.tileGraveyard).toHaveLength(0);
    expect(s.players.p1.river).toHaveLength(1); // 捨て牌はそのまま残る
    expect(s.players.p1.tileWall).toHaveLength(graveCount - 1);
    expect(new Set(allTileIds(s, 'p1')).size).toBe(48);
  });
  it('山も牌墓地も空なら引けず、捨てずにターンを終えられる', () => {
    let s = started();
    s = act(s, { type: 'discardTile', player: 'p1', tileId: s.players.p1.tileHand[0].id });
    s.players.p1.tileWall = [];
    s.players.p1.tileGraveyard = [];
    s = act(s, { type: 'endTurn', player: 'p1' });
    s = act(s, { type: 'discardTile', player: 'p2', tileId: s.players.p2.tileHand[0].id });
    s = act(s, { type: 'endTurn', player: 'p2' });
    expect(s.players.p1.tileHand).toHaveLength(13);
    expect(applyAction(s, { type: 'endTurn', player: 'p1' }).ok).toBe(true);
  });
});

describe('表示用', () => {
  it('理牌：萬→筒→索→字、数字の小さい順', () => {
    const t = (id: string, kind: Tile['kind'], red = false): Tile => ({ id, kind, red });
    const sorted = sortTiles([t('a', 'z1'), t('b', 'p3'), t('c', 'm9'), t('d', 'm5', true), t('e', 'm5')]);
    expect(sorted.map((x) => x.id)).toEqual(['e', 'd', 'c', 'b', 'a']);
    expect(tileName('m5', true)).toBe('赤五萬');
    expect(tileName('z6')).toBe('發');
  });
});
