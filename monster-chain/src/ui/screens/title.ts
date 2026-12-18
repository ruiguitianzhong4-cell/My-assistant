import { h } from '../dom';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

const STATUS_TEXT: Record<string, string | null> = {
  new: null,
  loaded: null,
  restoredFromBackup: 'セーブデータが読めなかったため、1つ前のセーブから復元しました。',
  resetCorrupt: 'セーブデータが壊れていたため、新しく始めます。',
};

export const titleScreen: ScreenFactory<AppContext> = ctx => {
  const notice = STATUS_TEXT[ctx.store.loadStatus];
  const start = () => ctx.router.reset('home');
  const el = h('div', { class: 'screen title-screen', onclick: start },
    h('div', { class: 'title-logo' },
      h('div', { class: 'title-sub' }, 'MONSTER CHAIN PUZZLE'),
      h('h1', {}, 'モンスター連鎖パズル'),
      h('div', { class: 'title-tag' }, '（仮タイトル）'),
      h('div', { class: 'title-pieces' }, ...[...ctx.data.elements.values()].map((e, i) =>
        h('span', { style: `background:${e.color};color:${e.color};animation-delay:${i * 0.15}s` }))),
    ),
    notice ? h('p', { class: 'notice' }, notice) : null,
    h('button', { class: 'btn primary big', id: 'start' }, 'タップしてスタート'),
  );
  return { el };
};
