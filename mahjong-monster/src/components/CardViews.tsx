import { getMonsterCard } from '../cards/monsters';
import type { FieldMonster } from '../game/types';

const RARITY_LABEL = { common: 'C', uncommon: 'UC', rare: 'R', superRare: 'SR', legend: 'L' } as const;

interface HandCardProps {
  cardId: string;
  playable?: boolean;
  selected?: boolean;
  onClick?: () => void;
}

/** 手札のカード */
export function HandCard({ cardId, playable, selected, onClick }: HandCardProps) {
  const c = getMonsterCard(cardId);
  const cls = ['card', 'hand-card', `rarity-${c.rarity}`, playable ? 'playable' : 'unplayable', selected ? 'selected' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <button className={cls} onClick={onClick} title={`${c.name}（${c.attribute}・${c.tribe}）`}>
      <span className="cost">{c.cost}</span>
      <span className="rarity">{RARITY_LABEL[c.rarity]}</span>
      <span className="name">{c.name}</span>
      <span className="meta">
        {c.attribute}・{c.tribe}
      </span>
      <span className="stats">
        <span className="atk">⚔{c.atk}</span>
        <span className="hp">♥{c.hp}</span>
      </span>
    </button>
  );
}

interface FieldCardProps {
  monster: FieldMonster;
  canAttack?: boolean;
  selected?: boolean;
  targetable?: boolean;
  onClick?: () => void;
}

/** フィールドのモンスター */
export function FieldCard({ monster, canAttack, selected, targetable, onClick }: FieldCardProps) {
  const c = getMonsterCard(monster.cardId);
  const hpRate = Math.max(0, monster.hp / monster.maxHp);
  const cls = [
    'card',
    'field-card',
    `rarity-${c.rarity}`,
    monster.tapped ? 'tapped' : '',
    canAttack ? 'can-attack' : '',
    selected ? 'selected' : '',
    targetable ? 'targetable' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button className={cls} onClick={onClick} disabled={!onClick}>
      <span className="name">{c.name}</span>
      <span className="stats">
        <span className="atk">⚔{monster.atk}</span>
        <span className="hp">
          ♥{monster.hp}/{monster.maxHp}
        </span>
      </span>
      <span className="hpbar">
        <span style={{ width: `${hpRate * 100}%` }} />
      </span>
      <span className="status">
        {monster.summonedThisTurn ? '召喚酔い' : monster.tapped ? '攻撃済み' : ''}
      </span>
    </button>
  );
}
