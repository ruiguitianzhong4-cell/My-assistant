// 仮データ：ガチャ。確率・価格・天井・期間はすべて仮。
// 実際の決済（ジェムの購入）はまだない。有料ガチャはジェムで引く仕組みだけ作る。

import type { GachaBannerDef } from '../types';

export const GACHA = {
  /** 1回・10回の価格（ジェム） */
  costSingle: 50,
  costTen: 500,
  /** 無料ガチャ：1日1回（端末の日付で切りかわる）、通常ガチャを1回 */
  freePerDay: 1,
  /** 重複したモンスターは欠片に変換（レアリティ別の個数） */
  duplicateShards: { common: 5, rare: 10, legend: 15 },
  /** 欠片の当たりで出る個数 */
  shardPrize: 3,
  /** 持っているスキンが出たらコインに変換 */
  duplicateSkinCoin: 300,
};

/** 排出の重み（合計100＝%） */
export const BASE_RATES = { legend: 3, rare: 12, common: 30, shards: 50, skin: 5 } as const;

export const BANNERS: readonly GachaBannerDef[] = [
  {
    id: 'standard', name: '通常ガチャ', kind: 'standard',
    rates: BASE_RATES, pity: 80, tenGuaranteeRare: true,
  },
  {
    id: 'pickup_2026_winter', name: '期間限定ピックアップ：天界守護者オルディア', kind: 'pickup',
    rates: BASE_RATES, pity: 80, tenGuaranteeRare: true,
    pickup: ['ordia'], pickupShare: 0.5,
    // 端末の日付（その日を含む）
    period: { start: '2026-12-01', end: '2027-01-31' },
  },
];
