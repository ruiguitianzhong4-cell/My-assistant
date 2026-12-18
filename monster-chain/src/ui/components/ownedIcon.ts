// 所持モンスターのアイコン（専用レベルの枠・着ているスキンつき）

import type { MonsterBase } from '../../data/types';
import { iconFrame, progressOf } from '../../systems/growth/growth';
import { equippedSkin } from '../../systems/growth/skins';
import { monsterIcon } from './monsterIcon';
import type { AppContext } from '../context';

export function ownedIcon(ctx: AppContext, m: MonsterBase, size: number): SVGSVGElement {
  return monsterIcon(ctx.data, m, {
    size, frame: iconFrame(progressOf(ctx.store.save, m.id).level), skin: equippedSkin(ctx.data, ctx.store.save, m.id),
  });
}
