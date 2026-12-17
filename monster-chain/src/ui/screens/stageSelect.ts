import { h } from '../dom';
import { screen } from '../components/layout';
import { elementBadge } from '../components/elementBadge';
import { BALANCE, DIFFICULTIES } from '../../data/balance';
import { isAreaUnlocked } from '../../systems/stage/progress';
import { DIFF_NAME } from './evolutionRoute';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';


export const stageSelectScreen: ScreenFactory<AppContext> = ctx => {
  const s = ctx.store.save;
  const body = ctx.data.areas.map(area => !isAreaUnlocked(s, area)
    ? h('section', { class: 'area locked', 'data-area': area.id }, h('h2', {}, `${area.name}（未解放）`),
      h('p', { class: 'muted' }, '前のエリアの大型ボスを倒すと解放されます'))
    : h('section', { class: 'area', 'data-area': area.id },
    h('h2', {}, area.name),
    ...area.stageIds.map(id => {
      const st = ctx.data.stages.get(id)!;
      const unlocked = s.unlockedStages.includes(id);
      const clears = s.stageClears[id] ?? {};
      const boss = st.kind === 'bigBoss';
      return h('button', {
        class: `stage-card${boss ? ' boss' : ''}${unlocked ? '' : ' locked'}`,
        'data-stage': id,
        disabled: !unlocked,
        onclick: () => ctx.router.navigate('evolutionRoute', { stageId: id }),
      },
        h('div', { class: 'stage-head' },
          h('span', { class: 'stage-no' }, boss ? 'BOSS' : `${st.order}`),
          h('span', { class: 'stage-name' }, unlocked ? st.name : '？？？（未解放）'),
        ),
        unlocked ? h('div', { class: 'stage-meta' },
          h('span', {}, boss ? `1戦・${BALANCE.battle.timeLimitSec.bigBoss}秒` : `${st.battleCount}連戦・各${BALANCE.battle.timeLimitSec.normal}秒`),
          h('span', { class: 'els' }, ...st.elements.map(e => elementBadge(ctx.data, e))),
        ) : null,
        unlocked ? h('div', { class: 'clears' }, ...DIFFICULTIES.map(dif =>
          h('span', { class: clears[dif] ? 'clear on' : 'clear' }, `${DIFF_NAME[dif]}${clears[dif] ? '★' : '☆'}`))) : null,
      );
    }),
  ));
  return { el: screen(ctx, 'ステージ選択', body) };
};
