// ゲームの状態（セーブ＋ゲームデータ）を持つ。セーブを変えるときは必ず update() を通す（自動で保存される）。

import type { GameData } from '../data/registry';
import type { SaveData } from '../save/schema';
import type { LoadStatus, SaveManager } from '../save/saveManager';

type Listener = (save: SaveData) => void;

export class GameStore {
  private current: SaveData;
  private listeners = new Set<Listener>();
  readonly loadStatus: LoadStatus;
  /** 直前の保存に失敗したか（容量不足など） */
  lastSaveFailed = false;

  constructor(readonly data: GameData, private manager: SaveManager) {
    const r = manager.load();
    this.current = r.save;
    this.loadStatus = r.status;
    if (r.status !== 'loaded') this.persist();
  }

  get save(): Readonly<SaveData> {
    return this.current;
  }

  /** セーブを書きかえて保存する */
  update(fn: (draft: SaveData) => void): void {
    const draft = structuredClone(this.current);
    fn(draft);
    this.current = draft;
    this.persist();
    for (const l of this.listeners) l(this.current);
  }

  resetAll(): void {
    this.current = this.manager.reset();
    for (const l of this.listeners) l(this.current);
  }

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  private persist(): void {
    this.lastSaveFailed = !this.manager.save(this.current);
  }
}
