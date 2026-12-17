import { GAME_CONFIG } from '../game/config';
import type { PlayerState } from '../game/types';

interface Props {
  player: PlayerState;
  isDealer: boolean;
  isTurn: boolean;
  /** 相手側の表示か（相手の手札は枚数だけ見せる） */
  isOpponent: boolean;
  targetable?: boolean;
  onClick?: () => void;
}

export function PlayerPanel({ player, isDealer, isTurn, isOpponent, targetable, onClick }: Props) {
  const hpRate = player.hp / GAME_CONFIG.startingPlayerHp;
  return (
    <button
      className={`player-panel ${isTurn ? 'turn' : ''} ${targetable ? 'targetable' : ''}`}
      onClick={onClick}
      disabled={!onClick}
    >
      <div className="pp-name">
        {player.name}
        <span className={`badge ${isDealer ? 'dealer' : 'child'}`}>{isDealer ? '親・東' : '子・西'}</span>
        {isTurn && <span className="badge turn-badge">手番</span>}
        {player.riichi && <span className="badge riichi-badge">{player.doubleRiichi ? 'ダブル立直' : '立直'}</span>}
      </div>
      <div className="pp-hp">
        <span className="label">HP</span>
        <span className="value">{player.hp.toLocaleString()}</span>
        <span className="hpbar">
          <span style={{ width: `${Math.max(0, Math.min(1, hpRate)) * 100}%` }} />
        </span>
      </div>
      <div className="pp-row">
        <span title="保有エネルギー（次の自分のターンに回復する量）">
          ⚡ {player.energy}
          <small> （次 +{player.turnsTaken === 0 ? 0 : Math.min(player.energyPerTurn + 1, GAME_CONFIG.energyPerTurnCap)}）</small>
        </span>
        {isOpponent && <span>手札 {player.hand.length}</span>}
        <span>山札 {player.deck.length}</span>
        <span>墓地 {player.graveyard.length}</span>
        {isOpponent && <span>手牌 {player.tileHand.length}</span>}
        <span>牌山 {player.tileWall.length}</span>
        <span>牌墓地 {player.tileGraveyard.length}</span>
      </div>
      {targetable && <div className="target-hint">ここをタップして直接攻撃</div>}
    </button>
  );
}
