// パズル変更仕様書（9×9・属性玉）の確認テスト
import { describe, expect, it } from 'vitest';
import { buildGameData } from '../src/data/registry';
import { Battle, sameElementRatio } from '../src/systems/battle/battle';
import { evolutionForStage, membersFromParty } from '../src/systems/battle/session';
import type { BattleEvent } from '../src/systems/battle/types';
import type { EnemyDef } from '../src/data/types';
import type { ClearEvent, PieceKind } from '../src/systems/puzzle/types';
import { Board } from '../src/systems/puzzle/board';
import { PuzzleController } from '../src/systems/puzzle/controller';
import { createSpawner, spawnTable } from '../src/systems/puzzle/spawner';
import { mulberry32 } from '../src/systems/puzzle/rng';
import { BALANCE } from '../src/data/balance';
import { drag, makePuzzle } from './helpers/puzzle';

const d = buildGameData();

describe('盤面 9×9', () => {
  it('バトル開始時から81マスが埋まり、消して補充しても81マスのまま', () => {
    const board = new Board(createSpawner(spawnTable(d.stages.get('a1_s1')!), mulberry32(3)));
    expect(board.cols).toBe(9);
    expect(board.rows).toBe(9);
    expect(board.all()).toHaveLength(81);
    expect(board.checkInvariants()).toEqual([]);
    board.remove([board.at(0, 8)!.id, board.at(1, 8)!.id, board.at(4, 4)!.id]);
    expect(board.all()).toHaveLength(81);
    for (let i = 0; i < 120; i++) board.update(1 / 60);
    expect(board.checkInvariants()).toEqual([]);
  });

  it('盤面の玉は属性玉と共通ピースだけ（モンスターの玉はない）', () => {
    const board = new Board(createSpawner(spawnTable(d.stages.get('a1_s1')!), mulberry32(9)));
    expect(board.all().every(p => p.kind.type === 'element' || p.kind.type === 'common')).toBe(true);
    const els = new Set(board.all().flatMap(p => (p.kind.type === 'element' ? [p.kind.element] : [])));
    for (const el of els) expect(d.stages.get('a1_s1')!.elements).toContain(el);
  });
});

describe('なぞり（属性玉）', () => {
  const nine = [
    'A B A B A B A B A',
    'B A B A B A B A B',
    'A B A B A B A B A',
    'C C C C C C C C C',
    'X X X X X X X X X',
    'Y Y Y Y Y Y Y Y Y',
    'X Y X Y X Y X Y X',
    'C X C X C X C X C',
    'A A B B C C X X Y',
  ];

  it('8方向（斜めを含む）につながる', () => {
    const { ctl } = makePuzzle(nine, 'Z');
    drag(ctl, [[0, 0], [1, 1], [2, 2], [3, 1], [4, 0]]); // A の斜めジグザグ
    expect(ctl.chainLength).toBe(5);
    const ev = ctl.pointerUp();
    expect(ev?.kind).toEqual({ type: 'element', element: 'fire' });
    expect(ev?.count).toBe(5);
  });

  it('違う属性の玉にはつながらない', () => {
    const { ctl } = makePuzzle(nine, 'Z');
    drag(ctl, [[0, 0], [1, 0], [2, 0]]); // A→B→A（B は無視、A は隣ではない）
    expect(ctl.chainLength).toBe(1);
  });

  it('2個では消えず、3個以上で消える。上限なし', () => {
    const { ctl } = makePuzzle(nine, 'Z');
    drag(ctl, [[0, 3], [1, 3]]);
    expect(ctl.pointerUp()).toBeNull();
    drag(ctl, [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3]]);
    expect(ctl.pointerUp()?.count).toBe(9);
  });

  it('一度つないだ玉を通り直しても重複して数えない', () => {
    const { ctl } = makePuzzle(nine, 'Z');
    drag(ctl, [[0, 4], [1, 4], [2, 4], [1, 4], [2, 4], [3, 4]]);
    const ev = ctl.pointerUp()!;
    expect(new Set(ev.pieces.map(p => p.id)).size).toBe(ev.count);
  });

  it('消すと上の玉が落ちて、空いたマスに補充される。そろっても勝手に消えない', () => {
    // 落ちてきたあと同じ属性が3つ以上並ぶ盤面でも、自動では消えない
    const { board, ctl } = makePuzzle(nine, 'C');
    let clears = 0;
    ctl.onClear(() => clears++);
    drag(ctl, [[0, 4], [1, 4], [2, 4]]);
    ctl.pointerUp();
    expect(clears).toBe(1);
    for (let i = 0; i < 240; i++) ctl.update(1 / 60);
    expect(clears).toBe(1);
    expect(board.settled).toBe(true);
    expect(board.all()).toHaveLength(81);
    expect(board.at(0, 0)!.key).toBe('e:wood'); // 補充（C＝木）
    expect(board.at(0, 4)!.key).toBe('e:wood'); // 上の C 行が1段落ちた
  });
});

describe('共通ピース（少なめ・1個から消せる）', () => {
  const layout = [
    'h A A',
    'e v B',
    'v B C',
  ];
  it('タップ（1個）で消える', () => {
    const { ctl } = makePuzzle(layout, 'Z');
    ctl.pointerDown(0, 0);
    const ev = ctl.pointerUp();
    expect(ev).toMatchObject({ kind: { type: 'common', common: 'heal' }, count: 1 });
  });

  it('2個つなげても消える', () => {
    const { ctl } = makePuzzle(layout, 'Z');
    drag(ctl, [[1, 1], [0, 2]]);
    expect(ctl.chainClearable).toBe(true);
    expect(ctl.pointerUp()?.count).toBe(2);
  });

  it('属性玉は1個・2個では消えない', () => {
    const { ctl } = makePuzzle(layout, 'Z');
    ctl.pointerDown(1, 0);
    expect(ctl.chainClearable).toBe(false);
    expect(ctl.pointerUp()).toBeNull();
  });
});

describe('属性玉とモンスターの攻撃', () => {
  const enemy = (o: Partial<EnemyDef> = {}): EnemyDef => ({
    id: 'x', name: '的', element: 'light', rank: 'normal', hp: 1e7, attack: 0, attackIntervalSec: 999, glyph: '的', ...o,
  });
  const mk = (ids: string[]) => {
    const party = ids.map(id => d.monsters.get(id)!);
    const b = new Battle(d, { members: membersFromParty(d, party), enemies: [enemy()], timeLimitSec: 90, difficulty: 'normal', evolution: evolutionForStage(d, party) });
    const events: BattleEvent[] = [];
    b.on(e => events.push(e));
    return { b, events };
  };
  const fire: PieceKind = { type: 'element', element: 'fire' };
  const clear = (kind: PieceKind, count = 3): ClearEvent => ({ key: '', kind, count, combo: 1, pieces: [], time: 0 });

  it('倍率の表（テスト用の仮設定）：1体1.0・2体0.75・3体0.625・4体以上0.625', () => {
    expect([1, 2, 3, 4, 5].map(sameElementRatio)).toEqual([1, 0.75, 0.625, 0.625, 0.625]);
  });

  for (const [ids, ratio] of [
    [['volg', 'nereis', 'balgros', 'arseon', 'zelgard'], 1],
    [['volg', 'gladio', 'nereis', 'balgros', 'arseon'], 0.75],
    [['volg', 'gladio', 'fenira', 'nereis', 'balgros'], 0.625],
  ] as const) {
    const n = ids.filter(id => d.monsters.get(id)!.element === 'fire').length;
    it(`火の玉を消すと火のモンスター${n}体が全員攻撃し、1体あたり ${ratio} 倍（二重には掛けない）`, () => {
      const { b, events } = mk([...ids]);
      b.applyClear(clear(fire));
      const attacks = events.filter(e => e.type === 'attack' && !e.assist) as Extract<BattleEvent, { type: 'attack' }>[];
      const fireIdx = b.members.flatMap((m, i) => (m.element === 'fire' ? [i] : []));
      expect(attacks.map(a => a.member).sort()).toEqual(fireIdx);
      for (const a of attacks) {
        // 3個＝攻撃力1回ぶん。火→光は等倍。ここに人数の倍率が1回だけ掛かる
        expect(a.damage).toBe(Math.round(b.members[a.member].form.attack * ratio));
      }
    });
  }

  it('進化ゲージは同じ属性の全員にたまり、人数の倍率が掛かる', () => {
    const { b, events } = mk(['volg', 'gladio', 'nereis', 'balgros', 'arseon']);
    b.applyClear(clear(fire, 3));
    const gauges = events.filter(e => e.type === 'gauge') as Extract<BattleEvent, { type: 'gauge' }>[];
    expect(gauges.map(g => g.member).sort()).toEqual([0, 1]);
    for (const g of gauges) expect(g.amount).toBeCloseTo(3 * BALANCE.evolution.gaugePerMonsterPiece * 0.75);
  });

  it('エネルギーは人数によらず1回ぶん', () => {
    const one = mk(['volg', 'nereis', 'balgros', 'arseon', 'zelgard']).b;
    const two = mk(['volg', 'gladio', 'nereis', 'balgros', 'arseon']).b;
    one.applyClear(clear(fire, 3));
    two.applyClear(clear(fire, 3));
    // 同属性ボーナス（仕様：2体で+10%）だけの差
    expect(two.energy / one.energy).toBeCloseTo(1.1 / 1.0, 5);
  });
});

describe('実際の操作から攻撃まで（9×9）', () => {
  it('なぞって消すと、消した属性のモンスターが攻撃する', () => {
    const rows = Array.from({ length: 9 }, () => 'A A A B B B C C C');
    const { ctl } = makePuzzle(rows, 'Z');
    const party = ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'].map(id => d.monsters.get(id)!);
    const b = new Battle(d, {
      members: membersFromParty(d, party),
      enemies: [{ id: 'x', name: '的', element: 'light', rank: 'normal', hp: 1e7, attack: 0, attackIntervalSec: 999, glyph: '的' }],
      timeLimitSec: 90, difficulty: 'normal', evolution: evolutionForStage(d, party),
    });
    const events: BattleEvent[] = [];
    b.on(e => events.push(e));
    ctl.onClear(ev => b.applyClear(ev));
    drag(ctl, [[3, 0], [4, 0], [5, 0]]); // 水
    ctl.pointerUp();
    const atk = events.find(e => e.type === 'attack') as Extract<BattleEvent, { type: 'attack' }>;
    expect(b.members[atk.member].element).toBe('water');
    expect(new PuzzleController(new Board(() => ({ type: 'element', element: 'fire' }))).board.all()).toHaveLength(81);
  });
});
