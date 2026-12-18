// 新しいピースの種類を決める。
// - 属性玉：ステージの出現属性ごとに均等（編成の属性で出現率は変えない）
//   ・編成にいない属性の玉も同じ割合で出る（攻撃はしないが消せる）。編成が出現属性に合っていなくても遊べる
//   ・出現属性でない属性の玉は出ない
// - 共通ピース：ステージごとの割合 × BALANCE.board.commonRateScale（少なめ）で完全ランダム

import { BALANCE } from '../../data/balance';
import type { CommonPieceRates, ElementId, StageDef } from '../../data/types';
import type { PieceKind } from './types';
import type { Rng } from './rng';

export interface SpawnEntry {
  kind: PieceKind;
  weight: number;
}

export function spawnTable(stage: Pick<StageDef, 'elements' | 'commonPieceRates'>, commonScale: number = BALANCE.board.commonRateScale): SpawnEntry[] {
  const rates: CommonPieceRates = stage.commonPieceRates;
  const s = Math.max(0, commonScale);
  const entries: SpawnEntry[] = [
    { kind: { type: 'common', common: 'energy' }, weight: rates.energy * s },
    { kind: { type: 'common', common: 'heal' }, weight: rates.heal * s },
    { kind: { type: 'common', common: 'evolve' }, weight: rates.evolve * s },
  ];
  const commonTotal = entries.reduce((t, e) => t + e.weight, 0);
  const elements = [...new Set<ElementId>(stage.elements)];
  const perElement = (1 - commonTotal) / Math.max(1, elements.length);
  for (const el of elements) entries.push({ kind: { type: 'element', element: el }, weight: perElement });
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
