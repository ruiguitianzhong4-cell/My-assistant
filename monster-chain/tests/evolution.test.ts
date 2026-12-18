import { kindOf } from './helpers/puzzle';
import { describe, expect, it } from 'vitest';
import { buildGameData, formFor } from '../src/data/registry';
import { EvolutionState } from '../src/systems/evolution/evolution';
import { Battle, chainBonus } from '../src/systems/battle/battle';
import { evolutionForStage, membersFromParty, setupForStage } from '../src/systems/battle/session';
import type { BattleEvent } from '../src/systems/battle/types';
import type { EnemyDef } from '../src/data/types';
import type { ClearEvent, PieceKind } from '../src/systems/puzzle/types';
import { BALANCE } from '../src/data/balance';

const d = buildGameData();
const E = BALANCE.evolution;
const IDS = ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'];
const party = IDS.map(id => d.monsters.get(id)!);
const enemy = (o: Partial<EnemyDef> = {}): EnemyDef => ({
  id: 'x', name: '的', element: 'dark', rank: 'normal', hp: 1e9, attack: 0, attackIntervalSec: 5, glyph: '的', ...o,
});
const clear = (kind: PieceKind, count = 3, combo = 1): ClearEvent => ({ key: '', kind, count, combo, pieces: [], time: 0 });
/** そのモンスターの属性の玉 */
const mon = (id: string): PieceKind => kindOf(id);
const EVOLVE: PieceKind = { type: 'common', common: 'evolve' };
const mkBattle = (evo = evolutionForStage(d, party), enemies = [enemy()]) => {
  const b = new Battle(d, { members: membersFromParty(d, party), enemies, timeLimitSec: 90, difficulty: 'normal', evolution: evo });
  const events: BattleEvent[] = [];
  b.on(e => events.push(e));
  return { b, events, evo };
};
const run = (b: Battle, sec: number) => { for (let t = 0; t < sec - 1e-9; t += 0.05) b.update(0.05); };

describe('進化の状態', () => {
  it('ゲージが満タンになると自動で 幼体→成体→最終進化（選んだルート）', () => {
    const evo = new EvolutionState(d, IDS, { volg: 2 });
    expect(evo.get('volg')).toEqual({ stage: 'baby', gauge: 0, boost: 0 });
    expect(evo.addGauge('volg', E.gaugeToAdult - 1)).toEqual([]);
    const c1 = evo.addGauge('volg', 1);
    expect(c1).toHaveLength(1);
    expect(c1[0]).toMatchObject({ type: 'evolve', from: { stage: 'baby' }, to: { stage: 'adult' } });
    const c2 = evo.addGauge('volg', E.gaugeToFinal);
    expect(c2[0]).toMatchObject({ type: 'evolve', to: { id: 'volg_final2', route: 2 } });
    expect(evo.form('volg').name).toBe('竜騎王ヴォルグ');
  });

  it('ルートを設定していないモンスターはルートA', () => {
    const evo = new EvolutionState(d, IDS, {});
    evo.addGauge('nereis', E.gaugeToAdult + E.gaugeToFinal);
    expect(evo.form('nereis').id).toBe('nereis_final0');
  });

  it('余った進化ゲージは次の段階へ引き継ぐ（一度に2段階進むこともある）', () => {
    const evo = new EvolutionState(d, IDS);
    evo.addGauge('volg', E.gaugeToAdult + 30);
    expect(evo.get('volg')).toMatchObject({ stage: 'adult', gauge: 30 });
    const c = new EvolutionState(d, IDS).addGauge('volg', E.gaugeToAdult + E.gaugeToFinal + 5);
    expect(c.map(x => x.type === 'evolve' && x.to.stage)).toEqual(['adult', 'final']);
  });

  it('最終進化後もゲージをためると必殺技が最大3段階強化される', () => {
    const evo = new EvolutionState(d, IDS);
    evo.addGauge('volg', E.gaugeToAdult + E.gaugeToFinal);
    expect(evo.skillBoostMultiplier('volg')).toBe(1);
    const c = evo.addGauge('volg', E.gaugePerBoost * 2);
    expect(c).toEqual([{ type: 'boost', monsterId: 'volg', level: 1 }, { type: 'boost', monsterId: 'volg', level: 2 }]);
    evo.addGauge('volg', E.gaugePerBoost * 5);
    expect(evo.get('volg')).toEqual({ stage: 'final', gauge: 0, boost: 3 });
    expect(evo.skillBoostMultiplier('volg')).toBeCloseTo(1 + 3 * E.boostSkillPerLevel);
    expect(evo.ratio('volg')).toBe(1);
    expect(evo.addGauge('volg', 999)).toEqual([]);
  });

  it('reset で初期状態に戻る', () => {
    const evo = new EvolutionState(d, IDS, { volg: 1 });
    evo.addGauge('volg', 9999);
    evo.reset();
    expect(evo.get('volg')).toEqual({ stage: 'baby', gauge: 0, boost: 0 });
    expect(evo.route('volg')).toBe(1); // ルートの設定は残る
  });
});

describe('バトルでの進化', () => {
  it('モンスターのピースを消すとそのモンスターのゲージ、進化ピースで全員のゲージが増える（チェーン・コンボで増量）', () => {
    const { b, evo } = mkBattle();
    b.applyClear(clear(mon('volg'), 3));
    expect(evo.get('volg').gauge).toBeCloseTo(3 * E.gaugePerMonsterPiece);
    expect(evo.get('nereis').gauge).toBe(0);
    b.applyClear(clear(EVOLVE, 3));
    for (const id of IDS.slice(1)) expect(evo.get(id).gauge).toBeCloseTo(3 * E.gaugePerEvolvePiece);
    const { b: b2, evo: e2 } = mkBattle();
    b2.applyClear(clear(mon('volg'), 5, 3));
    expect(e2.get('volg').gauge).toBeCloseTo(5 * E.gaugePerMonsterPiece * 1.1 * 1.2);
  });

  it('条件を満たすと自動進化し、能力・スキル威力・攻撃方法が切りかわる', () => {
    const { b, events, evo } = mkBattle();
    const baby = formFor(d, 'volg', 'baby'), adult = formFor(d, 'volg', 'adult');
    expect(b.members[0].form.id).toBe(baby.id);
    expect(evo.get('volg').stage).toBe('baby');
    b.applyClear(clear(mon('volg'), 17)); // 17×6 = 102 ≥ 100（このチェーンの攻撃は幼体のまま）
    const atk = events.find(e => e.type === 'attack' && !e.assist && e.member === 0) as Extract<BattleEvent, { type: 'attack' }>;
    expect(atk.damage).toBe(Math.round(baby.attack * (17 / 3) * chainBonus(17)));
    expect(events.some(e => e.type === 'evolve' && e.member === 0 && e.to.id === adult.id)).toBe(true);
    expect(b.members[0].form.id).toBe(adult.id);
    expect(b.members[0].form.attackStyle).toBe(adult.attackStyle);
    expect(b.skillPower(0)).toBeCloseTo(b.members[0].skill.power * adult.skillPower);
    // 進化後の攻撃は成体の攻撃力
    run(b, 2);
    const before = b.enemies[0].hp;
    b.applyClear(clear(mon('volg'), 3));
    expect(before - b.enemies[0].hp).toBe(adult.attack);
  });

  it('最終進化ルートが正しく適用される（ルートごとに能力が違う）', () => {
    const atks = ([0, 1, 2] as const).map(r => {
      const { b } = mkBattle(evolutionForStage(d, party, { volg: r }));
      b.applyClear(clear(mon('volg'), 50)); // 一気に最終進化まで
      expect(b.members[0].form.id).toBe(`volg_final${r}`);
      return b.members[0].form.attack;
    });
    expect(new Set(atks).size).toBe(3);
  });

  it('進化すると最大HPが増え、増えたぶん今のHPも増える', () => {
    const { b } = mkBattle(undefined, [enemy({ attack: 300, attackIntervalSec: 1 })]);
    run(b, 1.02);
    const hp = b.hp, max = b.maxHp;
    b.applyClear(clear(mon('volg'), 17));
    const add = formFor(d, 'volg', 'adult').hp - formFor(d, 'volg', 'baby').hp;
    expect(b.maxHp).toBe(max + add);
    expect(b.hp).toBe(hp + add);
  });

  it('必殺技の強化でスキル威力が上がる', () => {
    const { b, evo } = mkBattle();
    evo.addGauge('volg', E.gaugeToAdult + E.gaugeToFinal + E.gaugePerBoost * 2);
    b.applyClear(clear(mon('nereis'), 3)); // 何か消してメンバーの姿を更新
    const m = b.members[0];
    expect(b.skillPower(0)).toBeCloseTo(m.skill.power * m.form.skillPower * (1 + 2 * E.boostSkillPerLevel));
  });

  it('進化演出の間は時間が止まり、同時に進化したメンバーは1回の演出にまとめる', () => {
    const { b, events } = mkBattle();
    run(b, 1);
    b.applyClear(clear(EVOLVE, 20)); // 20×5=100 → 全員同時に成体へ
    const show = events.filter(e => e.type === 'evolutionShow');
    expect(show).toEqual([{ type: 'evolutionShow', members: [0, 1, 2, 3, 4] }]);
    expect(b.paused).toBe(true);
    const t = b.time;
    run(b, E.pauseSec - 0.1);
    expect(b.time).toBe(t);
    run(b, 0.3);
    expect(b.paused).toBe(false);
    expect(events.some(e => e.type === 'evolutionShowEnd')).toBe(true);
  });

  it('進化演出のあとに発動待ちのスキルが続く', () => {
    const { b, events } = mkBattle();
    b.energy = 100;
    b.applyClear(clear(mon('volg'), 17));
    expect(b.activeEvolution).toEqual([0]);
    expect(b.requestSkill(1)).toBe(true);
    expect(b.activeSkill).toBeNull();
    run(b, E.pauseSec + 0.1);
    expect(b.activeSkill?.member).toBe(1);
    const order = events.filter(e => ['evolutionShow', 'evolutionShowEnd', 'skillStart'].includes(e.type)).map(e => e.type);
    expect(order).toEqual(['evolutionShow', 'evolutionShowEnd', 'skillStart']);
  });

  it('通常ステージの3戦では進化状態が維持され、ステージが終わればリセットされる', () => {
    const st = d.stages.get('a1_s1')!;
    const evo = evolutionForStage(d, party, { volg: 1 });
    const b1 = new Battle(d, setupForStage(d, st, party, 0, 'normal', evo));
    b1.applyClear(clear(mon('volg'), 17));
    expect(b1.members[0].form.stage).toBe('adult');
    const gauge = evo.get('volg').gauge;
    // 第2戦：同じ進化状態で始める → 成体のまま、ゲージも残っている
    const b2 = new Battle(d, setupForStage(d, st, party, 1, 'normal', evo));
    expect(b2.members[0].form.stage).toBe('adult');
    expect(evo.get('volg').gauge).toBe(gauge);
    b2.applyClear(clear(mon('volg'), 30));
    const b3 = new Battle(d, setupForStage(d, st, party, 2, 'normal', evo));
    expect(b3.members[0].form.id).toBe('volg_final1');
    // ステージ終了（または敗北）→ リセット
    evo.reset();
    const again = new Battle(d, setupForStage(d, st, party, 0, 'normal', evo));
    expect(again.members.every(m => m.form.stage === 'baby')).toBe(true);
  });
});
