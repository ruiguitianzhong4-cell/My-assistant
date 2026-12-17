import type { MonsterBase } from '../data/types';
import type { AppContext } from './context';

/** 選択中の編成のモンスター（空き枠は null） */
export function activeParty(ctx: AppContext): (MonsterBase | null)[] {
  const s = ctx.store.save;
  return s.presets[s.selectedPreset].members.map(id => (id ? ctx.data.monsters.get(id) ?? null : null));
}
