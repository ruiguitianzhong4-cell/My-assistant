import { describe, expect, it } from 'vitest';
import { buildGameData } from '../src/data/registry';
import { BACKUP_KEY, CORRUPT_KEY, SAVE_KEY, SaveManager } from '../src/save/saveManager';
import { MemoryStorage } from '../src/save/storage';
import { SAVE_VERSION } from '../src/save/schema';
import { migrate, SaveTooNewError } from '../src/save/migrations';

const d = buildGameData();
const mk = () => {
  const storage = new MemoryStorage();
  let t = 1000;
  return { storage, mgr: new SaveManager(storage, d, () => t++) };
};

describe('セーブ・ロード', () => {
  it('セーブがなければ新しく始める（初期モンスター5体・最初のステージ・編成1）', () => {
    const { mgr } = mk();
    const r = mgr.load();
    expect(r.status).toBe('new');
    expect(r.save.version).toBe(SAVE_VERSION);
    expect(r.save.unlockedMonsters).toEqual(['volg', 'nereis', 'balgros', 'arseon', 'zelgard']);
    expect(r.save.unlockedStages).toEqual(['a1_s1']);
    expect(r.save.presets).toHaveLength(5);
    expect(r.save.presets[0].members).toEqual(['volg', 'nereis', 'balgros', 'arseon', 'zelgard']);
    expect(r.save.presets[1].members).toEqual([null, null, null, null, null]);
    expect(r.save.monsters.volg).toEqual({ mastery: 0, level: 1 });
  });

  it('保存した内容がそのまま読める（仕様の保存項目すべて）', () => {
    const { mgr } = mk();
    const s = mgr.load().save;
    s.unlockedMonsters.push('fenrio');
    s.monsters.fenrio = { mastery: 42, level: 3 };
    s.shards.fenrio = 7;
    s.currency = { coin: 120, gem: 5 };
    s.unlockedStages.push('a1_s2');
    s.stageClears.a1_s1 = { normal: true, hard: true };
    s.presets[1] = { name: '火力', members: ['fenrio', 'volg', null, null, null] };
    s.selectedPreset = 1;
    s.evolutionRoutes.a1_s1 = { volg: 2, fenrio: 1 };
    s.gachaPity.standard = 33;
    s.settings = { bgmVolume: 0.2, seVolume: 0.5, vibration: false };
    expect(mgr.save(s)).toBe(true);
    const back = mgr.load();
    expect(back.status).toBe('loaded');
    expect(back.save).toEqual({ ...s, updatedAt: back.save.updatedAt });
  });

  it('保存のたびに1つ前のセーブをバックアップに残す', () => {
    const { mgr, storage } = mk();
    const s = mgr.load().save;
    s.currency.coin = 1; mgr.save(s);
    s.currency.coin = 2; mgr.save(s);
    expect(JSON.parse(storage.getItem(BACKUP_KEY)!).currency.coin).toBe(1);
    expect(JSON.parse(storage.getItem(SAVE_KEY)!).currency.coin).toBe(2);
  });

  it('壊れたセーブはバックアップから復元し、壊れた中身は残す', () => {
    const { mgr, storage } = mk();
    const s = mgr.load().save;
    s.currency.coin = 10; mgr.save(s);
    s.currency.coin = 20; mgr.save(s);
    storage.setItem(SAVE_KEY, '{"version":1,"currency":{"co'); // 書きこみ途中で切れた
    const r = mgr.load();
    expect(r.status).toBe('restoredFromBackup');
    expect(r.save.currency.coin).toBe(10);
    expect(storage.getItem(CORRUPT_KEY)).toContain('"co');
  });

  it('セーブもバックアップも壊れていたら新しく始める', () => {
    const { mgr, storage } = mk();
    storage.setItem(SAVE_KEY, 'garbage');
    storage.setItem(BACKUP_KEY, '[1,2,3]');
    const r = mgr.load();
    expect(r.status).toBe('resetCorrupt');
    expect(r.save.unlockedMonsters).toHaveLength(5);
  });

  it('おかしな値・知らないIDは直す', () => {
    const { mgr, storage } = mk();
    storage.setItem(SAVE_KEY, JSON.stringify({
      version: 1,
      unlockedMonsters: ['volg', 'ghost', 3, 'fenrio', 'fenrio'],
      monsters: { volg: { mastery: -5, level: 99 }, ghost: { mastery: 1, level: 1 } },
      shards: { volg: 3.7, ghost: 5, fenrio: 'x' },
      currency: { coin: -10, gem: 'many' },
      unlockedStages: ['a1_s3', 'zzz'],
      stageClears: { a1_s1: { normal: true, hard: 'yes', expert: true }, zzz: { normal: true } },
      presets: [{ name: '', members: ['volg', 'volg', 'gladio', 'fenrio', 'ghost', 'extra'] }],
      selectedPreset: 9,
      evolutionRoutes: { a1_s1: { volg: 5, nereis: 1, ghost: 0 } },
      settings: { bgmVolume: 3, seVolume: -1, vibration: 'no' },
    }));
    const s = mgr.load().save;
    expect(s.unlockedMonsters).toEqual(['volg', 'nereis', 'balgros', 'arseon', 'zelgard', 'fenrio']);
    expect(s.monsters.volg).toEqual({ mastery: 0, level: 20 });
    expect(s.monsters.ghost).toBeUndefined();
    expect(s.shards).toEqual({ volg: 3 });
    expect(s.currency).toEqual({ coin: 0, gem: 0 });
    expect(s.unlockedStages).toEqual(['a1_s1', 'a1_s3']);
    expect(s.stageClears).toEqual({ a1_s1: { normal: true } });
    // 同じモンスターは1編成に1体まで、未所持は入れない、5枠
    expect(s.presets[0].members).toEqual(['volg', null, null, 'fenrio', null]);
    expect(s.presets[0].name).toBe('編成1');
    expect(s.selectedPreset).toBe(4);
    expect(s.evolutionRoutes).toEqual({ a1_s1: { nereis: 1 } });
    expect(s.settings).toEqual({ bgmVolume: 1, seVolume: 0, vibration: true });
  });

  it('消去すると新しいセーブになる', () => {
    const { mgr } = mk();
    const s = mgr.load().save;
    s.currency.coin = 99; mgr.save(s);
    const fresh = mgr.reset();
    expect(fresh.currency.coin).toBe(0);
    expect(mgr.load().save.currency.coin).toBe(0);
  });
});

describe('バージョン移行', () => {
  it('古いバージョンから順に移行処理を通す', () => {
    const migrations = {
      1: (r: Record<string, unknown>) => ({ ...r, coins: undefined, currency: { coin: r.coins } }),
      2: (r: Record<string, unknown>) => ({ ...r, touched: true }),
    };
    const out = migrate({ version: 1, coins: 50 }, 3, migrations);
    expect(out).toMatchObject({ version: 3, currency: { coin: 50 }, touched: true });
  });

  it('バージョンがないセーブは0として扱う', () => {
    expect(migrate({}, SAVE_VERSION).version).toBe(SAVE_VERSION);
  });

  it('アプリより新しいセーブは読まない（上書きで消さないため、壊れた扱いで退避される）', () => {
    expect(() => migrate({ version: SAVE_VERSION + 1 }, SAVE_VERSION)).toThrow(SaveTooNewError);
    const { mgr, storage } = mk();
    const newer = JSON.stringify({ version: SAVE_VERSION + 1, currency: { coin: 999 } });
    storage.setItem(SAVE_KEY, newer);
    expect(mgr.load().status).toBe('resetCorrupt');
    expect(storage.getItem(CORRUPT_KEY)).toBe(newer);
  });
});
