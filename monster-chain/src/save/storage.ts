// 保存先。いまはブラウザの localStorage。アプリ化で保存先を変えるときはここに実装を足す。

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryStorage implements KeyValueStorage {
  private map = new Map<string, string>();
  getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string) { this.map.set(key, value); }
  removeItem(key: string) { this.map.delete(key); }
}

/** localStorage が使えない環境（プライベートモードなど）ではメモリに保存する */
export function defaultStorage(): KeyValueStorage {
  try {
    const ls = globalThis.localStorage;
    const probe = '__mc_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return new MemoryStorage();
  }
}
