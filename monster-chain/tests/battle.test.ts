import { kindOf } from './helpers/puzzle';
import { describe, expect, it } from 'vitest';
import { buildGameData } from '../src/data/registry';
import { Battle, chainBonus, comboBonus, sameElementEnergyBonus } from '../src/systems/battle/battle';
import { BattleSession, evolutionForStage, membersFromParty, setupForStage } from '../src/systems/battle/session';
import type { BattleEvent } from '../src/systems/battle/types';
import type { EnemyDef } from '../src/data/types';
import type { ClearEvent, PieceKind } from '../src/systems/puzzle/types';
import { BALANCE } from '../src/data/balance';
import { drag, makePuzzle } from './helpers/puzzle';

const d = buildGameData();
const STARTERS = ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'];
const party = (ids = STARTERS) => ids.map(id => d.monsters.get(id)!);
const enemy = (o: Partial<EnemyDef> = {}): EnemyDef => ({
  id: 'x', name: '的', element: 'fire', rank: 'normal', hp: 100000, attack: 100, attackIntervalSec: 5, glyph: '的', ...o,
});
const mkBattle = (o: { enemies?: EnemyDef[]; ids?: string[]; time?: number } = {}) => {
  const b = new Battle(d, {
    members: membersFromParty(d, party(o.ids)), enemies: o.enemies ?? [enemy()],
    timeLimitSec: o.time ?? 90, difficulty: 'normal', evolution: evolutionForStage(d, party(o.ids)),
  });
  const events: BattleEvent[] = [];
  b.on(e => events.push(e));
  return { b, events };
};
const clear = (kind: PieceKind, count = 3, combo = 1): ClearEvent =>
  ({ key: '', kind, count, combo, pieces: [], time: 0 });
/** そのモンスターの属性の玉 */
const mon = (id: string): PieceKind => kindOf(id);
const run = (b: Battle, sec: number, step = 0.05) => { for (let t = 0; t < sec - 1e-9; t += step) b.update(Math.min(step, sec - t)); };

describe('バトル：攻撃', () => {
  it('モンスターのピースを消すと、そのモンスターが攻撃する（3個で攻撃力1回ぶん）', () => {
    const { b, events } = mkBattle({ enemies: [enemy({ element: 'light' })] }); // 火→光は等倍
    b.applyClear(clear(mon('volg')));
    const volg = b.members[0];
    const atk = events.find(e => e.type === 'attack')!;
    expect(atk).toMatchObject({ member: 0, enemy: 0, damage: volg.form.attack, multiplier: 1, assist: false });
    expect(b.enemies[0].hp).toBe(100000 - volg.form.attack);
  });

  it('属性倍率：有利1.25／不利0.8／等倍1.0', () => {
    const atk = d.monsters.get('volg') && membersFromParty(d, party())[0].form.attack;
    for (const [el, mul] of [['wood', 1.25], ['water', 0.8], ['dark', 1]] as const) {
      const { b } = mkBattle({ enemies: [enemy({ element: el })] });
      b.applyClear(clear(mon('volg')));
      expect(100000 - b.enemies[0].hp).toBe(Math.round(atk! * mul));
    }
  });

  it('長いチェーンほど・コンボが続くほど攻撃が強い', () => {
    expect(chainBonus(3)).toBe(1);
    expect(chainBonus(5)).toBeCloseTo(1.1);
    expect(chainBonus(1000)).toBe(BALANCE.battle.chainBonusMax);
    expect(comboBonus(1)).toBe(1);
    expect(comboBonus(3)).toBeCloseTo(1.2);
    const dmg = (count: number, combo: number) => {
      const { b } = mkBattle({ enemies: [enemy({ element: 'light' })] });
      b.applyClear(clear(mon('volg'), count, combo));
      return 100000 - b.enemies[0].hp;
    };
    const a = b0().form.attack;
    function b0() { return membersFromParty(d, party())[0]; }
    expect(dmg(5, 1)).toBe(Math.round(a * (5 / 3) * chainBonus(5))); // 5個は援護攻撃なし
    expect(dmg(3, 3)).toBe(Math.round(a * comboBonus(3)));
    expect(dmg(9, 1)).toBeGreaterThan(dmg(6, 1));
  });

  it('長いチェーン・コンボで仲間が援護攻撃する', () => {
    const { b, events } = mkBattle();
    b.applyClear(clear(mon('volg'), BALANCE.battle.assistMinChain - 1));
    expect(events.filter(e => e.type === 'attack' && e.assist)).toHaveLength(0);
    b.applyClear(clear(mon('volg'), BALANCE.battle.assistMinChain));
    expect(events.filter(e => e.type === 'attack' && e.assist)).toHaveLength(4);
    b.applyClear(clear(mon('nereis'), 3, BALANCE.battle.assistMinCombo));
    expect(events.filter(e => e.type === 'attack' && e.assist)).toHaveLength(8);
  });

  it('攻撃は生きている先頭の敵に向かう', () => {
    const { b } = mkBattle({ enemies: [enemy({ hp: 10 }), enemy({ hp: 100000 })] });
    b.applyClear(clear(mon('volg')));
    expect(b.enemies[0].hp).toBe(0);
    expect(b.targetIndex).toBe(1);
    b.applyClear(clear(mon('volg')));
    expect(b.enemies[1].hp).toBeLessThan(100000);
  });
});

describe('バトル：敵の攻撃・HP', () => {
  it('敵は一定時間ごとに攻撃し、チームHPが減る', () => {
    const { b, events } = mkBattle({ enemies: [enemy({ attack: 50, attackIntervalSec: 5 })] });
    const hp0 = b.hp;
    expect(b.maxHp).toBe(b.members.reduce((s, m) => s + m.form.hp, 0)); // チームでHPを共有
    run(b, 4.9);
    expect(b.hp).toBe(hp0);
    run(b, 0.2);
    expect(b.hp).toBe(hp0 - 50);
    run(b, 10);
    expect(events.filter(e => e.type === 'enemyAttack')).toHaveLength(3);
  });

  it('HPが0になったら敗北', () => {
    const { b, events } = mkBattle({ enemies: [enemy({ attack: 999999, attackIntervalSec: 1 })] });
    run(b, 1.1);
    expect(b.hp).toBe(0);
    expect(b.outcome).toBe('lose');
    expect(events.at(-1)).toEqual({ type: 'end', outcome: 'lose' });
  });

  it('回復ピースでHPが回復し、最大HPを超えない', () => {
    const { b } = mkBattle({ enemies: [enemy({ attack: 500, attackIntervalSec: 1 })] });
    run(b, 1.05);
    const hurt = b.hp;
    b.applyClear(clear({ type: 'common', common: 'heal' }, 3));
    expect(b.hp).toBe(Math.min(b.maxHp, Math.round(hurt + 3 * BALANCE.battle.healPerPiece * b.maxHp)));
    b.applyClear(clear({ type: 'common', common: 'heal' }, 40));
    expect(b.hp).toBe(b.maxHp);
  });
});

describe('バトル：エネルギーとスキル', () => {
  it('エネルギーはモンスターのピースとエネルギーピースでたまり、上限で止まる', () => {
    const { b } = mkBattle({ ids: ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'] }); // 全員別属性＝ボーナスなし
    b.applyClear(clear(mon('volg')));
    expect(b.energy).toBeCloseTo(3 * BALANCE.battle.energyPerMonsterPiece);
    b.applyClear(clear({ type: 'common', common: 'energy' }));
    expect(b.energy).toBeCloseTo(3 * (BALANCE.battle.energyPerMonsterPiece + BALANCE.battle.energyPerEnergyPiece));
    b.applyClear(clear({ type: 'common', common: 'energy' }, 100));
    expect(b.energy).toBe(BALANCE.battle.energyMax);
  });

  it('同属性ボーナス：1体0%・2体10%・3体20%・4体30%・5体40%', () => {
    const el = (n: number) => [...Array(n).fill({ element: 'fire' }), ...Array(5 - n).fill(0).map((_, i) => ({ element: ['water', 'wood', 'light', 'dark'][i] }))];
    expect([1, 2, 3, 4, 5].map(n => sameElementEnergyBonus(el(n)))).toEqual([0, 0.1, 0.2, 0.3, 0.4]);
    const { b } = mkBattle({ ids: ['volg', 'gladio', 'fenira', 'nereis', 'balgros'] }); // 火3体
    b.applyClear(clear({ type: 'common', common: 'energy' }));
    expect(b.energy).toBeCloseTo(3 * BALANCE.battle.energyPerEnergyPiece * 1.2);
  });

  it('エネルギーが足りないとスキルは使えない。使うとエネルギーを消費する', () => {
    const { b } = mkBattle();
    const cost = b.members[0].skill.energyCost;
    b.energy = cost - 1;
    expect(b.requestSkill(0)).toBe(false);
    b.energy = cost + 5;
    expect(b.requestSkill(0)).toBe(true);
    expect(b.energy).toBe(5);
  });

  it('スキル発動中はバトル時間・敵の攻撃タイマーが止まる', () => {
    const { b, events } = mkBattle({ enemies: [enemy({ attack: 10, attackIntervalSec: 1 })] });
    run(b, 0.5);
    b.energy = 100;
    b.requestSkill(0);
    const t = b.time, timer = b.enemies[0].timer, hits = events.filter(e => e.type === 'enemyAttack').length;
    expect(b.paused).toBe(true);
    for (let i = 0; i < 10; i++) expect(b.update(0.1)).toBe(0); // 1.0秒ぶん
    expect(b.time).toBe(t);
    expect(b.enemies[0].timer).toBe(timer);
    expect(events.filter(e => e.type === 'enemyAttack')).toHaveLength(hits);
    run(b, 0.5); // 演出が終わってから進む
    expect(b.paused).toBe(false);
    expect(b.time).toBeGreaterThan(t);
  });

  it('複数のスキルは1体ずつ順番に発動する', () => {
    const { b, events } = mkBattle();
    b.energy = 100;
    expect(b.requestSkill(0)).toBe(true);
    expect(b.requestSkill(1)).toBe(true);
    expect(b.requestSkill(1)).toBe(false); // 発動待ちのスキルは重ねて使えない
    expect(b.activeSkill!.member).toBe(0);
    expect(b.skillQueue).toEqual([1]);
    run(b, BALANCE.battle.skillPauseSec + 0.05);
    expect(b.activeSkill!.member).toBe(1);
    run(b, BALANCE.battle.skillPauseSec + 0.05);
    expect(b.activeSkill).toBeNull();
    const order = events.filter(e => e.type === 'skillStart' || e.type === 'skillEnd').map(e => `${e.type}:${(e as { member: number }).member}`);
    expect(order).toEqual(['skillStart:0', 'skillEnd:0', 'skillStart:1', 'skillEnd:1']);
  });

  it('スキルの効果：攻撃・回復・攻撃力アップ・被ダメージ減・敵攻撃力ダウン・敵の攻撃遅延', () => {
    // 攻撃（ヴォルグ）
    let { b } = mkBattle({ enemies: [enemy({ element: 'light' })] });
    b.energy = 100; b.requestSkill(0);
    const m = b.members[0];
    expect(100000 - b.enemies[0].hp).toBe(Math.round(m.form.attack * m.skill.power * m.form.skillPower));
    // 回復（ルミエラ）
    ({ b } = mkBattle({ ids: ['lumiera', 'volg', 'nereis', 'balgros', 'arseon'], enemies: [enemy({ attack: 1000, attackIntervalSec: 1 })] }));
    run(b, 1.05);
    const hurt = b.hp;
    b.energy = 100; b.requestSkill(0);
    expect(b.hp).toBe(Math.round(hurt + b.maxHp * 0.25));
    // 攻撃力アップ（アルセオン）→ 攻撃が 1.3 倍
    ({ b } = mkBattle({ enemies: [enemy({ element: 'dark' })] }));
    b.energy = 100; b.requestSkill(3);
    run(b, 2);
    b.applyClear(clear(mon('nereis')));
    expect(100000 - b.enemies[0].hp).toBe(Math.round(b.members[1].form.attack * 1.3));
    // 効果時間が切れると元に戻る（バトル時間で数える）
    run(b, 15);
    expect(b.buffValue('atkUp')).toBe(0);
    // 被ダメージ減（バルグロス）
    ({ b } = mkBattle({ enemies: [enemy({ attack: 100, attackIntervalSec: 1 })] }));
    b.energy = 100; b.requestSkill(2);
    const hp = b.hp;
    run(b, BALANCE.battle.skillPauseSec + 1.0);
    expect(hp - b.hp).toBe(70);
    // 敵の攻撃遅延（ノクシア）
    ({ b } = mkBattle({ ids: ['noxia', 'volg', 'nereis', 'balgros', 'arseon'] }));
    b.energy = 100; b.requestSkill(0);
    expect(b.enemies[0].timer).toBe(-4);
  });
});

describe('バトル：勝敗と制限時間', () => {
  it('敵をすべて倒すと勝利', () => {
    const { b } = mkBattle({ enemies: [enemy({ hp: 1 }), enemy({ hp: 1 })] });
    b.applyClear(clear(mon('volg')));
    expect(b.outcome).toBeNull();
    b.applyClear(clear(mon('volg')));
    expect(b.outcome).toBe('win');
  });

  it('制限時間が終わると敗北（時間切れ）。通常90秒・大型ボス120秒', () => {
    const { b } = mkBattle({ enemies: [enemy({ attack: 0 })] });
    run(b, 89.9, 0.1);
    expect(b.outcome).toBeNull();
    run(b, 0.2, 0.1);
    expect(b.outcome).toBe('timeout');
    expect(b.time).toBe(90);
    expect(setupForStage(d, d.stages.get('a1_s1')!, party()).timeLimitSec).toBe(90);
    expect(setupForStage(d, d.stages.get('a1_boss')!, party()).timeLimitSec).toBe(120);
  });

  it('終わったあとは何も起きない', () => {
    const { b, events } = mkBattle({ enemies: [enemy({ hp: 1 })] });
    b.applyClear(clear(mon('volg')));
    const n = events.length, t = b.time;
    b.applyClear(clear(mon('volg')));
    run(b, 10);
    expect(b.requestSkill(0)).toBe(false);
    expect(events).toHaveLength(n);
    expect(b.time).toBe(t);
  });
});

describe('バトル＋パズル（時間の一元管理）', () => {
  it('なぞって消すと攻撃が届く', () => {
    const { ctl } = makePuzzle(Array(7).fill('volg volg volg nereis nereis nereis nereis'), 'volg');
    const battle = new Battle(d, { members: membersFromParty(d, party()), enemies: [enemy()], timeLimitSec: 90, difficulty: 'normal', evolution: evolutionForStage(d, party()) });
    const s = new BattleSession(battle, ctl);
    drag(ctl, [[0, 0], [1, 0], [2, 0]]);
    ctl.pointerUp();
    expect(battle.enemies[0].hp).toBeLessThan(100000);
    s.update(0.1);
    expect(battle.time).toBeCloseTo(0.1);
    expect(ctl.time).toBeCloseTo(100);
  });

  it('スキル中はパズルの時間（落下・コンボ猶予）も止まり、入力も受け付けない', () => {
    const { board, ctl } = makePuzzle(Array(7).fill('volg volg volg nereis nereis nereis nereis'), 'volg');
    const battle = new Battle(d, { members: membersFromParty(d, party()), enemies: [enemy()], timeLimitSec: 90, difficulty: 'normal', evolution: evolutionForStage(d, party()) });
    const s = new BattleSession(battle, ctl);
    drag(ctl, [[0, 6], [1, 6], [2, 6]]);
    ctl.pointerUp(); // 落下が始まる
    s.update(0.02);
    const y = board.at(0, 6)!.y, combo = ctl.comboRemainingMs, pt = ctl.time;
    // なぞり中にスキル → チェーンは取り消し、入力は止まる
    drag(ctl, [[4, 0], [5, 0], [6, 0]]);
    battle.energy = 100;
    battle.requestSkill(0);
    s.update(0.1);
    expect(ctl.chaining).toBe(false);
    expect(ctl.inputEnabled).toBe(false);
    ctl.pointerDown(4, 0);
    expect(ctl.chaining).toBe(false);
    for (let i = 0; i < 5; i++) s.update(0.1);
    expect(board.at(0, 6)!.y).toBe(y);
    expect(ctl.comboRemainingMs).toBe(combo);
    expect(ctl.time).toBe(pt);
    for (let i = 0; i < 10; i++) s.update(0.1);
    expect(ctl.inputEnabled).toBe(true);
    expect(ctl.time).toBeGreaterThan(pt);
  });

  it('なぞっている間も時間は普通に進む', () => {
    const { ctl } = makePuzzle(Array(7).fill('volg volg volg nereis nereis nereis nereis'), 'volg');
    const battle = new Battle(d, { members: membersFromParty(d, party()), enemies: [enemy()], timeLimitSec: 90, difficulty: 'normal', evolution: evolutionForStage(d, party()) });
    const s = new BattleSession(battle, ctl);
    drag(ctl, [[0, 0], [1, 0]]);
    for (let i = 0; i < 10; i++) s.update(0.1);
    expect(ctl.chaining).toBe(true);
    expect(battle.time).toBeCloseTo(1);
  });

  it('バトルが終わったら入力を止める', () => {
    const { ctl } = makePuzzle(Array(7).fill('volg volg volg nereis nereis nereis nereis'), 'volg');
    const battle = new Battle(d, { members: membersFromParty(d, party()), enemies: [enemy({ hp: 1 })], timeLimitSec: 90, difficulty: 'normal', evolution: evolutionForStage(d, party()) });
    const s = new BattleSession(battle, ctl);
    drag(ctl, [[0, 0], [1, 0], [2, 0]]);
    ctl.pointerUp();
    s.update(0.016);
    expect(battle.outcome).toBe('win');
    expect(ctl.inputEnabled).toBe(false);
  });
});

describe('ステージのバトル設定', () => {
  it('第1戦の敵と全員「幼体」で始まる', () => {
    const s = setupForStage(d, d.stages.get('a1_s1')!, party());
    const enc = d.encounters.a1_s1[0];
    expect(s.enemies).toHaveLength(enc.fixed.length + (enc.pick ?? 0));
    for (const e of s.enemies) expect([...enc.fixed, ...(enc.pool ?? [])]).toContain(e.id);
    expect(s.members.every(m => m.form.stage === 'baby')).toBe(true);
  });

  it('ハードは敵のHP・攻撃力が上がる', () => {
    const st = d.stages.get('a1_s1')!;
    const n = new Battle(d, setupForStage(d, st, party(), 0, 'normal'));
    const h = new Battle(d, setupForStage(d, st, party(), 0, 'hard'));
    expect(h.enemies[0].maxHp).toBe(Math.round(n.enemies[0].maxHp * BALANCE.difficulty.hard.enemyHp));
    expect(h.enemies[0].attack).toBeGreaterThan(n.enemies[0].attack);
  });
});
