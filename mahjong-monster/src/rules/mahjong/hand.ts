// 和了形の判定（4面子1雀頭・七対子・国士無双）と、待ちの形の判定。
// 画面からは独立した「計算だけ」の関数。

import { ALL_TILE_KINDS, type Tile, type TileKind } from './tiles';

/** 牌の種類を 0〜33 の番号にする（萬0-8, 筒9-17, 索18-26, 字27-33） */
export function kindIndex(kind: TileKind): number {
  return ALL_TILE_KINDS.indexOf(kind);
}
export function kindAt(index: number): TileKind {
  return ALL_TILE_KINDS[index];
}
export function isHonorIndex(i: number): boolean {
  return i >= 27;
}
export function isTerminalIndex(i: number): boolean {
  return i < 27 && (i % 9 === 0 || i % 9 === 8);
}
export function isYaochuIndex(i: number): boolean {
  return isHonorIndex(i) || isTerminalIndex(i);
}

export function countKinds(tiles: readonly { kind: TileKind }[]): number[] {
  const counts = new Array<number>(34).fill(0);
  for (const t of tiles) counts[kindIndex(t.kind)]++;
  return counts;
}

/** 鳴き・カンでできた面子（Phase 2c で実際に作られる。和了判定は先に対応しておく） */
export interface Meld {
  type: 'chi' | 'pon' | 'minkan' | 'ankan' | 'kakan';
  tiles: Tile[];
}
export function isOpenMeld(m: Meld): boolean {
  return m.type !== 'ankan';
}

/** 面子・雀頭1つ分 */
export interface Group {
  type: 'seq' | 'trip' | 'quad' | 'pair';
  /** 先頭の牌の番号（順子なら一番小さい牌） */
  start: number;
  /** 鳴いた面子か */
  open: boolean;
  /** 暗刻・暗槓として数えるか（ロンで完成した刻子は明刻扱い） */
  concealed: boolean;
}

export type WaitType = 'ryanmen' | 'kanchan' | 'penchan' | 'shanpon' | 'tanki';

/** 4面子1雀頭としての読み方の1つ */
export interface StandardReading {
  form: 'standard';
  groups: Group[]; // 雀頭1つ＋面子4つ
  wait: WaitType;
}
export interface ChiitoiReading {
  form: 'chiitoi';
  pairs: number[];
}
export interface KokushiReading {
  form: 'kokushi';
  /** 13面待ちだったか（ダブル役満） */
  thirteenWait: boolean;
}
export type HandReading = StandardReading | ChiitoiReading | KokushiReading;

/** 手の中の牌だけを、雀頭1つ＋面子 setsNeeded 個に分ける方法をすべて返す */
function decompose(counts: number[], setsNeeded: number): Group[][] {
  const results: Group[][] = [];
  const seen = new Set<string>();
  for (let p = 0; p < 34; p++) {
    if (counts[p] < 2) continue;
    counts[p] -= 2;
    const sets: Group[] = [];
    const walk = () => {
      const i = counts.findIndex((c) => c > 0);
      if (i === -1) {
        if (sets.length === setsNeeded) {
          const groups: Group[] = [{ type: 'pair', start: p, open: false, concealed: true }, ...sets];
          const key = groups.map((g) => `${g.type}${g.start}`).sort().join(',');
          if (!seen.has(key)) {
            seen.add(key);
            results.push(groups.map((g) => ({ ...g })));
          }
        }
        return;
      }
      if (counts[i] >= 3) {
        counts[i] -= 3;
        sets.push({ type: 'trip', start: i, open: false, concealed: true });
        walk();
        sets.pop();
        counts[i] += 3;
      }
      if (i < 27 && i % 9 <= 6 && counts[i + 1] > 0 && counts[i + 2] > 0) {
        counts[i]--;
        counts[i + 1]--;
        counts[i + 2]--;
        sets.push({ type: 'seq', start: i, open: false, concealed: true });
        walk();
        sets.pop();
        counts[i]++;
        counts[i + 1]++;
        counts[i + 2]++;
      }
    };
    walk();
    counts[p] += 2;
  }
  return results;
}

function meldToGroup(m: Meld): Group {
  const i = kindIndex(m.tiles[0].kind);
  if (m.type === 'chi') {
    return { type: 'seq', start: Math.min(...m.tiles.map((t) => kindIndex(t.kind))), open: true, concealed: false };
  }
  if (m.type === 'pon') return { type: 'trip', start: i, open: true, concealed: false };
  return { type: 'quad', start: i, open: m.type !== 'ankan', concealed: m.type === 'ankan' };
}

const KOKUSHI = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];

/**
 * 和了形の読み方をすべて返す。和了形でなければ空配列。
 * @param concealed 手の中の牌（和了牌を含む）
 * @param melds 鳴き・カンの面子
 * @param winTile 和了牌
 * @param isTsumo ツモ和了か（ロンだとシャンポン待ちで完成した刻子は明刻になる）
 */
export function readWinningHand(concealed: Tile[], melds: Meld[], winTile: Tile, isTsumo: boolean): HandReading[] {
  const counts = countKinds(concealed);
  const total = concealed.length + melds.length * 3;
  if (total !== 14) return [];
  const w = kindIndex(winTile.kind);
  const readings: HandReading[] = [];

  if (melds.length === 0) {
    // 七対子：異なる7種類の対子
    if (counts.filter((c) => c === 2).length === 7) {
      readings.push({ form: 'chiitoi', pairs: counts.flatMap((c, i) => (c === 2 ? [i] : [])) });
    }
    // 国士無双
    if (KOKUSHI.every((i) => counts[i] >= 1) && KOKUSHI.reduce((a, i) => a + counts[i], 0) === 14) {
      readings.push({ form: 'kokushi', thirteenWait: counts[w] === 2 });
    }
  }

  const meldGroups = melds.map(meldToGroup);
  for (const groups of decompose([...counts], 4 - melds.length)) {
    // 和了牌がどの面子に入ったと読むかで、待ちの形が変わる
    groups.forEach((g, gi) => {
      let wait: WaitType | null = null;
      if (g.type === 'pair' && g.start === w) wait = 'tanki';
      else if (g.type === 'trip' && g.start === w) wait = 'shanpon';
      else if (g.type === 'seq' && w >= g.start && w <= g.start + 2) {
        const pos = w - g.start;
        const n = g.start % 9; // 0 なら 1-2-3、6 なら 7-8-9
        if (pos === 1) wait = 'kanchan';
        else if (pos === 0) wait = n === 6 ? 'penchan' : 'ryanmen';
        else wait = n === 0 ? 'penchan' : 'ryanmen';
      }
      if (!wait) return;
      const copy = groups.map((x) => ({ ...x }));
      if (wait === 'shanpon' && !isTsumo) copy[gi].concealed = false; // ロンで完成した刻子は明刻
      readings.push({ form: 'standard', groups: [...copy, ...meldGroups], wait });
    });
  }
  return readings;
}

/** 13枚（＋鳴き）の手が聴牌しているか。待ちの牌の種類一覧を返す（空なら聴牌していない） */
export function waitingKinds(hand: Tile[], melds: Meld[]): TileKind[] {
  const counts = countKinds(hand);
  const result: TileKind[] = [];
  for (let k = 0; k < 34; k++) {
    if (counts[k] >= 4) continue; // 自分で4枚持っている牌は待てない
    const tile: Tile = { id: '__test__', kind: kindAt(k), red: false };
    if (readWinningHand([...hand, tile], melds, tile, true).length > 0) result.push(kindAt(k));
  }
  return result;
}
