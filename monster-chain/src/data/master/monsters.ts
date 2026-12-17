// 初期モンスター15体の基本情報（仕様書 9章で決まっている内容）。
// 名前・属性・性格・得意分野は仕様どおり。モチーフと図鑑の紹介文は仕様に沿って書いたもの。
// 能力値・レアリティ・進化の姿は ../provisional/ にある（数字が決まっていないため）。

import type { ElementId } from '../types';

export interface MonsterProfile {
  id: string;
  no: number;
  name: string;
  element: ElementId;
  motif: string;
  personality: string;
  specialty: string;
  description: string;
}

export const MONSTER_PROFILES: readonly MonsterProfile[] = [
  // 火
  { id: 'volg', no: 1, name: '炎竜ヴォルグ', element: 'fire', motif: '竜',
    personality: '誇り高く好戦的', specialty: '攻撃型の進化ルートを中心に持つ',
    description: '燃える鱗をもつ若き竜。強い相手ほど燃え上がり、退くことを知らない。' },
  { id: 'gladio', no: 2, name: '溶岩獣グラディオ', element: 'fire', motif: '溶岩の甲羅をもつ獣',
    personality: '頑固で仲間思い', specialty: '防御・反撃を得意とする',
    description: '冷えた溶岩の甲羅で仲間をかばう。殴られるほど熱を帯び、重い一撃を返す。' },
  { id: 'fenira', no: 3, name: '灼翼鳥フェニラ', element: 'fire', motif: '炎の鳥',
    personality: '気高く優雅', specialty: '回復・支援を得意とする',
    description: '舞い散る火の羽は傷を癒すという。戦場でも決して優雅さを崩さない。' },
  // 水
  { id: 'nereis', no: 4, name: '蒼海蛇ネレイス', element: 'water', motif: '海蛇',
    personality: '冷静沈着', specialty: '連続攻撃を得意とする',
    description: '長い体をしならせ、波のように途切れない連撃を浴びせる海の狩人。' },
  { id: 'abygal', no: 5, name: '深淵獣アビガル', element: 'water', motif: '深海の怪物',
    personality: '無口で不気味', specialty: '敵の弱体化を得意とする',
    description: '光の届かない海の底から来た。その気配に触れた者は力が抜けていく。' },
  { id: 'lumiera', no: 6, name: '水精霊ルミエラ', element: 'water', motif: '水の精霊',
    personality: '穏やかで慈悲深い', specialty: '回復と支援を得意とする',
    description: '澄んだ泉に宿る精霊。傷ついた仲間を静かな水で包みこむ。' },
  // 木
  { id: 'balgros', no: 7, name: '樹獣バルグロス', element: 'wood', motif: '大樹を背負う獣',
    personality: '温厚だが怒ると恐ろしい', specialty: '防御と反撃を得意とする',
    description: '背に大樹を育てる獣。普段はのんびりしているが、怒ると森ごと揺れる。' },
  { id: 'florea', no: 8, name: '花幻獣フロレア', element: 'wood', motif: '花の幻獣',
    personality: '美しく気まぐれ', specialty: '花や蔦を使った攻撃と支援が得意',
    description: '咲く花の色は気分しだい。蔦で敵を絡めとり、花粉で仲間を元気づける。' },
  { id: 'fenrio', no: 9, name: '森狼フェンリオ', element: 'wood', motif: '狼',
    personality: '勇敢で仲間意識が強い', specialty: '素早い攻撃を得意とする',
    description: '森を風のように駆ける狼。仲間が危ないと誰よりも早く飛びこむ。' },
  // 光
  { id: 'arseon', no: 10, name: '聖獣アルセオン', element: 'light', motif: '聖なる獅子',
    personality: '威厳に満ちた誇り高い聖獣', specialty: '攻撃と味方強化を得意とする',
    description: '黄金のたてがみをもつ聖獣。その咆哮は仲間の心を奮い立たせる。' },
  { id: 'seraphis', no: 11, name: '光翼鳥セラフィス', element: 'light', motif: '光の翼をもつ鳥',
    personality: '自由奔放で好奇心旺盛', specialty: '高速攻撃とエネルギー支援が得意',
    description: '光の速さで空を飛び回る。気になるものを見つけると戦いの最中でも寄り道する。' },
  { id: 'ordia', no: 12, name: '天界守護者オルディア', element: 'light', motif: '鎧をまとう守護者',
    personality: '寡黙で忠実', specialty: '防御と回復を得意とする',
    description: '天界の門を守ってきた騎士。言葉は少ないが、その盾は決して砕けない。' },
  // 闇
  { id: 'zelgard', no: 13, name: '影竜ゼルガード', element: 'dark', motif: '影の竜',
    personality: '孤高で警戒心が強い', specialty: '強力な攻撃と特殊攻撃を得意とする',
    description: '影に溶けて姿を隠す竜。群れを嫌い、ひとりで強敵に挑む。' },
  { id: 'garzenos', no: 14, name: '冥界獣ガルゼノス', element: 'dark', motif: '冥界の番犬',
    personality: '凶暴で執念深い', specialty: '敵を追い詰める攻撃を得意とする',
    description: '一度狙った獲物はどこまでも追う。弱った相手ほど牙が鋭くなる。' },
  { id: 'noxia', no: 15, name: '異形魔物ノクシア', element: 'dark', motif: '不定形の魔物',
    personality: '奇妙で気まぐれ', specialty: '予測不能な特殊能力を持つ',
    description: '形を次々と変える謎の魔物。何をするかは本人にも分からないらしい。' },
];
