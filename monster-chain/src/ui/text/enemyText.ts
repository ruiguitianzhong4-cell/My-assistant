// 敵の能力・特殊攻撃の説明文（出撃準備とバトルで使う）

import type { BossCounter, BossSpecialDef, EnemyAbility, EnemyRank } from '../../data/types';

export const RANK_NAME: Record<EnemyRank, string> = { normal: '通常敵', strong: '強敵', boss: 'ステージボス', bigBoss: '大型ボス' };

export function abilityText(a: EnemyAbility): string {
  switch (a.kind) {
    case 'guard': return `防御：受けるダメージ-${Math.round(a.ratio * 100)}%`;
    case 'regen': return `回復：${a.intervalSec}秒ごとにHPを${Math.round(a.ratio * 100)}%回復`;
    case 'jam': return `妨害：攻撃のたびにピース${a.count}個を${a.durationSec}秒封じる`;
    case 'drain': return `吸収：攻撃のたびにエネルギー-${a.amount}`;
  }
}

export function counterText(c: BossCounter): string {
  return c.type === 'chain' ? `${c.min}個以上のチェーン` : `ピースを合計${c.count}個消す`;
}

export function specialEffectText(sp: BossSpecialDef): string {
  switch (sp.kind) {
    case 'strong': return `強攻撃：攻撃力${sp.power}倍の大ダメージ`;
    case 'jam': return `妨害攻撃：ピース${sp.power}個を${sp.durationSec}秒封じる`;
    case 'weaken': return `弱体化攻撃：味方の攻撃力-${Math.round(sp.power * 100)}%（${sp.durationSec}秒）`;
    case 'energy': return `エネルギー攻撃：エネルギー-${sp.power}`;
  }
}
