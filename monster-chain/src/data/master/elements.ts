import type { ElementDef } from '../types';

// 属性と相性（仕様：火→木→水→火、光⇔闇）
export const ELEMENTS: readonly ElementDef[] = [
  { id: 'fire', name: '火', color: '#e8553d', strongAgainst: ['wood'] },
  { id: 'water', name: '水', color: '#3d8de8', strongAgainst: ['fire'] },
  { id: 'wood', name: '木', color: '#4cb04f', strongAgainst: ['water'] },
  { id: 'light', name: '光', color: '#e8c23d', strongAgainst: ['dark'] },
  { id: 'dark', name: '闇', color: '#8a4ce0', strongAgainst: ['light'] },
];
