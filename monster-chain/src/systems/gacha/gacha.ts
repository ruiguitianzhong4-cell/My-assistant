// ガチャのルール。乱数と「今日の日付」は引数で受け取る（テストで固定できるように）。セーブを書きかえる。
//
// - 種類（レジェンド・レア・コモンのモンスター本体／欠片／スキン）を重みで選び、その中から均等に選ぶ
// - ピックアップ：ピックアップのモンスターと同じレアリティが出たとき、pickupShare の確率でピックアップのモンスター
// - 天井：pity 回目までに目当て（通常＝レジェンド、ピックアップ＝ピックアップのモンスター）が出なければ確定
// - 10回引くと、レア以上のモンスターが1体以上（10回目で保証）
// - 重複したモンスターは欠片に、重複したスキンはコインに変換
// - 無料ガチャ：通常ガチャを1日1回

import type { GameData } from '../../data/registry';
import type { GachaBannerDef, GachaPrizeKind, Rarity } from '../../data/types';
import { GACHA } from '../../data/provisional/gacha';
import type { SaveData } from '../../save/schema';

export type GachaResult =
  | { type: 'monster'; monsterId: string; rarity: Rarity; isNew: boolean; pickup: boolean; convertedShards: number }
  | { type: 'shards'; monsterId: string; count: number }
  | { type: 'skin'; skinId: string; isNew: boolean; convertedCoin: number };

export type PullError = 'unknown' | 'inactive' | 'gem' | 'freeUsed' | 'freeNotAllowed';
export type PullResult = { ok: true; results: GachaResult[] } | { ok: false; error: PullError };

/** 端末の日付（YYYY-MM-DD） */
export function localDate(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function isBannerActive(b: GachaBannerDef, today: string): boolean {
  return !b.period || (b.period.start <= today && today <= b.period.end);
}

export function activeBanners(d: GameData, today: string): GachaBannerDef[] {
  return d.banners.filter(b => isBannerActive(b, today));
}

export function canFreePull(save: Readonly<SaveData>, today: string): boolean {
  return save.freeGachaDate !== today;
}

/** 天井まであと何回で確定か */
export function pityRemaining(save: Readonly<SaveData>, b: GachaBannerDef): number {
  return b.pity - (save.gachaPity[b.id] ?? 0);
}

export function costOf(count: 1 | 10): number {
  return count === 1 ? GACHA.costSingle : GACHA.costTen;
}

export interface RateLine {
  kind: GachaPrizeKind;
  /** その種類の確率（%） */
  percent: number;
  /** モンスター1体あたりの確率（%）。ピックアップは別に出す */
  each?: number;
  pickups?: { monsterId: string; percent: number }[];
}

/** 表示用の確率（%）。天井・10回保証の前の確率 */
export function rateTable(d: GameData, b: GachaBannerDef): RateLine[] {
  const total = Object.values(b.rates).reduce((x, y) => x + y, 0);
  return (Object.keys(b.rates) as GachaPrizeKind[]).map(kind => {
    const percent = (b.rates[kind] / total) * 100;
    if (kind === 'shards' || kind === 'skin') return { kind, percent };
    const pool = d.monsterList.filter(m => m.rarity === kind);
    const pu = (b.pickup ?? []).filter(id => d.monsters.get(id)!.rarity === kind);
    if (!pu.length) return { kind, percent, each: percent / pool.length };
    const share = b.pickupShare ?? 0;
    const each = (percent * (1 - share)) / pool.length;
    return { kind, percent, each, pickups: pu.map(id => ({ monsterId: id, percent: (percent * share) / pu.length + each })) };
  });
}

const pick = <T>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length) % list.length];

function weighted(rates: Readonly<Record<GachaPrizeKind, number>>, rng: () => number, only?: GachaPrizeKind[]): GachaPrizeKind {
  const kinds = (Object.keys(rates) as GachaPrizeKind[]).filter(k => rates[k] > 0 && (!only || only.includes(k)));
  const total = kinds.reduce((s, k) => s + rates[k], 0);
  let r = rng() * total;
  for (const k of kinds) {
    r -= rates[k];
    if (r < 0) return k;
  }
  return kinds[kinds.length - 1];
}

function monsterOfRarity(d: GameData, b: GachaBannerDef, rarity: Rarity, rng: () => number): { id: string; pickup: boolean } {
  const pickups = (b.pickup ?? []).filter(id => d.monsters.get(id)!.rarity === rarity);
  if (pickups.length && rng() < (b.pickupShare ?? 0)) return { id: pick(pickups, rng), pickup: true };
  const pool = d.monsterList.filter(m => m.rarity === rarity);
  const id = pick(pool, rng).id;
  return { id, pickup: (b.pickup ?? []).includes(id) };
}

/** 天井の目当てが出たか */
function hitsTarget(b: GachaBannerDef, r: GachaResult): boolean {
  if (r.type !== 'monster') return false;
  return b.kind === 'pickup' ? (b.pickup ?? []).includes(r.monsterId) : r.rarity === 'legend';
}

function grantMonster(d: GameData, save: SaveData, id: string, pickup: boolean): GachaResult {
  const rarity = d.monsters.get(id)!.rarity;
  if (save.unlockedMonsters.includes(id)) {
    const n = GACHA.duplicateShards[rarity];
    save.shards[id] = (save.shards[id] ?? 0) + n;
    return { type: 'monster', monsterId: id, rarity, isNew: false, pickup, convertedShards: n };
  }
  save.unlockedMonsters.push(id);
  save.monsters[id] ??= { mastery: 0, level: 1 };
  return { type: 'monster', monsterId: id, rarity, isNew: true, pickup, convertedShards: 0 };
}

function grantSkin(save: SaveData, skinId: string): GachaResult {
  if (save.skins.includes(skinId)) {
    save.currency.coin += GACHA.duplicateSkinCoin;
    return { type: 'skin', skinId, isNew: false, convertedCoin: GACHA.duplicateSkinCoin };
  }
  save.skins.push(skinId);
  return { type: 'skin', skinId, isNew: true, convertedCoin: 0 };
}

/** 1回ぶん引く（支払いは済んでいるものとする） */
function drawOne(d: GameData, save: SaveData, b: GachaBannerDef, rng: () => number, forceRare: boolean): GachaResult {
  const misses = save.gachaPity[b.id] ?? 0;
  let result: GachaResult;
  if (misses + 1 >= b.pity) {
    // 天井
    const id = b.kind === 'pickup' ? pick(b.pickup!, rng) : pick(d.monsterList.filter(m => m.rarity === 'legend'), rng).id;
    result = grantMonster(d, save, id, (b.pickup ?? []).includes(id));
  } else {
    const kind = weighted(b.rates, rng, forceRare ? ['legend', 'rare'] : undefined);
    if (kind === 'shards') {
      const id = pick(d.monsterList, rng).id;
      save.shards[id] = (save.shards[id] ?? 0) + GACHA.shardPrize;
      result = { type: 'shards', monsterId: id, count: GACHA.shardPrize };
    } else if (kind === 'skin') {
      result = grantSkin(save, pick([...d.skins.keys()], rng));
    } else {
      const m = monsterOfRarity(d, b, kind, rng);
      result = grantMonster(d, save, m.id, m.pickup);
    }
  }
  save.gachaPity[b.id] = hitsTarget(b, result) ? 0 : misses + 1;
  return result;
}

/**
 * ガチャを引く。pay='free' は通常ガチャ1回だけ（1日1回）、'gem' はジェムを使う。
 * 足りない・期間外などで引けなければ何も変えずにエラーを返す。
 */
export function pull(d: GameData, save: SaveData, bannerId: string, count: 1 | 10, pay: 'free' | 'gem', today: string,
  rng: () => number = Math.random): PullResult {
  const b = d.banners.find(x => x.id === bannerId);
  if (!b) return { ok: false, error: 'unknown' };
  if (!isBannerActive(b, today)) return { ok: false, error: 'inactive' };
  if (pay === 'free') {
    if (count !== 1 || b.kind !== 'standard') return { ok: false, error: 'freeNotAllowed' };
    if (!canFreePull(save, today)) return { ok: false, error: 'freeUsed' };
    save.freeGachaDate = today;
  } else {
    const cost = costOf(count);
    if (save.currency.gem < cost) return { ok: false, error: 'gem' };
    save.currency.gem -= cost;
  }
  const results: GachaResult[] = [];
  for (let i = 0; i < count; i++) {
    const needRare = count === 10 && b.tenGuaranteeRare && i === count - 1
      && !results.some(r => r.type === 'monster' && r.rarity !== 'common');
    results.push(drawOne(d, save, b, rng, needRare));
  }
  return { ok: true, results };
}
