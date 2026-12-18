// リザルト：バトルの結果と報酬。3連戦の途中なら次の戦闘へ、クリアなら解放されたステージを出す。

import { h } from '../dom';
import { screen } from '../components/layout';
import { startStageRun } from '../stageRun';
import { DIFF_NAME } from './evolutionRoute';
import { BALANCE } from '../../data/balance';
import type { Reward } from '../../systems/stage/stageRun';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

const OUTCOME = {
  win: { title: '勝利！', cls: 'win' },
  lose: { title: '敗北…', cls: 'lose' },
  timeout: { title: '時間切れ…', cls: 'lose' },
} as const;

export const rewardText = (ctx: AppContext, r: Reward) => [
  r.coin ? `🪙${r.coin}` : '', r.gem ? `💎${r.gem}` : '',
  ...Object.entries(r.shards).map(([id, n]) => `${ctx.data.monsters.get(id)?.name ?? id}の欠片×${n}`),
].filter(Boolean).join('　') || 'なし';

export const resultScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const run = ctx.run;
  const report = run?.lastReport;
  const stage = run?.stage ?? ctx.data.stages.get(String(params.stageId));
  const toStages = () => { ctx.run = null; ctx.router.reset('home'); ctx.router.navigate('stageSelect'); };
  const toHome = () => { ctx.run = null; ctx.router.reset('home'); };
  if (!run || !report || !stage) {
    return { el: screen(ctx, 'リザルト', [h('p', {}, '結果がありません'), h('button', { class: 'btn big', id: 'to-home', onclick: toHome }, 'ホームへ')], { back: false }) };
  }
  const t = OUTCOME[report.outcome];
  const boss = stage.kind === 'bigBoss';
  const unlocked = String(params.unlocked ?? '').split(',').filter(id => ctx.data.stages.has(id));
  const retry = () => {
    if (startStageRun(ctx, stage, run.difficulty)) ctx.router.replace('battle', { stageId: stage.id });
  };

  if (report.status === 'cleared') ctx.sound.play('unlock'); // ステージクリアのファンファーレ
  const body: (Node | null)[] = [
    h('section', { class: 'card center' },
      h('h2', { class: t.cls, id: 'outcome' }, report.status === 'cleared' ? 'ステージクリア！' : t.title),
      h('p', { id: 'result-stage' }, `${stage.name}　${boss ? '大型ボス戦' : `第${report.battleIndex + 1}戦／${run.battleCount}`}　${DIFF_NAME[run.difficulty]}`),
      h('p', { class: 'muted' }, `倒した敵：${report.defeated}体${params.timeLeft !== undefined ? `　残り時間：${params.timeLeft}秒` : ''}`),
      h('div', { class: 'reward-list' },
        h('div', { id: 'battle-reward' }, `このバトルの報酬：${rewardText(ctx, report.reward)}`),
        report.clearReward ? h('div', { id: 'clear-reward' },
          `ステージクリア報酬：${rewardText(ctx, report.clearReward)}${report.firstClear ? '（初回クリア）' : ''}`) : null,
        h('div', { id: 'mastery-gain' }, `熟練度：編成の全員 +${report.mastery}（勝敗に関係なく）`),
        h('div', { class: 'muted', id: 'run-total' }, `このステージで獲得：${rewardText(ctx, run.total)}`),
      ),
      report.status === 'ready' ? h('p', { class: 'notice good', id: 'heal-info' },
        `チームのHPが ${report.healed} 回復しました（最大HPの${Math.round(BALANCE.stage.interBattleHealRatio * 100)}%）。HPと進化は次の戦闘に引き継がれます`) : null,
      report.status === 'failed' ? h('p', { class: 'muted', id: 'fail-info' },
        'このバトルの報酬はもらえません。それまでに倒した敵の報酬は獲得済みです。進化は初期状態に戻ります') : null,
      report.status === 'cleared' && unlocked.length ? h('p', { class: 'notice good', id: 'unlocked' },
        `新しいステージ解放：${unlocked.map(id => ctx.data.stages.get(id)!.name).join('・')}`) : null,
      report.status === 'cleared' && boss && stage.unlocks.length === 0 ? h('p', { class: 'muted', id: 'next-area' },
        '次のエリアは準備中です（エリアを追加すると、ここで解放されます）') : null,
    ),
  ];
  if (report.status === 'ready') {
    body.push(
      h('button', { class: 'btn primary big', id: 'next-battle', onclick: () => ctx.router.replace('battle', { stageId: stage.id }) },
        `次の戦闘へ（第${run.battleIndex + 1}戦）`),
      h('button', { class: 'btn big', id: 'to-stages', onclick: toStages }, '撤退してステージ選択へ'),
    );
  } else {
    body.push(
      h('button', { class: 'btn primary big', id: 'retry', onclick: retry }, report.status === 'cleared' ? 'もう一度挑戦' : '再挑戦'),
      h('button', { class: 'btn big', id: 'to-stages', onclick: toStages }, 'ステージ選択へ'),
      h('button', { class: 'btn big', id: 'to-home', onclick: toHome }, 'ホームへ'),
    );
  }
  return { el: screen(ctx, 'リザルト', body.filter((n): n is Node => n !== null), { back: false }) };
};
