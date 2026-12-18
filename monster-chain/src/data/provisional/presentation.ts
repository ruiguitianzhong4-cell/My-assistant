// 仮データ：演出の数値（長いチェーンの称号・コンボの節目・演出の長さ）。
// 演出はゲームの時間を進めたり止めたりしない（止めるのはスキル演出・進化演出だけで、その長さは balance.ts）。

/** 長いチェーンの称号。min 個以上で付く。effect は専用エフェクトの種類 */
export interface ChainTitleDef {
  min: number;
  name: string;
  color: string;
  /** 専用エフェクト：sparkle＝星が散る／ring＝光の輪／burst＝盤面全体がはじける／star＝星が降る／rainbow＝虹色に光る */
  effect: 'sparkle' | 'ring' | 'burst' | 'star' | 'rainbow';
  /** 段階（1〜）。大きいほど効果音・画面効果が強くなる */
  tier: number;
}

export const CHAIN_TITLES: readonly ChainTitleDef[] = [
  { min: 5, name: 'ナイスチェーン', color: '#8af0a8', effect: 'sparkle', tier: 1 },
  { min: 8, name: 'グレートチェーン', color: '#7ae8f8', effect: 'ring', tier: 2 },
  { min: 12, name: 'エクセレントチェーン', color: '#ffd04a', effect: 'burst', tier: 3 },
  { min: 16, name: 'ミラクルチェーン', color: '#ff8ad0', effect: 'star', tier: 4 },
  { min: 22, name: 'レジェンドチェーン', color: '#ffffff', effect: 'rainbow', tier: 5 },
];

/** コンボの節目（この回数に達したら大きく出す） */
export const COMBO_MILESTONES: readonly number[] = [5, 10, 15, 20, 30, 50];

export const FX = {
  /** 攻撃の弾が敵に届くまで（ミリ秒）。ダメージ数字は届いたときに出す */
  projectileMs: 260,
  /** 同じ消去で複数の攻撃が出るときのずらし（ミリ秒） */
  projectileStaggerMs: 70,
  /** 称号の表示時間（ミリ秒） */
  titleMs: 1100,
  /** 戦闘開始の表示（ミリ秒）。時間は止めない */
  introMs: 1100,
  /** 敵の攻撃の何秒前から「ため」を見せるか */
  enemyChargeSec: 1,
  /** チームHPがこの割合以下で画面のふちを赤く点滅 */
  lowHpRatio: 0.3,
} as const;

/** チェーン数に合う称号（なければ null） */
export function chainTitleFor(count: number): ChainTitleDef | null {
  let best: ChainTitleDef | null = null;
  for (const t of CHAIN_TITLES) if (count >= t.min) best = t;
  return best;
}

/** コンボ数が節目なら true */
export function isComboMilestone(combo: number): boolean {
  return COMBO_MILESTONES.includes(combo);
}
