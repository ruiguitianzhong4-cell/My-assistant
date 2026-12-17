import { useEffect, useMemo, useState } from 'react';
import { expandDeck, TEST_DECK } from '../cards/decks';
import { expandTileDeck, TEST_TILE_DECK } from '../cards/tileDecks';
import { DoraInfo, River, TileHand } from '../components/TileViews';
import { WinPanel } from '../components/WinPanel';
import { riichiBlockReason } from '../game/mahjongActions';
import { mustDiscardTile } from '../game/tileOps';
import { tileName } from '../rules/mahjong/tiles';
import { getMonsterCard } from '../cards/monsters';
import { FieldCard, HandCard } from '../components/CardViews';
import { LogPanel } from '../components/LogPanel';
import { PlayerPanel } from '../components/PlayerPanel';
import { GAME_CONFIG } from '../game/config';
import { applyAction, canDo, createGame, opponentOf } from '../game/engine';
import type { GameAction, GameState, PlayerId } from '../game/types';

interface Props {
  onExit: () => void;
  onRematch: () => void;
}

// 対戦画面。ここではルール判定をせず、操作を applyAction / canDo に渡すだけ。
export function BattlePage({ onExit, onRematch }: Props) {
  const [state, setState] = useState<GameState>(() =>
    createGame({
      p1Deck: expandDeck(TEST_DECK),
      p2Deck: expandDeck(TEST_DECK),
      p1TileDeck: expandTileDeck(TEST_TILE_DECK),
      p2TileDeck: expandTileDeck(TEST_TILE_DECK),
    }),
  );
  const [error, setError] = useState<string | null>(null);
  /** 端末の受け渡し：いま画面を見てよいと確認されたプレイヤー */
  const [shownFor, setShownFor] = useState<PlayerId | null>(null);
  const [selectedHand, setSelectedHand] = useState<string | null>(null);
  const [selectedAttacker, setSelectedAttacker] = useState<string | null>(null);
  const [mulliganPick, setMulliganPick] = useState<string[]>([]);
  const [tilePick, setTilePick] = useState<string[]>([]);
  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  // 開発用（npm run dev のときだけ）：ブラウザのコンソールから状態を見たり差し替えたりできる。公開版には含まれない
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __game: unknown }).__game = { get: () => state, set: setState };
  }, [state]);

  const active: PlayerId = state.phase === 'mulligan' ? state.mulliganPlayer! : state.currentPlayer;
  const me = state.players[active];
  const foe = state.players[opponentOf(active)];

  const dispatch = (action: GameAction) => {
    const r = applyAction(state, action);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    setSelectedHand(null);
    setSelectedAttacker(null);
    setMulliganPick([]);
    setTilePick([]);
    setSelectedTile(null);
    setState(r.state);
  };

  // 攻撃対象として選べるもの（ルール判定は canDo に任せる）
  const targets = useMemo(() => {
    if (!selectedAttacker) return { player: false, monsters: new Set<string>() };
    const player = canDo(state, { type: 'attack', player: active, attackerId: selectedAttacker, target: { kind: 'player' } });
    const monsters = new Set(
      foe.field
        .filter((m) =>
          canDo(state, {
            type: 'attack',
            player: active,
            attackerId: selectedAttacker,
            target: { kind: 'monster', instanceId: m.instanceId },
          }),
        )
        .map((m) => m.instanceId),
    );
    return { player, monsters };
  }, [state, selectedAttacker, active, foe.field]);

  const canAttackWith = (id: string) =>
    state.phase === 'main' &&
    (canDo(state, { type: 'attack', player: active, attackerId: id, target: { kind: 'player' } }) ||
      foe.field.some((m) =>
        canDo(state, { type: 'attack', player: active, attackerId: id, target: { kind: 'monster', instanceId: m.instanceId } }),
      ));

  // ───── 端末の受け渡し画面（相手に手札を見られないように） ─────
  if (state.phase !== 'gameOver' && shownFor !== active) {
    return (
      <div className="handover">
        <p>{state.phase === 'mulligan' ? '手札の引き直し' : `ターン ${state.turn}`}</p>
        <h2>{me.name} の番です</h2>
        <p className="small">相手に画面が見えないようにして、端末を渡してください。</p>
        <button className="btn primary big" onClick={() => setShownFor(active)}>
          {me.name} の画面を表示する
        </button>
      </div>
    );
  }

  // ───── 初期手札の引き直し ─────
  if (state.phase === 'mulligan') {
    const toggle = (id: string) =>
      setMulliganPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    const toggleTile = (id: string) =>
      setTilePick((p) =>
        p.includes(id) ? p.filter((x) => x !== id) : p.length >= GAME_CONFIG.maxTileMulligan ? p : [...p, id],
      );
    const label =
      mulliganPick.length === 0 && tilePick.length === 0
        ? 'このままでOK'
        : `カード ${mulliganPick.length} 枚・牌 ${tilePick.length} 枚を引き直す`;
    return (
      <div className="mulligan">
        <h2>{me.name}：初期手札の引き直し</h2>
        <p className="small">
          戻したいものをタップして選んでください（1回だけ）。戻したものは山に混ぜてから同じ枚数を引き直します。
        </p>
        <h3>麻雀牌（最大 {GAME_CONFIG.maxTileMulligan} 枚・{tilePick.length} 枚選択中）</h3>
        <TileHand tiles={me.tileHand} drawnTileId={null} selectedIds={tilePick} onTileClick={toggleTile} />
        <DoraInfo indicators={me.doraIndicators} label="自分のドラ表示牌" />
        <h3>モンスターカード（何枚でも）</h3>
        <div className="hand">
          {me.hand.map((c) => (
            <HandCard
              key={c.instanceId}
              cardId={c.cardId}
              playable
              selected={mulliganPick.includes(c.instanceId)}
              onClick={() => toggle(c.instanceId)}
            />
          ))}
        </div>
        <button
          className="btn primary"
          onClick={() => dispatch({ type: 'mulligan', player: active, returnInstanceIds: mulliganPick, returnTileIds: tilePick })}
        >
          {label}
        </button>
      </div>
    );
  }

  const selectedHandCard = me.hand.find((c) => c.instanceId === selectedHand);
  const isDiscard = state.phase === 'discard';
  const needTileDiscard = state.phase === 'main' && mustDiscardTile(me);

  // 牌：1回タップで選択、同じ牌をもう1回タップで捨てる
  const onTileClick = (id: string) => {
    if (!needTileDiscard) {
      setError('今は牌を捨てる必要がありません（1ターンに1枚引いて1枚捨てます）');
      return;
    }
    setSelectedHand(null);
    setSelectedAttacker(null);
    if (selectedTile === id) dispatch({ type: 'discardTile', player: active, tileId: id });
    else setSelectedTile(id);
  };
  const selectedTileObj = me.tileHand.find((t) => t.id === selectedTile);
  const canTsumo = canDo(state, { type: 'tsumo', player: active });
  const riichiReason = selectedTileObj && !me.riichi ? riichiBlockReason(state, me, selectedTileObj.id) : undefined;
  const turnsLeftNote = `ターン ${state.turn} / ${GAME_CONFIG.maxTurns}`;

  const onHandClick = (id: string) => {
    if (isDiscard) {
      dispatch({ type: 'discard', player: active, handInstanceId: id });
      return;
    }
    setSelectedAttacker(null);
    setSelectedHand((cur) => (cur === id ? null : id));
  };

  const onMyMonsterClick = (id: string) => {
    setSelectedHand(null);
    setSelectedAttacker((cur) => (cur === id ? null : id));
  };

  return (
    <div className="battle">
      <header className="battle-header">
        <span>{turnsLeftNote}</span>
        <span className="phase-label">
          {isDiscard ? '手札を捨てる' : state.phase === 'winDiscard' ? '和了後の処理' : 'メインフェイズ'}
        </span>
        <span className="row">
          <button className="btn small" onClick={() => setShowLog((v) => !v)}>
            {showLog ? 'ログを閉じる' : 'ログ'}
          </button>
          <button className="btn small" onClick={() => setConfirmExit(true)}>
            やめる
          </button>
        </span>
      </header>

      <section className="side foe">
        <PlayerPanel
          player={foe}
          isDealer={state.dealer === foe.id}
          isTurn={false}
          isOpponent
          targetable={targets.player}
          onClick={targets.player && selectedAttacker ? () => dispatch({ type: 'attack', player: active, attackerId: selectedAttacker, target: { kind: 'player' } }) : undefined}
        />
        <div className="mahjong-strip">
          <DoraInfo indicators={foe.doraIndicators} label="相手のドラ表示" />
          <River tiles={foe.river} label="相手の捨て牌" riichiTileId={foe.riichiTileId} />
        </div>
        <div className="field">
          {foe.field.length === 0 && <div className="empty">モンスターなし</div>}
          {foe.field.map((m) => (
            <FieldCard
              key={m.instanceId}
              monster={m}
              targetable={targets.monsters.has(m.instanceId)}
              onClick={
                targets.monsters.has(m.instanceId) && selectedAttacker
                  ? () =>
                      dispatch({
                        type: 'attack',
                        player: active,
                        attackerId: selectedAttacker,
                        target: { kind: 'monster', instanceId: m.instanceId },
                      })
                  : undefined
              }
            />
          ))}
        </div>
      </section>

      <div className="guide">
        {error ? (
          <span className="error">⚠ {error}</span>
        ) : isDiscard ? (
          <span>手札が {GAME_CONFIG.handLimit} 枚を超えています。捨てるカードをタップしてください。</span>
        ) : needTileDiscard && selectedTileObj ? (
          <span>もう一度「{tileName(selectedTileObj.kind, selectedTileObj.red)}」をタップすると捨てます</span>
        ) : needTileDiscard ? (
          <span>麻雀牌を1枚捨ててください（牌をタップ→もう一度タップで捨てる）。召喚・攻撃は先にしても後にしてもOK</span>
        ) : selectedAttacker ? (
          <span>攻撃する相手を選んでください（光っているものが選べます）</span>
        ) : (
          <span>手札をタップ→召喚／自分のモンスターをタップ→攻撃</span>
        )}
      </div>

      <section className="side me">
        <div className="field">
          {me.field.length === 0 && <div className="empty">モンスターなし</div>}
          {me.field.map((m) => {
            const can = canAttackWith(m.instanceId);
            return (
              <FieldCard
                key={m.instanceId}
                monster={m}
                canAttack={can}
                selected={selectedAttacker === m.instanceId}
                onClick={can ? () => onMyMonsterClick(m.instanceId) : undefined}
              />
            );
          })}
        </div>
        <div className="mahjong-strip">
          <DoraInfo indicators={me.doraIndicators} label="自分のドラ表示" />
          <River tiles={me.river} label="自分の捨て牌" riichiTileId={me.riichiTileId} />
        </div>
        <PlayerPanel player={me} isDealer={state.dealer === me.id} isTurn isOpponent={false} />
      </section>

      <section className="tile-area">
        <TileHand tiles={me.tileHand} drawnTileId={me.drawnTileId} selectedIds={selectedTile ? [selectedTile] : []} onTileClick={onTileClick} />
        <div className="mahjong-actions">
          {canTsumo && (
            <button className="btn tsumo" onClick={() => dispatch({ type: 'tsumo', player: active })}>
              ツモ和了
            </button>
          )}
          {selectedTileObj && needTileDiscard && (
            <button className="btn" onClick={() => dispatch({ type: 'discardTile', player: active, tileId: selectedTileObj.id })}>
              {tileName(selectedTileObj.kind, selectedTileObj.red)} を捨てる
            </button>
          )}
          {selectedTileObj && needTileDiscard && !me.riichi && (
            <button
              className="btn riichi"
              disabled={!!riichiReason}
              title={riichiReason}
              onClick={() => dispatch({ type: 'riichi', player: active, tileId: selectedTileObj.id })}
            >
              捨てて立直（HP −{GAME_CONFIG.riichiHpCost}）
            </button>
          )}
          {selectedTileObj && needTileDiscard && !me.riichi && riichiReason && <span className="small">立直不可：{riichiReason}</span>}
        </div>
      </section>

      <section className="hand-area">
        <div className="hand">
          {me.hand.map((c) => (
            <HandCard
              key={c.instanceId}
              cardId={c.cardId}
              playable={isDiscard || canDo(state, { type: 'summon', player: active, handInstanceId: c.instanceId })}
              selected={selectedHand === c.instanceId}
              onClick={() => onHandClick(c.instanceId)}
            />
          ))}
        </div>
        <div className="action-bar">
          {selectedHandCard && (
            <button
              className="btn primary"
              disabled={!canDo(state, { type: 'summon', player: active, handInstanceId: selectedHandCard.instanceId })}
              onClick={() => dispatch({ type: 'summon', player: active, handInstanceId: selectedHandCard.instanceId })}
            >
              「{getMonsterCard(selectedHandCard.cardId).name}」を召喚（⚡{getMonsterCard(selectedHandCard.cardId).cost}）
            </button>
          )}
          {selectedHandCard && !canDo(state, { type: 'summon', player: active, handInstanceId: selectedHandCard.instanceId }) && (
            <span className="small why">{summonBlockReason(state, active, selectedHandCard.instanceId)}</span>
          )}
          {needTileDiscard && <span className="small why">牌を1枚捨てるとターン終了できます</span>}
          <button
            className="btn end-turn"
            disabled={!canDo(state, { type: 'endTurn', player: active })}
            onClick={() => dispatch({ type: 'endTurn', player: active })}
          >
            ターン終了
          </button>
        </div>
      </section>

      {showLog && (
        <aside className="log-panel">
          <LogPanel log={state.log} />
        </aside>
      )}

      {confirmExit && (
        <div className="overlay">
          <div className="result">
            <h2>対戦をやめますか？</h2>
            <p className="small">この対戦の内容は保存されません。</p>
            <div className="row">
              <button className="btn primary" onClick={onExit}>
                やめてタイトルへ
              </button>
              <button className="btn" onClick={() => setConfirmExit(false)}>
                続ける
              </button>
            </div>
          </div>
        </div>
      )}

      {state.phase === 'winDiscard' && state.lastWin && (
        <WinPanel
          win={state.lastWin}
          playerName={me.name}
          hand={me.tileHand}
          doraIndicators={me.doraIndicators}
          error={error}
          onConfirm={(ids) => dispatch({ type: 'winDiscard', player: active, tileIds: ids })}
        />
      )}

      {state.phase === 'gameOver' && state.result && (
        <div className="overlay">
          <div className="result">
            <h2>{state.result.winner === 'draw' ? '引き分け' : `${state.players[state.result.winner].name} の勝利！`}</h2>
            <p>
              {state.result.reason === 'hp' ? 'HPが0になりました' : `最大ターン数（${GAME_CONFIG.maxTurns}）に到達しました`}
            </p>
            <p className="small">
              {state.players.p1.name}：HP {state.players.p1.hp.toLocaleString()} ／ {state.players.p2.name}：HP{' '}
              {state.players.p2.hp.toLocaleString()}
            </p>
            <div className="row">
              <button className="btn primary" onClick={onRematch}>
                もう一度
              </button>
              <button className="btn" onClick={onExit}>
                タイトルへ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** 召喚できない理由（エンジンのエラーメッセージをそのまま見せる） */
function summonBlockReason(state: GameState, player: PlayerId, id: string): string {
  const r = applyAction(state, { type: 'summon', player, handInstanceId: id });
  return r.ok ? '' : r.error;
}
