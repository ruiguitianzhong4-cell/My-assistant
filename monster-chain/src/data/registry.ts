// ゲームデータの窓口。master（仕様で決まった情報）と provisional（仮データ）を組み合わせて、
// ID で引ける形にする。UI やロジックはここからデータを読む。

import type { AreaDef, ElementDef, EncounterDef, GachaBannerDef, SkinDef, ElementId, EnemyDef, MonsterBase, MonsterForm, RouteIndex, SkillDef, StageDef } from './types';
import { BALANCE, ELEMENT_ORDER } from './balance';
import { ELEMENTS } from './master/elements';
import { MONSTER_PROFILES } from './master/monsters';
import { MONSTER_TUNING, buildForms } from './provisional/monsterTuning';
import { SKILLS } from './provisional/skills';
import { AREAS, INITIAL_STAGES, STAGES } from './provisional/stages';
import { ENCOUNTERS, ENEMIES } from './provisional/enemies';
import { GROWTH } from './provisional/growth';
import { SKINS } from './provisional/skins';
import { BANNERS } from './provisional/gacha';

export interface GameData {
  elements: ReadonlyMap<ElementId, ElementDef>;
  monsters: ReadonlyMap<string, MonsterBase>;
  /** 図鑑番号順 */
  monsterList: readonly MonsterBase[];
  forms: ReadonlyMap<string, MonsterForm>;
  skills: ReadonlyMap<string, SkillDef>;
  stages: ReadonlyMap<string, StageDef>;
  enemies: ReadonlyMap<string, EnemyDef>;
  /** ステージID → 戦闘ごとの敵ID */
  encounters: Readonly<Record<string, EncounterDef[]>>;
  areas: readonly AreaDef[];
  initialStages: readonly string[];
  starterMonsters: readonly string[];
  skins: ReadonlyMap<string, SkinDef>;
  banners: readonly GachaBannerDef[];
}

function byId<T extends { id: string }>(items: readonly T[]): Map<string, T> {
  const m = new Map<string, T>();
  for (const it of items) {
    if (m.has(it.id)) throw new Error(`ID が重複しています: ${it.id}`);
    m.set(it.id, it);
  }
  return m;
}

export function buildGameData(): GameData {
  const forms: MonsterForm[] = [];
  const monsters: MonsterBase[] = MONSTER_PROFILES.map(p => {
    const t = MONSTER_TUNING[p.id];
    if (!t) throw new Error(`monsterTuning がありません: ${p.id}`);
    const fs = buildForms(p.id, p.name);
    forms.push(...fs);
    return {
      ...p,
      rarity: t.rarity,
      glyph: t.glyph,
      forms: {
        baby: fs.find(f => f.stage === 'baby')!.id,
        adult: fs.find(f => f.stage === 'adult')!.id,
        finals: [0, 1, 2].map(i => fs.find(f => f.route === i)!.id) as [string, string, string],
      },
    };
  }).sort((a, b) => a.no - b.no);

  return {
    elements: byId(ELEMENTS) as Map<ElementId, ElementDef>,
    monsters: byId(monsters),
    monsterList: monsters,
    forms: byId(forms),
    skills: byId(SKILLS),
    stages: byId(STAGES),
    enemies: byId(ENEMIES),
    encounters: ENCOUNTERS,
    skins: new Map(SKINS.map(x => [x.id, x])),
    banners: BANNERS,
    areas: [...AREAS].sort((a, b) => a.order - b.order),
    initialStages: INITIAL_STAGES,
    starterMonsters: BALANCE.newGame.starterMonsters,
  };
}

/** データの食い違いを探す。問題がなければ空の配列 */
export function validateGameData(d: GameData): string[] {
  const errors: string[] = [];
  const err = (s: string) => errors.push(s);

  for (const e of ELEMENT_ORDER) if (!d.elements.has(e)) err(`属性がありません: ${e}`);
  const nos = new Set<number>();
  for (const m of d.monsterList) {
    if (nos.has(m.no)) err(`図鑑番号が重複: ${m.no}`);
    nos.add(m.no);
    if (!d.elements.has(m.element)) err(`${m.id}: 属性 ${m.element} がない`);
    const ids = [m.forms.baby, m.forms.adult, ...m.forms.finals];
    for (const fid of ids) {
      const f = d.forms.get(fid);
      if (!f) { err(`${m.id}: 姿 ${fid} がない`); continue; }
      if (f.monsterId !== m.id) err(`${fid}: monsterId が違う`);
      if (!d.skills.has(f.skillId)) err(`${fid}: スキル ${f.skillId} がない`);
      if (!(f.attack > 0) || !(f.hp > 0)) err(`${fid}: 攻撃力かHPが不正`);
    }
    if (new Set(m.forms.finals).size !== 3) err(`${m.id}: 最終進化が3つない`);
  }
  for (const s of d.stages.values()) {
    if (s.elements.length === 0) err(`${s.id}: 出現属性が空`);
    for (const e of s.elements) if (!d.elements.has(e)) err(`${s.id}: 属性 ${e} がない`);
    for (const u of s.unlocks) if (!d.stages.has(u)) err(`${s.id}: 解放先 ${u} がない`);
    const expected = s.kind === 'normal' ? BALANCE.stage.normalBattleCount : 1;
    if (s.battleCount !== expected) err(`${s.id}: 戦闘数が ${expected} ではない`);
    const enc = d.encounters[s.id];
    if (!enc) err(`${s.id}: 敵の並びがない`);
    else {
      if (enc.length !== s.battleCount) err(`${s.id}: 敵の並びが ${s.battleCount} 戦ぶんない`);
      enc.forEach((battle, bi) => {
        const pick = battle.pick ?? 0;
        const pool = battle.pool ?? [];
        if (battle.fixed.length + pick === 0) err(`${s.id}: 第${bi + 1}戦に敵がいない`);
        if (pick < 0 || pick > new Set(pool).size) err(`${s.id}: 第${bi + 1}戦のランダム枠が候補より多い`);
        for (const eid of [...battle.fixed, ...pool]) if (!d.enemies.has(eid)) err(`${s.id}: 敵 ${eid} がない`);
        // 第3戦（ステージボス）は固定
        if (s.kind === 'normal' && bi === s.battleCount - 1 && (pick > 0 || !battle.fixed.some(id => d.enemies.get(id)?.rank === 'boss'))) {
          err(`${s.id}: 最終戦のボスが固定になっていない`);
        }
        if (s.kind === 'bigBoss' && !battle.fixed.some(id => d.enemies.get(id)?.rank === 'bigBoss')) err(`${s.id}: 大型ボスがいない`);
      });
    }
    if (!(s.clearReward.coin >= 0) || !(s.clearReward.firstClearGem >= 0)) err(`${s.id}: クリア報酬が不正`);
    for (const [mid, n] of Object.entries(s.clearReward.shards)) {
      if (!d.monsters.has(mid)) err(`${s.id}: 欠片のモンスター ${mid} がない`);
      if (!(n > 0)) err(`${s.id}: 欠片の数が不正`);
    }
    const r = s.commonPieceRates;
    if (r.energy < 0 || r.heal < 0 || r.evolve < 0 || r.energy + r.heal + r.evolve >= 1) err(`${s.id}: 共通ピース割合が不正`);
  }
  for (const e of d.enemies.values()) {
    if (!d.elements.has(e.element)) err(`${e.id}: 属性 ${e.element} がない`);
    if (!(e.hp > 0) || !(e.attack >= 0) || !(e.attackIntervalSec > 0)) err(`${e.id}: 能力値が不正`);
    const a = e.ability;
    if (a && ((a.kind === 'guard' && !(a.ratio > 0 && a.ratio < 1)) || (a.kind === 'regen' && !(a.ratio > 0 && a.intervalSec > 0))
      || (a.kind === 'jam' && !(a.count > 0 && a.durationSec > 0)) || (a.kind === 'drain' && !(a.amount > 0)))) err(`${e.id}: 特殊能力の値が不正`);
    if (e.specials?.length) {
      if (!(e.specialIntervalSec! > 0)) err(`${e.id}: 特殊攻撃の間隔がない`);
      for (const sp of e.specials) {
        if (!(sp.warnSec > 0)) err(`${e.id}/${sp.id}: 予告時間がない`);
        if (!(sp.power > 0)) err(`${e.id}/${sp.id}: 威力が不正`);
        if ((sp.kind === 'jam' || sp.kind === 'weaken') && !(sp.durationSec! > 0)) err(`${e.id}/${sp.id}: 効果時間がない`);
        const c = sp.counter;
        if ((c.type === 'chain' && !(c.min >= BALANCE.board.minChain)) || (c.type === 'pieces' && !(c.count > 0))) err(`${e.id}/${sp.id}: 阻止条件が不正`);
      }
    }
  }
  for (const sk of d.skills.values()) {
    if (!(sk.energyCost > 0) || sk.energyCost > BALANCE.battle.energyMax) err(`${sk.id}: 消費エネルギーが不正`);
    if (['atkUp', 'defUp', 'enemyAtkDown'].includes(sk.effect) && !(sk.durationSec! > 0)) err(`${sk.id}: 効果時間がない`);
  }
  for (const a of d.areas) {
    for (const sid of a.stageIds) if (!d.stages.has(sid)) err(`${a.id}: ステージ ${sid} がない`);
    if (a.stageIds.length !== BALANCE.stage.stagesPerArea) err(`${a.id}: ステージが ${BALANCE.stage.stagesPerArea} 個ではない`);
  }
  // 無課金でも全モンスターを入手できる（仕様）：はじめから持っていないモンスターは、どこかのステージで欠片が出る
  for (const m of d.monsterList) {
    if (d.starterMonsters.includes(m.id)) continue;
    if (![...d.stages.values()].some(s => (s.clearReward.shards[m.id] ?? 0) > 0)) err(`${m.id}: 欠片を手に入れるステージがない`);
  }
  for (const r of GROWTH.startStages) if (!d.stages.has(r.clearedStage)) err(`開始進化段階の条件のステージ ${r.clearedStage} がない`);
  for (const sk of d.skins.values()) if (!d.monsters.has(sk.monsterId)) err(`${sk.id}: スキンのモンスター ${sk.monsterId} がない`);
  const bannerIds = new Set<string>();
  for (const b of d.banners) {
    if (bannerIds.has(b.id)) err(`${b.id}: ガチャのIDが重複`);
    bannerIds.add(b.id);
    const total = Object.values(b.rates).reduce((x, y) => x + y, 0);
    if (!(total > 0) || Object.values(b.rates).some(r => r < 0)) err(`${b.id}: 排出の重みが不正`);
    if (!(b.pity > 1)) err(`${b.id}: 天井が不正`);
    if (b.kind === 'pickup') {
      if (!b.pickup?.length) err(`${b.id}: ピックアップのモンスターがない`);
      for (const id of b.pickup ?? []) if (!d.monsters.has(id)) err(`${b.id}: ピックアップ ${id} がない`);
      if (!(b.pickupShare! > 0 && b.pickupShare! <= 1)) err(`${b.id}: ピックアップの割合が不正`);
    }
    if (b.period && !(b.period.start <= b.period.end)) err(`${b.id}: 期間が不正`);
  }
  for (const id of d.initialStages) if (!d.stages.has(id)) err(`最初のステージ ${id} がない`);
  for (const id of d.starterMonsters) if (!d.monsters.has(id)) err(`最初のモンスター ${id} がない`);
  if (d.starterMonsters.length < BALANCE.team.size) err('最初のモンスターが1編成ぶんない');
  return errors;
}

/** 進化段階とルートから姿を引く */
export function formFor(d: GameData, monsterId: string, stage: 'baby' | 'adult' | 'final', route: RouteIndex = 0): MonsterForm {
  const m = d.monsters.get(monsterId);
  if (!m) throw new Error(`モンスターがいません: ${monsterId}`);
  const id = stage === 'final' ? m.forms.finals[route] : m.forms[stage];
  return d.forms.get(id)!;
}

/** 攻撃側の属性が防御側に対して何倍か（仕様：有利1.25／不利0.8／通常1.0） */
export function elementMultiplier(d: GameData, attacker: ElementId, defender: ElementId): number {
  if (d.elements.get(attacker)?.strongAgainst.includes(defender)) return BALANCE.element.advantage;
  if (d.elements.get(defender)?.strongAgainst.includes(attacker)) return BALANCE.element.disadvantage;
  return BALANCE.element.neutral;
}

let cached: GameData | null = null;
/** アプリ全体で使うゲームデータ（1回だけ作る） */
export function gameData(): GameData {
  if (!cached) cached = buildGameData();
  return cached;
}
