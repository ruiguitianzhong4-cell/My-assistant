// 画面全体で使う色の決まり（ダークファンタジー寄り）。属性ごとに 基本色・暗い色・光の色 を持つ。
// 玉・エフェクト・アイコン・ゲージで同じ色を使い、画面に統一感を出す。

import type { ElementId } from '../../data/types';
import type { CommonPieceType } from '../../systems/puzzle/types';

export interface FxColors {
  /** 基本の色 */
  base: string;
  /** 影・ふちの暗い色 */
  deep: string;
  /** 発光・粒子の明るい色 */
  glow: string;
}

export const ELEMENT_FX: Record<ElementId, FxColors> = {
  fire: { base: '#ff5a24', deep: '#7c1206', glow: '#ffc04a' },
  water: { base: '#2b8bff', deep: '#08245e', glow: '#8fe6ff' },
  wood: { base: '#35c05a', deep: '#0b4a1d', glow: '#c2ff7a' },
  light: { base: '#ffcc2e', deep: '#7d4a00', glow: '#fff4b0' },
  dark: { base: '#9a4dff', deep: '#22053f', glow: '#e7b0ff' },
};

export const COMMON_FX: Record<CommonPieceType, FxColors> = {
  heal: { base: '#ff4f93', deep: '#6e0c39', glow: '#ffc2dc' },
  energy: { base: '#18c0dc', deep: '#04404e', glow: '#b4f6ff' },
  evolve: { base: '#a46bff', deep: '#311066', glow: '#ffe28a' },
};

/** UI の共通色 */
export const UI = {
  bg: '#0c0a18',
  panel: '#1a1530',
  gold: '#ffcf5a',
  goldDeep: '#a8701a',
  ink: '#f4efff',
};
