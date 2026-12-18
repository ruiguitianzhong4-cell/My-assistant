// 編成画面：プリセット（最大5つ）の選択・名前の変更・メンバーの入れかえ。
// 同じモンスターは1編成に1体まで（すでに入っているモンスターを選ぶと、場所を入れかえる）。

import { h } from '../dom';
import { screen } from '../components/layout';
import { elementBadge } from '../components/elementBadge';
import { ownedIcon } from '../components/ownedIcon';
import { activeParty } from '../party';
import { progressOf } from '../../systems/growth/growth';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

/** プリセットのスロットにモンスターを入れる（同じ編成にいれば場所を入れかえる） */
export function assignSlot(members: (string | null)[], slot: number, monsterId: string | null): (string | null)[] {
  const next = [...members];
  const from = monsterId ? next.indexOf(monsterId) : -1;
  if (from >= 0) next[from] = next[slot];
  next[slot] = monsterId;
  return next;
}

export const partyScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const s = ctx.store.save;
  const party = activeParty(ctx);
  const preset = s.presets[s.selectedPreset];
  const slot = typeof params.slot === 'number' && params.slot >= 0 && params.slot < party.length ? params.slot : null;
  const select = (i: number | null) => ctx.router.replace('party', i === null ? {} : { slot: i });
  const setMember = (id: string | null) => {
    if (slot === null) return;
    ctx.store.update(d => {
      const p = d.presets[d.selectedPreset];
      p.members = assignSlot(p.members, slot, id);
    });
    select(null);
  };
  const owned = ctx.data.monsterList.filter(m => s.unlockedMonsters.includes(m.id));

  const el = screen(ctx, '編成', [
    h('div', { class: 'tabs' }, ...s.presets.map((p, i) =>
      h('button', {
        class: i === s.selectedPreset ? 'tab on' : 'tab', 'data-preset': i,
        onclick: () => { ctx.store.update(d => { d.selectedPreset = i; }); select(null); },
      }, p.name))),
    h('section', { class: 'card' },
      h('label', { class: 'row' }, '名前：',
        h('input', {
          id: 'preset-name', class: 'text-input', value: preset.name, maxlength: 20,
          onchange: (e: Event) => {
            const v = (e.target as HTMLInputElement).value.trim().slice(0, 20);
            if (v) ctx.store.update(d => { d.presets[d.selectedPreset].name = v; });
            ctx.router.refresh();
          },
        })),
      h('p', { class: 'muted small' }, '枠をタップして、入れるモンスターを選びます。'),
      ...party.map((m, i) => h('button', {
        class: `slot-row${slot === i ? ' on' : ''}`, 'data-slot': i,
        onclick: () => select(slot === i ? null : i),
      },
        h('span', { class: 'slot-no' }, `${i + 1}`),
        m ? ownedIcon(ctx, m, 44) : h('div', { class: 'empty-slot' }, '空き'),
        h('span', {}, m ? m.name : '—'),
        m ? elementBadge(ctx.data, m.element) : null,
        m ? h('small', { class: 'push muted' }, `Lv.${progressOf(s, m.id).level}`) : null,
      )),
      party.some(m => m === null) ? h('p', { class: 'notice', id: 'party-incomplete' }, '5体そろわないと出撃できません') : null,
    ),
    slot !== null ? h('section', { class: 'card', id: 'picker' },
      h('div', { class: 'card-title' }, `${slot + 1}番目に入れるモンスター`),
      h('div', { class: 'mon-grid' }, ...owned.map(m => {
        const at = preset.members.indexOf(m.id);
        return h('button', { class: `mon-cell${at === slot ? ' on' : ''}`, 'data-pick': m.id, onclick: () => setMember(m.id) },
          ownedIcon(ctx, m, 52),
          h('span', { class: 'mon-name' }, m.name),
          at >= 0 && at !== slot ? h('small', { class: 'muted' }, `${at + 1}番目と交代`) : null,
        );
      })),
      party[slot] ? h('button', { class: 'btn', id: 'slot-clear', onclick: () => setMember(null) }, 'はずす') : null,
    ) : null,
  ].filter((n): n is HTMLElement => n !== null));
  return { el };
};
