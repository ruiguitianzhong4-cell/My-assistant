import { describe, expect, it } from 'vitest';
import { cellKeys, drag, makePuzzle } from './helpers/puzzle';
import { Board } from '../src/systems/puzzle/board';
import { PuzzleController } from '../src/systems/puzzle/controller';
import { createSpawner, spawnTable } from '../src/systems/puzzle/spawner';
import { mulberry32 } from '../src/systems/puzzle/rng';
import { buildGameData } from '../src/data/registry';
import type { ClearEvent, PieceKind } from '../src/systems/puzzle/types';

// 上の行が row 0。x=列, y=行
const LAYOUT = [
  'A A A B B C C',
  'B C A B C A B',
  'e e e h v v v',
  'C B C B C B C',
  'B C B C B C B',
  'A B A B A B A',
  'B A B A B A B',
];

describe('パズル：なぞり操作', () => {
  it('盤面は 7×7＝49個、すべてのピースに一意のID', () => {
    const { board } = makePuzzle(LAYOUT);
    expect(board.all()).toHaveLength(49);
    expect(new Set(board.all().map(p => p.id)).size).toBe(49);
    expect(board.checkInvariants()).toEqual([]);
  });

  it('3個未満では消えない', () => {
    const { board, ctl } = makePuzzle(LAYOUT);
    const before = board.all().map(p => p.id).sort();
    drag(ctl, [[0, 0], [1, 0]]);
    expect(ctl.chainLength).toBe(2);
    expect(ctl.pointerUp()).toBeNull();
    expect(board.all().map(p => p.id).sort()).toEqual(before);
    expect(ctl.chaining).toBe(false);
  });

  it('3個つなげて指を離すと消える。離すまでは消えない', () => {
    const { board, ctl } = makePuzzle(LAYOUT);
    const ids = [board.at(0, 0)!.id, board.at(1, 0)!.id, board.at(2, 0)!.id];
    drag(ctl, [[0, 0], [1, 0], [2, 0]]);
    expect(ctl.chainLength).toBe(3);
    expect(ids.every(id => board.get(id))).toBe(true); // まだ消えていない
    const ev = ctl.pointerUp()!;
    expect(ev.count).toBe(3);
    expect(ev.key).toBe('m:A');
    expect(ev.pieces.map(p => p.id).sort()).toEqual([...ids].sort());
    expect(ids.some(id => board.get(id))).toBe(false);
    expect(board.all()).toHaveLength(49);
    expect(board.checkInvariants()).toEqual([]);
  });

  it('斜め方向もつながる', () => {
    const { ctl } = makePuzzle(LAYOUT);
    drag(ctl, [[0, 5], [1, 6], [2, 5], [3, 6], [4, 5]]);
    expect(cellKeys(ctl)).toEqual(['0,5', '1,6', '2,5', '3,6', '4,5']);
    expect(ctl.pointerUp()!.count).toBe(5);
  });

  it('離れた同じ種類はつながらない（間の違う種類は無視）', () => {
    const { ctl } = makePuzzle(LAYOUT);
    drag(ctl, [[0, 5], [2, 5]]); // 間の (1,5) は B
    expect(cellKeys(ctl)).toEqual(['0,5']);
  });

  it('違う種類のピースに触れてもチェーンは切れない', () => {
    const { ctl } = makePuzzle(LAYOUT);
    // A(0,0) → A(1,0) → C(1,1) に触れる → A(2,1)
    drag(ctl, [[0, 0], [1, 0], [1, 1], [2, 1]]);
    expect(cellKeys(ctl)).toEqual(['0,0', '1,0', '2,1']);
  });

  it('一度通ったピースには戻れない', () => {
    const { ctl } = makePuzzle(LAYOUT);
    drag(ctl, [[0, 0], [1, 0], [2, 0], [2, 1], [1, 0], [0, 0]]);
    expect(cellKeys(ctl)).toEqual(['0,0', '1,0', '2,0', '2,1']);
    expect(ctl.pointerUp()!.count).toBe(4);
  });

  it('直前のピースには戻れる（最後の1個が外れる）', () => {
    const { ctl } = makePuzzle(LAYOUT);
    drag(ctl, [[0, 0], [1, 0], [2, 0], [1, 0]]);
    expect(cellKeys(ctl)).toEqual(['0,0', '1,0']);
    ctl.pointerMove(0, 0);
    expect(cellKeys(ctl)).toEqual(['0,0']);
    ctl.pointerMove(1, 0);
    ctl.pointerMove(2, 0);
    expect(cellKeys(ctl)).toEqual(['0,0', '1,0', '2,0']);
  });

  it('盤面の外に指が出てもチェーンは続き、戻ればまたつなげる', () => {
    const { ctl } = makePuzzle(LAYOUT);
    drag(ctl, [[0, 0], [1, 0], [1, -4], [-3, -3], [2, 0]]);
    expect(cellKeys(ctl)).toEqual(['0,0', '1,0', '2,0']);
    ctl.pointerMove(30, 30); // 盤面のずっと外で離す
    expect(ctl.pointerUp()!.count).toBe(3);
  });

  it('ピースから少し外れても判定がずれない（補正判定）', () => {
    const { ctl } = makePuzzle(LAYOUT);
    // 少し外れた位置を押しても近いピースから始まる
    ctl.pointerDown(0.45, 0.4);
    expect(cellKeys(ctl)).toEqual(['0,0']);
    // 斜めに動かすとき、縦横の隣の角をかすめても拾わない（(2,0)A→(1,1)C は違う種類だが、同種の角でも同じ）
    ctl.pointerMove(1.0, 0.05);
    ctl.pointerMove(2.1, 0.1);
    expect(cellKeys(ctl)).toEqual(['0,0', '1,0', '2,0']);
  });

  it('モンスターと共通ピースは混ぜて消せない／共通ピースも3個以上で消える', () => {
    const { ctl } = makePuzzle(LAYOUT);
    drag(ctl, [[2, 1], [2, 2], [1, 2]]); // A から始めて e に触れても足されない
    expect(cellKeys(ctl)).toEqual(['2,1']);
    ctl.pointerCancel();
    drag(ctl, [[0, 2], [1, 2], [2, 2], [2, 1]]); // e e e、A は足されない
    expect(cellKeys(ctl)).toEqual(['0,2', '1,2', '2,2']);
    const ev = ctl.pointerUp()!;
    expect(ev.kind).toEqual({ type: 'common', common: 'energy' });
    expect(ev.count).toBe(3);
  });

  it('操作の中断（pointercancel）では消えない', () => {
    const { board, ctl } = makePuzzle(LAYOUT);
    drag(ctl, [[0, 0], [1, 0], [2, 0]]);
    ctl.pointerCancel();
    expect(board.at(0, 0)!.key).toBe('m:A');
    expect(ctl.chaining).toBe(false);
  });

  it('チェーンの長さに上限がない', () => {
    const { ctl } = makePuzzle(Array(7).fill('A A A A A A A'));
    const path: [number, number][] = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) path.push([r % 2 ? 6 - c : c, r]); // ジグザグに全部
    drag(ctl, path);
    expect(ctl.chainLength).toBe(49);
    expect(ctl.pointerUp()!.count).toBe(49);
  });
});

describe('パズル：落下・補充', () => {
  it('消えたあとは上のピースが詰まり、新しいピースが上から補充される', () => {
    const { board, ctl } = makePuzzle(LAYOUT);
    const above = board.at(0, 3)!; // 列0の (0,3)C
    drag(ctl, [[0, 5], [1, 6], [2, 5]]);
    ctl.pointerUp();
    // 論理位置はすぐ詰まる。表示位置はまだ上
    expect(above.row).toBe(4);
    expect(above.y).toBe(3);
    const fresh = board.at(0, 0)!;
    expect(fresh.key).toBe('m:Z');
    expect(fresh.y).toBeLessThan(0);
    for (let i = 0; i < 120; i++) ctl.update(1 / 60);
    expect(board.settled).toBe(true);
    expect(above.y).toBe(4);
    expect(board.checkInvariants()).toEqual([]);
  });

  it('自動で次のピースが消える連鎖は起きない', () => {
    // 落ちた結果、同じ種類が並んでも勝手には消えない
    const { board, ctl } = makePuzzle(LAYOUT, 'A');
    const events: ClearEvent[] = [];
    ctl.onClear(e => events.push(e));
    drag(ctl, [[0, 0], [1, 0], [2, 0]]);
    ctl.pointerUp();
    const ids = board.all().map(p => p.id).sort();
    for (let i = 0; i < 600; i++) ctl.update(1 / 60); // 10秒待つ
    expect(events).toHaveLength(1);
    expect(board.all().map(p => p.id).sort()).toEqual(ids);
  });

  it('落下中のピースを、いま見えている位置で選んでつなげられる', () => {
    const { board, ctl } = makePuzzle([
      'B C B C B C B',
      'Y C B C B C B',
      'Y B C B C B C',
      'Y C B C B C B',
      'X B C B C B C',
      'X C B C B C B',
      'X B C B C B C',
    ]);
    const ys = [1, 2, 3].map(r => board.at(0, r)!.id);
    drag(ctl, [[0, 4], [0, 5], [0, 6]]);
    ctl.pointerUp(); // X を消す → Y が 3 マス落ちる
    ctl.update(0.12);
    const falling = ys.map(id => board.get(id)!);
    expect(board.settled).toBe(false);
    expect(falling[0].y).toBeGreaterThan(1);
    expect(falling[0].y).toBeLessThan(4);
    // 一番下の Y の論理位置（行6）を押しても、まだそこに見えていないので選ばれない
    expect(board.at(0, 6)!.id).toBe(ys[2]);
    ctl.pointerDown(0, 6);
    expect(ctl.chain.every(p => !ys.includes(p.id))).toBe(true);
    ctl.pointerCancel();
    // 見えている位置をなぞる（なぞっている間も落ち続ける）
    ctl.pointerDown(0, falling[0].y);
    for (const p of falling.slice(1)) {
      ctl.update(1 / 60);
      ctl.pointerMove(0, p.y);
    }
    expect(ctl.chain.map(p => p.id)).toEqual(ys);
    ctl.update(1 / 60);
    const ev = ctl.pointerUp()!; // 落下中に離しても正しいピースだけ消える
    expect(ev.pieces.map(p => p.id)).toEqual(ys);
    expect(board.checkInvariants()).toEqual([]);
    for (let i = 0; i < 120; i++) ctl.update(1 / 60);
    expect(board.settled).toBe(true);
    expect(board.checkInvariants()).toEqual([]);
  });

  it('落下中も同じ列のピースは重ならない', () => {
    const { board, ctl } = makePuzzle(LAYOUT);
    drag(ctl, [[0, 5], [1, 6], [2, 5]]);
    ctl.pointerUp();
    for (let i = 0; i < 4; i++) ctl.update(1 / 60);
    // 落下途中でさらに下を消す
    drag(ctl, [[1, 4], [1, 5]].map(([x, y]) => [x, y]) as [number, number][]);
    ctl.pointerCancel();
    drag(ctl, [[0, 6], [2, 6], [4, 6]]);
    ctl.pointerCancel();
    for (let i = 0; i < 200; i++) {
      ctl.update(1 / 120);
      expect(board.checkInvariants()).toEqual([]);
    }
  });

  it('消せる組み合わせがなくなったら盤面を入れかえる', () => {
    const rows = Array.from({ length: 7 }, (_, r) =>
      Array.from({ length: 7 }, (_, c) => 'ABCDEFG'[(c + r * 3) % 7]).join(' '));
    const { board, ctl } = makePuzzle(rows, 'Q');
    expect(board.hasAnyChain()).toBe(false);
    ctl.update(1 / 60);
    expect(board.all().every(p => p.key === 'm:Q')).toBe(true);
    for (let i = 0; i < 120; i++) ctl.update(1 / 60);
    expect(board.settled).toBe(true);
    expect(board.checkInvariants()).toEqual([]);
  });
});

describe('パズル：連続消去コンボ', () => {
  const all = Array(7).fill('A A A A A A A');
  const clear3 = (ctl: PuzzleController) => { drag(ctl, [[0, 6], [1, 6], [2, 6]]); return ctl.pointerUp()!; };
  const wait = (ctl: PuzzleController, sec: number) => { for (let t = 0; t < sec - 1e-9; t += 0.1) ctl.update(Math.min(0.1, sec - t)); };

  it('前のチェーン終了から5秒以内に次を作るとコンボが続く', () => {
    const { ctl } = makePuzzle(all, 'A');
    expect(clear3(ctl).combo).toBe(1);
    wait(ctl, 4.9);
    expect(clear3(ctl).combo).toBe(2);
    wait(ctl, 1);
    expect(clear3(ctl).combo).toBe(3);
  });

  it('5秒を過ぎるとコンボが切れる', () => {
    const { ctl } = makePuzzle(all, 'A');
    clear3(ctl);
    wait(ctl, 5.2);
    expect(ctl.combo).toBe(0);
    expect(clear3(ctl).combo).toBe(1);
  });

  it('5秒以内になぞり始めれば、離すのが5秒を過ぎてもコンボは続く', () => {
    const { ctl } = makePuzzle(all, 'A');
    clear3(ctl);
    wait(ctl, 4.5);
    drag(ctl, [[0, 6], [1, 6]]);
    wait(ctl, 2);
    ctl.pointerMove(2, 6);
    expect(ctl.pointerUp()!.combo).toBe(2);
  });

  it('時間は update でしか進まない（止めている間はコンボの猶予も減らない）', () => {
    const { ctl } = makePuzzle(all, 'A');
    clear3(ctl);
    for (let i = 0; i < 1000; i++) ctl.update(0);
    expect(ctl.comboRemainingMs).toBe(5000);
    wait(ctl, 2);
    expect(ctl.comboRemainingMs).toBeCloseTo(3000, 5);
  });
});

describe('ピースの出現', () => {
  const d = buildGameData();
  const m = (id: string) => d.monsters.get(id)!;
  const rates = { energy: 0.06, heal: 0.05, evolve: 0.05 };

  const keyOf = (k: PieceKind) => (k.type === 'monster' ? k.monsterId : k.type === 'element' ? `el:${k.element}` : k.common);
  const weights = (table: { kind: PieceKind; weight: number }[]) => Object.fromEntries(table.map(e => [keyOf(e.kind), e.weight]));

  it('4属性ステージに4属性で編成：属性ごとに均等、同じ属性が複数いればその枠を分ける', () => {
    const party = [m('volg'), m('gladio'), m('nereis'), m('balgros'), m('arseon')]; // 火2・水・木・光
    const w = weights(spawnTable(party, { elements: ['fire', 'water', 'wood', 'light'], commonPieceRates: rates }));
    const per = (1 - 0.16) / 4;
    expect(w.volg).toBeCloseTo(per / 2);
    expect(w.gladio).toBeCloseTo(per / 2);
    expect(w.nereis).toBeCloseTo(per);
    expect(w.balgros).toBeCloseTo(per);
    expect(w.arseon).toBeCloseTo(per);
    expect(w.energy).toBe(0.06);
  });

  it('4属性ステージに3属性だけで編成しても、4属性が均等に出る（足りない属性は属性ピース）', () => {
    const party = [m('volg'), m('gladio'), m('nereis'), m('lumiera'), m('balgros')]; // 火2・水2・木（光なし）
    const w = weights(spawnTable(party, { elements: ['fire', 'water', 'wood', 'light'], commonPieceRates: rates }));
    const per = (1 - 0.16) / 4;
    expect(w.volg + w.gladio).toBeCloseTo(per);
    expect(w.nereis + w.lumiera).toBeCloseTo(per);
    expect(w.balgros).toBeCloseTo(per);
    expect(w['el:light']).toBeCloseTo(per);
  });

  it('5属性ステージ：編成にいない属性の割合も同じ（編成の偏りで属性の割合は変わらない）', () => {
    const party = [m('volg'), m('gladio'), m('nereis'), m('balgros'), m('arseon')]; // 闇なし
    const w = weights(spawnTable(party, { elements: ['fire', 'water', 'wood', 'light', 'dark'], commonPieceRates: rates }));
    const per = (1 - 0.16) / 5;
    expect(w.volg + w.gladio).toBeCloseTo(per);
    expect(w['el:dark']).toBeCloseTo(per);
  });

  it('ステージの出現属性にない属性のモンスターは出ない', () => {
    const party = [m('volg'), m('nereis'), m('balgros'), m('arseon'), m('zelgard')];
    const table = spawnTable(party, { elements: ['fire', 'water', 'wood', 'light'], commonPieceRates: rates });
    expect(table.some(e => e.kind.type === 'monster' && e.kind.monsterId === 'zelgard')).toBe(false);
    expect(table.some(e => e.kind.type === 'element')).toBe(false);
  });

  it('実際に引いた割合が設定どおり（乱数で10万回）', () => {
    const party = [m('volg'), m('nereis'), m('balgros'), m('arseon'), m('zelgard')];
    const spawn = createSpawner(spawnTable(party, { elements: ['fire', 'water', 'wood', 'light', 'dark'], commonPieceRates: rates }), mulberry32(7));
    const n = 100000;
    const count: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const k = spawn();
      const key = keyOf(k);
      count[key] = (count[key] ?? 0) + 1;
    }
    for (const id of ['volg', 'nereis', 'balgros', 'arseon', 'zelgard']) expect(count[id] / n).toBeCloseTo(0.84 / 5, 2);
    expect(count.energy / n).toBeCloseTo(0.06, 2);
    expect(count.heal / n).toBeCloseTo(0.05, 2);
  });
});

describe('パズル：でたらめな操作を大量に行っても壊れない', () => {
  it('落下中の操作を含む 6万手', () => {
    const d = buildGameData();
    const party = ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'].map(id => d.monsters.get(id)!);
    const rng = mulberry32(12345);
    const board = new Board(createSpawner(spawnTable(party, d.stages.get('a1_s1')!), rng));
    const ctl = new PuzzleController(board);
    const seen = new Set(board.all().map(p => p.id));
    const removedIds = new Set<number>();
    let clears = 0, fallingClears = 0;
    ctl.onClear(e => {
      clears++;
      expect(e.count).toBeGreaterThanOrEqual(3);
      expect(new Set(e.pieces.map(p => p.id)).size).toBe(e.count);
      expect(e.pieces.every(p => p.key === e.key)).toBe(true);
      for (const p of e.pieces) { expect(removedIds.has(p.id)).toBe(false); removedIds.add(p.id); }
    });
    const rand = (a: number, b: number) => a + rng() * (b - a);
    for (let step = 0; step < 60000; step++) {
      // なぞっていないときは押すか時間を進める。なぞり中は主に動かし、ときどき離す・中断する・押し直す
      const r = ctl.chaining ? 0.02 + rng() * 0.98 : (rng() < 0.5 ? 0 : 0.9);
      if (r < 0.04) ctl.pointerDown(rand(-0.5, 6.5), rand(-0.5, 6.5));
      else if (r < 0.75) {
        // 今のチェーンの最後のピースの近くへ動かす（実際のなぞりに近い動き）
        const last = ctl.chain[ctl.chain.length - 1];
        const inChain = new Set(ctl.chain.map(p => p.id));
        const near = last ? board.all().filter(p => p.key === last.key && !inChain.has(p.id)
          && Math.abs(p.x - last.x) <= 1.4 && Math.abs(p.y - last.y) <= 1.4) : [];
        if (near.length && rng() < 0.7) {
          const t = near[Math.floor(rng() * near.length)]; // 同じ種類の隣へ（少しずらして）
          ctl.pointerMove(t.x + rand(-0.25, 0.25), t.y + rand(-0.25, 0.25));
        } else if (last && rng() < 0.7) ctl.pointerMove(last.x + rand(-1.3, 1.3), last.y + rand(-1.3, 1.3));
        else ctl.pointerMove(rand(-2, 9), rand(-2, 9));
      } else if (r < 0.85) {
        const falling = !board.settled;
        if (ctl.pointerUp() && falling) fallingClears++;
      } else if (r < 0.86) ctl.pointerCancel();
      else ctl.update(rand(0, 1 / 30));
      // 選択中のピースはすべて盤面にあり、重複がなく、同じ種類
      const chain = ctl.chain;
      expect(new Set(chain.map(p => p.id)).size).toBe(chain.length);
      expect(chain.every(p => p && p.key === chain[0].key)).toBe(true);
      const errs = board.checkInvariants();
      if (errs.length) throw new Error(`step ${step}: ${errs.join(', ')}`);
      for (const p of board.all()) seen.add(p.id);
    }
    expect(clears).toBeGreaterThan(300);
    expect(fallingClears).toBeGreaterThan(80);
  });
});
