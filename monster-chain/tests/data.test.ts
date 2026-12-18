import { describe, expect, it } from 'vitest';
import { buildGameData, elementMultiplier, formFor, validateGameData } from '../src/data/registry';
import { BALANCE, ELEMENT_ORDER } from '../src/data/balance';

const d = buildGameData();

describe('ゲームデータ', () => {
  it('データに食い違いがない', () => {
    expect(validateGameData(d)).toEqual([]);
  });

  it('モンスターは15体、各属性3体ずつ', () => {
    expect(d.monsterList).toHaveLength(15);
    for (const e of ELEMENT_ORDER) expect(d.monsterList.filter(m => m.element === e)).toHaveLength(3);
  });

  it('仕様書の名前と属性', () => {
    const names = d.monsterList.map(m => `${m.no}:${m.name}:${m.element}`);
    expect(names).toEqual([
      '1:炎竜ヴォルグ:fire', '2:溶岩獣グラディオ:fire', '3:灼翼鳥フェニラ:fire',
      '4:蒼海蛇ネレイス:water', '5:深淵獣アビガル:water', '6:水精霊ルミエラ:water',
      '7:樹獣バルグロス:wood', '8:花幻獣フロレア:wood', '9:森狼フェンリオ:wood',
      '10:聖獣アルセオン:light', '11:光翼鳥セラフィス:light', '12:天界守護者オルディア:light',
      '13:影竜ゼルガード:dark', '14:冥界獣ガルゼノス:dark', '15:異形魔物ノクシア:dark',
    ]);
  });

  it('各モンスターは 幼体→成体→最終3ルート の5つの姿をもつ', () => {
    for (const m of d.monsterList) {
      expect(formFor(d, m.id, 'baby').stage).toBe('baby');
      expect(formFor(d, m.id, 'adult').stage).toBe('adult');
      const finals = ([0, 1, 2] as const).map(r => formFor(d, m.id, 'final', r));
      expect(new Set(finals.map(f => f.id)).size).toBe(3);
      finals.forEach((f, i) => { expect(f.stage).toBe('final'); expect(f.route).toBe(i); });
    }
  });

  it('進化段階で全身の大きさが大きくなる', () => {
    const b = formFor(d, 'volg', 'baby'), a = formFor(d, 'volg', 'adult'), f = formFor(d, 'volg', 'final', 0);
    expect(b.bodyScale).toBeLessThan(a.bodyScale);
    expect(a.bodyScale).toBeLessThan(f.bodyScale);
  });

  it('仮アイコンの文字は15体すべて違う（盤面で見分けられる）', () => {
    expect(new Set(d.monsterList.map(m => m.glyph)).size).toBe(15);
  });

  it('属性相性：火→木→水→火、光⇔闇、倍率1.25/0.8/1.0', () => {
    expect(elementMultiplier(d, 'fire', 'wood')).toBe(1.25);
    expect(elementMultiplier(d, 'wood', 'water')).toBe(1.25);
    expect(elementMultiplier(d, 'water', 'fire')).toBe(1.25);
    expect(elementMultiplier(d, 'wood', 'fire')).toBe(0.8);
    expect(elementMultiplier(d, 'fire', 'water')).toBe(0.8);
    expect(elementMultiplier(d, 'light', 'dark')).toBe(1.25);
    expect(elementMultiplier(d, 'dark', 'light')).toBe(1.25);
    expect(elementMultiplier(d, 'fire', 'light')).toBe(1.0);
    expect(elementMultiplier(d, 'fire', 'fire')).toBe(1.0);
  });

  it('エリア1は 通常5＋大型ボス1、通常は3戦・大型ボスは1戦', () => {
    const area = d.areas[0];
    const stages = area.stageIds.map(id => d.stages.get(id)!);
    expect(stages.map(s => s.kind)).toEqual(['normal', 'normal', 'normal', 'normal', 'normal', 'bigBoss']);
    for (const s of stages) expect(s.battleCount).toBe(s.kind === 'normal' ? 3 : 1);
  });

  it('仕様の定数', () => {
    expect(BALANCE.board.cols * BALANCE.board.rows).toBe(81);
    expect(BALANCE.board.minChain).toBe(3);
    expect(BALANCE.battle.sameElementRatio.slice(1)).toEqual([1.0, 0.75, 0.625, 0.625]);
    expect(BALANCE.board.minChain).toBe(3);
    expect(BALANCE.combo.windowSec).toBe(5);
    expect(BALANCE.battle.timeLimitSec).toEqual({ normal: 90, bigBoss: 120 });
    expect(BALANCE.element.sameElementEnergyBonus.slice(1)).toEqual([0, 0.1, 0.2, 0.3, 0.4]);
    expect(BALANCE.stage.interBattleHealRatio).toBe(0.3);
    expect(BALANCE.growth.maxExclusiveLevel).toBe(20);
  });

  it('壊れたデータは validateGameData が見つける', () => {
    const broken = buildGameData();
    (broken.stages.get('a1_s1') as { unlocks: string[] }).unlocks = ['nope'];
    expect(validateGameData(broken).some(e => e.includes('nope'))).toBe(true);
  });
});
