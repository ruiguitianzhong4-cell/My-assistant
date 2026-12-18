// なぞり操作とチェーンのルール。座標はマス単位（左上のピースの中心が 0,0）。
// UI は指の位置をマス単位に直して pointerDown / pointerMove / pointerUp を呼ぶだけ。
//
// ルール（仕様）
// - 同じ種類のピースを8方向につなぐ。違う種類に触れても無視してチェーンを続ける
// - 属性玉は3個以上、共通ピース（回復・エネルギー・進化）は1個から消せる（タップでも消える）
// - 一度通ったピースには戻れない。直前のピースに戻ると最後の1個を外す
// - 盤面の外に指が出ても、離すまではチェーンを続ける
// - 指を離したときだけ消去を確定（3個以上）。長さの上限なし
// - 前のチェーン終了から5秒以内に次のチェーンを始めるとコンボが続く
//
// - 封じられたピース（敵の妨害）は、効果が切れるまでなぞれない（チェーンの始点にも途中にもならない）
//
// 時間は update(dt) でしか進まない（フェーズ3でバトルの時計から dt を渡す。止めるときは dt=0）。

import { BALANCE } from '../../data/balance';
import type { Board } from './board';
import type { ClearEvent, Piece } from './types';

export interface ControllerConfig {
  minChain: number;
  /** 共通ピースを消せる最小数 */
  minChainCommon: number;
  comboWindowMs: number;
  startHitRadius: number;
  moveHitRadius: number;
  adjacentMax: number;
  pointerStep: number;
}

export const DEFAULT_CONTROLLER_CONFIG: ControllerConfig = {
  minChain: BALANCE.board.minChain,
  minChainCommon: BALANCE.board.minChainCommon,
  comboWindowMs: BALANCE.combo.windowSec * 1000,
  startHitRadius: BALANCE.board.startHitRadius,
  moveHitRadius: BALANCE.board.moveHitRadius,
  adjacentMax: BALANCE.board.adjacentMax,
  pointerStep: BALANCE.board.pointerStep,
};

type Listener = (e: ClearEvent) => void;

export class PuzzleController {
  /** なぞり中のピースID（順番どおり） */
  private chainIds: number[] = [];
  private chainSet = new Set<number>();
  private lastPointer: { x: number; y: number } | null = null;
  private chainContinuesCombo = false;
  private listeners = new Set<Listener>();

  /** パズル内の時刻（ミリ秒）。update でだけ進む */
  time = 0;
  /** 現在のコンボ数（0＝なし） */
  combo = 0;
  private lastClearTime = -Infinity;
  /** 封じられたピース（ID → 残り秒数） */
  private locks = new Map<number, number>();

  constructor(readonly board: Board, readonly config: ControllerConfig = DEFAULT_CONTROLLER_CONFIG) {}

  onClear(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  private enabled = true;

  /** 入力を受け付けるか。止めると、なぞり中のチェーンは消さずに取り消す（スキル発動中・バトル終了後） */
  get inputEnabled(): boolean {
    return this.enabled;
  }

  set inputEnabled(v: boolean) {
    if (!v && this.enabled) this.pointerCancel();
    this.enabled = v;
  }

  get chaining(): boolean {
    return this.chainIds.length > 0;
  }

  /** なぞり中のピース（順番どおり） */
  get chain(): Piece[] {
    return this.chainIds.map(id => this.board.get(id)!);
  }

  get chainLength(): number {
    return this.chainIds.length;
  }

  /** その種類のピースを消せる最小数 */
  minChainOf(p: Pick<Piece, 'kind'>): number {
    return p.kind.type === 'common' ? this.config.minChainCommon : this.config.minChain;
  }

  /** いまのチェーンを離せば消えるか */
  get chainClearable(): boolean {
    const n = this.chainIds.length;
    return n > 0 && n >= this.minChainOf(this.board.get(this.chainIds[0])!);
  }

  /** コンボが続く残り時間（ミリ秒）。なぞり中でコンボが続くことが決まっていれば猶予いっぱい */
  get comboRemainingMs(): number {
    if (this.combo === 0) return 0;
    if (this.chaining && this.chainContinuesCombo) return this.config.comboWindowMs;
    return Math.max(0, this.config.comboWindowMs - (this.time - this.lastClearTime));
  }

  /** ピースが封じられているか */
  isLocked(id: number): boolean {
    return this.locks.has(id);
  }

  /** 封じられているピースの数 */
  get lockedCount(): number {
    return this.locks.size;
  }

  /**
   * 盤面のピースをランダムに count 個、seconds 秒なぞれなくする（敵の妨害）。
   * なぞり中のピースとすでに封じられたピースは選ばない。封じたピースの ID を返す。
   */
  lockRandom(count: number, seconds: number, rng: () => number): number[] {
    const chain = new Set(this.chainIds);
    const candidates = this.board.all().filter(p => !chain.has(p.id) && !this.locks.has(p.id));
    const picked: number[] = [];
    for (let i = 0; i < count && candidates.length > 0; i++) {
      const j = Math.floor(rng() * candidates.length);
      const p = candidates.splice(j, 1)[0];
      this.locks.set(p.id, seconds);
      picked.push(p.id);
    }
    return picked;
  }

  update(dt: number): void {
    if (dt <= 0) return;
    this.time += dt * 1000;
    for (const [id, t] of this.locks) {
      if (t - dt <= 0 || !this.board.get(id)) this.locks.delete(id);
      else this.locks.set(id, t - dt);
    }
    this.board.update(dt);
    if (this.combo > 0 && !this.chaining && this.time - this.lastClearTime > this.config.comboWindowMs) this.combo = 0;
    // 消せる組み合わせがなくなったら盤面を入れかえる（落ち着いていて、なぞっていないときだけ）
    if (!this.chaining && this.board.settled && !this.board.hasAnyChain(this.config.minChain, this.config.minChainCommon)) this.board.reshuffle();
  }

  pointerDown(x: number, y: number): void {
    this.cancelChain();
    if (!this.enabled) return;
    const p = this.board.pick(x, y, this.config.startHitRadius);
    this.lastPointer = { x, y };
    if (!p || this.locks.has(p.id)) return;
    this.chainContinuesCombo = this.time - this.lastClearTime <= this.config.comboWindowMs;
    this.push(p);
  }

  pointerMove(x: number, y: number): void {
    if (!this.lastPointer || !this.enabled) return;
    const from = this.lastPointer;
    this.lastPointer = { x, y };
    // 速く動かしても途中のピースを飛ばさないよう、移動を細かく分けて判定する
    const dist = Math.hypot(x - from.x, y - from.y);
    const steps = Math.max(1, Math.ceil(dist / this.config.pointerStep));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      this.touch(from.x + (x - from.x) * t, from.y + (y - from.y) * t);
    }
  }

  /** 指を離した。3個以上なら消去を確定して ClearEvent を返す */
  pointerUp(): ClearEvent | null {
    this.lastPointer = null;
    if (!this.enabled) { this.cancelChain(); return null; }
    if (!this.chainClearable) {
      this.cancelChain();
      return null;
    }
    const first = this.board.get(this.chainIds[0])!;
    const ids = this.chainIds;
    const continues = this.chainContinuesCombo;
    this.cancelChain();
    const removed = this.board.remove(ids);
    this.combo = continues && this.combo > 0 ? this.combo + 1 : 1;
    this.lastClearTime = this.time;
    const ev: ClearEvent = { key: first.key, kind: first.kind, count: removed.length, combo: this.combo, pieces: removed, time: this.time };
    for (const l of this.listeners) l(ev);
    return ev;
  }

  /** 操作が中断された（着信など）。消去はしない */
  pointerCancel(): void {
    this.lastPointer = null;
    this.cancelChain();
  }

  private cancelChain(): void {
    this.chainIds = [];
    this.chainSet.clear();
  }

  private push(p: Piece): void {
    this.chainIds.push(p.id);
    this.chainSet.add(p.id);
  }

  private touch(x: number, y: number): void {
    if (!this.chaining) return;
    const p = this.board.pick(x, y, this.config.moveHitRadius);
    if (!p) return; // ピースのすき間・盤面の外：何もしない（チェーンは続く）
    const n = this.chainIds.length;
    const last = this.board.get(this.chainIds[n - 1])!;
    if (p.id === last.id) return;
    if (n >= 2 && p.id === this.chainIds[n - 2]) {
      // 直前のピースに戻った：最後の1個を外す
      this.chainSet.delete(this.chainIds.pop()!);
      return;
    }
    if (this.chainSet.has(p.id)) return; // 一度通ったピース
    if (p.key !== last.key) return; // 違う種類は無視
    if (this.locks.has(p.id)) return; // 封じられたピース
    if (!this.adjacent(last, p)) return;
    this.push(p);
  }

  /** 8方向の隣か（表示位置で判定。落下中でも見た目どおり） */
  adjacent(a: Piece, b: Piece): boolean {
    const m = this.config.adjacentMax;
    return Math.abs(a.x - b.x) <= m && Math.abs(a.y - b.y) <= m;
  }
}
