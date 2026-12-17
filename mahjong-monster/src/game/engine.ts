// ゲームの進行役。
// ゲーム状態を変えてよいのは、この applyAction だけ（＝状態を書き換える場所を限定）。
// 画面は「操作（GameAction）」を渡し、新しい状態を受け取るだけ。

import { getMonsterCard } from '../cards/monsters';
import { canMonsterAttack, resolveMonsterAttack } from '../rules/combat';
import { canPay, gainTurnEnergy, pay } from '../rules/energy';
import { checkHpVictory, judgeByHp } from '../rules/victory';
import type { TileSpec } from '../cards/tileDecks';
import { tileName, type Tile } from '../rules/mahjong/tiles';
import { drawTile, mustDiscardTile } from './tileOps';
import { doRiichi, doTsumo, doWinDiscard } from './mahjongActions';
import { GAME_CONFIG } from './config';
import { nextRandom, shuffle } from './rng';
import type {
  ActionResult,
  CardInstance,
  GameAction,
  GameState,
  PlayerId,
  PlayerState,
} from './types';

export function opponentOf(id: PlayerId): PlayerId {
  return id === 'p1' ? 'p2' : 'p1';
}

export interface NewGameOptions {
  seed?: number;
  p1Deck: string[]; // cardId の配列（50枚）
  p2Deck: string[];
  p1TileDeck: TileSpec[]; // 麻雀牌デッキ（48枚）
  p2TileDeck: TileSpec[];
  p1Name?: string;
  p2Name?: string;
  /** テスト用：親（先攻）を固定する。省略するとランダム */
  dealer?: PlayerId;
}

/** 新しい対戦を作る。親をランダムに決め、デッキをシャッフルしてカード6枚・牌13枚を配り、ドラ表示牌を1枚めくる */
export function createGame(options: NewGameOptions): GameState {
  let seed = options.seed ?? Math.floor(Math.random() * 2 ** 31);
  let instanceNo = 1;

  const makePlayer = (id: PlayerId, name: string, cardIds: string[], tileSpecs: TileSpec[]): PlayerState => {
    const instances: CardInstance[] = cardIds.map((cardId) => ({ instanceId: `c${instanceNo++}`, cardId }));
    const [deck, nextSeed] = shuffle(instances, seed);
    seed = nextSeed;
    const tiles: Tile[] = tileSpecs.map((t) => ({ id: `t${instanceNo++}`, kind: t.kind, red: t.red }));
    const [wall, nextSeed2] = shuffle(tiles, seed);
    seed = nextSeed2;
    const handSize = GAME_CONFIG.startingTileHandSize;
    return {
      id,
      name,
      hp: GAME_CONFIG.startingPlayerHp,
      energyPerTurn: GAME_CONFIG.startingEnergyPerTurn,
      turnsTaken: 0,
      energy: GAME_CONFIG.startingEnergy,
      deck: deck.slice(GAME_CONFIG.startingHandSize),
      hand: deck.slice(0, GAME_CONFIG.startingHandSize),
      field: [],
      graveyard: [],
      normalSummonsUsed: 0,
      tileHand: wall.slice(0, handSize),
      doraIndicators: wall.slice(handSize, handSize + 1),
      tileWall: wall.slice(handSize + 1),
      river: [],
      tileGraveyard: [],
      drawnTileId: null,
      melds: [],
      riichi: false,
      doubleRiichi: false,
      ippatsu: false,
      riichiTileId: null,
      riichiHpHeld: 0,
      mulliganDone: false,
    };
  };

  const p1 = makePlayer('p1', options.p1Name ?? 'プレイヤー1', options.p1Deck, options.p1TileDeck);
  const p2 = makePlayer('p2', options.p2Name ?? 'プレイヤー2', options.p2Deck, options.p2TileDeck);

  let dealer = options.dealer;
  if (!dealer) {
    const [r, next] = nextRandom(seed);
    seed = next;
    dealer = r < 0.5 ? 'p1' : 'p2';
  }

  const state: GameState = {
    players: { p1, p2 },
    dealer,
    currentPlayer: dealer,
    turn: 0,
    phase: 'mulligan',
    mulliganPlayer: dealer,
    result: null,
    lastWin: null,
    log: [],
    rngSeed: seed,
    nextInstanceNo: instanceNo,
  };
  addLog(state, `${state.players[dealer].name} が親（先攻・東）に決まりました`);
  for (const p of [p1, p2]) addLog(state, `${p.name} のドラ表示牌：${tileName(p.doraIndicators[0].kind, p.doraIndicators[0].red)}`);
  return state;
}

/** 操作を1つ実行する。不正な操作なら理由を返し、状態は変えない */
export function applyAction(state: GameState, action: GameAction): ActionResult {
  if (state.phase === 'gameOver') return fail('対戦は終了しています');

  // 元の状態を壊さないよう、コピーに対して変更する
  const next: GameState = structuredClone(state);
  const error = handlers[action.type](next, action as never);
  if (error) return fail(error);

  if (next.phase !== 'gameOver') {
    const result = checkHpVictory(next);
    if (result) finishGame(next, result);
  }
  return { ok: true, state: next };
}

// ───────────── 各操作の処理 ─────────────
// それぞれ、不正なら理由（文字列）を返す。正しければ next を書き換えて undefined を返す。

type Handler<T extends GameAction['type']> = (s: GameState, a: Extract<GameAction, { type: T }>) => string | undefined;

const handlers: { [K in GameAction['type']]: Handler<K> } = {
  mulligan(s, a) {
    if (s.phase !== 'mulligan') return '今は引き直しの時間ではありません';
    if (s.mulliganPlayer !== a.player) return 'あなたの引き直しの番ではありません';
    const p = s.players[a.player];
    const returning = p.hand.filter((c) => a.returnInstanceIds.includes(c.instanceId));
    if (returning.length !== new Set(a.returnInstanceIds).size) return '手札にないカードが指定されています';

    // 麻雀牌の引き直し（最大3枚・山に戻してシャッフルしてから補充。仕様書 6）
    const returningTiles = p.tileHand.filter((t) => a.returnTileIds.includes(t.id));
    if (returningTiles.length !== new Set(a.returnTileIds).size) return '手牌にない牌が指定されています';
    if (returningTiles.length > GAME_CONFIG.maxTileMulligan) return `牌の引き直しは ${GAME_CONFIG.maxTileMulligan} 枚までです`;
    // ここから先は状態を書き換える（上のチェックをすべて通ってから）
    if (returning.length > 0) {
      p.hand = p.hand.filter((c) => !a.returnInstanceIds.includes(c.instanceId));
      // 引き直したカードはデッキに戻してシャッフルしてから補充（仕様書 6）
      const [deck, seed] = shuffle([...p.deck, ...returning], s.rngSeed);
      s.rngSeed = seed;
      p.deck = deck;
      p.hand.push(...p.deck.splice(0, returning.length));
    }
    if (returningTiles.length > 0) {
      p.tileHand = p.tileHand.filter((t) => !a.returnTileIds.includes(t.id));
      const [wall, seed] = shuffle([...p.tileWall, ...returningTiles], s.rngSeed);
      s.rngSeed = seed;
      p.tileWall = wall;
      p.tileHand.push(...p.tileWall.splice(0, returningTiles.length));
    }
    p.mulliganDone = true;
    addLog(s, `${p.name} はカードを ${returning.length} 枚、牌を ${returningTiles.length} 枚引き直しました`);

    const other = s.players[opponentOf(a.player)];
    if (!other.mulliganDone) {
      s.mulliganPlayer = other.id;
    } else {
      s.mulliganPlayer = null;
      s.phase = 'main';
      startTurn(s, s.dealer);
    }
    return undefined;
  },

  summon(s, a) {
    const err = checkMyMainPhase(s, a.player);
    if (err) return err;
    const p = s.players[a.player];
    const card = p.hand.find((c) => c.instanceId === a.handInstanceId);
    if (!card) return 'そのカードは手札にありません';
    const def = getMonsterCard(card.cardId);
    if (p.normalSummonsUsed >= GAME_CONFIG.normalSummonsPerTurn) return '通常召喚はこのターンもう行いました';
    if (p.field.length >= GAME_CONFIG.fieldLimit) return `フィールドのモンスターは ${GAME_CONFIG.fieldLimit} 体までです`;
    if (!canPay(p, def.cost)) return `エネルギーが足りません（必要 ${def.cost}・保有 ${p.energy}）`;

    pay(p, def.cost);
    p.hand = p.hand.filter((c) => c.instanceId !== card.instanceId);
    p.field.push({
      instanceId: card.instanceId,
      cardId: card.cardId,
      atk: Math.min(def.atk, GAME_CONFIG.statCap),
      maxHp: Math.min(def.hp, GAME_CONFIG.statCap),
      hp: Math.min(def.hp, GAME_CONFIG.statCap),
      tapped: false,
      summonedThisTurn: true,
    });
    p.normalSummonsUsed += 1;
    addLog(s, `${p.name} は エネルギー${def.cost} で「${def.name}」を召喚しました`);
    return undefined;
  },

  attack(s, a) {
    const err = checkMyMainPhase(s, a.player);
    if (err) return err;
    const me = s.players[a.player];
    const foe = s.players[opponentOf(a.player)];
    const attacker = me.field.find((m) => m.instanceId === a.attackerId);
    if (!attacker) return 'そのモンスターは場にいません';
    if (attacker.summonedThisTurn) return '召喚したターンは攻撃できません';
    if (!canMonsterAttack(attacker)) return 'このモンスターはもう攻撃しました';
    const attackerName = getMonsterCard(attacker.cardId).name;

    if (a.target.kind === 'player') {
      if (foe.field.length > 0) return '相手の場にモンスターがいるので、プレイヤーを直接攻撃できません';
      attacker.tapped = true;
      damagePlayer(foe, attacker.atk);
      addLog(s, `「${attackerName}」が ${foe.name} を直接攻撃！ ${attacker.atk} ダメージ`);
      return undefined;
    }

    const targetId = a.target.instanceId;
    const target = foe.field.find((m) => m.instanceId === targetId);
    if (!target) return '攻撃対象のモンスターがいません';
    const targetName = getMonsterCard(target.cardId).name;
    const outcome = resolveMonsterAttack(attacker, target);
    attacker.tapped = true;
    target.hp = outcome.targetHpAfter;
    addLog(s, `「${attackerName}」が「${targetName}」を攻撃！ ${outcome.damageToMonster} ダメージ`);

    if (outcome.destroyed) {
      foe.field = foe.field.filter((m) => m.instanceId !== target.instanceId);
      foe.graveyard.push({ instanceId: target.instanceId, cardId: target.cardId });
      addLog(s, `「${targetName}」は破壊され、墓地へ送られました`);
      if (outcome.pierceDamage > 0) {
        damagePlayer(foe, outcome.pierceDamage);
        addLog(s, `貫通！ ${foe.name} に ${outcome.pierceDamage} ダメージ`);
      }
    }
    return undefined;
  },

  discardTile(s, a) {
    const err = checkMyMainPhase(s, a.player);
    if (err) return err;
    const p = s.players[a.player];
    const tile = p.tileHand.find((t) => t.id === a.tileId);
    if (!tile) return 'その牌は手牌にありません';
    if (!mustDiscardTile(p)) return '今は牌を捨てる必要がありません（1枚引いたら1枚捨てます）';
    if (p.riichi && p.drawnTileId && tile.id !== p.drawnTileId) return '立直中は引いた牌をそのまま捨てます（ツモ切り）';
    p.ippatsu = false; // 立直後、次に自分が牌を捨てたら一発は消える
    p.tileHand = p.tileHand.filter((t) => t.id !== tile.id);
    p.river.push(tile);
    p.drawnTileId = null;
    addLog(s, `${p.name} は ${tileName(tile.kind, tile.red)} を捨てました`);
    return undefined;
  },

  riichi(s, a) {
    const err = checkMyMainPhase(s, a.player);
    if (err) return err;
    return doRiichi(s, s.players[a.player], a.tileId, addLog);
  },

  tsumo(s, a) {
    const err = checkMyMainPhase(s, a.player);
    if (err) return err;
    return doTsumo(s, s.players[a.player], addLog);
  },

  winDiscard(s, a) {
    if (s.currentPlayer !== a.player) return 'あなたのターンではありません';
    return doWinDiscard(s, s.players[a.player], a.tileIds, addLog);
  },

  discard(s, a) {
    if (s.phase !== 'discard') return '今は手札を捨てる時間ではありません';
    if (s.currentPlayer !== a.player) return 'あなたのターンではありません';
    const p = s.players[a.player];
    const card = p.hand.find((c) => c.instanceId === a.handInstanceId);
    if (!card) return 'そのカードは手札にありません';
    p.hand = p.hand.filter((c) => c.instanceId !== card.instanceId);
    p.graveyard.push(card);
    addLog(s, `${p.name} は手札上限のため「${getMonsterCard(card.cardId).name}」を墓地へ捨てました`);
    if (p.hand.length <= GAME_CONFIG.handLimit) s.phase = 'main';
    return undefined;
  },

  endTurn(s, a) {
    const err = checkMyMainPhase(s, a.player);
    if (err) return err;
    if (mustDiscardTile(s.players[a.player])) return '先に麻雀牌を1枚捨ててください';
    addLog(s, `${s.players[a.player].name} のターン終了`);

    if (s.turn >= GAME_CONFIG.maxTurns) {
      finishGame(s, judgeByHp(s));
      return undefined;
    }
    startTurn(s, opponentOf(a.player));
    return undefined;
  },
};

// ───────────── 内部の共通処理 ─────────────

/** ターン開始処理（仕様書 8）。麻雀牌のドローは Phase 2 で追加する */
function startTurn(s: GameState, playerId: PlayerId): void {
  s.currentPlayer = playerId;
  s.turn += 1;
  const p = s.players[playerId];
  p.normalSummonsUsed = 0;
  addLog(s, `── ターン ${s.turn}：${p.name} ──`);

  // 1〜3. エネルギー
  p.turnsTaken += 1;
  gainTurnEnergy(p);
  // 4. 自分のモンスターをアンタップ（召喚酔いも解除）
  for (const m of p.field) {
    m.tapped = false;
    m.summonedThisTurn = false;
  }
  // 5. モンスターカードを1枚ドロー（先攻の最初のターンは引かない）
  const isFirstPlayersFirstTurn = s.turn === 1;
  if (!isFirstPlayersFirstTurn) drawMonsterCard(s, p);
  // 6. 麻雀牌を1枚ドロー（両プレイヤーとも、最初のターンから引く）
  drawTile(s, p, addLog);

  if (p.hand.length > GAME_CONFIG.handLimit) s.phase = 'discard';
}

function drawMonsterCard(s: GameState, p: PlayerState): void {
  const card = p.deck.shift();
  if (!card) {
    // 【暫定】デッキ切れの扱いは仕様未確定。今は「引けないだけ」でペナルティなし
    addLog(s, `${p.name} のデッキが空なので、カードを引けませんでした`);
    return;
  }
  p.hand.push(card);
  addLog(s, `${p.name} はカードを1枚引きました`);
}

function damagePlayer(p: PlayerState, amount: number): void {
  p.hp = Math.max(0, p.hp - amount);
}

function checkMyMainPhase(s: GameState, player: PlayerId): string | undefined {
  if (s.currentPlayer !== player) return 'あなたのターンではありません';
  if (s.phase === 'discard') return '先に手札を上限まで捨ててください';
  if (s.phase !== 'main') return '今はその操作はできません';
  return undefined;
}

function finishGame(s: GameState, result: NonNullable<GameState['result']>): void {
  s.phase = 'gameOver';
  s.result = result;
  const reason = result.reason === 'hp' ? 'HPが0になりました' : `最大ターン数（${GAME_CONFIG.maxTurns}）に到達しました`;
  const who = result.winner === 'draw' ? '引き分け' : `${s.players[result.winner].name} の勝利`;
  addLog(s, `対戦終了：${reason}。${who}！`);
}

function addLog(s: GameState, text: string): void {
  s.log.push({ turn: s.turn, text });
}

function fail(error: string): ActionResult {
  return { ok: false, error };
}

/** その操作が今できるかどうか（画面でボタンを押せる・押せないを決めるのに使う）。
 *  ルール判定は applyAction と同じものを使うので、画面とルールが食い違わない */
export function canDo(state: GameState, action: GameAction): boolean {
  return applyAction(state, action).ok;
}
