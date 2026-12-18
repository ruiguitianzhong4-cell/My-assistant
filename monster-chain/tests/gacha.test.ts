import { describe, expect, it } from 'vitest';
import { buildGameData } from '../src/data/registry';
import { createNewSave, sanitize } from '../src/save/sanitize';
import { migrate } from '../src/save/migrations';
import { SAVE_VERSION } from '../src/save/schema';
import { GACHA, BASE_RATES } from '../src/data/provisional/gacha';
import { activeBanners, canFreePull, localDate, pityRemaining, pull, rateTable, type GachaResult } from '../src/systems/gacha/gacha';
import { equipSkin, equippedSkin, ownedSkins } from '../src/systems/growth/skins';
import { levelUp } from '../src/systems/growth/growth';
import { mulberry32 } from '../src/systems/puzzle/rng';
import { StageRun } from '../src/systems/stage/stageRun';
import { Battle } from '../src/systems/battle/battle';
import { unavailablePayment } from '../src/systems/shop/payment';

const d = buildGameData();
const DAY = '2026-12-18';
const rich = () => { const s = createNewSave(d, 0); s.currency.gem = 1e7; return s; };
const pickupBanner = d.banners.find(b => b.kind === 'pickup')!;

describe('ガチャ：支払い・無料・期間', () => {
  it('1回50・10回500ジェム。足りなければ何も変わらない', () => {
    const s = createNewSave(d, 0);
    s.currency.gem = 499;
    const before = JSON.stringify(s);
    expect(pull(d, s, 'standard', 10, 'gem', DAY)).toEqual({ ok: false, error: 'gem' });
    expect(JSON.stringify(s)).toBe(before);
    const r = pull(d, s, 'standard', 1, 'gem', DAY, mulberry32(1));
    expect(r.ok).toBe(true);
    expect(s.currency.gem).toBe(449);
  });

  it('無料ガチャは通常ガチャ1回だけ、1日1回（日付が変わるとまた引ける）', () => {
    const s = createNewSave(d, 0);
    expect(canFreePull(s, DAY)).toBe(true);
    expect(pull(d, s, 'standard', 1, 'free', DAY, mulberry32(2)).ok).toBe(true);
    expect(s.currency.gem).toBe(0);
    expect(pull(d, s, 'standard', 1, 'free', DAY)).toEqual({ ok: false, error: 'freeUsed' });
    expect(pull(d, s, 'standard', 10, 'free', '2026-12-19')).toEqual({ ok: false, error: 'freeNotAllowed' });
    expect(pull(d, s, pickupBanner.id, 1, 'free', '2026-12-19')).toEqual({ ok: false, error: 'freeNotAllowed' });
    expect(pull(d, s, 'standard', 1, 'free', '2026-12-19', mulberry32(3)).ok).toBe(true);
  });

  it('期間限定ピックアップは期間中だけ（両端の日を含む）', () => {
    const p = pickupBanner.period!;
    expect(activeBanners(d, p.start).map(b => b.id)).toContain(pickupBanner.id);
    expect(activeBanners(d, p.end).map(b => b.id)).toContain(pickupBanner.id);
    expect(activeBanners(d, '2027-02-01').map(b => b.id)).toEqual(['standard']);
    expect(pull(d, rich(), pickupBanner.id, 1, 'gem', '2027-02-01')).toEqual({ ok: false, error: 'inactive' });
  });

  it('端末の日付は YYYY-MM-DD', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('決済はまだ使えない（仕組みだけ）', async () => {
    expect(unavailablePayment.available).toBe(false);
    expect(await unavailablePayment.purchase('gems_small')).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('ガチャ：排出', () => {
  it('提供割合の表示は合計100%、ピックアップは別に表示', () => {
    for (const b of d.banners) {
      const t = rateTable(d, b);
      expect(t.reduce((x, l) => x + l.percent, 0)).toBeCloseTo(100);
    }
    const legend = rateTable(d, pickupBanner).find(l => l.kind === 'legend')!;
    expect(legend.pickups![0].monsterId).toBe('ordia');
    const nLegend = d.monsterList.filter(m => m.rarity === 'legend').length;
    expect(legend.pickups![0].percent + legend.each! * (nLegend - 1)).toBeCloseTo(legend.percent);
  });

  it('実際に引いた割合が設定どおり（1回ずつ6万回）', () => {
    const s = rich();
    const rng = mulberry32(42);
    const n = 60000;
    const count: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      s.gachaPity.standard = 0; // 天井の影響を除く
      const r = pull(d, s, 'standard', 1, 'gem', DAY, rng);
      if (!r.ok) throw new Error();
      const x = r.results[0];
      const k = x.type === 'monster' ? x.rarity : x.type;
      count[k] = (count[k] ?? 0) + 1;
    }
    const total = Object.values(BASE_RATES).reduce((a, b) => a + b, 0);
    for (const [k, w] of Object.entries(BASE_RATES)) expect(count[k] / n).toBeCloseTo(w / total, 2);
  });

  it('ピックアップ：レジェンドのうち約半分がピックアップのモンスター', () => {
    const s = rich();
    const rng = mulberry32(7);
    let legend = 0, ordia = 0;
    for (let i = 0; i < 40000; i++) {
      s.gachaPity[pickupBanner.id] = 0;
      const r = pull(d, s, pickupBanner.id, 1, 'gem', DAY, rng);
      if (!r.ok) throw new Error();
      const x = r.results[0];
      if (x.type === 'monster' && x.rarity === 'legend') { legend++; if (x.monsterId === 'ordia') ordia++; }
    }
    const nLegend = d.monsterList.filter(m => m.rarity === 'legend').length;
    expect(ordia / legend).toBeCloseTo(0.5 + 0.5 / nLegend, 1);
  });

  it('重複したモンスターは欠片に、新しいモンスターは仲間になる', () => {
    const s = rich();
    const all: GachaResult[] = [];
    for (let i = 0; i < 30; i++) { const r = pull(d, s, 'standard', 10, 'gem', DAY, mulberry32(i)); if (r.ok) all.push(...r.results); }
    const mons = all.filter((r): r is Extract<GachaResult, { type: 'monster' }> => r.type === 'monster');
    for (const r of mons) {
      expect(s.unlockedMonsters).toContain(r.monsterId);
      if (!r.isNew) expect(r.convertedShards).toBe(GACHA.duplicateShards[r.rarity]);
    }
    const starterDup = mons.find(r => ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'].includes(r.monsterId));
    expect(starterDup?.isNew).toBe(false);
    // 同じモンスターが2回目以降に「NEW」になることはない
    const seen = new Set(['volg', 'nereis', 'balgros', 'arseon', 'zelgard']);
    for (const r of mons) { expect(r.isNew).toBe(!seen.has(r.monsterId)); seen.add(r.monsterId); }
  });

  it('10回引くとレア以上のモンスターが必ず1体以上', () => {
    for (let seed = 0; seed < 300; seed++) {
      const s = rich();
      const r = pull(d, s, 'standard', 10, 'gem', DAY, mulberry32(seed));
      if (!r.ok) throw new Error();
      expect(r.results.some(x => x.type === 'monster' && x.rarity !== 'common')).toBe(true);
    }
  });
});

describe('ガチャ：天井', () => {
  it('通常ガチャは80回目までにレジェンドが出なければ確定。出たら数え直し', () => {
    const s = rich();
    const noLegend = () => 0.99; // 重みの最後（スキン）ばかり出る乱数
    for (let i = 0; i < 79; i++) {
      const r = pull(d, s, 'standard', 1, 'gem', DAY, noLegend);
      if (!r.ok) throw new Error();
      expect(r.results[0].type).not.toBe('monster');
    }
    expect(pityRemaining(s, d.banners[0])).toBe(1);
    const r = pull(d, s, 'standard', 1, 'gem', DAY, noLegend);
    if (!r.ok) throw new Error();
    expect(r.results[0]).toMatchObject({ type: 'monster', rarity: 'legend' });
    expect(s.gachaPity.standard).toBe(0);
  });

  it('ピックアップの天井はピックアップのモンスター。ほかのレジェンドでは数え直さない', () => {
    const s = rich();
    s.gachaPity[pickupBanner.id] = pickupBanner.pity - 1;
    const r = pull(d, s, pickupBanner.id, 1, 'gem', DAY, () => 0.99);
    if (!r.ok) throw new Error();
    expect(r.results[0]).toMatchObject({ type: 'monster', monsterId: 'ordia' });
    expect(s.gachaPity[pickupBanner.id]).toBe(0);
    // ピックアップ以外のレジェンド（rng=0 でレジェンド枠→ピックアップ判定 0<0.5 なので…）
    const s2 = rich();
    let seq = [0.001, 0.9, 0.0]; // レジェンド枠・ピックアップにならない・候補の先頭
    const r2 = pull(d, s2, pickupBanner.id, 1, 'gem', DAY, () => seq.shift() ?? 0.5);
    if (!r2.ok) throw new Error();
    const x = r2.results[0];
    expect(x.type === 'monster' && x.rarity === 'legend').toBe(true);
    if (x.type === 'monster' && x.monsterId !== 'ordia') expect(s2.gachaPity[pickupBanner.id]).toBe(1);
    seq = [];
  });
});

describe('スキン', () => {
  it('持っているスキンだけ着られる。能力は変わらない。重複はコインに', () => {
    const s = createNewSave(d, 0);
    expect(equipSkin(d, s, 'volg', 'volg_alt')).toBe(false);
    s.skins.push('volg_alt');
    expect(equipSkin(d, s, 'nereis', 'volg_alt')).toBe(false); // 別のモンスターのスキン
    const party = ['volg', 'nereis', 'balgros', 'arseon', 'zelgard'].map(id => d.monsters.get(id)!);
    const atk = () => new Battle(d, new StageRun(d, d.stages.get('a1_s1')!, party).startBattle()).members[0].form.attack;
    const before = atk();
    expect(equipSkin(d, s, 'volg', 'volg_alt')).toBe(true);
    expect(equippedSkin(d, s, 'volg')?.id).toBe('volg_alt');
    expect(atk()).toBe(before);
    expect(ownedSkins(d, s, 'volg')).toHaveLength(1);
    expect(equipSkin(d, s, 'volg', null)).toBe(true);
    expect(equippedSkin(d, s, 'volg')).toBeUndefined();
    // 重複
    const r = pull(d, Object.assign(s, { currency: { coin: 0, gem: 1000 } }), 'standard', 1, 'gem', DAY, (() => {
      const seq = [0.99, ([...d.skins.keys()].indexOf('volg_alt') + 0.5) / d.skins.size];
      return () => seq.shift() ?? 0.5;
    })());
    if (!r.ok) throw new Error();
    expect(r.results[0]).toEqual({ type: 'skin', skinId: 'volg_alt', isNew: false, convertedCoin: GACHA.duplicateSkinCoin });
    expect(s.currency.coin).toBe(GACHA.duplicateSkinCoin);
  });

  it('専用レベル15の報酬でそのモンスターのスキンをもらえる', () => {
    const s = createNewSave(d, 0);
    s.currency.coin = 1e9;
    s.shards.volg = 1e6;
    let got: string | undefined;
    for (let i = 0; i < 14; i++) { const r = levelUp(s, 'volg', d); if (r?.reward.skinId) got = r.reward.skinId; }
    expect(s.monsters.volg.level).toBe(15);
    expect(got).toBe('volg_alt');
    expect(s.skins).toContain('volg_alt');
  });

  it('セーブ v1 → v2 の移行：スキン・無料ガチャの日が足される。知らないスキンは捨てる', () => {
    const raw = migrate({ version: 1, currency: { coin: 5, gem: 1 } }, SAVE_VERSION);
    const s = sanitize(raw, d, 0);
    expect(s.version).toBe(2);
    expect(s).toMatchObject({ skins: [], equippedSkins: {}, freeGachaDate: '', currency: { coin: 5, gem: 1 } });
    const s2 = sanitize({ version: 2, skins: ['volg_alt', 'nope'], equippedSkins: { volg: 'volg_alt', nereis: 'volg_alt' } }, d, 0);
    expect(s2.skins).toEqual(['volg_alt']);
    expect(s2.equippedSkins).toEqual({ volg: 'volg_alt' });
  });
});
