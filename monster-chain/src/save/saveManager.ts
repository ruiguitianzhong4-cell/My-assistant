// セーブの読み書き。壊れていたら1つ前のセーブ（バックアップ）から戻す。
// どちらも読めないときは新しく始め、読めなかった中身は CORRUPT_KEY に残す（あとで調べられるように）。

import type { GameData } from '../data/registry';
import { migrate, type RawSave } from './migrations';
import { createNewSave, sanitize } from './sanitize';
import { SAVE_VERSION, type SaveData } from './schema';
import type { KeyValueStorage } from './storage';

export const SAVE_KEY = 'monsterChain.save';
export const BACKUP_KEY = 'monsterChain.save.backup';
export const CORRUPT_KEY = 'monsterChain.save.corrupt';

export type LoadStatus = 'new' | 'loaded' | 'restoredFromBackup' | 'resetCorrupt';

export interface LoadResult {
  save: SaveData;
  status: LoadStatus;
}

export class SaveManager {
  constructor(
    private storage: KeyValueStorage,
    private data: GameData,
    private now: () => number = () => Date.now(),
  ) {}

  /** 文字列のセーブを読む。読めなければ例外 */
  parse(text: string): SaveData {
    const raw: unknown = JSON.parse(text);
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new Error('セーブの形が違う');
    const migrated = migrate(raw as RawSave, SAVE_VERSION);
    return sanitize(migrated, this.data, this.now());
  }

  load(): LoadResult {
    const main = this.storage.getItem(SAVE_KEY);
    if (main === null) {
      const backup = this.tryParse(this.storage.getItem(BACKUP_KEY));
      if (backup) return { save: backup, status: 'restoredFromBackup' };
      return { save: createNewSave(this.data, this.now()), status: 'new' };
    }
    const save = this.tryParse(main);
    if (save) return { save, status: 'loaded' };

    this.storage.setItem(CORRUPT_KEY, main);
    const backup = this.tryParse(this.storage.getItem(BACKUP_KEY));
    if (backup) {
      this.storage.setItem(SAVE_KEY, JSON.stringify(backup));
      return { save: backup, status: 'restoredFromBackup' };
    }
    return { save: createNewSave(this.data, this.now()), status: 'resetCorrupt' };
  }

  /** 保存する。いまのセーブはバックアップに回す。保存できなければ false */
  save(save: SaveData): boolean {
    save.updatedAt = this.now();
    try {
      const text = JSON.stringify(save);
      const prev = this.storage.getItem(SAVE_KEY);
      if (prev !== null && this.tryParse(prev)) this.storage.setItem(BACKUP_KEY, prev);
      this.storage.setItem(SAVE_KEY, text);
      return true;
    } catch {
      return false;
    }
  }

  /** セーブを消して新しく始める */
  reset(): SaveData {
    this.storage.removeItem(SAVE_KEY);
    this.storage.removeItem(BACKUP_KEY);
    this.storage.removeItem(CORRUPT_KEY);
    const fresh = createNewSave(this.data, this.now());
    this.save(fresh);
    return fresh;
  }

  private tryParse(text: string | null): SaveData | null {
    if (text === null) return null;
    try {
      return this.parse(text);
    } catch {
      return null;
    }
  }
}
