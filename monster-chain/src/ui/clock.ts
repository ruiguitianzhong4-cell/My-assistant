// 今日の日付（端末の日付）。?debug&today=YYYY-MM-DD で差しかえられる（期間限定ガチャ・無料ガチャの確認用）

import { localDate } from '../systems/gacha/gacha';

export function today(): string {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  const t = q.get('today');
  if (q.has('debug') && t && /^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  return localDate(new Date());
}
