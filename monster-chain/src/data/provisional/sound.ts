// 仮データ：効果音・BGM・鳴き声。音声ファイルは使わず、ブラウザの音源（Web Audio）で鳴らす。
// あとで本物の音声ファイルに差し替えるときは、名前（SeName / BgmName）はそのままで中身だけ替える。

import type { ElementId, EvolutionStage } from '../types';

/** 1つの音。at 秒後に鳴り始め dur 秒鳴る。freq→to へ音程が動く。noise はざっという音 */
export interface ToneDef {
  wave: OscillatorType | 'noise';
  freq: number;
  to?: number;
  at?: number;
  dur: number;
  vol?: number;
}

const arp = (wave: OscillatorType, freqs: number[], step: number, dur: number, vol = 0.22): ToneDef[] =>
  freqs.map((f, i) => ({ wave, freq: f, at: i * step, dur: i === freqs.length - 1 ? dur * 2.5 : dur, vol }));

export const SE = {
  tap: [{ wave: 'square', freq: 880, to: 660, dur: 0.05, vol: 0.12 }],
  back: [{ wave: 'square', freq: 660, to: 440, dur: 0.05, vol: 0.12 }],
  /** なぞってピースが1つ増えたとき（チェーンが長いほど高くなる） */
  chainStep: [{ wave: 'sine', freq: 520, dur: 0.07, vol: 0.2 }],
  clear: [{ wave: 'triangle', freq: 660, to: 1320, dur: 0.12, vol: 0.22 }, { wave: 'noise', freq: 0, dur: 0.08, vol: 0.08 }],
  hit: [{ wave: 'noise', freq: 0, dur: 0.08, vol: 0.25 }, { wave: 'square', freq: 220, to: 110, dur: 0.1, vol: 0.12 }],
  hitStrong: [{ wave: 'noise', freq: 0, dur: 0.14, vol: 0.35 }, { wave: 'sawtooth', freq: 330, to: 80, dur: 0.18, vol: 0.18 }],
  hitWeak: [{ wave: 'noise', freq: 0, dur: 0.05, vol: 0.12 }],
  enemyAttack: [{ wave: 'sawtooth', freq: 160, to: 60, dur: 0.25, vol: 0.3 }, { wave: 'noise', freq: 0, dur: 0.2, vol: 0.28 }],
  enemyDefeated: [{ wave: 'noise', freq: 0, dur: 0.4, vol: 0.3 }, { wave: 'square', freq: 440, to: 55, dur: 0.4, vol: 0.16 }],
  skill: [{ wave: 'sine', freq: 400, to: 1600, dur: 0.25, vol: 0.22 }, { wave: 'triangle', freq: 1200, at: 0.2, dur: 0.3, vol: 0.18 }],
  skillReady: [{ wave: 'sine', freq: 1320, dur: 0.08, vol: 0.14 }, { wave: 'sine', freq: 1760, at: 0.08, dur: 0.12, vol: 0.14 }],
  evolve: [...arp('triangle', [523, 659, 784, 1047], 0.08, 0.1), { wave: 'sine', freq: 1047, to: 2093, at: 0.32, dur: 0.4, vol: 0.18 }],
  /** コンボが続いたとき（コンボが多いほど高くなる） */
  combo: [{ wave: 'square', freq: 660, dur: 0.07, vol: 0.1 }],
  comboBig: arp('square', [784, 988, 1175, 1568], 0.06, 0.07, 0.12),
  /** 長いチェーンの称号（段階が上がるほど高く・長くなる） */
  title: arp('triangle', [659, 784, 988, 1319], 0.07, 0.09, 0.2),
  warning: [{ wave: 'square', freq: 880, dur: 0.12, vol: 0.14 }, { wave: 'square', freq: 660, at: 0.15, dur: 0.12, vol: 0.14 }, { wave: 'square', freq: 880, at: 0.3, dur: 0.12, vol: 0.14 }],
  blocked: arp('triangle', [784, 1175, 1568], 0.08, 0.1),
  jam: [{ wave: 'square', freq: 110, dur: 0.12, vol: 0.14 }, { wave: 'noise', freq: 0, dur: 0.1, vol: 0.12 }],
  heal: [{ wave: 'sine', freq: 660, to: 990, dur: 0.2, vol: 0.16 }],
  drain: [{ wave: 'sawtooth', freq: 600, to: 200, dur: 0.25, vol: 0.14 }],
  battleStart: arp('square', [392, 523, 659, 784], 0.07, 0.08, 0.12),
  win: arp('triangle', [523, 659, 784, 1047, 1319], 0.1, 0.12, 0.24),
  lose: arp('triangle', [392, 349, 330, 262], 0.22, 0.2, 0.2),
  gacha: [{ wave: 'sine', freq: 200, to: 1200, dur: 0.5, vol: 0.18 }, { wave: 'noise', freq: 0, dur: 0.5, vol: 0.06 }],
  gachaRare: arp('triangle', [1047, 1319, 1568], 0.07, 0.12),
  gachaLegend: arp('triangle', [784, 988, 1175, 1568, 2093], 0.08, 0.14, 0.24),
  levelUp: arp('triangle', [523, 659, 784, 1047], 0.06, 0.08),
  unlock: arp('triangle', [659, 880, 1319], 0.08, 0.14),
} satisfies Record<string, ToneDef[]>;

export type SeName = keyof typeof SE;

/** BGM。音符は「C5」「D#4」、「-」はのばす、「.」は休み、「|」は小節の区切り（読みやすさのためだけ）。
 *  1つの記号が8分音符。drums は k＝バスドラム・s＝スネア・h＝ハイハット・.＝なし */
export interface BgmDef {
  bpm: number;
  lead: string;
  bass: string;
  drums?: string;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  leadVol: number;
  bassVol: number;
}

export const BGM = {
  menu: {
    bpm: 92, leadWave: 'triangle', bassWave: 'sine', leadVol: 0.14, bassVol: 0.16,
    lead: 'E5 - G5 - A5 - G5 E5 | D5 - - - C5 - D5 - | E5 - G5 - C6 - B5 A5 | G5 - - - . . . . | A5 - C6 - B5 - G5 - | A5 - E5 - D5 - C5 - | D5 - E5 - G5 - E5 D5 | C5 - - - . . . .',
    bass: 'C3 - G3 - C3 - G3 - | G2 - D3 - G2 - D3 - | A2 - E3 - A2 - E3 - | G2 - D3 - G2 - B2 - | F2 - C3 - F2 - C3 - | A2 - E3 - A2 - E3 - | G2 - D3 - G2 - D3 - | C3 - G3 - C3 - - -',
  },
  battle: {
    bpm: 140, leadWave: 'square', bassWave: 'triangle', leadVol: 0.07, bassVol: 0.18,
    lead: 'A4 - C5 - E5 - A5 G5 | E5 - D5 - C5 - D5 - | F5 - E5 - D5 - C5 D5 | E5 - - - . . E5 G5 | A5 - G5 - E5 - C5 - | D5 - E5 - F5 - G5 - | E5 - C5 - B4 - G4 B4 | A4 - - - . . . .',
    bass: 'A2 A2 A3 A2 A2 A2 A3 A2 | C3 C3 C4 C3 C3 C3 C4 C3 | F2 F2 F3 F2 F2 F2 F3 F2 | E2 E2 E3 E2 E2 E2 E3 E2 | A2 A2 A3 A2 A2 A2 A3 A2 | G2 G2 G3 G2 G2 G2 G3 G2 | E2 E2 E3 E2 E2 E2 E3 E2 | A2 A2 A3 A2 A2 A2 A3 A2',
    drums: 'k h s h k k s h',
  },
  boss: {
    bpm: 156, leadWave: 'sawtooth', bassWave: 'square', leadVol: 0.06, bassVol: 0.1,
    lead: 'D5 - - F5 E5 - D5 - | C#5 - - - A4 - - - | D5 - - F5 G5 - A5 - | A#5 - A5 - G5 - E5 - | F5 - - - D5 - - - | E5 - F5 - G5 - A5 - | A#5 - A5 - G5 - F5 E5 | D5 - - - . . . .',
    bass: 'D2 D2 D3 D2 D2 D2 D3 D2 | A1 A1 A2 A1 A1 A1 A2 A1 | D2 D2 D3 D2 D2 D2 D3 D2 | G2 G2 G3 G2 G2 G2 G3 G2 | A#1 A#1 A#2 A#1 A#1 A#1 A#2 A#1 | C2 C2 C3 C2 C2 C2 C3 C2 | A1 A1 A2 A1 A1 A1 A2 A1 | D2 D2 D3 D2 D2 D2 D3 D2',
    drums: 'k h s h k h s k',
  },
} satisfies Record<string, BgmDef>;

export type BgmName = keyof typeof BGM;

/** 鳴き声のもとになる高さ（属性ごと）と、進化段階ごとの倍率（大きくなるほど低く長い声） */
export const CRY = {
  elementBase: { fire: 420, water: 520, wood: 380, light: 640, dark: 300 } as Record<ElementId, number>,
  stagePitch: { baby: 1.5, adult: 1.0, final: 0.7 } as Record<EvolutionStage, number>,
  stageLength: { baby: 0.25, adult: 0.4, final: 0.6 } as Record<EvolutionStage, number>,
  volume: 0.22,
};

/** 振動の長さ（ミリ秒） */
export const VIBRATION = { enemyAttack: 60, bigHit: 120, evolve: 40 } as const;
