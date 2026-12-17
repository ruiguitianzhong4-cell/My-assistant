import { h } from '../dom';
import type { ElementId } from '../../data/types';
import type { GameData } from '../../data/registry';

export function elementBadge(d: GameData, e: ElementId): HTMLElement {
  const def = d.elements.get(e)!;
  return h('span', { class: 'el-badge', style: `background:${def.color}` }, def.name);
}
