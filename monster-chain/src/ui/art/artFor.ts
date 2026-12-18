// モンスター・敵の id から絵の設計を引く。設計がない（テスト用の敵など）ときは属性の色のスライムにする。
import type { ElementId } from '../../data/types';
import type { CreatureDef } from './creatures';
import { ENEMY_ART, MONSTER_ART } from './creatureDefs';
import { lighten } from './color';

const fallback = (color: string, enemy: boolean): CreatureDef =>
  ({ body: 'blob', main: color, sub: lighten(color, 0.4), accent: '#ffd04a', eyes: enemy ? 'mean' : 'cute', mouth: enemy ? 'grin' : 'smile', extras: ['drip'] });

export function artForMonster(id: string, _element: ElementId, color: string): CreatureDef {
  return MONSTER_ART[id] ?? fallback(color, false);
}

export function artForEnemy(id: string, _element: ElementId, color: string): CreatureDef {
  return ENEMY_ART[id] ?? fallback(color, true);
}
