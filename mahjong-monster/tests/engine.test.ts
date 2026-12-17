import { describe, expect, it } from 'vitest';
import { expandDeck, TEST_DECK, validateDeck } from '../src/cards/decks';
import { expandTileDeck, TEST_TILE_DECK } from '../src/cards/tileDecks';
import { GAME_CONFIG } from '../src/game/config';
import { applyAction, createGame } from '../src/game/engine';
import type { FieldMonster, GameAction, GameState } from '../src/game/types';
import { resolveMonsterAttack } from '../src/rules/combat';

// ── テスト用の小道具 ──
function newGame(seed = 1): GameState {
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
function started(seed = 1): GameState {
  let s = newGame(seed);
  s = act(s, { type: 'mulligan', player: 'p1', returnInstanceIds: [], returnTileIds: [] });
  s = act(s, { type: 'mulligan', player: 'p2', returnInstanceIds: [], returnTileIds: [] });
  return s;
}
/** 手番のプレイヤーがターンを終える（手札上限なら先に1枚捨てる） */
function pass(state: GameState): GameState {
  let s = state;
  while (s.phase === 'discard') {
    const p = s.players[s.currentPlayer];
    s = act(s, { type: 'discard', player: p.id, handInstanceId: p.hand[0].instanceId });
  }
  const p = s.players[s.currentPlayer];
  if (p.drawnTileId) s = act(s, { type: 'discardTile', player: p.id, tileId: p.drawnTileId }); // ツモ切り
  return act(s, { type: 'endTurn', player: s.currentPlayer });
}
function monster(id: string, atk: number, hp: number, extra: Partial<FieldMonster> = {}): FieldMonster {
  return { instanceId: id, cardId: 'm001', atk, maxHp: hp, hp, tapped: false, summonedThisTurn: false, ...extra };
}

describe('デッキ・初期手札', () => {
  it('テストデッキは50枚で、同名・レジェンド制限を守っている', () => {
    expect(validateDeck(TEST_DECK)).toEqual([]);
    expect(expandDeck(TEST_DECK)).toHaveLength(50);
  });
  it('同名4枚・レジェンド2枚は不正', () => {
    expect(validateDeck({ name: 'x', cards: { ...TEST_DECK.cards, m001: 4, m002: 2 } })).toHaveLength(1);
    expect(validateDeck({ name: 'x', cards: { ...TEST_DECK.cards, m018: 2, m017: 1 } })).toHaveLength(1);
  });
  it('初期手札6枚・デッキ残り44枚・HP10000・エネルギー2', () => {
    const s = newGame();
    for (const p of Object.values(s.players)) {
      expect(p.hand).toHaveLength(6);
      expect(p.deck).toHaveLength(44);
      expect(p.hp).toBe(10000);
      expect(p.energy).toBe(2);
      expect(p.energyPerTurn).toBe(0);
    }
    expect(s.phase).toBe('mulligan');
    expect(s.mulliganPlayer).toBe('p1');
  });
  it('引き直し：選んだ枚数だけ入れ替わり、合計枚数は変わらない。1回だけ', () => {
    let s = newGame();
    const back = s.players.p1.hand.slice(0, 3).map((c) => c.instanceId);
    s = act(s, { type: 'mulligan', player: 'p1', returnInstanceIds: back, returnTileIds: [] });
    expect(s.players.p1.hand).toHaveLength(6);
    expect(s.players.p1.deck).toHaveLength(44);
    const all = [...s.players.p1.hand, ...s.players.p1.deck].map((c) => c.instanceId);
    expect(new Set(all).size).toBe(50);
    // 2回目はできない（もう相手の番）
    expect(applyAction(s, { type: 'mulligan', player: 'p1', returnInstanceIds: [], returnTileIds: [] }).ok).toBe(false);
  });
  it('引き直し前は召喚できない', () => {
    const s = newGame();
    expect(applyAction(s, { type: 'summon', player: 'p1', handInstanceId: s.players.p1.hand[0].instanceId }).ok).toBe(false);
  });
});

describe('ターン進行・エネルギー', () => {
  it('先攻の最初のターンはモンスターカードを引かない。後攻は引く', () => {
    let s = started();
    expect(s.turn).toBe(1);
    expect(s.currentPlayer).toBe('p1');
    expect(s.players.p1.hand).toHaveLength(6);
    s = pass(s);
    expect(s.currentPlayer).toBe('p2');
    expect(s.players.p2.hand).toHaveLength(7);
  });
  it('エネルギー：最初のターンは2、その後 +1, +2, +3 … と回復し、未使用分は持ち越す', () => {
    let s = started();
    const seen: number[] = [];
    // p1 はエネルギーを一切使わずにターンを重ねる
    for (let i = 0; i < 5; i++) {
      seen.push(s.players.p1.energy);
      s = pass(s);
      s = pass(s);
    }
    expect(seen).toEqual([2, 3, 5, 8, 12]); // 2, +1, +2, +3, +4
    // 後攻も同じ（自分の最初のターンは2）
    expect(started().players.p2.energy).toBe(2);
  });
  it('回復量は10で止まり、保有エネルギーは20で止まる', () => {
    let s = started();
    s.players.p1.energyPerTurn = 10;
    s.players.p1.energy = 5;
    s = pass(s);
    s = pass(s);
    expect(s.players.p1.energyPerTurn).toBe(10);
    expect(s.players.p1.energy).toBe(15);
    s = pass(s);
    s = pass(s);
    expect(s.players.p1.energy).toBe(20);
  });
  it('相手のターンには操作できない', () => {
    const s = started();
    expect(applyAction(s, { type: 'endTurn', player: 'p2' }).ok).toBe(false);
  });
  it('手札が8枚になったら、7枚まで捨てるまでほかの操作ができない', () => {
    let s = started();
    // p2 の手札を7枚にしておくと、ドローで8枚になる
    s.players.p2.hand.push(s.players.p2.deck.shift()!);
    s = pass(s);
    expect(s.players.p2.hand).toHaveLength(8);
    expect(s.phase).toBe('discard');
    expect(applyAction(s, { type: 'endTurn', player: 'p2' }).ok).toBe(false);
    const id = s.players.p2.hand[0].instanceId;
    s = act(s, { type: 'discard', player: 'p2', handInstanceId: id });
    expect(s.players.p2.hand).toHaveLength(7);
    expect(s.players.p2.graveyard.map((c) => c.instanceId)).toContain(id);
    expect(s.phase).toBe('main');
  });
});

describe('召喚', () => {
  it('エネルギーを払って召喚でき、召喚酔いで攻撃できない', () => {
    let s = started();
    s.players.p1.hand[0] = { instanceId: 'x1', cardId: 'm004' }; // コスト2
    s = act(s, { type: 'summon', player: 'p1', handInstanceId: 'x1' });
    expect(s.players.p1.energy).toBe(0); // 2 − 2
    expect(s.players.p1.field).toHaveLength(1);
    expect(s.players.p1.hand).toHaveLength(5);
    expect(applyAction(s, { type: 'attack', player: 'p1', attackerId: 'x1', target: { kind: 'player' } }).ok).toBe(false);
  });
  it('通常召喚は1ターン1回', () => {
    let s = started();
    s.players.p1.energy = 10;
    s.players.p1.hand[0] = { instanceId: 'x1', cardId: 'm001' };
    s.players.p1.hand[1] = { instanceId: 'x2', cardId: 'm001' };
    s = act(s, { type: 'summon', player: 'p1', handInstanceId: 'x1' });
    expect(applyAction(s, { type: 'summon', player: 'p1', handInstanceId: 'x2' }).ok).toBe(false);
  });
  it('エネルギー不足では召喚できない', () => {
    const s = started();
    s.players.p1.hand[0] = { instanceId: 'x1', cardId: 'm018' }; // コスト10
    expect(applyAction(s, { type: 'summon', player: 'p1', handInstanceId: 'x1' }).ok).toBe(false);
  });
  it('フィールドは5体まで', () => {
    const s = started();
    s.players.p1.field = [1, 2, 3, 4, 5].map((i) => monster(`f${i}`, 100, 100));
    s.players.p1.hand[0] = { instanceId: 'x1', cardId: 'm001' };
    expect(applyAction(s, { type: 'summon', player: 'p1', handInstanceId: 'x1' }).ok).toBe(false);
  });
});

describe('戦闘', () => {
  it('貫通の計算（ATK3000 → 残りHP2000：モンスターに2000、プレイヤーに1000）', () => {
    const r = resolveMonsterAttack(monster('a', 3000, 3000), monster('b', 1000, 2000));
    expect(r).toEqual({ damageToMonster: 2000, targetHpAfter: 0, destroyed: true, pierceDamage: 1000 });
  });
  it('破壊できなければ貫通なし・防御側は反撃しない', () => {
    let s = started();
    s.players.p1.field = [monster('a', 1000, 1000)];
    s.players.p2.field = [monster('b', 3000, 2500)];
    s = act(s, { type: 'attack', player: 'p1', attackerId: 'a', target: { kind: 'monster', instanceId: 'b' } });
    expect(s.players.p2.field[0].hp).toBe(1500);
    expect(s.players.p1.field[0].hp).toBe(1000);
    expect(s.players.p2.hp).toBe(10000);
    expect(s.players.p1.field[0].tapped).toBe(true);
  });
  it('破壊したモンスターは墓地へ、余剰は貫通', () => {
    let s = started();
    s.players.p1.field = [monster('a', 3000, 1000)];
    s.players.p2.field = [monster('b', 500, 2000, { hp: 2000 })];
    s = act(s, { type: 'attack', player: 'p1', attackerId: 'a', target: { kind: 'monster', instanceId: 'b' } });
    expect(s.players.p2.field).toHaveLength(0);
    expect(s.players.p2.graveyard.map((c) => c.instanceId)).toEqual(['b']);
    expect(s.players.p2.hp).toBe(9000);
  });
  it('相手にモンスターがいると直接攻撃できない。いなければできる', () => {
    let s = started();
    s.players.p1.field = [monster('a', 1200, 1000)];
    s.players.p2.field = [monster('b', 500, 500)];
    expect(applyAction(s, { type: 'attack', player: 'p1', attackerId: 'a', target: { kind: 'player' } }).ok).toBe(false);
    s.players.p2.field = [];
    s = act(s, { type: 'attack', player: 'p1', attackerId: 'a', target: { kind: 'player' } });
    expect(s.players.p2.hp).toBe(8800);
  });
  it('攻撃は1ターン1回。次の自分のターンにアンタップされる', () => {
    let s = started();
    s.players.p1.field = [monster('a', 100, 1000)];
    s = act(s, { type: 'attack', player: 'p1', attackerId: 'a', target: { kind: 'player' } });
    expect(applyAction(s, { type: 'attack', player: 'p1', attackerId: 'a', target: { kind: 'player' } }).ok).toBe(false);
    s = pass(s);
    expect(s.players.p1.field[0].tapped).toBe(true); // 相手ターン中はタップのまま
    s = pass(s);
    expect(s.players.p1.field[0].tapped).toBe(false);
  });
  it('モンスターのHPはターンが変わっても自然回復しない', () => {
    let s = started();
    s.players.p2.field = [monster('b', 100, 3000, { hp: 1000 })];
    s = pass(s);
    s = pass(s);
    expect(s.players.p2.field[0].hp).toBe(1000);
  });
});

describe('勝敗', () => {
  it('相手のHPを0にすると勝利し、以後は操作できない', () => {
    let s = started();
    s.players.p2.hp = 500;
    s.players.p1.field = [monster('a', 1000, 1000)];
    s = act(s, { type: 'attack', player: 'p1', attackerId: 'a', target: { kind: 'player' } });
    expect(s.players.p2.hp).toBe(0);
    expect(s.phase).toBe('gameOver');
    expect(s.result).toEqual({ winner: 'p1', reason: 'hp' });
    expect(applyAction(s, { type: 'endTurn', player: 'p1' }).ok).toBe(false);
  });
  it('最大ターン数到達：HPが多い方の勝ち', () => {
    let s = started();
    s.turn = GAME_CONFIG.maxTurns;
    s.players.p1.hp = 3000;
    s.players.p2.hp = 4000;
    s = pass(s);
    expect(s.result).toEqual({ winner: 'p2', reason: 'maxTurns' });
  });
  it('最大ターン数到達：同じHPなら引き分け', () => {
    let s = started();
    s.turn = GAME_CONFIG.maxTurns;
    s = pass(s);
    expect(s.result).toEqual({ winner: 'draw', reason: 'maxTurns' });
  });
  it('最後まで通しで遊べる（全部直接攻撃していくとどちらかが勝つか、40ターンで終わる）', () => {
    let s = started(42);
    let guard = 0;
    while (s.phase !== 'gameOver' && guard++ < 1000) {
      const me = s.currentPlayer;
      const p = s.players[me];
      if (s.phase === 'discard') {
        s = act(s, { type: 'discard', player: me, handInstanceId: p.hand[0].instanceId });
        continue;
      }
      // 払える一番高いカードを召喚
      const options = p.hand.map((c) => applyAction(s, { type: 'summon', player: me, handInstanceId: c.instanceId }));
      const firstOk = options.find((r) => r.ok);
      if (firstOk?.ok) s = firstOk.state;
      // 攻撃できるモンスターで攻撃
      for (const m of [...s.players[me].field]) {
        const foe = s.players[me === 'p1' ? 'p2' : 'p1'];
        const target = foe.field[0] ? { kind: 'monster' as const, instanceId: foe.field[0].instanceId } : { kind: 'player' as const };
        const r = applyAction(s, { type: 'attack', player: me, attackerId: m.instanceId, target });
        if (r.ok) s = r.state;
        if (s.phase === 'gameOver') break;
      }
      if (s.phase !== 'gameOver') s = pass(s);
    }
    expect(s.phase).toBe('gameOver');
    expect(s.turn).toBeLessThanOrEqual(GAME_CONFIG.maxTurns);
  });
});
