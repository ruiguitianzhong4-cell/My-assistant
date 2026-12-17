import { h } from '../dom';
import { screen, notYet } from '../components/layout';
import { monsterIcon } from '../components/monsterIcon';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const trainingScreen: ScreenFactory<AppContext> = ctx => {
  const s = ctx.store.save;
  const owned = ctx.data.monsterList.filter(m => s.unlockedMonsters.includes(m.id));
  return {
    el: screen(ctx, '育成', [
      h('section', { class: 'card' },
        h('div', { class: 'card-title' }, '所持モンスター（熟練度・専用レベル）'),
        ...owned.map(m => {
          const p = s.monsters[m.id] ?? { mastery: 0, level: 1 };
          return h('div', { class: 'route-row' }, monsterIcon(ctx.data, m, { size: 40 }), h('span', {}, m.name),
            h('small', { class: 'push' }, `熟練度 ${p.mastery}　Lv.${p.level}　欠片 ${s.shards[m.id] ?? 0}`));
        }),
      ),
      notYet(6, '熟練度・専用レベルの獲得と報酬、開始進化段階の解放'),
    ]),
  };
};
