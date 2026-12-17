import { useState } from 'react';
import { GAME_CONFIG } from '../game/config';
import type { WinRecord } from '../game/types';
import { sortTiles, type Tile } from '../rules/mahjong/tiles';
import { TileView } from './TileViews';

interface Props {
  win: WinRecord;
  playerName: string;
  hand: Tile[];
  doraIndicators: Tile[];
  error: string | null;
  onConfirm: (tileIds: string[]) => void;
}

/** 和了の結果表示と、和了後に5枚捨てる選択 */
export function WinPanel({ win, playerName, hand, doraIndicators, error, onConfirm }: Props) {
  const [pick, setPick] = useState<string[]>([]);
  const need = GAME_CONFIG.winDiscardCount;
  const r = win.result;
  const toggle = (id: string) =>
    setPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= need ? p : [...p, id]));

  return (
    <div className="overlay">
      <div className="result win-panel">
        <h2>{playerName} のツモ和了！</h2>
        <div className="win-yaku">
          {r.yakuman.length > 0 ? (
            r.yakuman.map((y) => (
              <div key={y.id} className="yaku-row yakuman">
                <span>{y.name}</span>
                <span>{y.mult > 1 ? 'ダブル役満' : '役満'}</span>
              </div>
            ))
          ) : (
            <>
              {r.yaku.map((y) => (
                <div key={y.id} className="yaku-row">
                  <span>{y.name}</span>
                  <span>{y.han}翻</span>
                </div>
              ))}
              {r.dora > 0 && <div className="yaku-row"><span>ドラ</span><span>{r.dora}翻</span></div>}
              {r.aka > 0 && <div className="yaku-row"><span>赤ドラ</span><span>{r.aka}翻</span></div>}
              {r.ura > 0 && <div className="yaku-row"><span>裏ドラ</span><span>{r.ura}翻</span></div>}
              <div className="yaku-row total">
                <span>合計</span>
                <span>
                  {r.han}翻{r.isKazoeYakuman ? '（数え役満）' : ''}
                </span>
              </div>
            </>
          )}
        </div>
        <div className="win-indicators">
          <span className="small">ドラ表示</span>
          {doraIndicators.map((t) => (
            <TileView key={t.id} tile={t} size="small" />
          ))}
          {win.uraIndicators.length > 0 && (
            <>
              <span className="small">裏ドラ表示</span>
              {win.uraIndicators.map((t) => (
                <TileView key={t.id} tile={t} size="small" />
              ))}
            </>
          )}
        </div>
        <p className="small not-yet">役ダメージはまだありません（Phase 2d で実装予定）。</p>

        <h3>
          手牌から {need} 枚捨ててください（{pick.length} / {need}）
        </h3>
        <p className="small">捨てた牌は牌墓地へ行き、そのあと牌山から {GAME_CONFIG.winRefillCount} 枚補充します。</p>
        <div className="tile-hand">
          {sortTiles(hand).map((t) => (
            <TileView key={t.id} tile={t} selected={pick.includes(t.id)} onClick={() => toggle(t.id)} />
          ))}
        </div>
        {error && <p className="error">⚠ {error}</p>}
        <button className="btn primary" disabled={pick.length !== need} onClick={() => onConfirm(pick)}>
          この {need} 枚を捨てる
        </button>
      </div>
    </div>
  );
}
