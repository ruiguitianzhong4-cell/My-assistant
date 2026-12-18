import { kindOf } from './helpers/puzzle';
import { describe, expect, it } from 'vitest';
import { buildGameData } from '../src/data/registry';
import { Battle } from '../src/systems/battle/battle';
import { BattleSession, membersFromParty, evolutionForStage, rollEncounter } from '../src/systems/battle/session';
import type { BattleEvent } from '../src/systems/battle/types';
import type { BossSpecialDef, EnemyDef } from '../src/data/types';
import type { ClearEvent, PieceKind } from '../src/systems/puzzle/types';
import { StageRun } from '../src/systems/stage/stageRun';
import { applyBattleReport, canChallenge, isAreaUnlocked } from '../src/systems/stage/progress';
import { createNewSave } from '../src/save/sanitize';
import { mulberry32 } from '../src/systems/puzzle/rng';
import { BALANCE } from '../src/data/balance';
import { makePuzzle } from './helpers/puzzle';

const d = buildGameData();
const STARTERS = ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'];
const party = () => STARTERS.map(id => d.monsters.get(id)!);
const enemy = (o: Partial<EnemyDef> = {}): EnemyDef => ({
  id: 'x', name: '的', element: 'dark', rank: 'normal', hp: 100000, attack: 100, attackIntervalSec: 5, glyph: '的', ...o,
});
const mkBattle = (enemies: EnemyDef[], time = 120) => {
  const b = new Battle(d, {
    members: membersFromParty(d, party()), enemies, timeLimitSec: time, difficulty: 'normal', evolution: evolutionForStage(d, party()),
  });
  const events: BattleEvent[] = [];
  b.on(e => events.push(e));
  return { b, events };
};
const clear = (kind: PieceKind, count = 3): ClearEvent => ({ key: '', kind, count, combo: 1, pieces: [], time: 0 });
/** そのモンスターの属性の玉 */
const mon = (id: string): PieceKind => kindOf(id);
const run = (b: Battle, sec: number, step = 0.05) => { for (let t = 0; t < sec - 1e-9; t += step) b.update(Math.min(step, sec - t)); };
/** 全部の敵を倒して勝たせる */
const winBattle = (b: Battle) => { for (const e of b.enemies) e.hp = 1; for (let i = 0; i < b.enemies.length && b.running; i++) b.applyClear(clear(mon('arseon'), 3)); };

describe('編成にいない属性の玉', () => {
  it('攻撃・進化ゲージはなく、エネルギーだけ増える', () => {
    // 闇のモンスターがいない編成（火2・水・木・光）
    const noDark = ['volg', 'gladio', 'nereis', 'balgros', 'arseon'].map(id => d.monsters.get(id)!);
    const b = new Battle(d, { members: membersFromParty(d, noDark), enemies: [enemy()], timeLimitSec: 120, difficulty: 'normal', evolution: evolutionForStage(d, noDark) });
    const events: BattleEvent[] = [];
    b.on(e => events.push(e));
    b.applyClear(clear({ type: 'element', element: 'dark' }, 5));
    expect(events.some(e => e.type === 'attack')).toBe(false);
    expect(events.some(e => e.type === 'gauge')).toBe(false);
    expect(b.energy).toBeGreaterThan(0);
  });
});

describe('敵の特殊能力', () => {
  it('防御：受けるダメージが減る', () => {
    const plain = mkBattle([enemy()]).b;
    const guard = mkBattle([enemy({ ability: { kind: 'guard', ratio: 0.4 } })]).b;
    plain.applyClear(clear(mon('arseon')));
    guard.applyClear(clear(mon('arseon')));
    const dp = 100000 - plain.enemies[0].hp;
    expect(100000 - guard.enemies[0].hp).toBe(Math.round(dp * 0.6));
  });

  it('回復：一定時間ごとに自分のHPを回復する（スキル演出中は止まる）', () => {
    const { b, events } = mkBattle([enemy({ attackIntervalSec: 999, ability: { kind: 'regen', ratio: 0.1, intervalSec: 5 } })]);
    b.enemies[0].hp = 50000;
    run(b, 4.9);
    expect(b.enemies[0].hp).toBe(50000);
    run(b, 0.2);
    expect(b.enemies[0].hp).toBe(60000);
    expect(events.some(e => e.type === 'enemyHeal')).toBe(true);
  });

  it('妨害：攻撃のたびにピースを封じる（パズルに伝わる）', () => {
    const { b } = mkBattle([enemy({ attackIntervalSec: 2, ability: { kind: 'jam', count: 3, durationSec: 4 } })]);
    const { ctl } = makePuzzle(Array(7).fill('A B C A B C A'));
    const s = new BattleSession(b, ctl, mulberry32(1));
    const step = (sec: number) => { for (let t = 0; t < sec - 1e-9; t += 0.05) s.update(0.05); };
    step(2.1); // 2秒で1回目の攻撃
    expect(ctl.lockedCount).toBe(3);
    step(2); // 4秒で2回目
    expect(ctl.lockedCount).toBe(6);
    step(2); // 6秒で1回目のぶんが解け、3回目で3個増える
    expect(ctl.lockedCount).toBe(6);
    b.enemies[0].attack = 0;
    s.dispose();
  });

  it('吸収：攻撃のたびにエネルギーが減る', () => {
    const { b } = mkBattle([enemy({ attackIntervalSec: 2, ability: { kind: 'drain', amount: 10 } })]);
    b.energy = 30;
    run(b, 2.01);
    expect(b.energy).toBe(20);
  });
});

describe('封じられたピース', () => {
  it('なぞり始めにも途中にもできず、時間で解ける', () => {
    const { ctl } = makePuzzle(['A A A A A A A', 'B B B B B B B', 'A A A A A A A', 'B B B B B B B', 'A A A A A A A', 'B B B B B B B', 'A A A A A A A']);
    const at = (c: number, r: number) => ctl.board.at(c, r)!;
    // 狙ったピースを封じる（rng を固定してもよいが、ここでは全部の候補から (1,0) を選ばせる）
    const target = at(1, 0).id;
    const ids = ctl.board.all().map(p => p.id);
    ctl.lockRandom(1, 2, () => ids.indexOf(target) / ids.length + 1e-9);
    expect(ctl.isLocked(target)).toBe(true);
    ctl.pointerDown(1, 0);
    expect(ctl.chaining).toBe(false);
    ctl.pointerDown(0, 0);
    ctl.pointerMove(1, 0);
    ctl.pointerMove(2, 0);
    expect(ctl.chainLength).toBe(1); // (1,0) を飛ばせないので (2,0) にはつながらない
    ctl.pointerCancel();
    ctl.update(2.01);
    expect(ctl.isLocked(target)).toBe(false);
    ctl.pointerDown(0, 0);
    ctl.pointerMove(1, 0);
    ctl.pointerMove(2, 0);
    expect(ctl.chainLength).toBe(3);
  });
});

describe('大型ボスの特殊攻撃', () => {
  const sp = (o: Partial<BossSpecialDef>): BossSpecialDef =>
    ({ id: 'sp', name: '必殺', kind: 'strong', warnSec: 5, counter: { type: 'chain', min: 7 }, power: 3, ...o });
  const boss = (specials: BossSpecialDef[]) =>
    enemy({ rank: 'bigBoss', attack: 100, attackIntervalSec: 999, specials, specialIntervalSec: 10 });
  const first = BALANCE.enemy.firstSpecialSec;

  it('予告してから発動する。防げなかったら大ダメージ', () => {
    const { b, events } = mkBattle([boss([sp({})])]);
    run(b, first - 0.1);
    expect(b.special).toBeNull();
    run(b, 0.2);
    expect(b.special?.def.id).toBe('sp');
    expect(events.some(e => e.type === 'specialWarn')).toBe(true);
    const hp = b.hp;
    run(b, 5);
    expect(b.special).toBeNull();
    expect(hp - b.hp).toBe(300);
    expect(events.find(e => e.type === 'specialResolve')).toMatchObject({ result: 'hit', damage: 300 });
  });

  it('予告中に条件を満たすと阻止、半分以上なら弱体化', () => {
    const blocked = mkBattle([boss([sp({})])]);
    run(blocked.b, first + 0.1);
    blocked.b.applyClear(clear(mon('arseon'), 7));
    expect(blocked.b.special).toBeNull();
    expect(blocked.events.find(e => e.type === 'specialResolve')).toMatchObject({ result: 'blocked' });

    const weak = mkBattle([boss([sp({ counter: { type: 'pieces', count: 10 } })])]);
    run(weak.b, first + 0.1);
    weak.b.applyClear(clear(mon('arseon'), 3));
    weak.b.applyClear(clear(mon('arseon'), 3)); // 6/10
    const hp = weak.b.hp;
    run(weak.b, 5);
    expect(weak.events.find(e => e.type === 'specialResolve')).toMatchObject({ result: 'weakened' });
    expect(hp - weak.b.hp).toBe(150);
  });

  it('ペナルティは種類ごとに違う：妨害・攻撃力低下・エネルギー減少', () => {
    const jam = mkBattle([boss([sp({ kind: 'jam', power: 6, durationSec: 5 })])]);
    run(jam.b, first + 5.2);
    expect(jam.events.find(e => e.type === 'jam')).toMatchObject({ count: 6, seconds: 5 });

    const weaken = mkBattle([boss([sp({ kind: 'weaken', power: 0.3, durationSec: 10 })])]);
    run(weaken.b, first + 5.2);
    expect(weaken.b.buffValue('atkDown')).toBeCloseTo(0.3);
    const before = weaken.b.enemies[0].hp;
    weaken.b.applyClear(clear(mon('arseon')));
    const plain = mkBattle([boss([])]);
    plain.b.applyClear(clear(mon('arseon')));
    expect(before - weaken.b.enemies[0].hp).toBe(Math.round((100000 - plain.b.enemies[0].hp) * 0.7));

    const en = mkBattle([boss([sp({ kind: 'energy', power: 40 })])]);
    en.b.energy = 60;
    run(en.b, first + 5.2);
    expect(en.b.energy).toBe(20);
  });

  it('スキル演出中は予告の残り時間も止まる。特殊攻撃は順番にくり返す', () => {
    const { b, events } = mkBattle([boss([sp({ id: 'a' }), sp({ id: 'b' })])]);
    run(b, first + 1);
    const left = b.special!.remaining;
    b.energy = 100;
    b.requestSkill(3);
    b.update(0.5);
    expect(b.special!.remaining).toBe(left);
    run(b, 20);
    const warns = events.filter(e => e.type === 'specialWarn').map(e => (e as { special: BossSpecialDef }).special.id);
    expect(warns.slice(0, 2)).toEqual(['a', 'b']);
  });

  it('データの大型ボスは特殊攻撃を持ち、予告時間と阻止条件がある', () => {
    const bb = [...d.enemies.values()].filter(e => e.rank === 'bigBoss');
    expect(bb.length).toBeGreaterThan(0);
    for (const e of bb) {
      expect(e.specials!.length).toBeGreaterThan(0);
      expect(new Set(e.specials!.map(s => s.kind)).size).toBe(4);
    }
  });
});

describe('敵の構成', () => {
  it('固定の敵は必ず、ランダム枠は候補から重複なしで選ぶ。第3戦のボスは固定', () => {
    const rng = mulberry32(3);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const enc = d.encounters.a1_s2[1];
      const es = rollEncounter(d, enc, rng).map(e => e.id);
      expect(es.slice(0, enc.fixed.length)).toEqual(enc.fixed);
      expect(new Set(es).size).toBe(es.length);
      seen.add(es.join(','));
    }
    expect(seen.size).toBeGreaterThan(1);
    for (const st of d.stages.values()) {
      if (st.kind !== 'normal') continue;
      const enc = d.encounters[st.id];
      const ranks = (i: number) => [...enc[i].fixed, ...(enc[i].pool ?? [])].map(id => d.enemies.get(id)!.rank);
      expect(ranks(0).every(r => r === 'normal')).toBe(true);
      expect(enc[1].fixed.some(id => d.enemies.get(id)!.rank === 'strong')).toBe(true);
      expect(enc[2].pick ?? 0).toBe(0);
      expect(ranks(2)).toContain('boss');
    }
  });
});

describe('ステージの進行（3連戦）', () => {
  const st = d.stages.get('a1_s1')!;

  it('勝つと次の戦闘へ。HPを30%回復（最大HPは超えない）し、HPと進化を引き継ぐ', () => {
    const r = new StageRun(d, st, party(), { rng: mulberry32(1) });
    const b1 = new Battle(d, r.startBattle());
    b1.applyClear(clear({ type: 'common', common: 'evolve' }, 20)); // 全員成体に進化
    expect(r.evolution.get('volg').stage).toBe('adult');
    b1.hp = Math.round(b1.maxHp * 0.5);
    winBattle(b1);
    const rep = r.finishBattle(b1);
    expect(rep).toMatchObject({ outcome: 'win', status: 'ready', battleIndex: 0 });
    expect(rep.healed).toBe(Math.round(b1.maxHp * 0.3));
    expect(r.battleIndex).toBe(1);
    const b2 = new Battle(d, r.startBattle());
    expect(b2.hp).toBe(Math.round(b1.maxHp * 0.5) + Math.round(b1.maxHp * 0.3));
    expect(b2.members[0].form.stage).toBe('adult');
    expect(b2.enemies.some(e => e.def.rank === 'strong')).toBe(true);
    b2.hp = b2.maxHp - 10;
    winBattle(b2);
    expect(r.finishBattle(b2).healed).toBe(10);
    const b3 = new Battle(d, r.startBattle());
    expect(b3.hp).toBe(b3.maxHp);
    expect(b3.enemies.map(e => e.def.id)).toEqual(['b_beetle']);
    winBattle(b3);
    const last = r.finishBattle(b3);
    expect(last).toMatchObject({ status: 'cleared', healed: 0, firstClear: true, unlocks: ['a1_s2'] });
    expect(last.clearReward).toMatchObject({ coin: st.clearReward.coin, gem: st.clearReward.firstClearGem });
    expect(r.evolution.get('volg').stage).toBe('baby'); // ステージ終了で初期状態
    expect(() => r.startBattle()).toThrow();
  });

  it('負けたらステージ失敗。そのバトルの報酬はなく、それまでの報酬は残る。進化は初期状態へ', () => {
    const r = new StageRun(d, st, party());
    const b1 = new Battle(d, r.startBattle());
    winBattle(b1);
    const rep1 = r.finishBattle(b1);
    expect(rep1.reward.coin).toBe(b1.enemies.length * BALANCE.reward.enemyCoin.normal);
    const b2 = new Battle(d, r.startBattle());
    b2.applyClear(clear({ type: 'common', common: 'evolve' }, 30));
    b2.enemies[0].hp = 0; // 1体は倒したが…
    b2.hp = 1;
    run(b2, 10);
    expect(b2.outcome).toBe('lose');
    const rep2 = r.finishBattle(b2);
    expect(rep2).toMatchObject({ status: 'failed', reward: { coin: 0, gem: 0 } });
    expect(r.total.coin).toBe(rep1.reward.coin);
    expect(r.evolution.get('volg').stage).toBe('baby');
  });

  it('大型ボスは1戦だけ。終わると進化をリセット。2回目以降のクリアはジェムなし。ハードは報酬が増える', () => {
    const boss = d.stages.get('a1_boss')!;
    const r = new StageRun(d, boss, party(), { difficulty: 'hard', alreadyCleared: true });
    const b = new Battle(d, r.startBattle());
    expect(b.timeLimitSec).toBe(120);
    expect(b.enemies[0].def.rank).toBe('bigBoss');
    b.applyClear(clear({ type: 'common', common: 'evolve' }, 30));
    winBattle(b);
    const rep = r.finishBattle(b);
    expect(rep.status).toBe('cleared');
    expect(rep.clearReward).toMatchObject({ coin: boss.clearReward.coin * 2, gem: 0 });
    expect(rep.reward.coin).toBe(BALANCE.reward.enemyCoin.bigBoss * 2);
    expect(r.evolution.get('volg').stage).toBe('baby');
  });

  it('セーブへの反映：報酬・クリア記録・ステージ解放。ハードはノーマルクリア後', () => {
    const save = createNewSave(d, 0);
    expect(canChallenge(save, 'a1_s1', 'normal')).toBe(true);
    expect(canChallenge(save, 'a1_s1', 'hard')).toBe(false);
    expect(canChallenge(save, 'a1_s2', 'normal')).toBe(false);
    const r = new StageRun(d, st, party());
    for (let i = 0; i < 3; i++) {
      const b = new Battle(d, r.startBattle());
      winBattle(b);
      const unlocked = applyBattleReport(save, st, 'normal', r.finishBattle(b), STARTERS);
      expect(unlocked).toEqual(i === 2 ? ['a1_s2'] : []);
    }
    expect(save.currency.coin).toBe(r.total.coin);
    expect(save.currency.gem).toBe(st.clearReward.firstClearGem);
    expect(save.stageClears.a1_s1).toEqual({ normal: true });
    expect(canChallenge(save, 'a1_s1', 'hard')).toBe(true);
    expect(canChallenge(save, 'a1_s2', 'normal')).toBe(true);
    expect(isAreaUnlocked(save, d.areas[0])).toBe(true);
  });
});
