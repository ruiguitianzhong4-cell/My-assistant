// 課金（ジェムの購入）の入り口。実際の決済（App Store / Google Play）は環境が整ってから実装する。
// いまは「使えない」決済だけを用意し、画面はこの形に合わせて作っておく（あとで差しかえるだけで済むように）。

export interface GemProduct {
  id: string;
  gems: number;
  /** 表示用の価格（実際の価格はストアから取る） */
  priceLabel: string;
}

export type PurchaseResult = { ok: true; gems: number } | { ok: false; reason: 'unavailable' | 'cancelled' | 'failed' };

export interface PaymentProvider {
  readonly available: boolean;
  products(): readonly GemProduct[];
  purchase(productId: string): Promise<PurchaseResult>;
}

/** 仮の商品（価格は仮） */
export const GEM_PRODUCTS: readonly GemProduct[] = [
  { id: 'gems_small', gems: 300, priceLabel: '￥（未定）' },
  { id: 'gems_large', gems: 1600, priceLabel: '￥（未定）' },
];

/** 決済がまだない環境用 */
export const unavailablePayment: PaymentProvider = {
  available: false,
  products: () => GEM_PRODUCTS,
  purchase: async () => ({ ok: false, reason: 'unavailable' }),
};
