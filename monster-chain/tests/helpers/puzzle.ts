import { Board } from '../../src/systems/puzzle/board';
import { PuzzleController } from '../../src/systems/puzzle/controller';
import type { PieceKind } from '../../src/systems/puzzle/types';

/** 1文字 → ピースの種類。大文字＝モンスター、e/h/v＝共通ピース */
export function kindOf(ch: string): PieceKind {
  if (ch === 'e') return { type: 'common', common: 'energy' };
  if (ch === 'h') return { type: 'common', common: 'heal' };
  if (ch === 'v') return { type: 'common', common: 'evolve' };
  return { type: 'monster', monsterId: ch };
}

/** 盤面の文字列（上の行から、空白区切り）どおりに並べ、補充は fill の文字をくり返す */
export function makePuzzle(layout: string[], fill = 'Z') {
  const seq = layout.flatMap(row => row.trim().split(/\s+/));
  let i = 0;
  const board = new Board(() => kindOf(i < seq.length ? seq[i++] : fill));
  const ctl = new PuzzleController(board);
  return { board, ctl };
}

/** マスの中心を順になぞる（間は細かく補間される） */
export function drag(ctl: PuzzleController, path: [number, number][]) {
  ctl.pointerDown(path[0][0], path[0][1]);
  for (const [x, y] of path.slice(1)) ctl.pointerMove(x, y);
}

export const cellKeys = (ctl: PuzzleController) => ctl.chain.map(p => `${p.col},${p.row}`);
