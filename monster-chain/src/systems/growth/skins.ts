// スキンの着せかえ。見た目だけで、能力には影響しない（仕様）。

import type { GameData } from '../../data/registry';
import type { SkinDef } from '../../data/types';
import type { SaveData } from '../../save/schema';

/** そのモンスターの持っているスキン */
export function ownedSkins(d: GameData, save: Readonly<SaveData>, monsterId: string): SkinDef[] {
  return save.skins.map(id => d.skins.get(id)).filter((s): s is SkinDef => !!s && s.monsterId === monsterId);
}

/** 着ているスキン（なければ undefined＝通常の見た目） */
export function equippedSkin(d: GameData, save: Readonly<SaveData>, monsterId: string): SkinDef | undefined {
  const id = save.equippedSkins[monsterId];
  return id ? d.skins.get(id) : undefined;
}

/** スキンを着る（null で通常の見た目に戻す）。できたら true */
export function equipSkin(d: GameData, save: SaveData, monsterId: string, skinId: string | null): boolean {
  if (skinId === null) { delete save.equippedSkins[monsterId]; return true; }
  const sk = d.skins.get(skinId);
  if (!sk || sk.monsterId !== monsterId || !save.skins.includes(skinId)) return false;
  save.equippedSkins[monsterId] = skinId;
  return true;
}
