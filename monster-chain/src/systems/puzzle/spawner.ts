// 新しいピースの種類を決める。
// - 共通ピース：ステージごとの割合で完全ランダム
// - モンスターのピース：ステージの出現属性ごとに均等。同じ属性に複数いれば、その属性の枠を均等に分ける
//   （編成の属性の偏りで出現率は変えない。出現属性に編成のモンスターがいない属性は出ない）

import type { CommonPieceRates, ElementId, MonsterBase, StageDef } from '../../data/types';
import type { PieceKind } from './types';
import type { Rng } from './rng';

export interface SpawnEntry {
  kind: PieceKind;
  weight: number;
}

export function spawnTable(party: readonly MonsterBase[], stage: Pick<StageDef, 'elements' | 'commonPieceRates'>): SpawnEntry[] {
  const rates: CommonPieceRates = stage.commonPieceRates;
  const commonTotal = rates.energy + rates.heal + rates.evolve;
  const entries: SpawnEntry[] = [
    { kind: { type: 'common', common: 'energy' }, weight: rates.energy },
    { kind: { type: 'common', common: 'heal' }, weight: rates.heal },
    { kind: { type: 'common', common: 'evolve' }, weight: rates.evolve },
  ];
  const byElement = new Map<ElementId, MonsterBase[]>();
  for (const m of party) {
    if (!stage.elements.includes(m.element)) continue;
    byElement.set(m.element, [...(byElement.get(m.element) ?? []), m]);
  }
  // 編成に出現属性のモンスターが1体もいないときは、遊べなくならないよう編成全員を属性均等で出す（仮の救済）
  if (byElement.size === 0) {
    for (const m of party) byElement.set(m.element, [...(byElement.get(m.element) ?? []), m]);
  }
  const perElement = (1 - commonTotal) / Math.max(1, byElement.size);
  for (const ms of byElement.values()) {
    for (const m of ms) entries.push({ kind: { type: 'monster', monsterId: m.id }, weight: perElement / ms.length });
  }
  return entries.filter(e => e.weight > 0);
}

export function createSpawner(table: SpawnEntry[], rng: Rng): () => PieceKind {
  const total = table.reduce((s, e) => s + e.weight, 0);
  if (!(total > 0)) throw new Error('出現できるピースがありません');
  return () => {
    let r = rng() * total;
    for (const e of table) {
      r -= e.weight;
      if (r < 0) return e.kind;
    }
    return table[table.length - 1].kind;
  };
}
