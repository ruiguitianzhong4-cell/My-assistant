// 仮データ：エリア1のステージ。名前・出現属性・共通ピース割合・クリア報酬は仮。
// 構成（通常5＋大型ボス1、通常は3戦・大型ボスは1戦）は仕様どおり。
// 敵の構成は enemies.ts。

import type { AreaDef, CommonPieceRates, StageDef } from '../types';
import { BALANCE } from '../balance';

const DEFAULT_RATES: CommonPieceRates = { energy: 0.06, heal: 0.05, evolve: 0.05 };

const normal = (order: number, name: string, elements: StageDef['elements'], next: string,
  shards: Record<string, number>, rates: CommonPieceRates = DEFAULT_RATES): StageDef => ({
  id: `a1_s${order}`, areaId: 'area1', order, name, kind: 'normal', elements,
  commonPieceRates: rates, battleCount: BALANCE.stage.normalBattleCount, unlocks: [next],
  clearReward: { coin: 100 + order * 20, firstClearGem: 30, shards },
});

export const STAGES: readonly StageDef[] = [
  // クリアでもらえる欠片：はじめは持っていない10体を、各ステージに割りふる（仮）
  normal(1, 'はじまりの草原', ['fire', 'water', 'wood', 'light', 'dark'], 'a1_s2', { gladio: 3, lumiera: 3 }),
  normal(2, '火山のふもと', ['fire', 'water', 'wood', 'light'], 'a1_s3', { fenira: 2, fenrio: 3 }),
  normal(3, '霧の湖', ['fire', 'water', 'wood', 'dark'], 'a1_s4', { abygal: 3, florea: 2 }),
  normal(4, '古い森', ['water', 'wood', 'light', 'dark'], 'a1_s5', { noxia: 3, seraphis: 2 }),
  normal(5, '黄昏の丘', ['fire', 'water', 'wood', 'light', 'dark'], 'a1_boss', { garzenos: 2, ordia: 1 },
    { energy: 0.05, heal: 0.07, evolve: 0.05 }),
  {
    id: 'a1_boss', areaId: 'area1', order: 6, name: '大型ボス：古竜の巣', kind: 'bigBoss',
    elements: ['fire', 'water', 'wood', 'light', 'dark'],
    commonPieceRates: { energy: 0.07, heal: 0.06, evolve: 0.06 },
    battleCount: 1,
    unlocks: [], // 次のエリアを追加したら、その最初のステージをここに入れる
    clearReward: { coin: 500, firstClearGem: 100, shards: { ordia: 2, garzenos: 1 } },
  },
];

export const AREAS: readonly AreaDef[] = [
  { id: 'area1', order: 1, name: 'エリア1　翠の大地', stageIds: STAGES.filter(s => s.areaId === 'area1').map(s => s.id) },
];

/** 新しいセーブで最初から挑戦できるステージ */
export const INITIAL_STAGES: readonly string[] = ['a1_s1'];
