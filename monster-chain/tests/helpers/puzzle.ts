import { Board } from '../../src/systems/puzzle/board';
import { PuzzleController } from '../../src/systems/puzzle/controller';
import type { PieceKind } from '../../src/systems/puzzle/types';
import type { ElementId } from '../../src/data/types';
import { MONSTER_PROFILES } from '../../src/data/master/monsters';
import { DEFAULT_BOARD_CONFIG } from '../../src/systems/puzzle/board';

/** 1文字の記号 → 属性 */
const LETTER: Record<string, ElementId> = { A: 'fire', B: 'water', C: 'wood', X: 'light', Y: 'dark', Z: 'dark', Q: 'light' };

/** 記号 → ピースの種類。A/B/C/X/Y/Z/Q＝属性玉、モンスターのID＝その属性の玉、e/h/v＝共通ピース */
export function kindOf(ch: string): PieceKind {
  if (ch === 'e') return { type: 'common', common: 'energy' };
  if (ch === 'h') return { type: 'common', common: 'heal' };
  if (ch === 'v') return { type: 'common', common: 'evolve' };
  const el = LETTER[ch] ?? MONSTER_PROFILES.find(m => m.id === ch)?.element;
  if (!el) throw new Error(`記号 ${ch} の属性が決まっていません`);
  return { type: 'element', element: el };
}

/** 盤面の文字列（上の行から、空白区切り）どおりに並べ、補充は fill の文字をくり返す。盤面の大きさは layout に合わせる */
export function makePuzzle(layout: string[], fill = 'Z') {
  const rowsArr = layout.map(row => row.trim().split(/\s+/));
  const seq = rowsArr.flat();
  let i = 0;
  const board = new Board(() => kindOf(i < seq.length ? seq[i++] : fill), { ...DEFAULT_BOARD_CONFIG, cols: rowsArr[0].length, rows: rowsArr.length });
  const ctl = new PuzzleController(board);
  return { board, ctl };
}

/** マスの中心を順になぞる（間は細かく補間される） */
export function drag(ctl: PuzzleController, path: [number, number][]) {
  ctl.pointerDown(path[0][0], path[0][1]);
  for (const [x, y] of path.slice(1)) ctl.pointerMove(x, y);
}

export const cellKeys = (ctl: PuzzleController) => ctl.chain.map(p => `${p.col},${p.row}`);
