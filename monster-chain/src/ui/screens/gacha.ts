// ガチャ画面：開催中のガチャ（通常・期間限定ピックアップ）、無料1日1回、ジェムで1回・10回、確率表示、天井、結果。
// ジェムの購入（実際の決済）はまだない。

import { h } from '../dom';
import { screen } from '../components/layout';
import { monsterIcon } from '../components/monsterIcon';
import { today } from '../clock';
import { GACHA } from '../../data/provisional/gacha';
import type { GachaBannerDef, GachaPrizeKind } from '../../data/types';
import { activeBanners, canFreePull, costOf, pityRemaining, pull, rateTable, type GachaResult } from '../../systems/gacha/gacha';
import { unavailablePayment } from '../../systems/shop/payment';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

const KIND_NAME: Record<GachaPrizeKind, string> = { legend: 'レジェンド', rare: 'レア', common: 'コモン', shards: '欠片×' + GACHA.shardPrize, skin: 'スキン' };
const RARITY_NAME = { legend: 'レジェンド', rare: 'レア', common: 'コモン' } as const;
const fmt = (n: number) => `${Math.round(n * 100) / 100}%`;

function resultCell(ctx: AppContext, r: GachaResult): HTMLElement {
  const d = ctx.data;
  if (r.type === 'monster') {
    const m = d.monsters.get(r.monsterId)!;
    return h('div', { class: `gacha-cell ${r.rarity}`, 'data-result': r.monsterId },
      monsterIcon(d, m, { size: 52 }),
      h('small', { class: `rarity ${r.rarity}` }, RARITY_NAME[r.rarity]),
      h('span', { class: 'mon-name' }, m.name),
      r.isNew ? h('strong', { class: 'badge-new' }, 'NEW') : h('small', { class: 'muted' }, `欠片×${r.convertedShards}に変換`));
  }
  if (r.type === 'shards') {
    const m = d.monsters.get(r.monsterId)!;
    return h('div', { class: 'gacha-cell shards', 'data-result': `shards:${r.monsterId}` },
      monsterIcon(d, m, { size: 40 }), h('span', { class: 'mon-name' }, `${m.name}の欠片×${r.count}`));
  }
  const sk = d.skins.get(r.skinId)!;
  const m = d.monsters.get(sk.monsterId)!;
  return h('div', { class: 'gacha-cell skin', 'data-result': r.skinId },
    monsterIcon(d, m, { size: 52, skin: sk }),
    h('small', {}, 'スキン'), h('span', { class: 'mon-name' }, `${m.name}・${sk.name}`),
    r.isNew ? h('strong', { class: 'badge-new' }, 'NEW') : h('small', { class: 'muted' }, `🪙${r.convertedCoin}に変換`));
}

function ratesView(ctx: AppContext, b: GachaBannerDef): HTMLElement {
  return h('details', { class: 'rates', id: 'rates' },
    h('summary', {}, '提供割合（確率）'),
    ...rateTable(ctx.data, b).map(l => h('div', { class: 'rate-line' },
      h('strong', {}, `${KIND_NAME[l.kind]}：${fmt(l.percent)}`),
      l.pickups?.length ? h('small', {}, l.pickups.map(p => `ピックアップ ${ctx.data.monsters.get(p.monsterId)!.name} ${fmt(p.percent)}`).join('・')) : null,
      l.each !== undefined ? h('small', { class: 'muted' }, `（ほかは1体あたり ${fmt(l.each)}）`) : null,
    )),
    h('small', { class: 'muted' }, `天井：${b.pity}回目で${b.kind === 'pickup' ? 'ピックアップのモンスター' : 'レジェンド'}確定。`
      + `${b.tenGuaranteeRare ? '10回引くとレア以上のモンスターが1体以上。' : ''}重複したモンスターは欠片に、重複したスキンはコインに変わります。`),
  );
}

export const gachaScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const day = today();
  const banners = activeBanners(ctx.data, day);
  const b = banners.find(x => x.id === params.banner) ?? banners[0];
  const s = ctx.store.save;
  const debug = new URLSearchParams(globalThis.location?.search ?? '').has('debug');
  const results: GachaResult[] = typeof params.results === 'string' ? JSON.parse(params.results) : [];
  let error = typeof params.error === 'string' ? params.error : '';

  const doPull = (count: 1 | 10, pay: 'free' | 'gem') => {
    let res: ReturnType<typeof pull> | null = null;
    ctx.store.update(dr => { res = pull(ctx.data, dr, b.id, count, pay, day); });
    const r = res as ReturnType<typeof pull> | null;
    if (r?.ok) ctx.router.replace('gacha', { banner: b.id, results: JSON.stringify(r.results) });
    else ctx.router.replace('gacha', { banner: b.id, error: r ? r.error : 'unknown' });
  };
  if (error === 'gem') error = 'ジェムが足りません';
  else if (error === 'freeUsed') error = '今日の無料ガチャは引きました';
  else if (error) error = 'このガチャは引けません';

  if (!b) return { el: screen(ctx, 'ガチャ', [h('p', {}, '開催中のガチャはありません')]) };
  const free = b.kind === 'standard' && canFreePull(s, day);
  const pickups = (b.pickup ?? []).map(id => ctx.data.monsters.get(id)!);

  const el = screen(ctx, 'ガチャ', [
    h('div', { class: 'tabs' }, ...banners.map(x => h('button', {
      class: x.id === b.id ? 'tab on' : 'tab', 'data-banner': x.id,
      onclick: () => ctx.router.replace('gacha', { banner: x.id }),
    }, x.kind === 'pickup' ? '期間限定' : x.name))),
    h('section', { class: `card gacha-banner ${b.kind}` },
      h('div', { class: 'card-title' }, b.name),
      b.period ? h('p', { class: 'muted small', id: 'period' }, `開催期間：${b.period.start} 〜 ${b.period.end}`) : null,
      pickups.length ? h('div', { class: 'row' }, ...pickups.map(m => monsterIcon(ctx.data, m, { size: 56 })),
        h('small', {}, 'ピックアップ中！ ステージの欠片でも入手できます')) : null,
      h('p', { id: 'pity' }, `天井まであと `, h('strong', {}, String(pityRemaining(s, b))), ` 回`),
      b.kind === 'standard' ? h('button', { class: 'btn primary big', id: 'pull-free', disabled: !free, onclick: () => doPull(1, 'free') },
        free ? '無料で1回引く（1日1回）' : '今日の無料ガチャは引きました') : null,
      h('div', { class: 'row gacha-buttons' },
        h('button', { class: 'btn big', id: 'pull-1', disabled: s.currency.gem < costOf(1), onclick: () => doPull(1, 'gem') }, `1回 💎${costOf(1)}`),
        h('button', { class: 'btn primary big', id: 'pull-10', disabled: s.currency.gem < costOf(10), onclick: () => doPull(10, 'gem') }, `10回 💎${costOf(10)}`),
      ),
      error ? h('p', { class: 'notice', id: 'gacha-error' }, error) : null,
      ratesView(ctx, b),
    ),
    results.length ? h('section', { class: 'card', id: 'gacha-results' },
      h('div', { class: 'card-title' }, '結果'),
      h('div', { class: 'gacha-grid' }, ...results.map((r, i) => {
        const cell = resultCell(ctx, r);
        cell.style.setProperty('--i', String(i)); // 1つずつ順に出す
        return cell;
      })),
    ) : null,
    h('section', { class: 'card', id: 'gem-shop' },
      h('div', { class: 'card-title' }, 'ジェムの購入'),
      ...unavailablePayment.products().map(p => h('div', { class: 'route-row' },
        h('span', {}, `💎${p.gems}`), h('small', { class: 'push' }, p.priceLabel),
        h('button', { class: 'btn small', disabled: !unavailablePayment.available }, '準備中'))),
      h('p', { class: 'muted small' }, '実際の購入は、ストアの決済を組みこんでから使えるようになります。ジェムはステージの初回クリアや専用レベルでも手に入ります。'),
      debug ? h('button', { class: 'btn small', id: 'debug-gems', onclick: () => { ctx.store.update(dr => { dr.currency.gem += 1000; }); ctx.router.refresh(); } }, 'デバッグ：ジェム+1000') : null,
    ),
  ]);
  // 結果が出たら見える位置へ
  if (results.length) {
    // 引いた音 → いちばん良い結果の音
    ctx.sound.play('gacha');
    const best = results.some(r => r.type === 'monster' && r.rarity === 'legend') ? 'gachaLegend'
      : results.some(r => (r.type === 'monster' && r.rarity === 'rare') || r.type === 'skin') ? 'gachaRare' : null;
    if (best) setTimeout(() => ctx.sound.play(best), 450);
  }
  if (results.length && typeof requestAnimationFrame !== 'undefined') {
    requestAnimationFrame(() => el.querySelector('#gacha-results')?.scrollIntoView?.({ block: 'start', behavior: 'smooth' }));
  }
  return { el };
};
