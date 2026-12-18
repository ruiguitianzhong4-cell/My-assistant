// 仮データ：スキン（見た目だけ変わる。能力には影響しない＝仕様）。
// いまは各モンスターに1つずつ「色違い」を用意する。入手はガチャと専用レベル15の報酬。
// 盤面ピースの色は属性を見分けるために変えない（アイコン・全身表示だけに使う）。

import type { SkinDef } from '../types';
import { MONSTER_PROFILES } from '../master/monsters';

const ALT: Record<string, { name: string; fill: string }> = {
  volg: { name: '黒曜', fill: '#5a2a2a' }, gladio: { name: '白熱', fill: '#f29a3a' }, fenira: { name: '曙光', fill: '#ff7a9a' },
  nereis: { name: '深海', fill: '#1f3f8a' }, abygal: { name: '珊瑚', fill: '#3aa6a0' }, lumiera: { name: '氷晶', fill: '#9fd8f2' },
  balgros: { name: '秋枯れ', fill: '#9a7a2a' }, florea: { name: '桜', fill: '#e88ab8' }, fenrio: { name: '月夜', fill: '#2f5a4a' },
  arseon: { name: '白銀', fill: '#d9e2ec' }, seraphis: { name: '夕焼け', fill: '#f2a03a' }, ordia: { name: '神鉄', fill: '#8a8f9a' },
  zelgard: { name: '紅蓮', fill: '#8a1f3a' }, garzenos: { name: '骨白', fill: '#cfc6b0' }, noxia: { name: '幻光', fill: '#3ad0c0' },
};

export const SKINS: readonly SkinDef[] = MONSTER_PROFILES.map(m => ({
  id: `${m.id}_alt`,
  monsterId: m.id,
  name: `${ALT[m.id].name}カラー`,
  fill: ALT[m.id].fill,
  stroke: '#ffd04a',
}));
