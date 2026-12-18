// 育成画面：所持モンスターの熟練度（ルート・開始進化段階の解放）と専用レベル、欠片によるモンスター解放。
// monsterId を渡すとそのモンスターの育成、なければ一覧。

import { h } from '../dom';
import { screen } from '../components/layout';
import { monsterIcon } from '../components/monsterIcon';
import { ownedIcon } from '../components/ownedIcon';
import { STAGE_NAME } from './evolutionRoute';
import { formFor } from '../../data/registry';
import { BALANCE } from '../../data/balance';
import { GROWTH, LEVEL_MILESTONES } from '../../data/provisional/growth';
import {
  canUnlock, checkLevelUp, levelUp, progressOf, shardSources, startStageChecks, startStageOf, unlockMonster, unlockShardCost,
} from '../../systems/growth/growth';
import type { MonsterBase } from '../../data/types';
import { equipSkin, ownedSkins } from '../../systems/growth/skins';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

const MAX_LEVEL = BALANCE.growth.maxExclusiveLevel;
const LEVEL_REASON = { max: 'レベルは最大です', coin: 'コインが足りません', shards: '欠片が足りません', locked: 'まだ仲間になっていません' } as const;

/** 欠片で仲間にするカード（一覧・図鑑で使う） */
export function unlockCard(ctx: AppContext, m: MonsterBase, onDone: () => void): HTMLElement {
  const s = ctx.store.save;
  const have = s.shards[m.id] ?? 0;
  const need = unlockShardCost(ctx.data, m.id);
  const sources = shardSources(ctx.data, m.id).map(id => ctx.data.stages.get(id)!.name);
  return h('div', { class: 'unlock-card', 'data-unlock-card': m.id },
    h('div', { class: 'meter thin' }, h('div', { class: 'meter-fill energy', style: `width:${Math.min(100, (have / need) * 100)}%` })),
    h('small', {}, `欠片 ${have} / ${need}`),
    sources.length ? h('small', { class: 'muted' }, `入手：${sources.join('・')}のクリア`) : null,
    h('button', {
      class: 'btn primary', 'data-unlock': m.id, disabled: !canUnlock(s, ctx.data, m.id),
      onclick: () => {
        ctx.store.update(d => { if (unlockMonster(d, ctx.data, m.id)) ctx.sound.play('unlock'); });
        onDone();
      },
    }, '欠片を使って仲間にする'),
  );
}

function listView(ctx: AppContext): HTMLElement {
  const s = ctx.store.save;
  const owned = ctx.data.monsterList.filter(m => s.unlockedMonsters.includes(m.id));
  const locked = ctx.data.monsterList.filter(m => !s.unlockedMonsters.includes(m.id) && (s.shards[m.id] ?? 0) > 0);
  return screen(ctx, '育成', [
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, '所持モンスター'),
      ...owned.map(m => {
        const p = progressOf(s, m.id);
        const lv = checkLevelUp(s, m.id);
        return h('button', { class: 'slot-row', 'data-train': m.id, onclick: () => ctx.router.navigate('training', { monsterId: m.id }) },
          ownedIcon(ctx, m, 40), h('span', {}, m.name),
          lv.ok ? h('span', { class: 'badge-new' }, 'Lv UP可') : null,
          h('small', { class: 'push muted' }, `熟練度 ${p.mastery}　Lv.${p.level}　欠片 ${s.shards[m.id] ?? 0}`));
      }),
    ),
    locked.length ? h('section', { class: 'card', id: 'locked-list' },
      h('div', { class: 'card-title' }, '欠片を集めているモンスター'),
      ...locked.map(m => h('div', { class: 'route-block' },
        h('div', { class: 'route-row' }, monsterIcon(ctx.data, m, { size: 40 }), h('span', {}, m.name)),
        unlockCard(ctx, m, () => ctx.router.refresh()),
      )),
    ) : h('p', { class: 'muted' }, 'ステージをクリアすると、まだ仲間にいないモンスターの欠片が手に入ります。'),
  ]);
}

/** スキンの着せかえ（見た目だけ。能力は変わらない） */
function skinCard(ctx: AppContext, m: MonsterBase): HTMLElement {
  const s = ctx.store.save;
  const owned = ownedSkins(ctx.data, s, m.id);
  const cur = s.equippedSkins[m.id] ?? null;
  const wear = (id: string | null) => { ctx.store.update(d => { equipSkin(ctx.data, d, m.id, id); }); ctx.router.refresh(); };
  const choice = (id: string | null, label: string, icon: Node) => h('button', {
    class: cur === id ? 'route-choice on' : 'route-choice', 'data-skin': id ?? 'none', onclick: () => wear(id),
  }, icon, h('span', {}, label));
  return h('section', { class: 'card', id: 'skin-card' },
    h('div', { class: 'card-title' }, 'スキン（見た目だけ。能力は変わりません）'),
    h('div', { class: 'route-choices' },
      choice(null, '通常', monsterIcon(ctx.data, m, { size: 40 })),
      ...owned.map(sk => choice(sk.id, sk.name, monsterIcon(ctx.data, m, { size: 40, skin: sk })))),
    owned.length === 0 ? h('p', { class: 'muted small' }, 'スキンはガチャか、専用レベル15の報酬で手に入ります。') : null,
    h('p', { class: 'muted small' }, '盤面のピースは属性を見分けやすくするため、スキンでは変わりません。'),
  );
}

function detailView(ctx: AppContext, m: MonsterBase, msg: string): HTMLElement {
  const s = ctx.store.save;
  const p = progressOf(s, m.id);
  const checks = startStageChecks(s, m.id);
  const lv = checkLevelUp(s, m.id);
  const cost = lv.cost;
  const mark = (ok: boolean) => h('span', { class: ok ? 'ok-mark' : 'ng-mark' }, ok ? '✓' : '・');
  let message = '';

  const doLevelUp = () => {
    ctx.store.update(d => {
      const r = levelUp(d, m.id, ctx.data);
      if (r) ctx.sound.play('levelUp');
      if (r) message = `Lv.${r.level} になりました！　💎${r.reward.gem}${r.milestone ? `　新機能：${r.milestone.label}` : ''}${r.reward.skinId ? `（${ctx.data.skins.get(r.reward.skinId)!.name}）` : ''}`;
    });
    ctx.router.replace('training', { monsterId: m.id, msg: message });
  };

  return screen(ctx, '育成', [
    h('section', { class: 'card center' },
      ownedIcon(ctx, m, 88),
      h('h2', {}, m.name),
      h('p', {}, `専用レベル `, h('strong', { id: 'level' }, `Lv.${p.level}`), ` / ${MAX_LEVEL}　熟練度 `, h('strong', { id: 'mastery' }, String(p.mastery))),
    ),
    h('section', { class: 'card', id: 'mastery-card' },
      h('div', { class: 'card-title' }, '熟練度（バトルに参加すると増える）'),
      ...([1, 2] as const).map(r => {
        const ok = p.mastery >= GROWTH.routeMastery[r];
        return h('div', { class: 'req-row', 'data-route-req': r }, mark(ok),
          `ルート${'ABC'[r]}「${formFor(ctx.data, m.id, 'final', r).name}」：熟練度${GROWTH.routeMastery[r]}`);
      }),
      ...checks.map(c => h('div', { class: 'req-row', 'data-start-req': c.req.stage }, mark(c.masteryOk && c.accountOk),
        `${STAGE_NAME[c.req.stage]}から開始：熟練度${c.req.mastery}`, mark(c.masteryOk),
        `＋「${ctx.data.stages.get(c.req.clearedStage)!.name}」クリア`, mark(c.accountOk))),
      h('p', { class: 'muted small', id: 'start-stage' }, `いまの開始進化段階：${STAGE_NAME[startStageOf(s, m.id)]}`),
    ),
    h('section', { class: 'card', id: 'level-card' },
      h('div', { class: 'card-title' }, '専用レベル（能力値は上がりません。報酬と機能の解放）'),
      cost ? h('p', {}, `次のレベルに必要：🪙${cost.coin}（所持 ${s.currency.coin}）・欠片${cost.shards}（所持 ${s.shards[m.id] ?? 0}）`) : null,
      p.level < MAX_LEVEL ? h('p', { class: 'muted small' }, `Lv.${p.level + 1} の報酬：💎${GROWTH.levelReward(p.level + 1).gem}`) : null,
      h('button', { class: 'btn primary big', id: 'level-up', disabled: !lv.ok, onclick: doLevelUp },
        lv.ok ? 'レベルアップ' : LEVEL_REASON[lv.reason]),
      msg ? h('p', { class: 'notice good', id: 'level-msg' }, msg) : null,
      h('div', { class: 'milestones' }, ...LEVEL_MILESTONES.map(ms => h('div', { class: 'req-row', 'data-milestone': ms.level },
        mark(p.level >= ms.level), `Lv.${ms.level}：${ms.label}`))),
    ),
    skinCard(ctx, m),
  ]);
}

export const trainingScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const m = params.monsterId ? ctx.data.monsters.get(String(params.monsterId)) : undefined;
  if (m && ctx.store.save.unlockedMonsters.includes(m.id)) return { el: detailView(ctx, m, typeof params.msg === 'string' ? params.msg : '') };
  return { el: listView(ctx) };
};
