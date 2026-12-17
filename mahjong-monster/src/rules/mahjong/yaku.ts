// 役・翻数の計算。
// 役の名前・翻数はこのファイルの表（YAKU_TABLE / YAKUMAN_TABLE）で管理する。

import {
  countKinds,
  isHonorIndex,
  isOpenMeld,
  isTerminalIndex,
  isYaochuIndex,
  kindIndex,
  readWinningHand,
  type Group,
  type HandReading,
  type Meld,
  type StandardReading,
} from './hand';
import { doraFromIndicator, type Tile, type TileKind } from './tiles';

/** 通常役：門前の翻数と、鳴いたときの翻数（null は鳴くと成立しない＝門前限定） */
export const YAKU_TABLE = {
  riichi: { name: '立直', closed: 1, open: null },
  doubleRiichi: { name: 'ダブル立直', closed: 2, open: null },
  ippatsu: { name: '一発', closed: 1, open: null },
  menzenTsumo: { name: '門前清自摸和', closed: 1, open: null },
  pinfu: { name: '平和', closed: 1, open: null },
  tanyao: { name: '断么九', closed: 1, open: 1 },
  iipeikou: { name: '一盃口', closed: 1, open: null },
  haku: { name: '役牌 白', closed: 1, open: 1 },
  hatsu: { name: '役牌 發', closed: 1, open: 1 },
  chun: { name: '役牌 中', closed: 1, open: 1 },
  seatWind: { name: '自風', closed: 1, open: 1 },
  roundWind: { name: '場風', closed: 1, open: 1 },
  rinshan: { name: '嶺上開花', closed: 1, open: 1 },
  chankan: { name: '槍槓', closed: 1, open: 1 },
  chiitoitsu: { name: '七対子', closed: 2, open: null },
  toitoi: { name: '対々和', closed: 2, open: 2 },
  sanankou: { name: '三暗刻', closed: 2, open: 2 },
  sanshokuDoukou: { name: '三色同刻', closed: 2, open: 2 },
  sankantsu: { name: '三槓子', closed: 2, open: 2 },
  shousangen: { name: '小三元', closed: 2, open: 2 },
  honroutou: { name: '混老頭', closed: 2, open: 2 },
  sanshoku: { name: '三色同順', closed: 2, open: 1 },
  ittsu: { name: '一気通貫', closed: 2, open: 1 },
  chanta: { name: '混全帯么九', closed: 2, open: 1 },
  junchan: { name: '純全帯么九', closed: 3, open: 2 },
  ryanpeikou: { name: '二盃口', closed: 3, open: null },
  honitsu: { name: '混一色', closed: 3, open: 2 },
  chinitsu: { name: '清一色', closed: 6, open: 5 },
} as const;
export type YakuId = keyof typeof YAKU_TABLE;

/** 役満：倍数（2＝ダブル役満） */
export const YAKUMAN_TABLE = {
  kokushi: { name: '国士無双', mult: 1 },
  kokushi13: { name: '国士無双十三面待ち', mult: 2 },
  suuankou: { name: '四暗刻', mult: 1 },
  suuankouTanki: { name: '四暗刻単騎', mult: 2 },
  daisangen: { name: '大三元', mult: 1 },
  shousuushii: { name: '小四喜', mult: 1 },
  daisuushii: { name: '大四喜', mult: 2 },
  tsuuiisou: { name: '字一色', mult: 1 },
  ryuuiisou: { name: '緑一色', mult: 1 },
  chinroutou: { name: '清老頭', mult: 1 },
  suukantsu: { name: '四槓子', mult: 1 },
  chuuren: { name: '九蓮宝燈', mult: 1 },
  junseiChuuren: { name: '純正九蓮宝燈', mult: 2 },
  tenhou: { name: '天和', mult: 1 },
  chiihou: { name: '地和', mult: 1 },
} as const;
export type YakumanId = keyof typeof YAKUMAN_TABLE;

/** 数え役満になる翻数 */
export const KAZOE_YAKUMAN_HAN = 13;

/** 和了の状況（役の判定に必要な情報） */
export interface WinContext {
  concealed: Tile[]; // 手の中の牌（和了牌を含む）
  melds: Meld[];
  winTile: Tile;
  isTsumo: boolean;
  isRiichi: boolean;
  isDoubleRiichi: boolean;
  isIppatsu: boolean;
  isDealer: boolean;
  seatWind: TileKind; // 親 z1(東)・子 z3(西)
  roundWind: TileKind; // 東で固定
  /** 自分の最初のツモで、それまでに鳴きがない（天和・地和の条件） */
  isFirstDrawNoCalls: boolean;
  isRinshan: boolean;
  isChankan: boolean;
  doraIndicators: TileKind[];
  /** 裏ドラ表示牌（立直しているときだけ数える） */
  uraIndicators: TileKind[];
}

export interface WinResult {
  yaku: { id: YakuId; name: string; han: number }[];
  yakuman: { id: YakumanId; name: string; mult: number }[];
  dora: number;
  aka: number;
  ura: number;
  /** 役＋ドラ類の合計翻数（役満のときも参考として計算する） */
  han: number;
  /** 役満の倍数の合計（数え役満は含まない） */
  yakumanTotal: number;
  isKazoeYakuman: boolean;
}

const DRAGONS = [31, 32, 33]; // 白 發 中
const WINDS = [27, 28, 29, 30];
const GREEN = new Set([19, 20, 21, 23, 25, 32]); // 2,3,4,6,8索・發

/**
 * 和了の判定と役の計算。和了形でない、または役がない（ドラだけ）なら null。
 * 読み方が複数ある場合は、いちばん高くなる読み方を採用する。
 */
export function evaluateWin(ctx: WinContext): WinResult | null {
  const readings = readWinningHand(ctx.concealed, ctx.melds, ctx.winTile, ctx.isTsumo);
  let best: WinResult | null = null;
  for (const r of readings) {
    const res = scoreReading(r, ctx);
    if (!res) continue;
    if (!best || res.yakumanTotal > best.yakumanTotal || (res.yakumanTotal === best.yakumanTotal && res.han > best.han)) {
      best = res;
    }
  }
  return best;
}

function scoreReading(reading: HandReading, ctx: WinContext): WinResult | null {
  const menzen = !ctx.melds.some(isOpenMeld);
  const allTiles = [...ctx.concealed, ...ctx.melds.flatMap((m) => m.tiles)];
  const counts = countKinds(allTiles);
  const used = counts.flatMap((c, i) => (c > 0 ? [i] : []));

  const yakuman = findYakuman(reading, ctx, counts, used, menzen);
  const yakuIds = yakuman.length > 0 ? [] : findYaku(reading, ctx, counts, used, menzen);

  const yaku = yakuIds.flatMap((id) => {
    const def = YAKU_TABLE[id];
    const han = menzen ? def.closed : def.open;
    return han === null ? [] : [{ id, name: def.name, han }];
  });
  if (yakuman.length === 0 && yaku.length === 0) return null; // ドラだけでは和了できない

  const dora = ctx.doraIndicators.reduce((a, ind) => a + counts[kindIndex(doraFromIndicator(ind))], 0);
  const aka = allTiles.filter((t) => t.red).length;
  const ura = ctx.isRiichi ? ctx.uraIndicators.reduce((a, ind) => a + counts[kindIndex(doraFromIndicator(ind))], 0) : 0;
  const han = yaku.reduce((a, y) => a + y.han, 0) + dora + aka + ura;
  const yakumanTotal = yakuman.reduce((a, y) => a + y.mult, 0);
  return { yaku, yakuman, dora, aka, ura, han, yakumanTotal, isKazoeYakuman: yakumanTotal === 0 && han >= KAZOE_YAKUMAN_HAN };
}

function findYakuman(r: HandReading, ctx: WinContext, counts: number[], used: number[], menzen: boolean) {
  const ids: YakumanId[] = [];
  if (ctx.isFirstDrawNoCalls && ctx.isTsumo && menzen) ids.push(ctx.isDealer ? 'tenhou' : 'chiihou');
  if (r.form === 'kokushi') {
    ids.push(r.thirteenWait ? 'kokushi13' : 'kokushi');
  } else {
    if (used.every(isHonorIndex)) ids.push('tsuuiisou');
    if (used.every((i) => GREEN.has(i))) ids.push('ryuuiisou');
    if (used.every(isTerminalIndex)) ids.push('chinroutou');
  }
  if (r.form === 'standard') {
    const sets = r.groups.filter((g) => g.type !== 'pair');
    const pair = r.groups.find((g) => g.type === 'pair')!;
    const trips = sets.filter((g) => g.type !== 'seq');
    if (trips.length === 4 && trips.every((g) => g.concealed)) ids.push(r.wait === 'tanki' ? 'suuankouTanki' : 'suuankou');
    if (DRAGONS.every((d) => trips.some((g) => g.start === d))) ids.push('daisangen');
    const windTrips = WINDS.filter((w) => trips.some((g) => g.start === w)).length;
    if (windTrips === 4) ids.push('daisuushii');
    else if (windTrips === 3 && WINDS.includes(pair.start)) ids.push('shousuushii');
    if (sets.filter((g) => g.type === 'quad').length === 4) ids.push('suukantsu');
    // 九蓮宝燈：門前・清一色で 1112345678999＋1枚
    if (menzen && ctx.melds.length === 0) {
      const suit = Math.floor(used[0] / 9);
      if (used[0] < 27 && used.every((i) => Math.floor(i / 9) === suit)) {
        const base = suit * 9;
        const need = [3, 1, 1, 1, 1, 1, 1, 1, 3];
        if (need.every((n, k) => counts[base + k] >= n)) {
          // 和了牌を除いた13枚が 1112345678999 そのものなら純正（9面待ち）
          const w = kindIndex(ctx.winTile.kind) - base;
          ids.push(counts[base + w] - 1 === need[w] ? 'junseiChuuren' : 'chuuren');
        }
      }
    }
  }
  return ids.map((id) => ({ id, name: YAKUMAN_TABLE[id].name, mult: YAKUMAN_TABLE[id].mult }));
}

function findYaku(r: HandReading, ctx: WinContext, counts: number[], used: number[], menzen: boolean): YakuId[] {
  const ids: YakuId[] = [];
  if (ctx.isDoubleRiichi) ids.push('doubleRiichi');
  else if (ctx.isRiichi) ids.push('riichi');
  if (ctx.isRiichi && ctx.isIppatsu) ids.push('ippatsu');
  if (ctx.isTsumo && menzen) ids.push('menzenTsumo');
  if (ctx.isRinshan) ids.push('rinshan');
  if (ctx.isChankan) ids.push('chankan');
  if (used.every((i) => !isYaochuIndex(i))) ids.push('tanyao');
  if (used.every(isYaochuIndex)) ids.push('honroutou');

  // 染め手
  const suits = new Set(used.filter((i) => i < 27).map((i) => Math.floor(i / 9)));
  const hasHonor = used.some(isHonorIndex);
  if (suits.size === 1 && !hasHonor) ids.push('chinitsu');
  else if (suits.size === 1 && hasHonor) ids.push('honitsu');

  if (r.form === 'chiitoi') {
    ids.push('chiitoitsu');
    return ids;
  }
  if (r.form !== 'standard') return ids;
  void counts;
  return [...ids, ...standardYaku(r, ctx, menzen)];
}

function standardYaku(r: StandardReading, ctx: WinContext, menzen: boolean): YakuId[] {
  const ids: YakuId[] = [];
  const sets = r.groups.filter((g) => g.type !== 'pair');
  const pair = r.groups.find((g) => g.type === 'pair')!;
  const seqs = sets.filter((g) => g.type === 'seq');
  const trips = sets.filter((g) => g.type !== 'seq');
  const seat = kindIndex(ctx.seatWind);
  const round = kindIndex(ctx.roundWind);
  const valuePair = DRAGONS.includes(pair.start) || pair.start === seat || pair.start === round;

  if (menzen && seqs.length === 4 && !valuePair && r.wait === 'ryanmen') ids.push('pinfu');

  // 一盃口・二盃口（門前のみ）
  if (menzen) {
    const seqKeys = seqs.map((g) => g.start).sort((a, b) => a - b);
    let same = 0;
    const left = [...seqKeys];
    while (left.length >= 2) {
      const x = left.shift()!;
      const j = left.indexOf(x);
      if (j >= 0) {
        left.splice(j, 1);
        same++;
      }
    }
    if (same === 2) ids.push('ryanpeikou');
    else if (same === 1) ids.push('iipeikou');
  }

  // 役牌
  for (const g of trips) {
    if (g.start === 31) ids.push('haku');
    if (g.start === 32) ids.push('hatsu');
    if (g.start === 33) ids.push('chun');
    if (g.start === seat) ids.push('seatWind');
    if (g.start === round) ids.push('roundWind');
  }

  if (trips.length === 4) ids.push('toitoi');
  if (trips.filter((g) => g.concealed).length === 3) ids.push('sanankou');
  if (sets.filter((g) => g.type === 'quad').length === 3) ids.push('sankantsu');
  if (DRAGONS.filter((d) => trips.some((g) => g.start === d)).length === 2 && DRAGONS.includes(pair.start)) ids.push('shousangen');

  // 三色同順・三色同刻・一気通貫
  for (let n = 0; n < 9; n++) {
    if ([0, 9, 18].every((b) => seqs.some((g) => g.start === b + n))) ids.push('sanshoku');
    if ([0, 9, 18].every((b) => trips.some((g) => g.start === b + n))) ids.push('sanshokuDoukou');
  }
  for (const b of [0, 9, 18]) {
    if ([0, 3, 6].every((o) => seqs.some((g) => g.start === b + o))) ids.push('ittsu');
  }

  // 全帯么九（すべての面子と雀頭に么九牌が入る。順子が1つ以上）
  const hasYaochu = (g: Group) =>
    g.type === 'seq' ? isTerminalIndex(g.start) || isTerminalIndex(g.start + 2) : isYaochuIndex(g.start);
  if (seqs.length > 0 && r.groups.every(hasYaochu)) {
    ids.push(r.groups.some((g) => g.type !== 'seq' && isHonorIndex(g.start)) ? 'chanta' : 'junchan');
  }
  return dedupe(ids);
}

function dedupe(ids: YakuId[]): YakuId[] {
  // 三色・一通などは1回だけ。役牌（自風・場風）は別IDなので「ダブ東」は2翻になる
  return [...new Set(ids)];
}
