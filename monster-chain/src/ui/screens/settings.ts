import { h } from '../dom';
import { screen } from '../components/layout';
import { SAVE_VERSION } from '../../save/schema';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const APP_VERSION = '0.5.0（フェーズ5）';

export const settingsScreen: ScreenFactory<AppContext> = ctx => {
  const st = ctx.store.save.settings;
  const slider = (id: string, label: string, value: number, set: (v: number) => void) =>
    h('label', { class: 'setting' }, h('span', {}, label),
      h('input', { type: 'range', id, min: 0, max: 100, step: 5, value: Math.round(value * 100),
        onchange: (e: Event) => set(Number((e.target as HTMLInputElement).value) / 100) }));

  const el = screen(ctx, '設定', [
    h('section', { class: 'card' },
      slider('bgm', 'BGM 音量', st.bgmVolume, v => ctx.store.update(d => { d.settings.bgmVolume = v; })),
      slider('se', '効果音 音量', st.seVolume, v => ctx.store.update(d => { d.settings.seVolume = v; })),
      h('label', { class: 'setting' }, h('span', {}, '振動'),
        h('input', { type: 'checkbox', id: 'vibration', checked: st.vibration,
          onchange: (e: Event) => ctx.store.update(d => { d.settings.vibration = (e.target as HTMLInputElement).checked; }) })),
      h('p', { class: 'muted' }, '※ 音はまだ鳴りません（BGM・効果音はフェーズ8で実装）'),
    ),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, 'データ'),
      h('button', { class: 'btn danger', id: 'reset-save', onclick: () => {
        if (!confirm('セーブデータをすべて消して最初からにします。よろしいですか？')) return;
        ctx.store.resetAll();
        ctx.router.reset('title');
      } }, 'セーブデータを消去'),
      ctx.store.lastSaveFailed ? h('p', { class: 'notice' }, '保存に失敗しました（端末の空き容量を確認してください）') : null,
    ),
    h('p', { class: 'muted center' }, `バージョン ${APP_VERSION}／セーブ形式 v${SAVE_VERSION}`),
  ]);
  return { el };
};
