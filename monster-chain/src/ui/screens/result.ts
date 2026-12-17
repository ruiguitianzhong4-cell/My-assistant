import { h } from '../dom';
import { screen, notYet } from '../components/layout';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const resultScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const win = params.win === true;
  const el = screen(ctx, 'リザルト', [
    h('section', { class: 'card center' },
      h('h2', { class: win ? 'win' : 'lose' }, win ? 'クリア！' : '敗北…'),
      h('p', { class: 'muted' }, '（デバッグ用の仮の結果です。クリア状況は保存されません）'),
      notYet(5, '報酬・クリア記録・ステージ解放'),
    ),
    h('button', { class: 'btn primary big', id: 'to-stages', onclick: () => { ctx.router.reset('home'); ctx.router.navigate('stageSelect'); } }, 'ステージ選択へ'),
    h('button', { class: 'btn big', id: 'to-home', onclick: () => ctx.router.reset('home') }, 'ホームへ'),
  ], { back: false });
  return { el };
};
