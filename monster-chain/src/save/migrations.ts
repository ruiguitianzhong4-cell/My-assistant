// セーブデータのバージョン移行。
// 例：v1 → v2 で項目を足すなら MIGRATIONS[1] = raw => ({ ...raw, newField: 初期値, version: 2 })
// 移行後は sanitize で形を整えるので、ここでは「名前の変更」「意味の変わった値の変換」だけ書けばよい。

export type RawSave = Record<string, unknown> & { version?: unknown };
export type Migration = (raw: RawSave) => RawSave;

/** キー＝移行元のバージョン */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  // v1 → v2（フェーズ7）：ガチャの無料日・スキンを追加
  1: raw => ({ ...raw, freeGachaDate: '', skins: [], equippedSkins: {} }),
};

export class SaveTooNewError extends Error {}

/** raw を target バージョンまで順に移行する */
export function migrate(raw: RawSave, target: number, migrations: Readonly<Record<number, Migration>> = MIGRATIONS): RawSave {
  let v = typeof raw.version === 'number' && Number.isInteger(raw.version) ? raw.version : 0;
  if (v > target) throw new SaveTooNewError(`セーブのバージョン ${v} はこのアプリ（${target}）より新しい`);
  let cur = raw;
  while (v < target) {
    const m = migrations[v];
    if (!m) {
      // 移行処理がないバージョン差は、そのまま sanitize に任せる（足りない項目は初期値になる）
      cur = { ...cur, version: v + 1 };
    } else {
      cur = m(cur);
      cur.version = v + 1;
    }
    v++;
  }
  return cur;
}
