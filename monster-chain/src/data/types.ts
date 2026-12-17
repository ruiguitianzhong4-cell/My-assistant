// ゲームデータの型。データ（src/data/master）とロジック・UI はこの型だけでつながる。

export type ElementId = 'fire' | 'water' | 'wood' | 'light' | 'dark';
export type Rarity = 'common' | 'rare' | 'legend';
/** 幼体 → 成体 → 最終進化 */
export type EvolutionStage = 'baby' | 'adult' | 'final';
/** 最終進化のルート番号（0,1,2 = ルートA,B,C） */
export type RouteIndex = 0 | 1 | 2;
export type Difficulty = 'normal' | 'hard';
export type SkillKind = 'attack' | 'heal' | 'buff' | 'debuff';

export interface ElementDef {
  id: ElementId;
  name: string;
  color: string;
  /** この属性が有利をとる相手 */
  strongAgainst: ElementId[];
}

/** 画像・アニメーションの参照。いまは仮のアイコンを自動生成するのでキーだけ持つ */
export interface ArtRef {
  piece: string;
  portrait: string;
}

/** モンスターの基本情報（進化に関係しない部分） */
export interface MonsterBase {
  id: string;
  /** 図鑑番号 */
  no: number;
  name: string;
  element: ElementId;
  rarity: Rarity;
  motif: string;
  personality: string;
  specialty: string;
  /** 図鑑の紹介文 */
  description: string;
  /** 仮アイコンの文字（盤面で見分けるため。本番画像ができたら不要） */
  glyph: string;
  forms: {
    baby: string;
    adult: string;
    finals: [string, string, string];
  };
}

/** 進化段階ごとの姿と能力 */
export interface MonsterForm {
  id: string;
  monsterId: string;
  stage: EvolutionStage;
  /** 最終進化のときだけ */
  route?: RouteIndex;
  name: string;
  /** ルートの方向性（最終進化のときだけ） */
  routeLabel?: string;
  attack: number;
  /** チーム共有HPへの寄与 */
  hp: number;
  skillId: string;
  /** スキル威力の倍率（基本スキルに掛ける） */
  skillPower: number;
  attackStyle: string;
  /** 全身表示の大きさ（盤面ピースの大きさは常に同じ） */
  bodyScale: number;
  art: ArtRef;
}

export interface SkillDef {
  id: string;
  name: string;
  kind: SkillKind;
  /** 消費する共通エネルギー */
  energyCost: number;
  /** 基本威力（意味は kind による。攻撃=攻撃力倍率、回復=最大HP割合など） */
  power: number;
  description: string;
}

export type StageKind = 'normal' | 'bigBoss';

export interface CommonPieceRates {
  energy: number;
  heal: number;
  evolve: number;
}

export interface StageDef {
  id: string;
  areaId: string;
  /** エリア内の順番（1〜6） */
  order: number;
  name: string;
  kind: StageKind;
  /** 盤面に出る属性（出現割合は均等） */
  elements: ElementId[];
  /** 盤面のうち共通ピースになる割合（種類ごと） */
  commonPieceRates: CommonPieceRates;
  /** 戦闘の数（通常3、大型ボス1） */
  battleCount: number;
  /** クリアで解放されるステージ */
  unlocks: string[];
}

export interface AreaDef {
  id: string;
  order: number;
  name: string;
  stageIds: string[];
}
