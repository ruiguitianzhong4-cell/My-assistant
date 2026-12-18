// ステージ挑戦1回ぶんの進行。画面にもセーブにも依存しない。
//
// 通常ステージ：第1戦（通常敵）→ 第2戦（強敵）→ 第3戦（ステージボス）
//   - 第1戦後・第2戦後にチーム最大HPの30%を回復（最大HPは超えない）。第3戦後はなし
//   - HP と進化の状態は次の戦闘に引き継ぐ
// 大型ボスステージ：専用の1戦
// ステージ終了（クリア・敗北）で進化の状態を初期状態に戻す。
//
// 報酬：勝ったバトルで倒した敵のぶんだけもらえる（負けたバトルのぶんはなし）。
//       ステージクリア報酬（コイン・欠片）は最後のボスを倒したときだけ。初回クリアならジェムも。
// 熟練度：戦闘に参加するたびに、勝敗に関係なく編成の全員が得る。

import { BALANCE } from '../../data/balance';
import type { GameData } from '../../data/registry';
import type { Difficulty, EnemyDef, EvolutionStage, MonsterBase, RouteIndex, StageDef } from '../../data/types';
import { GROWTH } from '../../data/provisional/growth';
import { EvolutionState } from '../evolution/evolution';
import type { Battle } from '../battle/battle';
import { rollEncounter, setupForStage } from '../battle/session';
import type { BattleOutcome, BattleSetup } from '../battle/types';

export interface Reward {
  coin: number;
  gem: number;
  /** モンスターの欠片（モンスターID → 個数） */
  shards: Record<string, number>;
}

export type RunStatus = 'ready' | 'fighting' | 'cleared' | 'failed';

export interface BattleReport {
  /** 何戦目だったか（0から） */
  battleIndex: number;
  outcome: BattleOutcome;
  /** 倒した敵の数 */
  defeated: number;
  /** このバトルの報酬（負けたら 0） */
  reward: Reward;
  /** 次の戦闘の前に回復した HP（なければ 0） */
  healed: number;
  /** 編成の全員が得た熟練度（勝敗に関係なく、参加した戦闘ごと） */
  mastery: number;
  /** バトル後のステージの状態 */
  status: RunStatus;
  /** ステージクリア報酬（クリアしたときだけ） */
  clearReward?: Reward;
  firstClear?: boolean;
  /** クリアで解放されるステージ（すでに解放済みのものも含む） */
  unlocks: string[];
}

export interface StageRunOptions {
  difficulty?: Difficulty;
  routes?: Readonly<Record<string, RouteIndex>>;
  rng?: () => number;
  /** この難易度をすでにクリアしているか（初回クリア報酬の判定） */
  alreadyCleared?: boolean;
  /** 開始進化段階（モンスターごと） */
  startStages?: Readonly<Record<string, EvolutionStage>>;
}

const zero = (): Reward => ({ coin: 0, gem: 0, shards: {} });

export class StageRun {
  readonly difficulty: Difficulty;
  readonly evolution: EvolutionState;
  battleIndex = 0;
  status: RunStatus = 'ready';
  /** 次の戦闘の開始HP（第1戦は満タン） */
  hp: number | undefined;
  /** このステージ挑戦でもらった報酬の合計 */
  readonly total: Reward = zero();
  /** このステージ挑戦で1体が得た熟練度の合計 */
  totalMastery = 0;
  readonly reports: BattleReport[] = [];
  /** いま戦っている（最後に戦った）敵 */
  enemies: EnemyDef[] = [];
  private rng: () => number;
  private alreadyCleared: boolean;

  constructor(private data: GameData, readonly stage: StageDef, readonly party: readonly MonsterBase[], opts: StageRunOptions = {}) {
    if (party.length === 0) throw new Error('編成が空です');
    this.difficulty = opts.difficulty ?? 'normal';
    this.rng = opts.rng ?? Math.random;
    this.alreadyCleared = opts.alreadyCleared ?? false;
    this.evolution = new EvolutionState(data, party.map(m => m.id), opts.routes ?? {}, opts.startStages ?? 'baby');
  }

  get battleCount(): number {
    return this.stage.battleCount;
  }

  get isLastBattle(): boolean {
    return this.battleIndex === this.battleCount - 1;
  }

  get lastReport(): BattleReport | undefined {
    return this.reports[this.reports.length - 1];
  }

  /** 次の戦闘を始める。敵の構成はこのときに決める（第1・2戦は一部ランダム） */
  startBattle(): BattleSetup {
    if (this.status !== 'ready') throw new Error(`戦闘を始められない状態です（${this.status}）`);
    const enc = this.data.encounters[this.stage.id][this.battleIndex];
    this.enemies = rollEncounter(this.data, enc, this.rng);
    this.status = 'fighting';
    return setupForStage(this.data, this.stage, this.party, this.battleIndex, this.difficulty, this.evolution, this.enemies, this.hp);
  }

  /** 戦闘が終わった。報酬・回復・次の状態を決める */
  finishBattle(battle: Battle): BattleReport {
    if (this.status !== 'fighting') throw new Error('戦闘中ではありません');
    if (battle.running || !battle.outcome) throw new Error('バトルがまだ終わっていません');
    const outcome = battle.outcome;
    const mult = BALANCE.difficulty[this.difficulty].reward;
    const defeated = battle.enemies.filter(e => e.hp <= 0);
    const report: BattleReport = {
      battleIndex: this.battleIndex, outcome, defeated: defeated.length,
      reward: zero(), healed: 0, status: 'failed', unlocks: [],
      mastery: GROWTH.masteryPerBattle[this.stage.kind],
    };
    if (outcome === 'win') {
      report.reward.coin = Math.round(defeated.reduce((s, e) => s + BALANCE.reward.enemyCoin[e.def.rank], 0) * mult);
      if (this.isLastBattle) {
        report.status = 'cleared';
        const first = !this.alreadyCleared;
        report.firstClear = first;
        const shards: Record<string, number> = {};
        for (const [id, n] of Object.entries(this.stage.clearReward.shards)) shards[id] = Math.round(n * mult);
        for (const m of this.party) shards[m.id] = (shards[m.id] ?? 0) + GROWTH.clearShardsPerMember;
        report.clearReward = { coin: Math.round(this.stage.clearReward.coin * mult), gem: first ? this.stage.clearReward.firstClearGem : 0, shards };
        report.unlocks = [...this.stage.unlocks];
        this.evolution.reset();
      } else {
        const heal = Math.round(battle.maxHp * BALANCE.stage.interBattleHealRatio);
        this.hp = Math.min(battle.maxHp, battle.hp + heal);
        report.healed = this.hp - battle.hp;
        report.status = 'ready';
        this.battleIndex++;
      }
    } else {
      this.evolution.reset();
    }
    this.status = report.status;
    for (const r of [report.reward, report.clearReward ?? zero()]) {
      this.total.coin += r.coin;
      this.total.gem += r.gem;
      for (const [id, n] of Object.entries(r.shards)) this.total.shards[id] = (this.total.shards[id] ?? 0) + n;
    }
    this.totalMastery += report.mastery;
    this.reports.push(report);
    return report;
  }
}
