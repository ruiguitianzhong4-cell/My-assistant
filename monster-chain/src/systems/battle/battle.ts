// バトルのルール。画面にもパズルの仕組みにも依存しない（パズルからは ClearEvent だけ受け取る）。
//
// 時間の管理はここに一元化する：
// - update(realDt) が1フレームぶんの実時間を受け取り、ゲームを進める時間（gameDt）を返す
// - スキル演出中は gameDt = 0：バトル時間・敵の攻撃タイマー・強化の残り時間が止まり、
//   呼び出し側はパズルにも gameDt を渡すのでパズル（落下・コンボ猶予）も止まる
// - なぞっている間は普通に進む
// どれか1つのタイマーだけが進む、ということが起きないよう、時間を進める場所はここだけにする。

import { BALANCE } from '../../data/balance';
import { elementMultiplier, type GameData } from '../../data/registry';
import type { ClearEvent } from '../puzzle/types';
import type { EvolutionChange, EvolutionState } from '../evolution/evolution';
import type { BossSpecialDef } from '../../data/types';
import type { BattleEnemy, BattleEvent, BattleMember, BattleOutcome, BattleSetup, SpecialResult, SpecialWarning } from './types';

type Listener = (e: BattleEvent) => void;
/** 味方にかかる効果（atkDown は大型ボスの弱体化攻撃） */
type BuffEffect = 'atkUp' | 'defUp' | 'enemyAtkDown' | 'atkDown';

const B = BALANCE.battle;
const EV = BALANCE.evolution;
const EN = BALANCE.enemy;

/** 時間が止まる演出（スキル・進化）。1つずつ順番に出す */
type Presentation =
  | { kind: 'skill'; member: number; remaining: number }
  | { kind: 'evolution'; members: number[]; remaining: number };

/** チェーンボーナス（3個で1.0、以降1個ごとに増える。上限あり） */
export function chainBonus(count: number): number {
  return Math.min(B.chainBonusMax, 1 + Math.max(0, count - BALANCE.board.minChain) * B.chainBonusPerPiece);
}

/** コンボボーナス（1コンボ目は1.0） */
export function comboBonus(combo: number): number {
  return Math.min(B.comboBonusMax, 1 + Math.max(0, combo - 1) * B.comboBonusPerCombo);
}

/** 同属性ボーナス（スキルエネルギー）：いちばん多い属性の人数で決める */
/** 同じ属性のモンスターが n 体いるときの1体あたりの倍率（仕様のテスト用設定。4体以上は表の最後の値） */
export function sameElementRatio(n: number): number {
  const t = B.sameElementRatio;
  if (n <= 0) return 0;
  return t[Math.min(n, t.length - 1)];
}

export function sameElementEnergyBonus(members: readonly { element: string }[]): number {
  const counts = new Map<string, number>();
  for (const m of members) counts.set(m.element, (counts.get(m.element) ?? 0) + 1);
  const max = Math.max(0, ...counts.values());
  const table = BALANCE.element.sameElementEnergyBonus;
  return table[Math.min(max, table.length - 1)];
}

export class Battle {
  readonly members: BattleMember[];
  readonly enemies: BattleEnemy[];
  maxHp = 0;
  readonly timeLimitSec: number;
  hp: number;
  energy = 0;
  /** バトルの経過時間（秒）。スキル演出中は止まる */
  time = 0;
  outcome: BattleOutcome | null = null;
  /** いま出している演出（スキル・進化）。この間は時間が止まる */
  presentation: Presentation | null = null;
  /** 発動待ちのスキル（メンバー番号、順番どおり） */
  readonly skillQueue: number[] = [];
  /** 出す予定の進化演出（同じ消去で進化したメンバーはまとめて1回） */
  readonly evolutionQueue: number[][] = [];
  readonly evolution: EvolutionState;
  readonly buffs = new Map<BuffEffect, { value: number; remaining: number }>();
  /** 大型ボスの特殊攻撃の予告中（なければ null） */
  special: SpecialWarning | null = null;
  private listeners = new Set<Listener>();
  private readonly energyBonus: number;

  constructor(private data: GameData, setup: BattleSetup) {
    if (setup.members.length === 0) throw new Error('メンバーがいません');
    if (setup.enemies.length === 0) throw new Error('敵がいません');
    this.members = setup.members;
    this.evolution = setup.evolution;
    for (const m of this.members) {
      m.form = this.evolution.form(m.monsterId);
      m.skill = data.skills.get(m.form.skillId)!;
    }
    this.maxHp = this.members.reduce((s, m) => s + m.form.hp, 0);
    const diff = BALANCE.difficulty[setup.difficulty];
    this.enemies = setup.enemies.map(def => ({
      def,
      maxHp: Math.round(def.hp * diff.enemyHp),
      hp: Math.round(def.hp * diff.enemyHp),
      attack: Math.round(def.attack * diff.enemyAttack),
      timer: def.attackIntervalSec * B.enemyTimerStart,
      regenTimer: 0,
      specialTimer: 0,
      specialIndex: 0,
    }));
    this.hp = Math.min(this.maxHp, setup.startHp ?? this.maxHp);
    this.timeLimitSec = setup.timeLimitSec;
    this.energyBonus = sameElementEnergyBonus(setup.members);
  }

  on(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  private emit(e: BattleEvent): void {
    for (const l of this.listeners) l(e);
  }

  get running(): boolean {
    return this.outcome === null;
  }

  /** スキル・進化の演出中（時間が止まっている） */
  get paused(): boolean {
    return this.presentation !== null;
  }

  /** 演出中のスキル（なければ null） */
  get activeSkill(): { member: number; remaining: number } | null {
    const p = this.presentation;
    return p?.kind === 'skill' ? { member: p.member, remaining: p.remaining } : null;
  }

  /** 演出中の進化（なければ null） */
  get activeEvolution(): number[] | null {
    const p = this.presentation;
    return p?.kind === 'evolution' ? p.members : null;
  }

  get timeLeftSec(): number {
    return Math.max(0, this.timeLimitSec - this.time);
  }

  /** いま攻撃の対象になる敵（生きている先頭）。いなければ -1 */
  get targetIndex(): number {
    return this.enemies.findIndex(e => e.hp > 0);
  }

  buffValue(effect: BuffEffect): number {
    return this.buffs.get(effect)?.value ?? 0;
  }

  /**
   * 1フレーム進める。戻り値はゲームを進めた時間（スキル演出中・終了後は 0）。
   * 呼び出し側は戻り値をそのままパズルの update に渡す。
   */
  update(realDt: number): number {
    if (!this.running || realDt <= 0) return 0;
    if (this.presentation) {
      this.presentation.remaining -= realDt;
      if (this.presentation.remaining <= 0) {
        const p = this.presentation;
        this.presentation = null;
        if (p.kind === 'skill') this.emit({ type: 'skillEnd', member: p.member });
        else this.emit({ type: 'evolutionShowEnd', members: p.members });
        this.startNextPresentation();
      }
      return 0; // 演出中はゲーム時間を進めない（演出が終わったフレームも進めない）
    }
    const dt = Math.min(realDt, this.timeLeftSec);
    this.time += dt;
    for (const [k, b] of this.buffs) {
      b.remaining -= dt;
      if (b.remaining <= 0) this.buffs.delete(k);
    }
    this.enemies.forEach((e, i) => {
      if (e.hp <= 0 || !this.running) return;
      e.timer += dt;
      if (e.timer >= e.def.attackIntervalSec) {
        e.timer -= e.def.attackIntervalSec;
        this.enemyAttack(i);
      }
      const a = e.def.ability;
      if (a?.kind === 'regen' && this.running) {
        e.regenTimer += dt;
        if (e.regenTimer >= a.intervalSec) {
          e.regenTimer -= a.intervalSec;
          const before = e.hp;
          e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * a.ratio));
          if (e.hp > before) this.emit({ type: 'enemyHeal', enemy: i, amount: e.hp - before });
        }
      }
      if (e.def.specials?.length && this.running) this.updateSpecial(i, dt);
    });
    if (this.running && this.time >= this.timeLimitSec) this.finish('timeout');
    return dt;
  }

  /** 敵の攻撃が味方に当たるときのダメージ（敵攻撃DOWN・防御UPを反映） */
  private incomingDamage(raw: number): number {
    return Math.round(raw * (1 - this.buffValue('enemyAtkDown')) * (1 - this.buffValue('defUp')));
  }

  private enemyAttack(i: number): void {
    const e = this.enemies[i];
    const damage = this.incomingDamage(e.attack);
    this.hp = Math.max(0, this.hp - damage);
    this.emit({ type: 'enemyAttack', enemy: i, damage });
    if (this.hp <= 0) { this.finish('lose'); return; }
    const a = e.def.ability;
    if (a?.kind === 'jam') this.emit({ type: 'jam', enemy: i, count: a.count, seconds: a.durationSec });
    if (a?.kind === 'drain') this.loseEnergy(i, a.amount);
  }

  private loseEnergy(enemy: number, amount: number): void {
    const before = this.energy;
    this.energy = Math.max(0, this.energy - amount);
    if (before > this.energy) this.emit({ type: 'drain', enemy, amount: before - this.energy });
  }

  // ---- 大型ボスの特殊攻撃 ----
  // 一定時間ごとに予告 → warnSec 秒後に発動。予告中にパズルの条件を満たすと阻止、半分以上なら弱体化。
  // 予告の残り時間もバトル時間で進む（スキル・進化の演出中は止まる）。

  private updateSpecial(i: number, dt: number): void {
    const e = this.enemies[i];
    const w = this.special;
    if (w && w.enemy === i) {
      w.remaining -= dt;
      if (w.remaining <= 0) this.resolveSpecial(this.counterRatio(w) >= EN.counterWeakenAt ? 'weakened' : 'hit');
      return;
    }
    if (w) return; // ほかの敵が予告中
    e.specialTimer += dt;
    const wait = e.specialIndex === 0 ? EN.firstSpecialSec : e.def.specialIntervalSec!;
    if (e.specialTimer >= wait) {
      e.specialTimer = 0;
      const def = e.def.specials![e.specialIndex % e.def.specials!.length];
      e.specialIndex++;
      this.special = { enemy: i, def, remaining: def.warnSec, progress: 0 };
      this.emit({ type: 'specialWarn', enemy: i, special: def });
    }
  }

  /** 阻止条件の達成率（0〜1） */
  counterRatio(w: SpecialWarning = this.special!): number {
    const c = w.def.counter;
    return Math.min(1, w.progress / (c.type === 'chain' ? c.min : c.count));
  }

  private resolveSpecial(result: SpecialResult): void {
    const w = this.special;
    if (!w) return;
    this.special = null;
    const e = this.enemies[w.enemy];
    let damage: number | undefined;
    if (result === 'hit' || result === 'weakened') {
      const f = result === 'weakened' ? EN.weakenedRatio : 1;
      damage = this.applySpecialEffect(w.enemy, e, w.def, f);
    }
    this.emit({ type: 'specialResolve', enemy: w.enemy, special: w.def, result, damage });
    if (this.hp <= 0) this.finish('lose');
  }

  private applySpecialEffect(i: number, e: BattleEnemy, sp: BossSpecialDef, f: number): number | undefined {
    switch (sp.kind) {
      case 'strong': {
        const damage = this.incomingDamage(e.attack * sp.power * f);
        this.hp = Math.max(0, this.hp - damage);
        return damage;
      }
      case 'jam':
        this.emit({ type: 'jam', enemy: i, count: Math.max(1, Math.round(sp.power * f)), seconds: sp.durationSec! });
        return undefined;
      case 'weaken': {
        const value = Math.min(B.buffCap, sp.power * f);
        const cur = this.buffs.get('atkDown');
        this.buffs.set('atkDown', { value: Math.max(value, cur?.value ?? 0), remaining: Math.max(sp.durationSec!, cur?.remaining ?? 0) });
        return undefined;
      }
      case 'energy':
        this.loseEnergy(i, sp.power * f);
        return undefined;
    }
  }

  /** 消去で特殊攻撃の阻止条件を進める。満たしたらその場で阻止 */
  private progressCounter(ev: ClearEvent): void {
    const w = this.special;
    if (!w) return;
    w.progress = w.def.counter.type === 'chain' ? Math.max(w.progress, ev.count) : w.progress + ev.count;
    if (this.counterRatio(w) >= 1) this.resolveSpecial('blocked');
  }

  /** パズルで消したときの効果 */
  applyClear(ev: ClearEvent): void {
    if (!this.running) return;
    this.progressCounter(ev);
    const cb = chainBonus(ev.count) * comboBonus(ev.combo);
    if (ev.kind.type === 'element') {
      const element = ev.kind.element;
      const attackers = this.members.flatMap((m, i) => (m.element === element ? [i] : []));
      if (attackers.length === 0) {
        // 編成にいない属性の玉：攻撃・進化ゲージはなし。エネルギーだけ（コンボは続く）
        this.gainEnergy(ev.count * B.energyPerElementPiece * cb);
        return;
      }
      // その属性のモンスター全員が攻撃。1体あたりの倍率は人数で決まる（攻撃力の計算式はそのまま、倍率を1回だけ掛ける）
      const ratio = sameElementRatio(attackers.length);
      const scale = B.piecesPerAttack > 0 ? ev.count / B.piecesPerAttack : 1;
      for (const mi of attackers) this.memberAttack(mi, scale * ratio, cb, false);
      this.gainEnergy(ev.count * B.energyPerMonsterPiece * cb);
      if (ev.count >= B.assistMinChain || ev.combo >= B.assistMinCombo) {
        this.members.forEach((_, j) => { if (!attackers.includes(j)) this.memberAttack(j, B.assistRatio, 1, true); });
      }
      // 攻撃のあとで進化ゲージ（進化した姿は次の攻撃から）。同じ属性の全員に、人数の倍率を掛けて
      this.gainGauge(attackers, ev.count * EV.gaugePerMonsterPiece * cb * ratio);
    } else if (ev.kind.common === 'energy') {
      this.gainEnergy(ev.count * B.energyPerEnergyPiece * cb);
    } else if (ev.kind.common === 'heal') {
      this.heal(ev.count * B.healPerPiece * this.maxHp);
    } else {
      // 進化ピース：編成の全員の進化ゲージが増える
      this.gainGauge(this.members.map((_, i) => i), ev.count * EV.gaugePerEvolvePiece * cb);
    }
  }

  /** 進化ゲージを足し、進化したらその場で能力を切りかえて演出を予約する */
  private gainGauge(memberIdx: number[], amount: number): void {
    const evolved: number[] = [];
    for (const mi of memberIdx) {
      const m = this.members[mi];
      const changes: EvolutionChange[] = this.evolution.addGauge(m.monsterId, amount);
      this.emit({ type: 'gauge', member: mi, amount });
      for (const c of changes) {
        if (c.type === 'evolve') {
          this.refreshMember(m);
          this.emit({ type: 'evolve', member: mi, from: c.from, to: c.to });
          if (!evolved.includes(mi)) evolved.push(mi);
        } else {
          this.emit({ type: 'specialBoost', member: mi, level: c.level });
        }
      }
    }
    if (evolved.length && this.running) {
      this.evolutionQueue.push(evolved);
      if (!this.presentation) this.startNextPresentation();
    }
  }

  /**
   * メンバーの姿を進化の状態に合わせる。
   * HP は最大HPが増えたぶんだけ今のHPも増やす（受けたダメージはそのまま）。
   */
  private refreshMember(m: BattleMember): void {
    const form = this.evolution.form(m.monsterId);
    m.form = form;
    m.skill = this.data.skills.get(form.skillId)!;
    const maxHp = this.members.reduce((s, x) => s + x.form.hp, 0);
    if (maxHp !== this.maxHp) this.hp = Math.min(maxHp, this.hp + (maxHp - this.maxHp));
    this.maxHp = maxHp;
  }

  /** スキル威力の倍率（進化の姿 × 必殺技の強化段階） */
  skillPower(mi: number): number {
    const m = this.members[mi];
    return m.skill.power * m.form.skillPower * this.evolution.skillBoostMultiplier(m.monsterId);
  }

  private memberAttack(mi: number, scale: number, bonus: number, assist: boolean): void {
    const ti = this.targetIndex;
    if (ti < 0 || !this.running) return;
    const m = this.members[mi];
    const target = this.enemies[ti];
    const multiplier = elementMultiplier(this.data, m.element, target.def.element);
    const damage = this.damageEnemy(ti, m.form.attack * scale * bonus * multiplier * this.attackModifier());
    this.emit({ type: 'attack', member: mi, enemy: ti, damage, multiplier, assist });
    this.checkWin(ti);
  }

  /** 味方の攻撃力の倍率（攻撃UP・攻撃DOWN） */
  private attackModifier(): number {
    return (1 + this.buffValue('atkUp')) * (1 - this.buffValue('atkDown'));
  }

  /** 敵にダメージを与える（防御の特殊能力を反映）。与えたダメージを返す */
  private damageEnemy(i: number, raw: number): number {
    const e = this.enemies[i];
    const guard = e.def.ability?.kind === 'guard' ? e.def.ability.ratio : 0;
    const damage = Math.max(1, Math.round(raw * (1 - guard)));
    e.hp = Math.max(0, e.hp - damage);
    return damage;
  }

  private checkWin(i: number): void {
    if (this.enemies[i].hp > 0) return;
    this.emit({ type: 'enemyDefeated', enemy: i });
    if (this.special?.enemy === i) this.resolveSpecial('cancelled');
    if (this.enemies.every(e => e.hp <= 0)) this.finish('win');
  }

  private gainEnergy(amount: number): void {
    const add = amount * (1 + this.energyBonus);
    const before = this.energy;
    this.energy = Math.min(B.energyMax, this.energy + add);
    if (this.energy > before) this.emit({ type: 'energy', amount: this.energy - before });
  }

  private heal(amount: number): void {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, Math.round(this.hp + amount));
    this.emit({ type: 'heal', amount: this.hp - before });
  }

  /** スキルを使えるか（エネルギーが足りて、まだ発動待ちでない） */
  canUseSkill(mi: number): boolean {
    const m = this.members[mi];
    if (!m || !this.running) return false;
    if (this.activeSkill?.member === mi || this.skillQueue.includes(mi)) return false;
    return this.energy >= m.skill.energyCost;
  }

  /**
   * スキルを使う。エネルギーはすぐ減らし、演出は1体ずつ順番に行う。
   * 使えなければ false。
   */
  requestSkill(mi: number): boolean {
    if (!this.canUseSkill(mi)) return false;
    this.energy -= this.members[mi].skill.energyCost;
    this.skillQueue.push(mi);
    this.emit({ type: 'skillQueued', member: mi });
    if (!this.presentation) this.startNextPresentation();
    return true;
  }

  /** 次の演出を始める。進化の演出を先に出す（変わった姿をすぐ見せる） */
  private startNextPresentation(): void {
    if (!this.running) { this.skillQueue.length = 0; this.evolutionQueue.length = 0; return; }
    const evo = this.evolutionQueue.shift();
    if (evo) {
      this.presentation = { kind: 'evolution', members: evo, remaining: EV.pauseSec };
      this.emit({ type: 'evolutionShow', members: evo });
      return;
    }
    const mi = this.skillQueue.shift();
    if (mi === undefined) return;
    this.presentation = { kind: 'skill', member: mi, remaining: B.skillPauseSec };
    this.emit({ type: 'skillStart', member: mi });
    this.applySkill(mi);
  }

  private applySkill(mi: number): void {
    const m = this.members[mi];
    const sk = m.skill;
    const power = this.skillPower(mi);
    switch (sk.effect) {
      case 'damage': {
        const ti = this.targetIndex;
        if (ti < 0) return;
        const multiplier = elementMultiplier(this.data, m.element, this.enemies[ti].def.element);
        const damage = this.damageEnemy(ti, m.form.attack * power * multiplier * this.attackModifier());
        this.emit({ type: 'skillDamage', member: mi, enemy: ti, damage, multiplier });
        this.checkWin(ti);
        return;
      }
      case 'heal':
        this.heal(this.maxHp * Math.min(1, power));
        return;
      case 'atkUp':
      case 'defUp':
      case 'enemyAtkDown': {
        const value = Math.min(B.buffCap, power);
        const durationSec = sk.durationSec ?? 0;
        const cur = this.buffs.get(sk.effect);
        // 同じ効果を重ねたら、強いほうの値と長いほうの時間にする
        this.buffs.set(sk.effect, { value: Math.max(value, cur?.value ?? 0), remaining: Math.max(durationSec, cur?.remaining ?? 0) });
        this.emit({ type: 'buff', effect: sk.effect, value, durationSec });
        return;
      }
      case 'enemyDelay':
        for (const e of this.enemies) if (e.hp > 0) e.timer -= power;
        this.emit({ type: 'enemyDelay', seconds: power });
        return;
    }
  }

  private finish(outcome: BattleOutcome): void {
    if (!this.running) return;
    this.outcome = outcome;
    this.presentation = null;
    this.special = null;
    this.skillQueue.length = 0;
    this.evolutionQueue.length = 0;
    this.emit({ type: 'end', outcome });
  }
}
