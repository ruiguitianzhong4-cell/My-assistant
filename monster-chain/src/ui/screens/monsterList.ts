import { h } from '../dom';
import { screen } from '../components/layout';
import { monsterIcon } from '../components/monsterIcon';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const monsterListScreen: ScreenFactory<AppContext> = ctx => {
  const s = ctx.store.save;
  const owned = s.unlockedMonsters.length;
  const el = screen(ctx, 'モンスター', [
    h('p', { class: 'muted' }, `所持 ${owned} / ${ctx.data.monsterList.length}`),
    h('div', { class: 'mon-grid' }, ...ctx.data.monsterList.map(m => {
      const locked = !s.unlockedMonsters.includes(m.id);
      return h('button', {
        class: `mon-cell${locked ? ' locked' : ''}`, 'data-monster': m.id,
        onclick: () => ctx.router.navigate('monsterDetail', { monsterId: m.id }),
      },
        monsterIcon(ctx.data, m, { size: 60, locked }),
        h('span', { class: 'mon-no' }, `No.${String(m.no).padStart(3, '0')}`),
        h('span', { class: 'mon-name' }, locked ? '？？？' : m.name),
      );
    })),
  ]);
  return { el };
};
