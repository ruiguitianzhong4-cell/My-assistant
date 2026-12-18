// 盤面モデル。ピースは「論理位置（落ち着く先のマス）」と「表示位置（いま見えている場所）」を別々に持つ。
// - 消去すると、残ったピースの論理位置をすぐ詰め直し、新しいピースを上の盤面外に置く（論理位置は即確定）
// - 表示位置は update(dt) で論理位置に向かって落ちていく
// - 入力判定は表示位置で行う（見た目と判定が常に一致する）
// 自動で消える連鎖は起こさない（落下後に何かを判定して消す処理はない）。
// マスは固定グリッド。落下は「論理位置へ向かう表示の動き」だけで、物理演算はしない。

import { BALANCE } from '../../data/balance';
import { kindKey, type Piece, type PieceKind } from './types';

export interface BoardConfig {
  cols: number;
  rows: number;
  gravity: number;
  maxSpeed: number;
}

export const DEFAULT_BOARD_CONFIG: BoardConfig = {
  cols: BALANCE.board.cols,
  rows: BALANCE.board.rows,
  gravity: BALANCE.board.fallGravity,
  maxSpeed: BALANCE.board.fallMaxSpeed,
};

export class Board {
  readonly cols: number;
  readonly rows: number;
  /** grid[row][col] = ピースID（論理位置） */
  private grid: (number | null)[][];
  private pieces = new Map<number, Piece>();
  private nextId = 1;

  constructor(private spawn: () => PieceKind, readonly config: BoardConfig = DEFAULT_BOARD_CONFIG) {
    this.cols = config.cols;
    this.rows = config.rows;
    this.grid = Array.from({ length: this.rows }, () => Array<number | null>(this.cols).fill(null));
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) this.place(c, r, r);
  }

  private place(col: number, row: number, y: number): Piece {
    const kind = this.spawn();
    const p: Piece = { id: this.nextId++, kind, key: kindKey(kind), col, row, x: col, y, vy: 0 };
    this.pieces.set(p.id, p);
    this.grid[row][col] = p.id;
    return p;
  }

  get(id: number): Piece | undefined {
    return this.pieces.get(id);
  }

  all(): Piece[] {
    return [...this.pieces.values()];
  }

  at(col: number, row: number): Piece | undefined {
    const id = this.grid[row]?.[col];
    return id == null ? undefined : this.pieces.get(id);
  }

  /** すべてのピースが論理位置に落ち着いているか */
  get settled(): boolean {
    for (const p of this.pieces.values()) if (p.y !== p.row || p.vy !== 0) return false;
    return true;
  }

  /** 表示位置が (x, y) に最も近い、選べるピース（半径内）。なければ undefined */
  pick(x: number, y: number, radius: number, minY = BALANCE.board.selectableMinY): Piece | undefined {
    let best: Piece | undefined;
    let bestD = radius * radius;
    for (const p of this.pieces.values()) {
      if (p.y < minY) continue;
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d <= bestD) { bestD = d; best = p; }
    }
    return best;
  }

  /**
   * ピースを消して詰め、上から補充する。ID の重複や、もうないピースは無視する。
   * 消したピース（消える前のコピー）を返す。
   */
  remove(ids: Iterable<number>): Piece[] {
    const removed: Piece[] = [];
    for (const id of new Set(ids)) {
      const p = this.pieces.get(id);
      if (!p) continue;
      removed.push({ ...p });
      this.pieces.delete(id);
      this.grid[p.row][p.col] = null;
    }
    if (removed.length) this.collapse();
    return removed;
  }

  /** 列ごとに下へ詰め、空いた上のマスに新しいピースを盤面の上から入れる */
  private collapse(): void {
    for (let c = 0; c < this.cols; c++) {
      let write = this.rows - 1;
      for (let r = this.rows - 1; r >= 0; r--) {
        const id = this.grid[r][c];
        if (id == null) continue;
        if (r !== write) {
          this.grid[write][c] = id;
          this.grid[r][c] = null;
          this.pieces.get(id)!.row = write;
        }
        write--;
      }
      // 新しいピースは、その列でいちばん上に見えているピースよりさらに上から落とす（重ならないように）
      let top = 0;
      for (const p of this.pieces.values()) if (p.col === c && p.y < top) top = p.y;
      let y = Math.min(-1, top - 1);
      for (let r = write; r >= 0; r--) {
        this.place(c, r, y);
        y -= 1;
      }
    }
  }

  /** 盤面をまるごと新しいピースにする（消せる組み合わせがなくなったとき用） */
  reshuffle(): void {
    for (const p of [...this.pieces.values()]) this.pieces.delete(p.id);
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) this.grid[r][c] = null;
    for (let r = this.rows - 1; r >= 0; r--) for (let c = 0; c < this.cols; c++) this.place(c, r, r - this.rows - 0.5);
  }

  /** 表示位置を落とす。同じ列で上のピースが下のピースを追い越さない（重ならない） */
  update(dt: number): void {
    if (dt <= 0) return;
    const { gravity, maxSpeed } = this.config;
    for (let c = 0; c < this.cols; c++) {
      let floorY = Infinity; // 下のピースの表示位置 - 1
      let floorVy = 0;
      for (let r = this.rows - 1; r >= 0; r--) {
        const p = this.at(c, r)!;
        if (p.y < p.row) {
          p.vy = Math.min(maxSpeed, p.vy + gravity * dt);
          p.y += p.vy * dt;
          if (p.y >= p.row) { p.y = p.row; p.vy = 0; }
        } else {
          p.y = p.row;
          p.vy = 0;
        }
        if (p.y > floorY) { p.y = floorY; p.vy = Math.min(p.vy, floorVy); }
        floorY = p.y - 1;
        floorVy = p.vy;
      }
    }
  }

  /** いまの盤面で消せる組み合わせがあるか（属性玉は minChain 個以上、共通ピースは minCommon 個以上。論理位置で判定） */
  hasAnyChain(minChain: number = BALANCE.board.minChain, minCommon: number = BALANCE.board.minChainCommon): boolean {
    const seen = new Set<number>();
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const start = this.at(c, r)!;
        if (seen.has(start.id)) continue;
        // 同じ種類で8方向につながったかたまりの大きさ（なぞれる長さの上限ではないが、3個以上の目安には十分）
        let size = 0;
        const stack = [start];
        seen.add(start.id);
        while (stack.length) {
          const p = stack.pop()!;
          size++;
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
            const q = this.at(p.col + dc, p.row + dr);
            if (q && !seen.has(q.id) && q.key === start.key) { seen.add(q.id); stack.push(q); }
          }
        }
        if (size >= (start.kind.type === 'common' ? minCommon : minChain)) return true;
      }
    }
    return false;
  }

  /** 盤面の決まりごとが守られているか（テスト・デバッグ用）。問題があれば内容を返す */
  checkInvariants(): string[] {
    const errs: string[] = [];
    if (this.pieces.size !== this.cols * this.rows) errs.push(`ピース数 ${this.pieces.size}`);
    const inGrid = new Set<number>();
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const id = this.grid[r][c];
      if (id == null) { errs.push(`空きマス ${c},${r}`); continue; }
      if (inGrid.has(id)) errs.push(`ID重複 ${id}`);
      inGrid.add(id);
      const p = this.pieces.get(id);
      if (!p) errs.push(`存在しないID ${id}`);
      else if (p.col !== c || p.row !== r) errs.push(`論理位置の食い違い ${id}`);
    }
    for (let c = 0; c < this.cols; c++) {
      for (let r = 1; r < this.rows; r++) {
        const up = this.at(c, r - 1), down = this.at(c, r);
        if (up && down && down.y - up.y < 1 - 1e-9) errs.push(`重なり ${up.id}/${down.id}`);
      }
    }
    for (const p of this.pieces.values()) {
      if (p.y > p.row + 1e-9) errs.push(`落ちすぎ ${p.id}`);
      if (p.x !== p.col) errs.push(`横ずれ ${p.id}`);
    }
    return errs;
  }
}
