import { h } from '../dom';
import { screen } from '../components/layout';
import { SAVE_VERSION } from '../../save/schema';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const APP_VERSION = '0.9.0（絵と音の差し替え）';

export const settingsScreen: ScreenFactory<AppContext> = ctx => {
  const st = ctx.store.save.settings;
  // 動かしている間も音量がすぐ変わる。離したら保存して、効果音はためしに鳴らす
  const slider = (id: string, label: string, value: number, set: (v: number) => void, sample?: () => void) =>
    h('label', { class: 'setting' }, h('span', {}, label),
      h('input', { type: 'range', id, min: 0, max: 100, step: 5, value: Math.round(value * 100),
        oninput: (e: Event) => ctx.sound.previewVolume(id === 'bgm' ? 'bgm' : 'se', Number((e.target as HTMLInputElement).value) / 100),
        onchange: (e: Event) => { set(Number((e.target as HTMLInputElement).value) / 100); ctx.sound.applySettings(); sample?.(); } }));

  const el = screen(ctx, '設定', [
    h('section', { class: 'card' },
      slider('bgm', 'BGM 音量', st.bgmVolume, v => ctx.store.update(d => { d.settings.bgmVolume = v; })),
      slider('se', '効果音 音量', st.seVolume, v => ctx.store.update(d => { d.settings.seVolume = v; }), () => ctx.sound.play('clear')),
      h('label', { class: 'setting' }, h('span', {}, '振動'),
        h('input', { type: 'checkbox', id: 'vibration', checked: st.vibration,
          onchange: (e: Event) => {
            ctx.store.update(d => { d.settings.vibration = (e.target as HTMLInputElement).checked; });
            ctx.sound.vibrate(80);
          } })),
      h('div', { class: 'row' },
        h('span', { class: 'muted' }, '音のテスト：'),
        h('button', { class: 'btn small', id: 'test-se', 'data-silent': '', onclick: () => ctx.sound.play('win') }, '効果音'),
        h('button', { class: 'btn small', id: 'test-cry', 'data-silent': '', onclick: () => ctx.sound.cry('volg', 'fire', 'final') }, '鳴き声')),
      ctx.sound.available ? null : h('p', { class: 'muted', id: 'no-audio' }, '※ この端末・ブラウザでは音を出せません'),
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
