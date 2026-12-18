// 進化の状態（ステージ1回ぶん）。バトルの外に置くので、通常ステージの3戦で引き継げる。
// ステージ終了・敗北時、大型ボスは1戦ごとに reset() で初期状態に戻す（systems/stage/stageRun.ts から呼ぶ）。
//
// 幼体 →（ゲージ満タン）→ 成体 →（ゲージ満タン）→ 最終進化（挑戦前に選んだルート）
// 最終進化後もゲージをためると必殺技（固有スキル）を最大3段階強化できる。
// 進化後に余ったゲージは次の段階へ持ち越す。

import { BALANCE } from '../../data/balance';
import { formFor, type GameData } from '../../data/registry';
import type { EvolutionStage, MonsterForm, RouteIndex } from '../../data/types';

export interface EvolutionProgress {
  stage: EvolutionStage;
  /** いまの段階でたまっているゲージ */
  gauge: number;
  /** 必殺技の強化段階（0〜3、最終進化後のみ増える） */
  boost: number;
}

export type EvolutionChange =
  | { type: 'evolve'; monsterId: string; from: MonsterForm; to: MonsterForm }
  | { type: 'boost'; monsterId: string; level: number };

const E = BALANCE.evolution;
const MAX_BOOST = BALANCE.growth.maxSpecialBoost;

export class EvolutionState {
  private progress = new Map<string, EvolutionProgress>();

  /**
   * @param monsterIds 編成のモンスター
   * @param routes モンスターごとの最終進化ルート（挑戦前に設定。ないものはルートA）
   * @param startStage 開始進化段階（全員同じ段階、またはモンスターごと。ないものは幼体）。熟練度とアカウントの進行度で解放
   */
  constructor(
    private data: GameData,
    readonly monsterIds: readonly string[],
    readonly routes: Readonly<Record<string, RouteIndex>> = {},
    private startStage: EvolutionStage | Readonly<Record<string, EvolutionStage>> = 'baby',
  ) {
    this.reset();
  }

  /** 初期状態に戻す */
  reset(): void {
    this.progress.clear();
    for (const id of this.monsterIds) this.progress.set(id, { stage: this.startOf(id), gauge: 0, boost: 0 });
  }

  /** 開始進化段階 */
  startOf(monsterId: string): EvolutionStage {
    return typeof this.startStage === 'string' ? this.startStage : this.startStage[monsterId] ?? 'baby';
  }

  get(monsterId: string): Readonly<EvolutionProgress> {
    const p = this.progress.get(monsterId);
    if (!p) throw new Error(`編成にいないモンスター: ${monsterId}`);
    return p;
  }

  route(monsterId: string): RouteIndex {
    return this.routes[monsterId] ?? 0;
  }

  /** いまの姿 */
  form(monsterId: string): MonsterForm {
    return formFor(this.data, monsterId, this.get(monsterId).stage, this.route(monsterId));
  }

  /** いまの段階で次に必要なゲージ（これ以上育たなければ 0） */
  threshold(monsterId: string): number {
    const p = this.get(monsterId);
    if (p.stage === 'baby') return E.gaugeToAdult;
    if (p.stage === 'adult') return E.gaugeToFinal;
    return p.boost < MAX_BOOST ? E.gaugePerBoost : 0;
  }

  /** 画面表示用：いまの段階のゲージのたまり具合（0〜1。育ちきったら 1） */
  ratio(monsterId: string): number {
    const t = this.threshold(monsterId);
    return t === 0 ? 1 : Math.min(1, this.get(monsterId).gauge / t);
  }

  /** 必殺技（固有スキル）の威力倍率 */
  skillBoostMultiplier(monsterId: string): number {
    return 1 + this.get(monsterId).boost * E.boostSkillPerLevel;
  }

  /** ゲージを足す。条件を満たしたらその場で進化・強化し、起きた変化を返す */
  addGauge(monsterId: string, amount: number): EvolutionChange[] {
    const p = this.progress.get(monsterId);
    if (!p || !(amount > 0)) return [];
    const changes: EvolutionChange[] = [];
    p.gauge += amount;
    for (;;) {
      const t = this.threshold(monsterId);
      if (t === 0) { p.gauge = 0; break; } // 育ちきった。余りは捨てる
      if (p.gauge < t) break;
      p.gauge -= t; // 余りは次の段階へ持ち越す
      if (p.stage === 'final') {
        p.boost++;
        changes.push({ type: 'boost', monsterId, level: p.boost });
      } else {
        const from = this.form(monsterId);
        p.stage = p.stage === 'baby' ? 'adult' : 'final';
        changes.push({ type: 'evolve', monsterId, from, to: this.form(monsterId) });
      }
    }
    return changes;
  }
}
