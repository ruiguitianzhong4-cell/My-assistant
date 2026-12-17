// 仮データ：モンスターのレアリティ・能力値・進化の姿。
// 仕様書に数字や最終進化の名前がないため、ここに仮の値を置く。本番データができたら差し替える。

import type { MonsterForm, Rarity, RouteIndex } from '../types';

interface RouteSeed {
  /** 最終進化の名前 */
  name: string;
  /** ルートの方向性 */
  label: string;
  attackStyle: string;
  /** 成体からの攻撃力・HP・スキル倍率 */
  atk: number;
  hp: number;
  skill: number;
}

interface TuningSeed {
  rarity: Rarity;
  glyph: string;
  /** 幼体の攻撃力・HP */
  atk: number;
  hp: number;
  attackStyle: string;
  routes: [RouteSeed, RouteSeed, RouteSeed];
}

const r = (name: string, label: string, attackStyle: string, atk: number, hp: number, skill: number): RouteSeed =>
  ({ name, label, attackStyle, atk, hp, skill });

export const MONSTER_TUNING: Readonly<Record<string, TuningSeed>> = {
  volg: { rarity: 'rare', glyph: 'ヴォ', atk: 120, hp: 300, attackStyle: '噛みつき', routes: [
    r('覇炎竜ヴォルグ', '攻撃', '爆炎の爪', 1.5, 1.1, 1.4),
    r('烈火竜ヴォルグ', '連撃', '連続ブレス', 1.35, 1.1, 1.3),
    r('竜騎王ヴォルグ', '攻撃＋強化', '突進', 1.3, 1.25, 1.2)] },
  gladio: { rarity: 'common', glyph: 'グラ', atk: 90, hp: 420, attackStyle: '体当たり', routes: [
    r('岩鎧獣グラディオ', '防御', '甲羅の突撃', 1.15, 1.5, 1.3),
    r('噴火獣グラディオ', '反撃', '溶岩の拳', 1.35, 1.3, 1.2),
    r('炉心獣グラディオ', '防御＋回復', '熱波', 1.2, 1.4, 1.25)] },
  fenira: { rarity: 'rare', glyph: 'フェ', atk: 95, hp: 320, attackStyle: '火の羽', routes: [
    r('不死鳥フェニラ', '回復', '浄火の羽', 1.15, 1.3, 1.5),
    r('陽炎鳥フェニラ', '支援', '陽炎', 1.2, 1.2, 1.4),
    r('紅蓮鳥フェニラ', '攻撃', '炎の雨', 1.4, 1.1, 1.2)] },
  nereis: { rarity: 'rare', glyph: 'ネレ', atk: 110, hp: 300, attackStyle: '尾の一撃', routes: [
    r('大海蛇ネレイス', '連撃', '連続尾撃', 1.45, 1.1, 1.35),
    r('氷海蛇ネレイス', '攻撃＋妨害', '氷の牙', 1.3, 1.15, 1.3),
    r('潮王ネレイス', '攻撃＋支援', '大津波', 1.3, 1.25, 1.25)] },
  abygal: { rarity: 'common', glyph: 'アビ', atk: 100, hp: 340, attackStyle: '触手', routes: [
    r('深淵王アビガル', '弱体化', '呪いの触手', 1.2, 1.25, 1.5),
    r('海溝獣アビガル', '攻撃', '水圧の顎', 1.4, 1.2, 1.2),
    r('幽海獣アビガル', '妨害', '黒い潮', 1.2, 1.3, 1.4)] },
  lumiera: { rarity: 'common', glyph: 'ルミ', atk: 85, hp: 350, attackStyle: '水の玉', routes: [
    r('聖泉霊ルミエラ', '回復', '癒しの雫', 1.1, 1.35, 1.5),
    r('霧氷霊ルミエラ', '支援', '霧の加護', 1.15, 1.3, 1.4),
    r('激流霊ルミエラ', '攻撃', '激流', 1.4, 1.1, 1.2)] },
  balgros: { rarity: 'common', glyph: 'バル', atk: 95, hp: 430, attackStyle: '踏みつけ', routes: [
    r('古樹獣バルグロス', '防御', '根の壁', 1.1, 1.55, 1.3),
    r('怒樹獣バルグロス', '反撃', '大枝の薙ぎ払い', 1.4, 1.3, 1.2),
    r('森王バルグロス', '防御＋回復', '森の息吹', 1.15, 1.45, 1.3)] },
  florea: { rarity: 'rare', glyph: 'フロ', atk: 105, hp: 310, attackStyle: '蔦', routes: [
    r('茨姫フロレア', '攻撃', '茨の鞭', 1.4, 1.1, 1.3),
    r('百花フロレア', '支援', '花吹雪', 1.15, 1.25, 1.45),
    r('毒花フロレア', '妨害', '毒の花粉', 1.25, 1.2, 1.35)] },
  fenrio: { rarity: 'common', glyph: 'リオ', atk: 115, hp: 290, attackStyle: '牙', routes: [
    r('疾風狼フェンリオ', '高速攻撃', '連続の牙', 1.45, 1.1, 1.3),
    r('群狼王フェンリオ', '攻撃＋強化', '遠吠え', 1.3, 1.25, 1.3),
    r('大地狼フェンリオ', '攻撃＋防御', '地裂き', 1.35, 1.35, 1.2)] },
  arseon: { rarity: 'legend', glyph: 'アル', atk: 120, hp: 340, attackStyle: '爪', routes: [
    r('聖王獣アルセオン', '攻撃＋強化', '聖なる爪', 1.4, 1.2, 1.35),
    r('黄金獣アルセオン', '強化', '黄金の咆哮', 1.2, 1.3, 1.5),
    r('天罰獣アルセオン', '攻撃', '裁きの光', 1.5, 1.1, 1.3)] },
  seraphis: { rarity: 'rare', glyph: 'セラ', atk: 110, hp: 280, attackStyle: '光の羽', routes: [
    r('閃光鳥セラフィス', '高速攻撃', '光速の突撃', 1.45, 1.1, 1.3),
    r('恒星鳥セラフィス', 'エネルギー支援', '輝く翼', 1.2, 1.2, 1.5),
    r('極光鳥セラフィス', '攻撃＋支援', 'オーロラ', 1.3, 1.2, 1.35)] },
  ordia: { rarity: 'legend', glyph: 'オル', atk: 90, hp: 450, attackStyle: '槍', routes: [
    r('天盾オルディア', '防御', '聖盾', 1.1, 1.55, 1.35),
    r('天医オルディア', '回復', '祝福の光', 1.1, 1.4, 1.5),
    r('天槍オルディア', '攻撃', '聖槍', 1.45, 1.25, 1.2)] },
  zelgard: { rarity: 'legend', glyph: 'ゼル', atk: 130, hp: 300, attackStyle: '影の爪', routes: [
    r('冥影竜ゼルガード', '攻撃', '闇のブレス', 1.55, 1.1, 1.35),
    r('幻影竜ゼルガード', '特殊攻撃', '分身', 1.35, 1.15, 1.45),
    r('黒鎧竜ゼルガード', '攻撃＋防御', '影の尾', 1.35, 1.35, 1.25)] },
  garzenos: { rarity: 'rare', glyph: 'ガル', atk: 125, hp: 310, attackStyle: '牙', routes: [
    r('冥王獣ガルゼノス', '追撃', '執念の牙', 1.5, 1.15, 1.35),
    r('獄炎獣ガルゼノス', '攻撃', '冥府の炎', 1.45, 1.1, 1.4),
    r('三頭獣ガルゼノス', '連撃', '三つ首の噛みつき', 1.4, 1.25, 1.3)] },
  noxia: { rarity: 'common', glyph: 'ノク', atk: 100, hp: 320, attackStyle: '変形', routes: [
    r('混沌魔ノクシア', '特殊', '形のない一撃', 1.3, 1.2, 1.45),
    r('擬態魔ノクシア', '妨害', '擬態', 1.25, 1.25, 1.4),
    r('暴食魔ノクシア', '攻撃', '丸呑み', 1.45, 1.2, 1.25)] },
};

/** 成体の倍率（幼体から）。仮 */
const ADULT_MUL = { atk: 1.5, hp: 1.4, skill: 1.2 };
/** 進化段階ごとの全身表示の大きさ（盤面ピースは常に同じ大きさ） */
export const BODY_SCALE = { baby: 0.6, adult: 0.8, final: 1.0 } as const;

const round = (n: number) => Math.round(n);

/** 仮データから進化の姿（幼体・成体・最終3つ）を作る */
export function buildForms(monsterId: string, name: string): MonsterForm[] {
  const t = MONSTER_TUNING[monsterId];
  if (!t) throw new Error(`monsterTuning がありません: ${monsterId}`);
  const skillId = `sk_${monsterId}`;
  const art = (suffix: string) => ({ piece: `${monsterId}_piece`, portrait: `${monsterId}_${suffix}` });
  const adultAtk = t.atk * ADULT_MUL.atk;
  const adultHp = t.hp * ADULT_MUL.hp;
  const forms: MonsterForm[] = [
    { id: `${monsterId}_baby`, monsterId, stage: 'baby', name: `${name}（幼体）`,
      attack: t.atk, hp: t.hp, skillId, skillPower: 1, attackStyle: t.attackStyle,
      bodyScale: BODY_SCALE.baby, art: art('baby') },
    { id: `${monsterId}_adult`, monsterId, stage: 'adult', name,
      attack: round(adultAtk), hp: round(adultHp), skillId, skillPower: ADULT_MUL.skill, attackStyle: t.attackStyle,
      bodyScale: BODY_SCALE.adult, art: art('adult') },
  ];
  t.routes.forEach((rt, i) => {
    forms.push({
      id: `${monsterId}_final${i}`, monsterId, stage: 'final', route: i as RouteIndex,
      name: rt.name, routeLabel: rt.label,
      attack: round(adultAtk * rt.atk), hp: round(adultHp * rt.hp),
      skillId, skillPower: +(ADULT_MUL.skill * rt.skill).toFixed(2), attackStyle: rt.attackStyle,
      bodyScale: BODY_SCALE.final, art: art(`final${i}`),
    });
  });
  return forms;
}
