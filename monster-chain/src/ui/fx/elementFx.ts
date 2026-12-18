// 属性ごとの消去エフェクト（盤面）。見た目だけで、ゲームの計算には関係しない。
// 火＝はじける火の粉、水＝しぶき、木＝舞う葉、光＝金色の光、闇＝紫黒の煙。
// 数値（粒の数・速さ・寿命）はマスの大きさに対する割合。チェーンが長いほど粒が増える。

import type { ElementId } from '../../data/types';
import type { CommonPieceType } from '../../systems/puzzle/types';
import { ELEMENT_FX, COMMON_FX } from '../art/palette';
import type { Particles } from './particles';

/** 1個ぶんのエフェクト。scale はチェーンの長さによる強さ（1〜） */
export function elementBurst(p: Particles, element: ElementId, x: number, y: number, cell: number, scale = 1): void {
  const c = ELEMENT_FX[element];
  const n = (k: number) => Math.round(k * Math.min(2, scale));
  // どの属性も、まず光の輪と白い芯（気持ちよく「はじける」手ごたえ）
  p.ring(x, y, cell * 0.75, c.glow, 260, 3);
  p.burst(x, y, { count: 1, color: '#ffffff', shape: 'ember', speed: 1, size: cell * 0.32, life: 160 });
  switch (element) {
    case 'fire':
      p.burst(x, y, { count: n(9), colors: [c.glow, c.base, '#fff1c4'], shape: 'ember', speed: cell * 4.2, size: cell * 0.09, life: 420, gravity: -cell * 3 });
      p.burst(x, y, { count: n(4), colors: [c.base, c.glow], shape: 'spark', speed: cell * 6, size: cell * 0.12, life: 260 });
      break;
    case 'water':
      p.burst(x, y, { count: n(8), colors: [c.glow, c.base, '#ffffff'], shape: 'drop', speed: cell * 4, size: cell * 0.075, life: 460, gravity: cell * 14 });
      p.ring(x, y, cell * 0.55, '#ffffff', 340, 2);
      break;
    case 'wood':
      p.burst(x, y, { count: n(6), colors: [c.base, c.glow, '#7fe06a'], shape: 'leaf', speed: cell * 2.6, size: cell * 0.13, life: 620, gravity: cell * 2 });
      p.burst(x, y, { count: n(4), color: c.glow, shape: 'ember', speed: cell * 2, size: cell * 0.06, life: 420 });
      break;
    case 'light':
      p.burst(x, y, { count: n(5), colors: [c.glow, '#ffffff'], shape: 'star', speed: cell * 3, size: cell * 0.13, life: 480 });
      p.burst(x, y, { count: n(8), colors: [c.base, c.glow], shape: 'spark', speed: cell * 6.5, size: cell * 0.09, life: 300 });
      break;
    case 'dark':
      p.burst(x, y, { count: n(4), colors: ['#3a0f63', c.deep, '#5b1d9a'], shape: 'smoke', speed: cell * 1.2, size: cell * 0.32, life: 620, gravity: -cell * 1.5 });
      p.burst(x, y, { count: n(7), colors: [c.glow, c.base], shape: 'ember', speed: cell * 3.4, size: cell * 0.07, life: 420 });
      break;
  }
}

/** 共通ピースのエフェクト */
export function commonBurst(p: Particles, common: CommonPieceType, x: number, y: number, cell: number): void {
  const c = COMMON_FX[common];
  p.ring(x, y, cell * 0.9, c.glow, 320, 4);
  p.burst(x, y, { count: 10, colors: [c.glow, c.base, '#fff'], shape: common === 'evolve' ? 'star' : 'ember', speed: cell * 3.6, size: cell * 0.1, life: 480, gravity: -cell * 2 });
}
