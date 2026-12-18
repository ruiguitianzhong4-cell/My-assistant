// 画面の共通の枠（見出し・戻るボタン・所持通貨）

import { h } from '../dom';
import type { AppContext } from '../context';

export function screen(ctx: AppContext, title: string, body: (Node | null)[], opts: { back?: boolean } = {}): HTMLElement {
  const back = opts.back ?? true;
  const s = ctx.store.save;
  return h('div', { class: 'screen' },
    h('header', { class: 'bar' },
      back ? h('button', { class: 'back', 'aria-label': '戻る', onclick: () => ctx.router.back() || ctx.router.reset('home') }, '‹') : h('span', { class: 'back-space' }),
      h('h1', {}, title),
      h('span', { class: 'wallet', title: 'コイン／ジェム' }, `🪙${s.currency.coin}　💎${s.currency.gem}`),
    ),
    h('main', { class: 'content' }, ...body.filter((n): n is Node => n !== null)),
  );
}

/** まだ作っていない機能の表示（実装済みと誤解されないよう、フェーズを書く） */
export function notYet(phase: number, what: string): HTMLElement {
  return h('div', { class: 'not-yet' }, h('strong', {}, `準備中（フェーズ${phase}で実装）`), h('p', {}, what));
}
