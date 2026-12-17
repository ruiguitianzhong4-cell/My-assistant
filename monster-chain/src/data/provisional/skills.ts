// 仮データ：各モンスターの基本スキル。威力・消費エネルギー・効果時間はプレイテストで調整する。
// 進化でスキル性能が変わる仕組みは MonsterForm.skillPower（倍率）で表す。
// 進化後に別スキルへ切り替える場合は、ここにスキルを足して form の skillId を差し替える。

import type { SkillDef } from '../types';

export const SKILLS: readonly SkillDef[] = [
  { id: 'sk_volg', name: '竜炎ブレス', kind: 'attack', effect: 'damage', energyCost: 40, power: 3.0, description: '先頭の敵に大ダメージ' },
  { id: 'sk_gladio', name: '溶岩の盾', kind: 'buff', effect: 'defUp', energyCost: 35, power: 0.3, durationSec: 15, description: '15秒間、味方の被ダメージを減らす' },
  { id: 'sk_fenira', name: '再生の炎', kind: 'heal', effect: 'heal', energyCost: 35, power: 0.25, description: 'チームのHPを回復する' },
  { id: 'sk_nereis', name: '渦潮連撃', kind: 'attack', effect: 'damage', energyCost: 40, power: 2.6, description: '先頭の敵に連続ダメージ' },
  { id: 'sk_abygal', name: '深淵の呪い', kind: 'debuff', effect: 'enemyAtkDown', energyCost: 35, power: 0.25, durationSec: 15, description: '15秒間、敵の攻撃力を下げる' },
  { id: 'sk_lumiera', name: '癒しの泉', kind: 'heal', effect: 'heal', energyCost: 35, power: 0.25, description: 'チームのHPを回復する' },
  { id: 'sk_balgros', name: '大樹の守り', kind: 'buff', effect: 'defUp', energyCost: 35, power: 0.3, durationSec: 15, description: '15秒間、味方の被ダメージを減らす' },
  { id: 'sk_florea', name: '茨の花嵐', kind: 'attack', effect: 'damage', energyCost: 40, power: 2.4, description: '先頭の敵にダメージ' },
  { id: 'sk_fenrio', name: '疾風牙', kind: 'attack', effect: 'damage', energyCost: 30, power: 2.0, description: '少ないエネルギーで素早く攻撃' },
  { id: 'sk_arseon', name: '聖なる咆哮', kind: 'buff', effect: 'atkUp', energyCost: 40, power: 0.3, durationSec: 15, description: '15秒間、味方の攻撃力を上げる' },
  { id: 'sk_seraphis', name: '閃光連撃', kind: 'attack', effect: 'damage', energyCost: 30, power: 2.0, description: '先頭の敵に高速攻撃' },
  { id: 'sk_ordia', name: '守護の聖光', kind: 'heal', effect: 'heal', energyCost: 40, power: 0.3, description: 'チームのHPを回復する' },
  { id: 'sk_zelgard', name: '影竜の牙', kind: 'attack', effect: 'damage', energyCost: 45, power: 3.4, description: '先頭の敵に大ダメージ' },
  { id: 'sk_garzenos', name: '冥府の追撃', kind: 'attack', effect: 'damage', energyCost: 40, power: 2.8, description: '先頭の敵にダメージ' },
  { id: 'sk_noxia', name: '混沌の霧', kind: 'debuff', effect: 'enemyDelay', energyCost: 35, power: 4, description: '敵の攻撃を4秒遅らせる' },
];
