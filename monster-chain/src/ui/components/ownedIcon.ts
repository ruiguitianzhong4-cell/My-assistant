// 所持モンスターのアイコン（専用レベルの枠つき）

import type { MonsterBase } from '../../data/types';
import { iconFrame, progressOf } from '../../systems/growth/growth';
import { monsterIcon } from './monsterIcon';
import type { AppContext } from '../context';

export function ownedIcon(ctx: AppContext, m: MonsterBase, size: number): SVGSVGElement {
  return monsterIcon(ctx.data, m, { size, frame: iconFrame(progressOf(ctx.store.save, m.id).level) });
}
