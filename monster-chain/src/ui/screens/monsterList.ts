import { h } from '../dom';
import { screen } from '../components/layout';
import { monsterIcon } from '../components/monsterIcon';
import { ownedIcon } from '../components/ownedIcon';
import { canUnlock, unlockShardCost } from '../../systems/growth/growth';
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
        locked ? monsterIcon(ctx.data, m, { size: 60, locked }) : ownedIcon(ctx, m, 60),
        h('span', { class: 'mon-no' }, `No.${String(m.no).padStart(3, '0')}`),
        h('span', { class: 'mon-name' }, locked ? '？？？' : m.name),
        locked && (s.shards[m.id] ?? 0) > 0
          ? h('small', { class: canUnlock(s, ctx.data, m.id) ? 'shard-count ready' : 'shard-count' },
            canUnlock(s, ctx.data, m.id) ? '仲間にできる！' : `欠片 ${s.shards[m.id]}/${unlockShardCost(ctx.data, m.id)}`)
          : null,
      );
    })),
  ]);
  return { el };
};
