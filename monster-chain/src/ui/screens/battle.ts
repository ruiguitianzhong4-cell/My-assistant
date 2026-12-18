// バトル画面。上：敵・チームHP・エネルギー・スキル・制限時間、下：パズル盤面。
// ゲームの時間は BattleSession だけが進める（スキル演出中はバトルもパズルも止まる）。
// 挑戦中のステージ（ctx.run）の次の戦闘を戦う。終わったら結果をセーブに書いてリザルトへ。
// 演出（攻撃の弾・ダメージ数字・称号・コンボ・効果音）は見た目だけで、ゲームの時間やダメージの計算には関わらない。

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
import { FxLayer } from '../fx/fxLayer';
import { sceneUrl } from '../art/scenes';
import { RAINBOW, reducedMotion } from '../fx/particles';
import { FX, chainTitleFor, isComboMilestone } from '../../data/provisional/presentation';
import { VIBRATION } from '../../data/provisional/sound';
import type { ClearEvent } from '../../systems/puzzle/types';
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

/** 数字を浮かせて消す。label は数字の上に小さく出す（「弱点！」など） */
function popup(parent: HTMLElement, text: string, cls: string, label?: string, scale = 1): void {
  const el = h('span', { class: `pop ${cls}` }, label ? h('small', { class: 'pop-label' }, label) : null, text);
  if (scale !== 1) el.style.fontSize = `${Math.round(22 * scale)}px`;
  parent.append(el);
  setTimeout(() => el.remove(), 900);
}

/** CSS アニメーションを最初からやり直す */
function replay(el: Element, cls: string): void {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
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
    const hpTrail = h('div', { class: 'meter-trail' });
    const atkBar = h('div', { class: 'meter-fill enemy-atk' });
    const a = e.def.ability;
    const card = h('div', { class: 'enemy-card', 'data-enemy': i, title: a ? abilityText(a) : '' },
      enemyIcon(ctx.data, e.def, e.def.rank === 'bigBoss' ? 96 : e.def.rank === 'boss' ? 84 : 64),
      a ? h('span', { class: `enemy-tag ${a.kind}` }, ABILITY_TAG[a.kind]) : null,
      h('div', { class: 'enemy-name' }, e.def.name),
      h('div', { class: 'meter' }, hpTrail, hpBar),
      h('div', { class: 'meter thin', title: '攻撃まで' }, atkBar),
    );
    return { card, hpBar, hpTrail, atkBar };
  });
  const hpFill = h('div', { class: 'meter-fill team-hp' });
  const hpTrail = h('div', { class: 'meter-trail' });
  const hpText = h('span', { class: 'meter-text', id: 'team-hp' }, '');
  const enFill = h('div', { class: 'meter-fill energy' });
  const enText = h('span', { class: 'meter-text', id: 'energy' }, '');
  const buffEl = h('div', { class: 'buffs' });
  const teamRow = h('div', { class: 'team-bars' },
    h('div', { class: 'meter big' }, hpTrail, hpFill, hpText),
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
    monsterIcon(ctx.data, ctx.data.monsters.get(m.monsterId)!, { size: 44, form: m.form, skin: equippedSkin(ctx.data, ctx.store.save, m.monsterId) }),
    stageBadges[i],
    h('span', { class: 'skill-cost' }, String(m.skill.energyCost)),
    h('div', { class: 'meter thin evo' }, gaugeFills[i]),
  ));
  const evoOverlay = h('div', { class: 'evo-overlay' });
  const titleEl = h('div', { class: 'chain-title', id: 'chain-title' });
  const comboBurst = h('div', { class: 'combo-burst', id: 'combo-burst' });
  const introEl = h('div', { class: 'battle-intro show', id: 'battle-intro' },
    h('small', {}, boss ? '大型ボス出現！' : `第${run.battleIndex + 1}戦`),
    h('strong', {}, boss ? battle.enemies[0]?.def.name ?? '' : 'バトル開始！'));
  const warnEl = h('div', { class: 'boss-warning', id: 'boss-warning' });
  const banner = h('div', { class: 'skill-banner' });
  const endOverlay = h('div', { class: 'end-overlay' });
  const chainEl = h('span', { class: 'chain-count' }, '');
  const comboEl = h('span', { class: 'combo-count' }, '');
  const comboBar = h('div', { class: 'combo-bar' });

  const boardWrap = h('div', { class: 'board-wrap' }, view.canvas, banner, warnEl, titleEl, comboBurst, introEl);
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
  el.style.setProperty('--scene', sceneUrl(stage.id)); // ステージの景色
  const fxl = new FxLayer(el);
  const sound = ctx.sound;
  const colorOf = (el: string) => ctx.data.elements.get(el as never)?.color ?? '#ffffff';
  const shake = (strong = false) => { if (!reducedMotion()) replay(el, strong ? 'shake-strong' : 'shake'); };
  let titleTimer: ReturnType<typeof setTimeout> | null = null;
  let stagger = 0; // 同じフレームに出た攻撃の数（弾を少しずつずらす）
  const introTimer = setTimeout(() => introEl.classList.remove('show'), FX.introMs);
  sound.play(boss ? 'warning' : 'battleStart');

  /** 攻撃の弾を飛ばし、届いたらダメージを出す */
  const shoot = (member: number, enemy: number, damage: number, multiplier: number, kind: 'attack' | 'assist' | 'skill') => {
    const card = enemyCards[enemy].card;
    const target = card.querySelector('.enemy-icon') ?? card;
    const from = fxl.centerOf(skillBtns[member]);
    const to = fxl.centerOf(target);
    const color = colorOf(battle.members[member].element);
    const big = kind === 'skill';
    const enemyMax = battle.enemies[enemy].maxHp;
    const arrive = () => {
      const cls = multiplier > 1 ? 'dmg good' : multiplier < 1 ? 'dmg weak' : 'dmg';
      const label = multiplier > 1 ? '弱点！' : multiplier < 1 ? 'いまひとつ' : undefined;
      // 敵の最大HPに対して大きいダメージほど数字を大きく
      const scale = Math.min(1.8, 0.9 + (damage / Math.max(1, enemyMax)) * 4) * (big ? 1.2 : 1);
      popup(card, String(damage), kind === 'assist' ? `${cls} assist` : cls, kind === 'assist' ? undefined : label, kind === 'assist' ? 1 : scale);
      replay(card, 'hit');
      fxl.fx.burst(to.x, to.y, { count: big ? 26 : 12, colors: [color, '#fff'], speed: big ? 260 : 170, size: big ? 6 : 4, shape: big ? 'spark' : 'dot', life: 420 });
      if (big) fxl.fx.ring(to.x, to.y, 70, color, 420, 5);
      sound.play(multiplier > 1 || big ? 'hitStrong' : multiplier < 1 || kind === 'assist' ? 'hitWeak' : 'hit');
    };
    fxl.fx.projectile(from.x, from.y, to.x, to.y, color, FX.projectileMs, big ? 12 : kind === 'assist' ? 5 : 8, arrive, stagger++ * FX.projectileStaggerMs);
  };

  /** 消したとき：効果音・コンボ・長いチェーンの称号 */
  const onClear = (ev: ClearEvent) => {
    sound.play('clear', Math.min(2, 1 + (ev.count - 3) * 0.05));
    if (ev.combo > 1) {
      sound.play('combo', Math.min(2.5, 1 + (ev.combo - 2) * 0.06));
      replay(comboEl, 'bump');
    }
    if (isComboMilestone(ev.combo)) {
      comboBurst.textContent = `${ev.combo} COMBO!`;
      replay(comboBurst, 'show');
      sound.play('comboBig');
    }
    const title = chainTitleFor(ev.count);
    if (title) {
      titleEl.replaceChildren(h('small', {}, `${ev.count} チェーン`), h('strong', {}, `${title.name}！`));
      titleEl.style.setProperty('--title-color', title.color);
      titleEl.className = `chain-title show tier${title.tier} ${title.effect}`;
      titleEl.dataset.title = title.name;
      sound.play('title', 1 + (title.tier - 1) * 0.12);
      if (title.tier >= 3) shake(title.tier >= 4);
      if (title.tier >= 4) sound.vibrate(VIBRATION.bigHit);
      if (titleTimer) clearTimeout(titleTimer);
      titleTimer = setTimeout(() => titleEl.classList.remove('show'), FX.titleMs);
    }
  };
  const offClear = ctl.onClear(onClear);

  // ---- バトルの出来事 → 演出 ----
  battle.on((ev: BattleEvent) => {
    switch (ev.type) {
      case 'attack':
        shoot(ev.member, ev.enemy, ev.damage, ev.multiplier, ev.assist ? 'assist' : 'attack');
        if (!ev.assist) replay(skillBtns[ev.member], 'attacking');
        break;
      case 'skillDamage':
        shoot(ev.member, ev.enemy, ev.damage, ev.multiplier, 'skill');
        break;
      case 'enemyAttack': {
        const card = enemyCards[ev.enemy].card;
        replay(card, 'enemy-attacking');
        // 敵が飛びかかってから、チームに当たる
        setTimeout(() => {
          popup(teamRow, `-${ev.damage}`, 'dmg enemy');
          replay(teamRow, 'slashed');
          fxl.fx.flash('#ff2a2a', 240, 0.28);
          const p = fxl.centerOf(teamRow);
          fxl.fx.burst(p.x, p.y, { count: 14, color: '#ff6a5c', speed: 200, size: 4, shape: 'spark', life: 350 });
          shake();
          sound.play('enemyAttack');
          sound.vibrate(VIBRATION.enemyAttack);
        }, 160);
        break;
      }
      case 'heal':
        if (ev.amount > 0) {
          popup(teamRow, `+${ev.amount}`, 'heal');
          const p = fxl.centerOf(teamRow);
          fxl.fx.burst(p.x, p.y, { count: 10, color: '#8af0a8', speed: 90, size: 4, gravity: -120, life: 600 });
          sound.play('heal');
        }
        break;
      case 'enemyDefeated': {
        const card = enemyCards[ev.enemy].card;
        // 最後の一撃の弾が届くのを待ってから倒れる
        setTimeout(() => {
          card.classList.add('defeated');
          const p = fxl.centerOf(card);
          fxl.fx.burst(p.x, p.y, { count: 30, colors: ['#ffe27a', '#ff8a5c', '#fff'], speed: 260, size: 5, shape: 'spark', life: 600 });
          fxl.fx.ring(p.x, p.y, 80, '#ffe27a', 500, 6);
          sound.play('enemyDefeated');
        }, FX.projectileMs + 40);
        break;
      }
      case 'enemyHeal':
        popup(enemyCards[ev.enemy].card, `+${ev.amount}`, 'heal');
        sound.play('heal', 0.8);
        break;
      case 'jam':
        popup(boardWrap, `ピース封印 ×${ev.count}`, 'info jam');
        sound.play('jam');
        break;
      case 'drain':
        popup(teamRow, `エネルギー -${Math.round(ev.amount)}`, 'dmg enemy');
        sound.play('drain');
        break;
      case 'specialWarn':
        popup(boardWrap, `⚠ ${ev.special.name}`, 'info warn');
        sound.play('warning');
        replay(el, 'warn-flash');
        break;
      case 'specialResolve':
        if (ev.result === 'blocked' || ev.result === 'weakened') {
          popup(boardWrap, `${ev.special.name} ${SPECIAL_RESULT[ev.result]}`, 'info good');
          sound.play('blocked');
        }
        if (ev.result === 'hit' || ev.result === 'weakened') {
          if (ev.damage) popup(teamRow, `-${ev.damage}`, 'dmg enemy');
          fxl.fx.flash(ev.result === 'hit' ? '#ff2a2a' : '#ffb547', 320, 0.35);
          shake(ev.result === 'hit');
          sound.play('enemyAttack', 0.8);
          sound.vibrate(VIBRATION.bigHit);
        }
        break;
      case 'skillStart': {
        // スキルのカットイン：属性の色の帯と、いまの姿を大きく
        const m = battle.members[ev.member];
        banner.style.setProperty('--cut-color', colorOf(m.element));
        banner.replaceChildren(
          h('div', { class: 'cutin-band' }),
          h('div', { class: 'cutin-body' },
            h('div', { class: 'cutin-portrait' }, monsterPortrait(ctx.data, ctx.data.monsters.get(m.monsterId)!, m.form, 110, equippedSkin(ctx.data, ctx.store.save, m.monsterId))),
            h('div', { class: 'banner-inner' }, h('small', {}, m.form.name), h('strong', {}, m.skill.name))),
        );
        replay(banner, 'show');
        sound.play('skill');
        const p = fxl.centerOf(boardWrap);
        fxl.fx.burst(p.x, p.y, { count: 24, colors: [colorOf(m.element), '#fff'], speed: 300, size: 5, shape: 'spark', life: 500 });
        break;
      }
      case 'skillEnd':
        banner.classList.remove('show');
        break;
      case 'evolutionShow': {
        // 進化した瞬間：新しい姿を画面中央に大きく見せる。光・鳴き声つき
        const many = ev.members.length > 2;
        const size = many ? 72 : 130;
        evoOverlay.replaceChildren(
          h('div', { class: 'evo-rays' }),
          h('div', { class: 'evo-title' }, '進化！'),
          h('div', { class: many ? 'evo-forms many' : 'evo-forms' }, ...ev.members.map(mi => {
            const m = battle.members[mi];
            return h('div', { class: 'evo-form', 'data-evolved': m.monsterId },
              monsterPortrait(ctx.data, ctx.data.monsters.get(m.monsterId)!, m.form, size, equippedSkin(ctx.data, ctx.store.save, m.monsterId)),
              h('strong', {}, m.form.name),
              m.form.routeLabel ? h('small', {}, `${m.form.routeLabel}ルート`) : null,
              many ? null : h('small', {}, `攻撃：${m.form.attackStyle}`),
            );
          })),
        );
        evoOverlay.classList.add('show');
        fxl.fx.flash('#ffffff', 260, 0.8);
        const c = { x: fxl.size.w / 2, y: fxl.size.h / 2 };
        fxl.fx.burst(c.x, c.y, { count: 40, colors: ['#ffe27a', '#fff', ...ev.members.map(mi => colorOf(battle.members[mi].element))], speed: 320, size: 6, shape: 'star', life: 900 });
        fxl.fx.ring(c.x, c.y, 220, '#ffe27a', 700, 6);
        sound.play('evolve');
        sound.vibrate(VIBRATION.evolve);
        // 鳴き声は少しずらして1体ずつ
        ev.members.forEach((mi, k) => setTimeout(() => {
          const m = battle.members[mi];
          sound.cry(m.monsterId, m.element, m.form.stage);
        }, 250 + k * 300));
        break;
      }
      case 'evolutionShowEnd':
        evoOverlay.classList.remove('show');
        break;
      case 'evolve': {
        // ボタンの絵を新しい姿に
        const m = battle.members[ev.member];
        skillBtns[ev.member].querySelector('.mon-icon')?.replaceWith(
          monsterIcon(ctx.data, ctx.data.monsters.get(m.monsterId)!, { size: 44, form: ev.to, skin: equippedSkin(ctx.data, ctx.store.save, m.monsterId) }));
        break;
      }
      case 'specialBoost':
        popup(skillBtns[ev.member], `必殺技 Lv${ev.level}`, 'info');
        sound.play('levelUp');
        break;
      case 'end':
        banner.classList.remove('show');
        evoOverlay.classList.remove('show');
        endOverlay.textContent = END_TEXT[ev.outcome];
        endOverlay.className = `end-overlay show ${ev.outcome}`;
        sound.bgm(null);
        if (ev.outcome === 'win') {
          sound.play('win');
          fxl.fx.rain(fxl.size.w, fxl.size.h, { count: 50, colors: RAINBOW, speed: 260, size: 6 });
        } else {
          sound.play('lose');
        }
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
  let lastChain = 0;
  const wasReady = battle.members.map(() => false);
  const draw = () => {
    stagger = 0;
    const t = Math.ceil(battle.timeLeftSec);
    timerEl.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    timerEl.classList.toggle('low', t <= 10);
    timerEl.classList.toggle('paused', battle.paused);
    battle.enemies.forEach((e, i) => {
      enemyCards[i].hpBar.style.width = `${(e.hp / e.maxHp) * 100}%`;
      enemyCards[i].hpTrail.style.width = `${(e.hp / e.maxHp) * 100}%`;
      // 攻撃の直前は赤く光って「ため」を見せる
      enemyCards[i].card.classList.toggle('charging', e.hp > 0 && e.timer >= e.def.attackIntervalSec - FX.enemyChargeSec);
      enemyCards[i].atkBar.style.width = `${Math.max(0, Math.min(1, e.timer / e.def.attackIntervalSec)) * 100}%`;
    });
    hpFill.style.width = `${(battle.hp / battle.maxHp) * 100}%`;
    hpTrail.style.width = `${(battle.hp / battle.maxHp) * 100}%`;
    el.classList.toggle('low-hp', battle.running && battle.hp / battle.maxHp <= FX.lowHpRatio);
    hpText.textContent = `HP ${battle.hp} / ${battle.maxHp}`;
    enFill.style.width = `${(battle.energy / BALANCE.battle.energyMax) * 100}%`;
    enText.textContent = `エネルギー ${Math.floor(battle.energy)}`;
    buffEl.textContent = [...battle.buffs.entries()].map(([k, b]) => `${BUFF_NAME[k]} ${Math.ceil(b.remaining)}秒`).join('　');
    battle.members.forEach((_, i) => {
      const b = skillBtns[i];
      const ready = battle.canUseSkill(i);
      b.classList.toggle('ready', ready);
      if (ready && !wasReady[i]) sound.play('skillReady');
      wasReady[i] = ready;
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
    // なぞってピースが増えたら音（長くなるほど高く）
    if (ctl.chaining && ctl.chainLength > lastChain) sound.play('chainStep', 2 ** (Math.min(ctl.chainLength, 24) / 12));
    lastChain = ctl.chaining ? ctl.chainLength : 0;
    const live = chainTitleFor(ctl.chaining ? ctl.chainLength : 0);
    chainEl.style.color = live ? live.color : '';
    chainEl.textContent = ctl.chaining ? String(ctl.chainLength) : '—';
    chainEl.classList.toggle('ok', ctl.chainLength >= BALANCE.board.minChain);
    comboEl.textContent = ctl.combo > 0 ? `${ctl.combo} コンボ` : '';
    comboBar.style.width = `${(ctl.comboRemainingMs / (BALANCE.combo.windowSec * 1000)) * 100}%`;
  };

  const fit = () => { view.resize(boardWrap.clientWidth || 360); fxl.resize(); };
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
    fxl.render();
    raf = requestAnimationFrame(frame);
  };
  draw();
  if (typeof requestAnimationFrame !== 'undefined') {
    requestAnimationFrame(() => { fit(); raf = requestAnimationFrame(frame); });
  }
  if (dbg.debug) (globalThis as Record<string, unknown>).__puzzle = { ctl, view, battle, session, run, fx: fxl.fx };

  return {
    el,
    dispose: () => {
      cancelAnimationFrame(raf);
      if (endTimer) clearTimeout(endTimer);
      clearTimeout(introTimer);
      if (titleTimer) clearTimeout(titleTimer);
      offClear();
      fxl.dispose();
      ro?.disconnect();
      view.dispose();
      session.dispose();
      if (dbg.debug) delete (globalThis as Record<string, unknown>).__puzzle;
    },
  };
};
