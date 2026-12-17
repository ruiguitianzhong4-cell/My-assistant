// 画面側：指の位置（ピクセル）が正しくマスに変換され、コントローラーに届くか
import { describe, expect, it } from 'vitest';
import { BoardView } from '../src/ui/puzzle/boardView';
import { buildGameData } from '../src/data/registry';
import { makePuzzle } from './helpers/puzzle';

const LAYOUT = Array(7).fill('A A A B B C C');

function pe(type: string, x: number, y: number, pointerId = 1) {
  const e = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true }) as MouseEvent & { pointerId: number };
  Object.defineProperty(e, 'pointerId', { value: pointerId });
  return e;
}

describe('BoardView（入力）', () => {
  const setup = () => {
    const { board, ctl } = makePuzzle(LAYOUT);
    const view = new BoardView(ctl, buildGameData());
    view.resize(350); // 1マス 50px。jsdom では盤面の左上が (0,0)
    return { board, ctl, view, c: view.canvas };
  };

  it('ピクセル ⇔ マスの変換', () => {
    const { view } = setup();
    expect(view.toCell(25, 25)).toEqual({ x: 0, y: 0 });
    expect(view.toCell(175, 325)).toEqual({ x: 3, y: 6 });
    expect(view.toClient(2, 1)).toEqual({ x: 125, y: 75 });
  });

  it('なぞって離すと消える。盤面の外を通っても続く', () => {
    const { ctl, c } = setup();
    let cleared = 0;
    ctl.onClear(e => { cleared = e.count; });
    c.dispatchEvent(pe('pointerdown', 25, 25));
    c.dispatchEvent(pe('pointermove', 75, 25));
    c.dispatchEvent(pe('pointermove', 75, -200)); // 盤面の外
    c.dispatchEvent(pe('pointermove', 125, 25));
    expect(ctl.chainLength).toBe(3);
    c.dispatchEvent(pe('pointerup', 125, 25));
    expect(cleared).toBe(3);
  });

  it('2本目の指は無視し、中断（pointercancel）では消えない', () => {
    const { ctl, c } = setup();
    c.dispatchEvent(pe('pointerdown', 25, 25, 1));
    c.dispatchEvent(pe('pointermove', 75, 25, 1));
    c.dispatchEvent(pe('pointerdown', 325, 325, 2)); // 2本目
    c.dispatchEvent(pe('pointermove', 125, 25, 2));
    c.dispatchEvent(pe('pointerup', 125, 25, 2));
    expect(ctl.chainLength).toBe(2);
    c.dispatchEvent(pe('pointermove', 125, 25, 1));
    expect(ctl.chainLength).toBe(3);
    c.dispatchEvent(pe('pointercancel', 125, 25, 1));
    expect(ctl.chaining).toBe(false);
  });
});
