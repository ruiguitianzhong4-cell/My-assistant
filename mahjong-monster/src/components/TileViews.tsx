import { doraFromIndicator, sortTiles, suitOf, tileFace, tileName, type Tile } from '../rules/mahjong/tiles';

interface TileProps {
  tile: Tile;
  size?: 'normal' | 'small';
  selected?: boolean;
  onClick?: () => void;
}

/** 麻雀牌1枚 */
export function TileView({ tile, size = 'normal', selected, onClick }: TileProps) {
  const face = tileFace(tile.kind);
  const cls = ['tile', `tile-${size}`, `suit-${suitOf(tile.kind)}`, `kind-${tile.kind}`, tile.red ? 'red' : '', selected ? 'selected' : '']
    .filter(Boolean)
    .join(' ');
  const name = tileName(tile.kind, tile.red);
  const content = (
    <>
      <span className="t-top">{face.top}</span>
      {face.bottom && <span className="t-bottom">{face.bottom}</span>}
    </>
  );
  return onClick ? (
    <button className={cls} onClick={onClick} title={name} aria-label={name}>
      {content}
    </button>
  ) : (
    <span className={cls} title={name} aria-label={name}>
      {content}
    </span>
  );
}

interface TileHandProps {
  tiles: Tile[];
  drawnTileId: string | null;
  selectedIds?: string[];
  onTileClick?: (id: string) => void;
}

/** 手牌。並べ替えて表示し、このターンに引いた牌は右端に少し離して置く */
export function TileHand({ tiles, drawnTileId, selectedIds = [], onTileClick }: TileHandProps) {
  const drawn = tiles.find((t) => t.id === drawnTileId);
  const rest = sortTiles(tiles.filter((t) => t.id !== drawnTileId));
  const render = (t: Tile) => (
    <TileView
      key={t.id}
      tile={t}
      selected={selectedIds.includes(t.id)}
      onClick={onTileClick ? () => onTileClick(t.id) : undefined}
    />
  );
  return (
    <div className="tile-hand">
      {rest.map(render)}
      {drawn && <span className="drawn-gap">{render(drawn)}</span>}
    </div>
  );
}

/** 捨て牌（河） */
export function River({ tiles, label, riichiTileId }: { tiles: Tile[]; label: string; riichiTileId?: string | null }) {
  return (
    <div className="river">
      <span className="river-label">{label}</span>
      {tiles.length === 0 ? (
        <span className="river-empty">なし</span>
      ) : (
        tiles.map((t) => (
          <span key={t.id} className={t.id === riichiTileId ? 'riichi-tile' : undefined} title={t.id === riichiTileId ? '立直宣言牌' : undefined}>
            <TileView tile={t} size="small" />
          </span>
        ))
      )}
    </div>
  );
}

/** ドラ表示牌と、そこから決まるドラ */
export function DoraInfo({ indicators, label }: { indicators: Tile[]; label: string }) {
  return (
    <div className="dora-info">
      <span className="river-label">{label}</span>
      {indicators.map((t) => (
        <span key={t.id} className="dora-pair">
          <TileView tile={t} size="small" />
          <span className="arrow">→ ドラ {tileName(doraFromIndicator(t.kind))}</span>
        </span>
      ))}
    </div>
  );
}
