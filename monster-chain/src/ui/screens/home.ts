import { h } from '../dom';
import { screen } from '../components/layout';
import { monsterIcon } from '../components/monsterIcon';
import { activeParty } from '../party';
import type { ScreenFactory, ScreenId } from '../../core/router';
import type { AppContext } from '../context';

const MENU: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'stageSelect', label: 'ステージ', icon: '⚔️' },
  { id: 'party', label: '編成', icon: '👥' },
  { id: 'monsterList', label: 'モンスター', icon: '📖' },
  { id: 'training', label: '育成', icon: '⭐' },
  { id: 'gacha', label: 'ガチャ', icon: '🎁' },
  { id: 'settings', label: '設定', icon: '⚙️' },
];

export const homeScreen: ScreenFactory<AppContext> = ctx => {
  const party = activeParty(ctx);
  const preset = ctx.store.save.presets[ctx.store.save.selectedPreset];
  const el = screen(ctx, 'ホーム', [
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, `出撃編成：${preset.name}`),
      h('div', { class: 'party-row' }, ...party.map(m => m
        ? monsterIcon(ctx.data, m, { size: 52 })
        : h('div', { class: 'empty-slot' }, '空き'))),
    ),
    h('nav', { class: 'menu-grid' }, ...MENU.map(it =>
      h('button', { class: 'menu-btn', 'data-go': it.id, onclick: () => ctx.router.navigate(it.id) },
        h('span', { class: 'menu-icon' }, it.icon), it.label))),
  ], { back: false });
  return { el };
};
