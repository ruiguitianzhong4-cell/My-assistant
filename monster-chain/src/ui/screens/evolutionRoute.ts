// 出撃準備：ステージ情報（出現属性・敵）の確認、難易度、進化ルートの設定、出撃。

import { h } from '../dom';
import { screen } from '../components/layout';
import { elementBadge } from '../components/elementBadge';
import { enemyIcon } from '../components/monsterIcon';
import { activeParty } from '../party';
import { startStageRun } from '../stageRun';
import { abilityText, counterText, RANK_NAME, specialEffectText } from '../text/enemyText';
import { formFor } from '../../data/registry';
import type { Difficulty, EnemyDef, RouteIndex } from '../../data/types';
import { BALANCE, DIFFICULTIES } from '../../data/balance';
import { canChallenge, isCleared } from '../../systems/stage/progress';
import { effectiveRoute, isRouteUnlocked, startStageOf } from '../../systems/growth/growth';
import { GROWTH } from '../../data/provisional/growth';
import { ownedIcon } from '../components/ownedIcon';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const STAGE_NAME = { baby: '幼体', adult: '成体', final: '最終進化' } as const;
export const DIFF_NAME: Record<Difficulty, string> = { normal: 'ノーマル', hard: 'ハード' };
const BATTLE_NAME = ['第1戦（通常敵）', '第2戦（強敵）', '第3戦（ステージボス）'];

function enemyLine(ctx: AppContext, e: EnemyDef): HTMLElement {
  return h('div', { class: 'enemy-line', 'data-enemy-info': e.id },
    enemyIcon(ctx.data, e, 36),
    h('div', {},
      h('div', {}, e.name, ' ', elementBadge(ctx.data, e.element), h('small', { class: 'muted' }, `　${RANK_NAME[e.rank]}`)),
      e.ability ? h('small', { class: 'ability' }, abilityText(e.ability)) : null,
      ...(e.specials ?? []).map(sp => h('small', { class: 'ability special' },
        `特殊攻撃「${sp.name}」${specialEffectText(sp)}／阻止：${counterText(sp.counter)}`)),
    ),
  );
}

export const evolutionRouteScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const stage = ctx.data.stages.get(String(params.stageId));
  if (!stage) return { el: screen(ctx, '出撃準備', [h('p', {}, 'ステージが見つかりません')]) };
  const save = ctx.store.save;
  const routes = save.evolutionRoutes[stage.id] ?? {};
  const party = activeParty(ctx);
  const ready = party.every(m => m !== null);
  const boss = stage.kind === 'bigBoss';
  const wanted = DIFFICULTIES.includes(params.difficulty as Difficulty) ? params.difficulty as Difficulty : 'normal';
  const difficulty: Difficulty = canChallenge(save, stage.id, wanted) ? wanted : 'normal';
  const members = party.filter(m => m !== null);
  const outside = members.filter(m => !stage.elements.includes(m.element));
  const missing = stage.elements.filter(e => !members.some(m => m.element === e));
  const d = BALANCE.difficulty[difficulty];

  const el = screen(ctx, '出撃準備', [
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, stage.name),
      h('p', {}, boss ? `大型ボス戦（1戦・${BALANCE.battle.timeLimitSec.bigBoss}秒）` : `${stage.battleCount}連戦（各${BALANCE.battle.timeLimitSec.normal}秒）`),
      h('div', { class: 'row' }, '出現属性：', ...stage.elements.map(e => elementBadge(ctx.data, e))),
      h('p', { class: 'muted small' }, '出現属性の割合は均等です。同じ属性のモンスターが複数いると、その属性のピースを分け合います。'),
      outside.length ? h('p', { class: 'notice', id: 'absent-pieces' }, `このステージでは ${outside.map(m => m.name).join('・')} のピースは出ません`) : null,
      missing.length ? h('p', { class: 'notice', id: 'element-pieces' },
        `編成にいない属性（${missing.map(e => ctx.data.elements.get(e)!.name).join('・')}）のピースも出ます。攻撃はしませんが、消すとエネルギーがたまります`) : null,
    ),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, '難易度'),
      h('div', { class: 'route-choices' }, ...DIFFICULTIES.map(dif => {
        const ok = canChallenge(save, stage.id, dif);
        return h('button', {
          class: dif === difficulty ? 'route-choice on' : 'route-choice',
          'data-difficulty': dif,
          disabled: !ok,
          onclick: () => ctx.router.replace('evolutionRoute', { stageId: stage.id, difficulty: dif }),
        }, h('strong', {}, DIFF_NAME[dif]), h('span', {}, ok ? (isCleared(save, stage.id, dif) ? 'クリア済み★' : '未クリア') : 'ノーマルクリアで解放'));
      })),
      h('p', { class: 'muted small', id: 'difficulty-info' },
        `敵HP×${d.enemyHp}・敵攻撃力×${d.enemyAttack}・報酬×${d.reward}　初回クリア報酬：💎${stage.clearReward.firstClearGem}`),
    ),
    h('section', { class: 'card', id: 'enemy-info' },
      h('div', { class: 'card-title' }, '出現する敵'),
      ...ctx.data.encounters[stage.id].map((enc, i) => h('div', { class: 'encounter' },
        h('div', { class: 'enc-title' }, boss ? '大型ボス戦' : BATTLE_NAME[i] ?? `第${i + 1}戦`),
        ...enc.fixed.map(id => enemyLine(ctx, ctx.data.enemies.get(id)!)),
        enc.pick ? h('div', { class: 'enc-random' },
          h('small', { class: 'muted' }, `${enc.fixed.length ? 'ほかに' : ''}次の中からランダムで${enc.pick}体`),
          ...(enc.pool ?? []).map(id => enemyLine(ctx, ctx.data.enemies.get(id)!))) : null,
      )),
    ),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, '進化ルート（このステージ用）'),
      ...party.map(m => {
        if (!m) return h('div', { class: 'route-row' }, h('div', { class: 'empty-slot' }, '空き'));
        const route = effectiveRoute(save, m.id, routes[m.id]);
        const f = formFor(ctx.data, m.id, 'final', route);
        const start = startStageOf(save, m.id);
        const pick = (r: RouteIndex) => {
          ctx.store.update(dr => { (dr.evolutionRoutes[stage.id] ??= {})[m.id] = r; });
          ctx.router.refresh();
        };
        return h('div', { class: 'route-block' },
          h('div', { class: 'route-row' },
            ownedIcon(ctx, m, 40),
            h('div', {}, h('div', {}, m.name), h('small', { 'data-route-name': m.id }, `最終進化：${f.name}（${f.routeLabel}）`),
              h('small', { class: 'muted start-stage', 'data-start-stage': m.id }, `　開始：${STAGE_NAME[start]}`)),
          ),
          h('div', { class: 'route-choices' }, ...([0, 1, 2] as const).map(r => {
            const rf = formFor(ctx.data, m.id, 'final', r);
            const open = isRouteUnlocked(save, m.id, r);
            return h('button', {
              class: r === route ? 'route-choice on' : open ? 'route-choice' : 'route-choice locked',
              'data-route': `${m.id}:${r}`,
              disabled: !open,
              onclick: () => pick(r),
            }, h('strong', {}, 'ABC'[r]), h('span', {}, open ? rf.routeLabel ?? '' : `熟練度${GROWTH.routeMastery[r]}で解放`));
          })),
        );
      }),
      h('p', { class: 'muted' }, 'ルートはステージごとに保存され、次回も引き継がれます。ルートBとCは熟練度で解放されます。'),
    ),
    ready
      ? h('button', {
        class: 'btn primary big', id: 'sortie',
        onclick: () => { if (startStageRun(ctx, stage, difficulty)) ctx.router.navigate('battle', { stageId: stage.id }); },
      }, `出撃（${DIFF_NAME[difficulty]}）`)
      : h('p', { class: 'notice' }, '編成に空きがあります'),
  ]);
  return { el };
};
