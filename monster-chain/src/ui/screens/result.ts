import { h } from '../dom';
import { screen, notYet } from '../components/layout';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

const TEXT = {
  win: { title: '勝利！', cls: 'win' },
  lose: { title: '敗北…', cls: 'lose' },
  timeout: { title: '時間切れ…', cls: 'lose' },
} as const;

export const resultScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const outcome = (params.outcome as keyof typeof TEXT) in TEXT ? (params.outcome as keyof typeof TEXT) : 'lose';
  const t = TEXT[outcome];
  const stage = ctx.data.stages.get(String(params.stageId));
  const el = screen(ctx, 'リザルト', [
    h('section', { class: 'card center' },
      h('h2', { class: t.cls, id: 'outcome' }, t.title),
      stage ? h('p', {}, `${stage.name}　第1戦`) : null,
      params.defeated !== undefined ? h('p', { class: 'muted' }, `倒した敵：${params.defeated}体　残り時間：${params.timeLeft}秒`) : null,
      h('p', { class: 'muted' }, 'いまは各ステージの第1戦だけを戦います。クリア状況は保存されません。'),
      notYet(5, '3連戦・報酬・クリア記録・ステージ解放'),
    ),
    h('button', { class: 'btn primary big', id: 'retry', onclick: () => ctx.router.replace('battle', { stageId: params.stageId }) }, 'もう一度'),
    h('button', { class: 'btn big', id: 'to-stages', onclick: () => { ctx.router.reset('home'); ctx.router.navigate('stageSelect'); } }, 'ステージ選択へ'),
    h('button', { class: 'btn big', id: 'to-home', onclick: () => ctx.router.reset('home') }, 'ホームへ'),
  ], { back: false });
  return { el };
};
