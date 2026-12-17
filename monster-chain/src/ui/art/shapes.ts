// 仮の絵の形（100×100 の座標）。SVG のアイコンと Canvas の盤面ピースで同じ形を使う。
import type { ElementId } from '../../data/types';

/** 属性ごとの形（色が見分けにくい人のため、色だけに頼らない） */
export const ELEMENT_SHAPES: Record<ElementId, string> = {
  fire: 'M50 3 C66 22 93 38 93 63 A43 35 0 0 1 7 63 C7 38 34 22 50 3Z',
  water: 'M50 5 A45 45 0 1 1 49.9 5Z',
  wood: 'M22 6 H78 A16 16 0 0 1 94 22 V78 A16 16 0 0 1 78 94 H22 A16 16 0 0 1 6 78 V22 A16 16 0 0 1 22 6Z',
  light: 'M50 3 L91 26.5 L91 73.5 L50 97 L9 73.5 L9 26.5Z',
  dark: 'M50 3 L97 50 L50 97 L3 50Z',
};

/** 文字の縦位置と大きさ（形に収まるように） */
export const GLYPH_LAYOUT: Record<ElementId, { y: number; size: number }> = {
  fire: { y: 66, size: 30 }, water: { y: 60, size: 30 }, wood: { y: 60, size: 30 },
  light: { y: 60, size: 30 }, dark: { y: 60, size: 26 },
};

/** 共通ピース：丸い台座＋記号 */
export const COMMON_ART = {
  energy: { color: '#20b8d0', symbol: 'M56 8 L22 56 H46 L40 92 L78 40 H54 Z' }, // いなずま
  heal: { color: '#ff5f9e', symbol: 'M40 18 H60 V40 H82 V60 H60 V82 H40 V60 H18 V40 H40 Z' }, // 十字
  evolve: { color: '#9b6bff', symbol: 'M50 10 L61 38 L91 40 L68 59 L76 89 L50 72 L24 89 L32 59 L9 40 L39 38 Z' }, // 星
} as const;
