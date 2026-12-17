// バトル画面の仮置き。パズルはフェーズ2、戦闘はフェーズ3で実装する。
// 画面遷移を確かめるため、デバッグ用の「仮で勝つ／負ける」ボタンだけ置く（結果は保存しない）。

import { h } from '../dom';
import { notYet } from '../components/layout';
import { monsterIcon } from '../components/monsterIcon';
import { activeParty } from '../party';
import { BALANCE } from '../../data/balance';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const battleScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const stage = ctx.data.stages.get(String(params.stageId));
  const party = activeParty(ctx);
  const finish = (win: boolean) => ctx.router.replace('result', { stageId: stage?.id, win });
  const { cols, rows } = BALANCE.board;

  const el = h('div', { class: 'screen battle-screen' },
    h('div', { class: 'battle-top' },
      h('div', { class: 'battle-info' }, stage?.name ?? '?'),
      h('div', { class: 'party-row' }, ...party.map(m => (m ? monsterIcon(ctx.data, m, { size: 44 }) : null))),
      notYet(3, '敵・HP・タイマー・スキル'),
    ),
    h('div', { class: 'board-placeholder', style: `aspect-ratio:${cols}/${rows}` },
      h('span', {}, `${cols}×${rows} 盤面`), notYet(2, 'なぞって消すパズル')),
    h('div', { class: 'debug-row' },
      h('span', { class: 'muted' }, 'デバッグ用：'),
      h('button', { class: 'btn', id: 'debug-win', onclick: () => finish(true) }, '仮で勝つ'),
      h('button', { class: 'btn', id: 'debug-lose', onclick: () => finish(false) }, '仮で負ける'),
    ),
  );
  return { el };
};
