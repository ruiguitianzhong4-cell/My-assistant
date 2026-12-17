// 編成画面。プリセットの切りかえだけ動く。メンバーの入れかえはフェーズ6で実装する。

import { h } from '../dom';
import { screen, notYet } from '../components/layout';
import { monsterIcon } from '../components/monsterIcon';
import { activeParty } from '../party';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const partyScreen: ScreenFactory<AppContext> = ctx => {
  const s = ctx.store.save;
  const party = activeParty(ctx);
  const el = screen(ctx, '編成', [
    h('div', { class: 'tabs' }, ...s.presets.map((p, i) =>
      h('button', {
        class: i === s.selectedPreset ? 'tab on' : 'tab', 'data-preset': i,
        onclick: () => { ctx.store.update(d => { d.selectedPreset = i; }); ctx.router.refresh(); },
      }, p.name))),
    h('section', { class: 'card' },
      ...party.map((m, i) => h('div', { class: 'route-row' },
        h('span', { class: 'slot-no' }, `${i + 1}`),
        m ? monsterIcon(ctx.data, m, { size: 44 }) : h('div', { class: 'empty-slot' }, '空き'),
        h('span', {}, m ? m.name : '—'),
      )),
    ),
    notYet(6, '編成メンバーの入れかえ・プリセット名の変更'),
  ]);
  return { el };
};
