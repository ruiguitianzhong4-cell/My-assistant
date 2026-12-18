import { h } from '../dom';
import { screen } from '../components/layout';
import { elementBadge } from '../components/elementBadge';
import { monsterIcon, monsterPortrait } from '../components/monsterIcon';
import { formFor } from '../../data/registry';
import type { MonsterForm } from '../../data/types';
import { ownedIcon } from '../components/ownedIcon';
import { equippedSkin } from '../../systems/growth/skins';
import { unlockCard } from './training';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

const RARITY = { common: 'コモン', rare: 'レア', legend: 'レジェンド' } as const;

export const monsterDetailScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const m = ctx.data.monsters.get(String(params.monsterId));
  if (!m) return { el: screen(ctx, '図鑑', [h('p', {}, 'モンスターが見つかりません')]) };
  const s = ctx.store.save;
  const locked = !s.unlockedMonsters.includes(m.id);

  if (locked) {
    return { el: screen(ctx, '図鑑', [
      h('section', { class: 'card center' },
        monsterIcon(ctx.data, m, { size: 96, locked: true }),
        h('h2', {}, `No.${String(m.no).padStart(3, '0')}　？？？`),
        h('p', { class: 'muted' }, 'まだ仲間になっていません'),
        unlockCard(ctx, m, () => ctx.router.refresh()),
      ),
    ]) };
  }

  const prog = s.monsters[m.id] ?? { mastery: 0, level: 1 };
  const skillOf = (f: MonsterForm) => ctx.data.skills.get(f.skillId)!;
  const formCard = (f: MonsterForm) => h('div', { class: 'form-card' },
    monsterPortrait(ctx.data, m, f, 72),
    h('div', { class: 'form-name' }, f.name),
    f.routeLabel ? h('div', { class: 'route-label' }, f.routeLabel) : null,
    h('small', {}, `攻${f.attack} / HP${f.hp}`),
    h('small', {}, `${skillOf(f).name} ×${f.skillPower}`),
  );

  const baby = formFor(ctx.data, m.id, 'baby');
  const adult = formFor(ctx.data, m.id, 'adult');
  const finals = ([0, 1, 2] as const).map(r => formFor(ctx.data, m.id, 'final', r));

  const el = screen(ctx, '図鑑', [
    h('section', { class: 'card center' },
      monsterPortrait(ctx.data, m, adult, 120, equippedSkin(ctx.data, s, m.id)),
      h('h2', {}, m.name, ' ', ownedIcon(ctx, m, 28)),
      h('div', { class: 'row center' }, elementBadge(ctx.data, m.element), h('span', { class: `rarity ${m.rarity}` }, RARITY[m.rarity])),
      h('p', {}, m.description),
      h('dl', { class: 'props' },
        h('dt', {}, 'モチーフ'), h('dd', {}, m.motif),
        h('dt', {}, '性格'), h('dd', {}, m.personality),
        h('dt', {}, '得意'), h('dd', {}, m.specialty),
        h('dt', {}, 'スキル'), h('dd', {}, `${skillOf(adult).name}：${skillOf(adult).description}`),
        h('dt', {}, '熟練度'), h('dd', { 'data-mastery': '' }, String(prog.mastery)),
        h('dt', {}, '専用レベル'), h('dd', {}, `Lv.${prog.level}`),
        h('dt', {}, '欠片'), h('dd', {}, String(s.shards[m.id] ?? 0)),
      ),
      h('button', { class: 'btn', id: 'to-training', onclick: () => ctx.router.navigate('training', { monsterId: m.id }) }, '育成へ'),
    ),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, '進化（能力値は仮）'),
      h('div', { class: 'evo-tree' },
        h('div', { class: 'evo-row' }, formCard(baby), h('div', { class: 'arrow' }, '→'), formCard(adult)),
        h('div', { class: 'arrow' }, '↓ 最終進化は3ルートから選ぶ'),
        h('div', { class: 'finals' }, ...finals.map(formCard)),
      ),
    ),
  ]);
  return { el };
};
