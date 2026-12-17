// 出撃準備：ステージ情報の確認と進化ルートの確認。ルートの変更はフェーズ6で実装する。

import { h } from '../dom';
import { screen, notYet } from '../components/layout';
import { elementBadge } from '../components/elementBadge';
import { monsterIcon } from '../components/monsterIcon';
import { activeParty } from '../party';
import { formFor } from '../../data/registry';
import type { RouteIndex } from '../../data/types';
import { BALANCE } from '../../data/balance';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const evolutionRouteScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const stage = ctx.data.stages.get(String(params.stageId));
  if (!stage) return { el: screen(ctx, '出撃準備', [h('p', {}, 'ステージが見つかりません')]) };
  const routes = ctx.store.save.evolutionRoutes[stage.id] ?? {};
  const party = activeParty(ctx);
  const ready = party.every(m => m !== null);
  const boss = stage.kind === 'bigBoss';

  const el = screen(ctx, '出撃準備', [
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, stage.name),
      h('p', {}, boss ? `大型ボス戦（1戦・${BALANCE.battle.timeLimitSec.bigBoss}秒）` : `${stage.battleCount}連戦（各${BALANCE.battle.timeLimitSec.normal}秒）`),
      h('div', { class: 'row' }, '出現属性：', ...stage.elements.map(e => elementBadge(ctx.data, e))),
      ...(() => {
        const absent = party.filter(m => m && !stage.elements.includes(m.element));
        return absent.length
          ? [h('p', { class: 'notice', id: 'absent-pieces' }, `このステージでは ${absent.map(m => m!.name).join('・')} のピースは出ません`)]
          : [];
      })(),
      notYet(5, '敵の情報の表示'),
    ),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, '進化ルート（このステージ用）'),
      ...party.map(m => {
        if (!m) return h('div', { class: 'route-row' }, h('div', { class: 'empty-slot' }, '空き'));
        const route = routes[m.id] ?? 0;
        const f = formFor(ctx.data, m.id, 'final', route);
        const pick = (r: RouteIndex) => {
          ctx.store.update(d => { (d.evolutionRoutes[stage.id] ??= {})[m.id] = r; });
          ctx.router.refresh();
        };
        return h('div', { class: 'route-block' },
          h('div', { class: 'route-row' },
            monsterIcon(ctx.data, m, { size: 40 }),
            h('div', {}, h('div', {}, m.name), h('small', { 'data-route-name': m.id }, `最終進化：${f.name}（${f.routeLabel}）`)),
          ),
          h('div', { class: 'route-choices' }, ...([0, 1, 2] as const).map(r => {
            const rf = formFor(ctx.data, m.id, 'final', r);
            return h('button', {
              class: r === route ? 'route-choice on' : 'route-choice',
              'data-route': `${m.id}:${r}`,
              onclick: () => pick(r),
            }, h('strong', {}, 'ABC'[r]), h('span', {}, rf.routeLabel ?? ''));
          })),
        );
      }),
      h('p', { class: 'muted' }, 'ルートはステージごとに保存され、次回も引き継がれます。'),
    ),
    ready
      ? h('button', { class: 'btn primary big', id: 'sortie', onclick: () => ctx.router.navigate('battle', { stageId: stage.id }) }, '出撃')
      : h('p', { class: 'notice' }, '編成に空きがあります'),
  ]);
  return { el };
};
