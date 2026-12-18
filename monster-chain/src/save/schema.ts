// セーブデータの形。項目を足すときは SAVE_VERSION を上げ、migrations.ts に移行処理を書く。

import type { Difficulty, RouteIndex } from '../data/types';

export const SAVE_VERSION = 2;

export interface MonsterProgress {
  /** 熟練度（バトル参加で増える） */
  mastery: number;
  /** 専用レベル（1〜20） */
  level: number;
}

export interface PartyPreset {
  name: string;
  /** 5枠。空き枠は null */
  members: (string | null)[];
}

export interface Settings {
  /** 0〜1 */
  bgmVolume: number;
  seVolume: number;
  vibration: boolean;
}

export interface SaveData {
  version: number;
  createdAt: number;
  updatedAt: number;
  unlockedMonsters: string[];
  monsters: Record<string, MonsterProgress>;
  /** 所持欠片（モンスターID → 個数） */
  shards: Record<string, number>;
  currency: { coin: number; gem: number };
  unlockedStages: string[];
  /** 難易度別のクリア状況（ステージID → 難易度 → クリア済みか） */
  stageClears: Record<string, Partial<Record<Difficulty, boolean>>>;
  presets: PartyPreset[];
  selectedPreset: number;
  /** ステージ別の進化ルート（ステージID → モンスターID → ルート） */
  evolutionRoutes: Record<string, Record<string, RouteIndex>>;
  /** ガチャの天井カウント（ガチャID → 回数） */
  gachaPity: Record<string, number>;
  /** 無料ガチャを最後に引いた日（端末の日付 YYYY-MM-DD。未使用は空） v2 */
  freeGachaDate: string;
  /** 持っているスキン v2 */
  skins: string[];
  /** 着ているスキン（モンスターID → スキンID。なければ通常の見た目） v2 */
  equippedSkins: Record<string, string>;
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = { bgmVolume: 0.7, seVolume: 0.8, vibration: true };
