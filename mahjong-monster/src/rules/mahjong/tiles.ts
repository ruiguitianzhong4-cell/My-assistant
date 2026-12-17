// 麻雀牌の基本（種類・表示名・並び順・ドラ）。
// 画面からは独立している。

export type Suit = 'm' | 'p' | 's' | 'z'; // 萬子・筒子・索子・字牌

/** 牌の種類。m1〜m9, p1〜p9, s1〜s9, z1〜z7（z1東 z2南 z3西 z4北 z5白 z6發 z7中） */
export type TileKind = `${'m' | 'p' | 's'}${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}` | `z${1 | 2 | 3 | 4 | 5 | 6 | 7}`;

/** 対戦中の牌1枚 */
export interface Tile {
  id: string;
  kind: TileKind;
  /** 赤ドラ（赤五萬・赤五筒・赤五索） */
  red: boolean;
}

export const ALL_TILE_KINDS: TileKind[] = [
  ...(['m', 'p', 's'] as const).flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${s}${n}` as TileKind)),
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => `z${n}` as TileKind),
];

/** 赤ドラにできる牌 */
export const RED_FIVE_KINDS: TileKind[] = ['m5', 'p5', 's5'];

export function suitOf(kind: TileKind): Suit {
  return kind[0] as Suit;
}
export function numberOf(kind: TileKind): number {
  return Number(kind.slice(1));
}

const NUM_KANJI = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const SUIT_KANJI: Record<Suit, string> = { m: '萬', p: '筒', s: '索', z: '' };
const HONOR_NAME = ['', '東', '南', '西', '北', '白', '發', '中'];

/** 表示用の名前（例：五萬、東）。赤ドラは「赤」をつける */
export function tileName(kind: TileKind, red = false): string {
  const suit = suitOf(kind);
  const n = numberOf(kind);
  const base = suit === 'z' ? HONOR_NAME[n] : `${NUM_KANJI[n]}${SUIT_KANJI[suit]}`;
  return red ? `赤${base}` : base;
}

/** 表示用：上段（数字 or 字）と下段（萬・筒・索） */
export function tileFace(kind: TileKind): { top: string; bottom: string } {
  const suit = suitOf(kind);
  const n = numberOf(kind);
  if (suit === 'z') return { top: HONOR_NAME[n], bottom: '' };
  return { top: NUM_KANJI[n], bottom: SUIT_KANJI[suit] };
}

const SUIT_ORDER: Record<Suit, number> = { m: 0, p: 1, s: 2, z: 3 };

/** 理牌（並べ替え）用の比較 */
export function compareTiles(a: Tile, b: Tile): number {
  const sa = SUIT_ORDER[suitOf(a.kind)] - SUIT_ORDER[suitOf(b.kind)];
  if (sa !== 0) return sa;
  const na = numberOf(a.kind) - numberOf(b.kind);
  if (na !== 0) return na;
  return Number(a.red) - Number(b.red);
}

export function sortTiles(tiles: readonly Tile[]): Tile[] {
  return [...tiles].sort(compareTiles);
}

/**
 * ドラ表示牌からドラを求める（通常の麻雀と同じ）。
 * 数牌：次の数字（9の次は1）／風牌：東→南→西→北→東／三元牌：白→發→中→白
 */
export function doraFromIndicator(indicator: TileKind): TileKind {
  const suit = suitOf(indicator);
  const n = numberOf(indicator);
  if (suit !== 'z') return `${suit}${n === 9 ? 1 : n + 1}` as TileKind;
  if (n <= 4) return `z${n === 4 ? 1 : n + 1}` as TileKind;
  return `z${n === 7 ? 5 : n + 1}` as TileKind;
}
