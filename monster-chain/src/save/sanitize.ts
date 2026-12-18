// 読み込んだセーブを正しい形に整える。壊れた値・知らないID・足りない項目は初期値に置きかえる。
// ゲームデータに存在しない ID（削除したモンスターやステージ）は捨てる。

import type { GameData } from '../data/registry';
import type { Difficulty, RouteIndex } from '../data/types';
import { BALANCE, DIFFICULTIES } from '../data/balance';
import { DEFAULT_SETTINGS, SAVE_VERSION, type MonsterProgress, type PartyPreset, type SaveData } from './schema';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const int = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback;
const num01 = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const uniq = <T>(a: T[]): T[] => [...new Set(a)];

export function newProgress(): MonsterProgress {
  return { mastery: 0, level: 1 };
}

export function defaultPresets(d: GameData): PartyPreset[] {
  return Array.from({ length: BALANCE.team.presetCount }, (_, i) => ({
    name: `編成${i + 1}`,
    members: i === 0
      ? d.starterMonsters.slice(0, BALANCE.team.size).map(x => x as string | null)
      : Array<string | null>(BALANCE.team.size).fill(null),
  }));
}

export function createNewSave(d: GameData, now: number): SaveData {
  return sanitize({}, d, now);
}

export function sanitize(raw: Record<string, unknown>, d: GameData, now: number): SaveData {
  const unlockedMonsters = uniq([...d.starterMonsters, ...strList(raw.unlockedMonsters)])
    .filter(id => d.monsters.has(id));

  const monsters: Record<string, MonsterProgress> = {};
  const rawMon = isObj(raw.monsters) ? raw.monsters : {};
  for (const m of d.monsterList) {
    const r = rawMon[m.id];
    if (!isObj(r) && !unlockedMonsters.includes(m.id)) continue;
    const o = isObj(r) ? r : {};
    monsters[m.id] = {
      mastery: int(o.mastery, 0, Number.MAX_SAFE_INTEGER, 0),
      level: int(o.level, 1, BALANCE.growth.maxExclusiveLevel, 1),
    };
  }

  const shards: Record<string, number> = {};
  if (isObj(raw.shards)) {
    for (const [id, n] of Object.entries(raw.shards)) {
      if (!d.monsters.has(id)) continue;
      const v = int(n, 0, Number.MAX_SAFE_INTEGER, 0);
      if (v > 0) shards[id] = v;
    }
  }

  const cur = isObj(raw.currency) ? raw.currency : {};
  const currency = {
    coin: int(cur.coin, 0, Number.MAX_SAFE_INTEGER, BALANCE.newGame.coin),
    gem: int(cur.gem, 0, Number.MAX_SAFE_INTEGER, BALANCE.newGame.gem),
  };

  const unlockedStages = uniq([...d.initialStages, ...strList(raw.unlockedStages)]).filter(id => d.stages.has(id));

  const stageClears: SaveData['stageClears'] = {};
  if (isObj(raw.stageClears)) {
    for (const [sid, v] of Object.entries(raw.stageClears)) {
      if (!d.stages.has(sid) || !isObj(v)) continue;
      const c: Partial<Record<Difficulty, boolean>> = {};
      for (const diff of DIFFICULTIES) if (v[diff] === true) c[diff] = true;
      if (Object.keys(c).length) stageClears[sid] = c;
    }
  }

  const presets = defaultPresets(d);
  if (Array.isArray(raw.presets)) {
    raw.presets.slice(0, presets.length).forEach((p, i) => {
      if (!isObj(p)) return;
      const used = new Set<string>();
      const src = Array.isArray(p.members) ? p.members : [];
      const members = Array.from({ length: BALANCE.team.size }, (_, k) => {
        const id = src[k];
        if (typeof id !== 'string' || !unlockedMonsters.includes(id) || used.has(id)) return null;
        used.add(id);
        return id;
      });
      presets[i] = {
        name: typeof p.name === 'string' && p.name.trim() ? p.name.slice(0, 20) : presets[i].name,
        members,
      };
    });
  }

  const evolutionRoutes: SaveData['evolutionRoutes'] = {};
  if (isObj(raw.evolutionRoutes)) {
    for (const [sid, v] of Object.entries(raw.evolutionRoutes)) {
      if (!d.stages.has(sid) || !isObj(v)) continue;
      const routes: Record<string, RouteIndex> = {};
      for (const [mid, rt] of Object.entries(v)) {
        if (d.monsters.has(mid) && (rt === 0 || rt === 1 || rt === 2)) routes[mid] = rt;
      }
      if (Object.keys(routes).length) evolutionRoutes[sid] = routes;
    }
  }

  const gachaPity: Record<string, number> = {};
  if (isObj(raw.gachaPity)) {
    for (const [id, n] of Object.entries(raw.gachaPity)) if (d.banners.some(b => b.id === id)) gachaPity[id] = int(n, 0, Number.MAX_SAFE_INTEGER, 0);
  }

  const skins = uniq(strList(raw.skins)).filter(id => d.skins.has(id));
  const equippedSkins: Record<string, string> = {};
  if (isObj(raw.equippedSkins)) {
    for (const [mid, sid] of Object.entries(raw.equippedSkins)) {
      if (typeof sid === 'string' && skins.includes(sid) && d.skins.get(sid)!.monsterId === mid) equippedSkins[mid] = sid;
    }
  }
  const freeGachaDate = typeof raw.freeGachaDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.freeGachaDate) ? raw.freeGachaDate : '';

  const st = isObj(raw.settings) ? raw.settings : {};
  const settings = {
    bgmVolume: num01(st.bgmVolume, DEFAULT_SETTINGS.bgmVolume),
    seVolume: num01(st.seVolume, DEFAULT_SETTINGS.seVolume),
    vibration: typeof st.vibration === 'boolean' ? st.vibration : DEFAULT_SETTINGS.vibration,
  };

  return {
    version: SAVE_VERSION,
    createdAt: int(raw.createdAt, 0, Number.MAX_SAFE_INTEGER, now),
    updatedAt: int(raw.updatedAt, 0, Number.MAX_SAFE_INTEGER, now),
    unlockedMonsters,
    monsters,
    shards,
    currency,
    unlockedStages,
    stageClears,
    presets,
    selectedPreset: int(raw.selectedPreset, 0, presets.length - 1, 0),
    evolutionRoutes,
    gachaPity,
    freeGachaDate,
    skins,
    equippedSkins,
    settings,
  };
}
