// 仮データ：各モンスターの基本スキル。威力・消費エネルギーはプレイテストで調整する。
// 進化でスキル性能が変わる仕組みは MonsterForm.skillPower（倍率）で表す。
// 進化後に別スキルへ切り替える場合は、ここにスキルを足して form の skillId を差し替える。

import type { SkillDef } from '../types';

export const SKILLS: readonly SkillDef[] = [
  { id: 'sk_volg', name: '竜炎ブレス', kind: 'attack', energyCost: 40, power: 3.0, description: '敵に火属性の大ダメージ' },
  { id: 'sk_gladio', name: '溶岩の盾', kind: 'buff', energyCost: 35, power: 0.3, description: 'しばらく味方の被ダメージを減らす' },
  { id: 'sk_fenira', name: '再生の炎', kind: 'heal', energyCost: 35, power: 0.25, description: 'チームのHPを回復する' },
  { id: 'sk_nereis', name: '渦潮連撃', kind: 'attack', energyCost: 40, power: 2.6, description: '敵に水属性の連続ダメージ' },
  { id: 'sk_abygal', name: '深淵の呪い', kind: 'debuff', energyCost: 35, power: 0.25, description: '敵の攻撃力を下げる' },
  { id: 'sk_lumiera', name: '癒しの泉', kind: 'heal', energyCost: 35, power: 0.25, description: 'チームのHPを回復する' },
  { id: 'sk_balgros', name: '大樹の守り', kind: 'buff', energyCost: 35, power: 0.3, description: 'しばらく味方の被ダメージを減らす' },
  { id: 'sk_florea', name: '茨の花嵐', kind: 'attack', energyCost: 40, power: 2.4, description: '敵に木属性ダメージ' },
  { id: 'sk_fenrio', name: '疾風牙', kind: 'attack', energyCost: 30, power: 2.0, description: '少ないエネルギーで素早く攻撃' },
  { id: 'sk_arseon', name: '聖なる咆哮', kind: 'buff', energyCost: 40, power: 0.3, description: 'しばらく味方の攻撃力を上げる' },
  { id: 'sk_seraphis', name: '閃光連撃', kind: 'attack', energyCost: 30, power: 2.0, description: '敵に光属性の高速攻撃' },
  { id: 'sk_ordia', name: '守護の聖光', kind: 'heal', energyCost: 40, power: 0.3, description: 'チームのHPを回復する' },
  { id: 'sk_zelgard', name: '影竜の牙', kind: 'attack', energyCost: 45, power: 3.4, description: '敵に闇属性の大ダメージ' },
  { id: 'sk_garzenos', name: '冥府の追撃', kind: 'attack', energyCost: 40, power: 2.8, description: '敵に闇属性ダメージ' },
  { id: 'sk_noxia', name: '混沌の霧', kind: 'debuff', energyCost: 35, power: 0.2, description: '敵の攻撃を遅らせる' },
];
