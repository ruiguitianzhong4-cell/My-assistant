// バトル画面。上：敵・チームHP・エネルギー・スキル・制限時間、下：パズル盤面。
// ゲームの時間は BattleSession だけが進める（スキル演出中はバトルもパズルも止まる）。
// 挑戦中のステージ（ctx.run）の次の戦闘を戦う。終わったら結果をセーブに書いてリザルトへ。

import { h } from '../dom';
import { enemyIcon, monsterIcon, monsterPortrait } from '../components/monsterIcon';
import { activeParty } from '../party';
import { startStageRun } from '../stageRun';
import { DIFF_NAME } from './evolutionRoute';
import { abilityText, counterText } from '../text/enemyText';
import { applyBattleReport } from '../../systems/stage/progress';
import { equippedSkin } from '../../systems/growth/skins';
import type { EnemyAbility } from '../../data/types';
import { BALANCE } from '../../data/balance';
import { Board } from '../../systems/puzzle/board';
import { PuzzleController } from '../../systems/puzzle/controller';
import { createSpawner, spawnTable } from '../../systems/puzzle/spawner';
import { mulberry32 } from '../../systems/puzzle/rng';
import { Battle } from '../../systems/battle/battle';
import { BattleSession } from '../../systems/battle/session';
import type { BattleEvent } from '../../systems/battle/types';
import { BoardView } from '../puzzle/boardView';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

/** URL に ?debug があればデバッグ用の機能を出す。?seed=数字 で盤面を固定 */
function debugParams() {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  const seed = Number(q.get('seed'));
  return { debug: q.has('debug'), seed: Number.isFinite(seed) && q.has('seed') ? seed : undefined };
}

const BUFF_NAME: Record<string, string> = { atkUp: '攻撃UP', defUp: '防御UP', enemyAtkDown: '敵攻撃DOWN', atkDown: '攻撃DOWN' };
const ABILITY_TAG: Record<EnemyAbility['kind'], string> = { guard: '防御', regen: '回復', jam: '妨害', drain: '吸収' };
const SPECIAL_RESULT = { blocked: '阻止！', weakened: '弱体化！', hit: '', cancelled: '' } as const;
const END_TEXT = { win: '勝利！', lose: '敗北…', timeout: '時間切れ…' } as const;
const END_DELAY_MS = 1400;

/** 数字を浮かせて消す */
function popup(parent: HTMLElement, text: string, cls: string): void {
  const el = h('span', { class: `pop ${cls}` }, text);
  parent.append(el);
  setTimeout(() => el.remove(), 900);
}

export const battleScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const stage = ctx.data.stages.get(String(params.stageId));
  const party = activeParty(ctx).filter(m => m !== null);
  if (!stage || party.length === 0) {
    return { el: h('div', { class: 'screen' }, h('p', {}, '出撃できません'), h('button', { class: 'btn', onclick: () => ctx.router.reset('home') }, 'ホームへ')) };
  }

  const dbg = debugParams();
  const rng = mulberry32(dbg.seed ?? (Date.now() & 0x7fffffff));
  // 挑戦中のステージの次の戦闘。挑戦していなければ（直接開いたとき）ノーマルで新しく始める
  const cur = ctx.run;
  const run = cur && cur.stage.id === stage.id && cur.status === 'ready' ? cur : startStageRun(ctx, stage, 'normal', rng)!;
  const ctl = new PuzzleController(new Board(createSpawner(spawnTable(run.party, stage), rng)));
  const evolution = run.evolution;
  const battle = new Battle(ctx.data, run.startBattle());
  const session = new BattleSession(battle, ctl, rng);
  const boss = stage.kind === 'bigBoss';
  const view = new BoardView(ctl, ctx.data);
  let timeScale = 1;
  let endTimer: ReturnType<typeof setTimeout> | null = null;

  // ---- 上半分 ----
  const timerEl = h('div', { class: 'battle-timer', id: 'battle-timer' }, '');
  const enemyCards = battle.enemies.map((e, i) => {
    const hpBar = h('div', { class: 'meter-fill enemy-hp' });
    const atkBar = h('div', { class: 'meter-fill enemy-atk' });
    const a = e.def.ability;
    const card = h('div', { class: 'enemy-card', 'data-enemy': i, title: a ? abilityText(a) : '' },
      enemyIcon(ctx.data, e.def, e.def.rank === 'bigBoss' ? 96 : e.def.rank === 'boss' ? 84 : 64),
      a ? h('span', { class: `enemy-tag ${a.kind}` }, ABILITY_TAG[a.kind]) : null,
      h('div', { class: 'enemy-name' }, e.def.name),
      h('div', { class: 'meter' }, hpBar),
      h('div', { class: 'meter thin', title: '攻撃まで' }, atkBar),
    );
    return { card, hpBar, atkBar };
  });
  const hpFill = h('div', { class: 'meter-fill team-hp' });
  const hpText = h('span', { class: 'meter-text', id: 'team-hp' }, '');
  const enFill = h('div', { class: 'meter-fill energy' });
  const enText = h('span', { class: 'meter-text', id: 'energy' }, '');
  const buffEl = h('div', { class: 'buffs' });
  const teamRow = h('div', { class: 'team-bars' },
    h('div', { class: 'meter big' }, hpFill, hpText),
    h('div', { class: 'meter mid' }, enFill, enText),
    buffEl,
  );
  const gaugeFills = battle.members.map(() => h('div', { class: 'meter-fill evo-gauge' }));
  const stageBadges = battle.members.map((_, i) => h('span', { class: 'stage-badge', 'data-stage-badge': i }));
  const skillBtns = battle.members.map((m, i) => h('button', {
    class: 'skill-btn', 'data-skill': i,
    title: `${m.skill.name}：${m.skill.description}`,
    onclick: () => battle.requestSkill(i),
  },
    monsterIcon(ctx.data, ctx.data.monsters.get(m.monsterId)!, { size: 44 }),
    stageBadges[i],
    h('span', { class: 'skill-cost' }, String(m.skill.energyCost)),
    h('div', { class: 'meter thin evo' }, gaugeFills[i]),
  ));
  const evoOverlay = h('div', { class: 'evo-overlay' });
  const warnEl = h('div', { class: 'boss-warning', id: 'boss-warning' });
  const banner = h('div', { class: 'skill-banner' });
  const endOverlay = h('div', { class: 'end-overlay' });
  const chainEl = h('span', { class: 'chain-count' }, '');
  const comboEl = h('span', { class: 'combo-count' }, '');
  const comboBar = h('div', { class: 'combo-bar' });

  const boardWrap = h('div', { class: 'board-wrap' }, view.canvas, banner, warnEl);
  const el = h('div', { class: 'screen battle-screen' },
    h('div', { class: 'battle-head' },
      h('span', { class: 'battle-stage', id: 'battle-stage' },
        `${stage.name}　${boss ? '大型ボス戦' : `第${run.battleIndex + 1}戦／${run.battleCount}`}　`,
        h('small', { class: `diff ${run.difficulty}` }, DIFF_NAME[run.difficulty])),
      timerEl,
    ),
    h('div', { class: 'enemy-row' }, ...enemyCards.map(c => c.card)),
    teamRow,
    h('div', { class: 'skill-row' }, ...skillBtns),
    h('div', { class: 'hud' },
      h('div', { class: 'hud-left' }, 'チェーン ', chainEl),
      h('div', { class: 'hud-right' }, comboEl, h('div', { class: 'combo-track' }, comboBar)),
    ),
    boardWrap,
    dbg.debug ? h('div', { class: 'debug-row' },
      h('span', { class: 'muted' }, 'デバッグ：'),
      h('label', { class: 'muted' }, h('input', { type: 'checkbox', id: 'debug-slow', onchange: (e: Event) => {
        timeScale = (e.target as HTMLInputElement).checked ? 0.15 : 1;
      } }), 'スロー'),
      h('button', { class: 'btn small', id: 'debug-energy', onclick: () => { battle.energy = BALANCE.battle.energyMax; } }, 'エネルギー満タン'),
    ) : null,
    evoOverlay,
    endOverlay,
  );

  // ---- バトルの出来事 → 演出 ----
  battle.on((ev: BattleEvent) => {
    switch (ev.type) {
      case 'attack':
      case 'skillDamage': {
        const cls = ev.multiplier > 1 ? 'dmg good' : ev.multiplier < 1 ? 'dmg weak' : 'dmg';
        popup(enemyCards[ev.enemy].card, String(ev.damage), ev.type === 'attack' && ev.assist ? `${cls} assist` : cls);
        enemyCards[ev.enemy].card.classList.remove('hit');
        void enemyCards[ev.enemy].card.offsetWidth;
        enemyCards[ev.enemy].card.classList.add('hit');
        if (ev.type === 'attack' && !ev.assist) skillBtns[ev.member].classList.add('attacking');
        setTimeout(() => skillBtns[ev.member]?.classList.remove('attacking'), 250);
        break;
      }
      case 'enemyAttack':
        popup(teamRow, `-${ev.damage}`, 'dmg enemy');
        el.classList.remove('shake');
        void el.offsetWidth;
        el.classList.add('shake');
        break;
      case 'heal':
        if (ev.amount > 0) popup(teamRow, `+${ev.amount}`, 'heal');
        break;
      case 'enemyDefeated':
        enemyCards[ev.enemy].card.classList.add('defeated');
        break;
      case 'enemyHeal':
        popup(enemyCards[ev.enemy].card, `+${ev.amount}`, 'heal');
        break;
      case 'jam':
        popup(boardWrap, `ピース封印 ×${ev.count}`, 'info jam');
        break;
      case 'drain':
        popup(teamRow, `エネルギー -${Math.round(ev.amount)}`, 'dmg enemy');
        break;
      case 'specialWarn':
        popup(boardWrap, `⚠ ${ev.special.name}`, 'info warn');
        break;
      case 'specialResolve':
        if (ev.result === 'blocked' || ev.result === 'weakened') popup(boardWrap, `${ev.special.name} ${SPECIAL_RESULT[ev.result]}`, 'info good');
        if (ev.result === 'hit' || ev.result === 'weakened') {
          if (ev.damage) popup(teamRow, `-${ev.damage}`, 'dmg enemy');
          el.classList.remove('shake');
          void el.offsetWidth;
          el.classList.add('shake');
        }
        break;
      case 'skillStart': {
        const m = battle.members[ev.member];
        banner.replaceChildren(h('div', { class: 'banner-inner' }, h('small', {}, m.name), h('strong', {}, m.skill.name)));
        banner.classList.add('show');
        break;
      }
      case 'skillEnd':
        banner.classList.remove('show');
        break;
      case 'evolutionShow': {
        // 進化した瞬間：新しい姿を画面中央に大きく見せる（鳴き声はフェーズ8で効果音と一緒に入れる）
        const size = ev.members.length > 2 ? 84 : 130;
        evoOverlay.replaceChildren(
          h('div', { class: 'evo-title' }, '進化！'),
          h('div', { class: 'evo-forms' }, ...ev.members.map(mi => {
            const m = battle.members[mi];
            return h('div', { class: 'evo-form', 'data-evolved': m.monsterId },
              monsterPortrait(ctx.data, ctx.data.monsters.get(m.monsterId)!, m.form, size, equippedSkin(ctx.data, ctx.store.save, m.monsterId)),
              h('strong', {}, m.form.name),
              m.form.routeLabel ? h('small', {}, `${m.form.routeLabel}ルート`) : null,
              h('small', {}, `攻撃：${m.form.attackStyle}`),
            );
          })),
        );
        evoOverlay.classList.add('show');
        break;
      }
      case 'evolutionShowEnd':
        evoOverlay.classList.remove('show');
        break;
      case 'specialBoost':
        popup(skillBtns[ev.member], `必殺技 Lv${ev.level}`, 'info');
        break;
      case 'end':
        banner.classList.remove('show');
        evoOverlay.classList.remove('show');
        endOverlay.textContent = END_TEXT[ev.outcome];
        endOverlay.className = `end-overlay show ${ev.outcome}`;
        {
          // 結果はすぐセーブに書く（演出中に画面を閉じても報酬・クリアが残るように）
          const report = run.finishBattle(battle);
          let unlocked: string[] = [];
          ctx.store.update(dr => { unlocked = applyBattleReport(dr, stage, run.difficulty, report, run.party.map(m => m.id)); });
          endTimer = setTimeout(() => ctx.router.replace('result', {
            stageId: stage.id, unlocked: unlocked.join(','), timeLeft: Math.ceil(battle.timeLeftSec),
          }), END_DELAY_MS);
        }
        break;
    }
  });

  // ---- 毎フレームの表示 ----
  const draw = () => {
    const t = Math.ceil(battle.timeLeftSec);
    timerEl.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    timerEl.classList.toggle('low', t <= 10);
    timerEl.classList.toggle('paused', battle.paused);
    battle.enemies.forEach((e, i) => {
      enemyCards[i].hpBar.style.width = `${(e.hp / e.maxHp) * 100}%`;
      enemyCards[i].atkBar.style.width = `${Math.max(0, Math.min(1, e.timer / e.def.attackIntervalSec)) * 100}%`;
    });
    hpFill.style.width = `${(battle.hp / battle.maxHp) * 100}%`;
    hpText.textContent = `HP ${battle.hp} / ${battle.maxHp}`;
    enFill.style.width = `${(battle.energy / BALANCE.battle.energyMax) * 100}%`;
    enText.textContent = `エネルギー ${Math.floor(battle.energy)}`;
    buffEl.textContent = [...battle.buffs.entries()].map(([k, b]) => `${BUFF_NAME[k]} ${Math.ceil(b.remaining)}秒`).join('　');
    battle.members.forEach((_, i) => {
      const b = skillBtns[i];
      b.classList.toggle('ready', battle.canUseSkill(i));
      b.classList.toggle('queued', battle.skillQueue.includes(i) || battle.activeSkill?.member === i);
      (b as HTMLButtonElement).disabled = !battle.canUseSkill(i);
      const m = battle.members[i];
      const p = evolution.get(m.monsterId);
      gaugeFills[i].style.width = `${evolution.ratio(m.monsterId) * 100}%`;
      stageBadges[i].textContent = p.stage === 'baby' ? '幼' : p.stage === 'adult' ? '成' : `終${'★'.repeat(p.boost)}`;
      b.dataset.evoStage = p.stage;
      b.title = `${m.form.name}｜${m.skill.name}：${m.skill.description}`;
    });
    const w = battle.special;
    warnEl.classList.toggle('show', !!w);
    if (w) {
      const c = w.def.counter;
      const goal = c.type === 'chain' ? c.min : c.count;
      warnEl.textContent = `⚠ ${w.def.name}　あと${Math.ceil(w.remaining)}秒｜阻止：${counterText(c)}（${Math.min(w.progress, goal)}/${goal}）`;
      warnEl.classList.toggle('half', battle.counterRatio(w) >= BALANCE.enemy.counterWeakenAt);
    }
    chainEl.textContent = ctl.chaining ? String(ctl.chainLength) : '—';
    chainEl.classList.toggle('ok', ctl.chainLength >= BALANCE.board.minChain);
    comboEl.textContent = ctl.combo > 0 ? `${ctl.combo} コンボ` : '';
    comboBar.style.width = `${(ctl.comboRemainingMs / (BALANCE.combo.windowSec * 1000)) * 100}%`;
  };

  const fit = () => view.resize(boardWrap.clientWidth || 360);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
  ro?.observe(boardWrap);

  let raf = 0;
  let last = 0;
  const frame = (t: number) => {
    // 画面が裏に回ったあとなどに、1フレームで大きく進まないようにする
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    session.update(dt * timeScale);
    view.render();
    draw();
    raf = requestAnimationFrame(frame);
  };
  draw();
  if (typeof requestAnimationFrame !== 'undefined') {
    requestAnimationFrame(() => { fit(); raf = requestAnimationFrame(frame); });
  }
  if (dbg.debug) (globalThis as Record<string, unknown>).__puzzle = { ctl, view, battle, session, run };

  return {
    el,
    dispose: () => {
      cancelAnimationFrame(raf);
      if (endTimer) clearTimeout(endTimer);
      ro?.disconnect();
      view.dispose();
      session.dispose();
      if (dbg.debug) delete (globalThis as Record<string, unknown>).__puzzle;
    },
  };
};
