// 新しいピースの種類を決める。
// - 共通ピース：ステージごとの割合で完全ランダム
// - モンスターのピース：ステージの出現属性ごとに均等（編成の属性で出現率は変えない）
//   ・同じ属性のモンスターが複数いれば、その属性の枠を均等に分ける
//   ・編成にいない属性も同じ割合で出る（「属性ピース」：攻撃はしないが消せる）。編成が出現属性に合っていなくても遊べる
//   ・出現属性でないモンスターのピースは出ない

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
  const elements = [...new Set<ElementId>(stage.elements)];
  const perElement = (1 - commonTotal) / Math.max(1, elements.length);
  for (const el of elements) {
    const ms = party.filter(m => m.element === el);
    if (ms.length === 0) entries.push({ kind: { type: 'element', element: el }, weight: perElement });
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
