import { describe, expect, it } from 'vitest';
import { buildGameData } from '../src/data/registry';
import { createNewSave } from '../src/save/sanitize';
import { GROWTH, LEVEL_MILESTONES } from '../src/data/provisional/growth';
import { BALANCE } from '../src/data/balance';
import {
  addMastery, canUnlock, checkLevelUp, effectiveRoute, iconFrame, isRouteUnlocked, levelUp, shardSources,
  startStageOf, unlockMonster, unlockShardCost,
} from '../src/systems/growth/growth';
import { StageRun } from '../src/systems/stage/stageRun';
import { applyBattleReport } from '../src/systems/stage/progress';
import { Battle } from '../src/systems/battle/battle';
import type { ClearEvent } from '../src/systems/puzzle/types';

const d = buildGameData();
const STARTERS = ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'];
const party = () => STARTERS.map(id => d.monsters.get(id)!);
const save = () => createNewSave(d, 0);
const hit: ClearEvent = { key: 'm:arseon', kind: { type: 'monster', monsterId: 'arseon' }, count: 3, combo: 1, pieces: [], time: 0 };

describe('熟練度', () => {
  it('バトルに参加するたびに、勝敗に関係なく全員が得る', () => {
    const s = save();
    const st = d.stages.get('a1_s1')!;
    const r = new StageRun(d, st, party());
    const b = new Battle(d, r.startBattle());
    b.hp = 1;
    for (let i = 0; i < 400 && b.running; i++) b.update(0.1);
    expect(b.outcome).toBe('lose');
    const rep = r.finishBattle(b);
    applyBattleReport(s, st, 'normal', rep, STARTERS);
    for (const id of STARTERS) expect(s.monsters[id].mastery).toBe(GROWTH.masteryPerBattle.normal);
    // 大型ボスは多め
    const boss = new StageRun(d, d.stages.get('a1_boss')!, party());
    const bb = new Battle(d, boss.startBattle());
    bb.enemies[0].hp = 1;
    bb.applyClear(hit);
    expect(boss.finishBattle(bb).mastery).toBe(GROWTH.masteryPerBattle.bigBoss);
  });

  it('進化ルートBとCは熟練度で解放。未解放のルートを選んでいてもルートAで戦う', () => {
    const s = save();
    expect(isRouteUnlocked(s, 'volg', 0)).toBe(true);
    expect(isRouteUnlocked(s, 'volg', 1)).toBe(false);
    expect(effectiveRoute(s, 'volg', 2)).toBe(0);
    addMastery(s, ['volg'], GROWTH.routeMastery[1]);
    expect(isRouteUnlocked(s, 'volg', 1)).toBe(true);
    expect(isRouteUnlocked(s, 'volg', 2)).toBe(false);
    addMastery(s, ['volg'], GROWTH.routeMastery[2]);
    expect(effectiveRoute(s, 'volg', 2)).toBe(2);
  });

  it('開始進化段階：アカウントの進行度と熟練度の両方を満たした最高段階', () => {
    const s = save();
    const [adult, final] = GROWTH.startStages;
    expect(startStageOf(s, 'volg')).toBe('baby');
    addMastery(s, ['volg'], final.mastery); // 熟練度だけ足りても
    expect(startStageOf(s, 'volg')).toBe('baby');
    s.stageClears[adult.clearedStage] = { hard: true }; // 難易度は問わない
    expect(startStageOf(s, 'volg')).toBe('adult');
    s.stageClears[final.clearedStage] = { normal: true };
    expect(startStageOf(s, 'volg')).toBe('final');
    expect(startStageOf(s, 'nereis')).toBe('baby'); // 熟練度はモンスターごと
  });

  it('開始進化段階はバトルに反映され、ステージ終了でその段階に戻る', () => {
    const r = new StageRun(d, d.stages.get('a1_s1')!, party(), { startStages: { volg: 'final' }, routes: { volg: 1 } });
    const b = new Battle(d, r.startBattle());
    expect(b.members[0].form.stage).toBe('final');
    expect(b.members[0].form.route).toBe(1);
    expect(b.members[1].form.stage).toBe('baby');
    b.hp = 1;
    for (let i = 0; i < 400 && b.running; i++) b.update(0.1);
    r.finishBattle(b);
    expect(r.evolution.get('volg').stage).toBe('final');
  });
});

describe('専用レベル', () => {
  it('コインと欠片でレベルアップし、報酬をもらう。能力値は変わらない', () => {
    const s = save();
    expect(checkLevelUp(s, 'volg')).toMatchObject({ ok: false, reason: 'coin' });
    s.currency.coin = 10000;
    expect(checkLevelUp(s, 'volg')).toMatchObject({ ok: false, reason: 'shards' });
    s.shards.volg = 100;
    const before = new Battle(d, new StageRun(d, d.stages.get('a1_s1')!, party()).startBattle()).members[0].form.attack;
    const r = levelUp(s, 'volg')!;
    expect(r.level).toBe(2);
    expect(s.monsters.volg.level).toBe(2);
    expect(s.currency.coin).toBe(10000 - GROWTH.levelCost(1).coin);
    expect(s.shards.volg).toBe(100 - GROWTH.levelCost(1).shards);
    expect(s.currency.gem).toBe(GROWTH.levelReward(2).gem);
    const after = new Battle(d, new StageRun(d, d.stages.get('a1_s1')!, party()).startBattle()).members[0].form.attack;
    expect(after).toBe(before);
  });

  it('上限20。節目のレベルで新しい機能（アイコン枠など）が解放される', () => {
    const s = save();
    s.currency.coin = 1e9;
    s.shards.volg = 1e6;
    const milestones: number[] = [];
    while (true) {
      const r = levelUp(s, 'volg');
      if (!r) break;
      if (r.milestone) milestones.push(r.level);
    }
    expect(s.monsters.volg.level).toBe(BALANCE.growth.maxExclusiveLevel);
    expect(checkLevelUp(s, 'volg')).toMatchObject({ ok: false, reason: 'max' });
    expect(milestones).toEqual(LEVEL_MILESTONES.map(m => m.level));
    expect(iconFrame(1)).toBeUndefined();
    expect(iconFrame(5)).toBe('bronze');
    expect(iconFrame(12)).toBe('silver');
    expect(iconFrame(20)).toBe('gold');
  });

  it('持っていないモンスターはレベルを上げられない', () => {
    const s = save();
    s.currency.coin = 1e6;
    s.shards.gladio = 100;
    expect(checkLevelUp(s, 'gladio')).toMatchObject({ ok: false, reason: 'locked' });
  });
});

describe('モンスター解放と欠片', () => {
  it('欠片を集めると仲間にできる（レアリティで必要数が違う）', () => {
    const s = save();
    expect(canUnlock(s, d, 'gladio')).toBe(false);
    s.shards.gladio = unlockShardCost(d, 'gladio') + 2;
    expect(canUnlock(s, d, 'gladio')).toBe(true);
    expect(unlockMonster(s, d, 'gladio')).toBe(true);
    expect(s.unlockedMonsters).toContain('gladio');
    expect(s.shards.gladio).toBe(2);
    expect(s.monsters.gladio).toEqual({ mastery: 0, level: 1 });
    expect(unlockMonster(s, d, 'gladio')).toBe(false); // 2回目はできない
    expect(unlockShardCost(d, 'ordia')).toBeGreaterThan(unlockShardCost(d, 'gladio'));
  });

  it('はじめから持っていない全モンスターの欠片が、どこかのステージで手に入る（無課金で全員入手可能）', () => {
    for (const m of d.monsterList) {
      if (STARTERS.includes(m.id)) continue;
      expect(shardSources(d, m.id).length).toBeGreaterThan(0);
    }
  });

  it('ステージクリアで欠片をもらう（ステージの欠片×難易度の倍率＋編成の全員に1個）', () => {
    const s = save();
    const st = d.stages.get('a1_s1')!;
    const r = new StageRun(d, st, party(), { difficulty: 'hard' });
    for (let i = 0; i < 3; i++) {
      const b = new Battle(d, r.startBattle());
      for (const e of b.enemies) e.hp = 1;
      for (let k = 0; k < b.enemies.length; k++) b.applyClear(hit);
      applyBattleReport(s, st, 'hard', r.finishBattle(b), STARTERS);
    }
    expect(s.shards.gladio).toBe(st.clearReward.shards.gladio * 2);
    expect(s.shards.volg).toBe(GROWTH.clearShardsPerMember);
    expect(r.total.shards.gladio).toBe(st.clearReward.shards.gladio * 2);
  });
});
