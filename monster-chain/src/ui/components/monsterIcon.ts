// 仮のモンスター表示。本番の画像ができるまで、属性の色と形＋名前の2文字で見分ける。
// 盤面ピースは常に同じ大きさ。全身表示（portrait）は進化段階で大きさが変わる。

import type { ElementId, MonsterBase, MonsterForm } from '../../data/types';
import type { GameData } from '../../data/registry';

const NS = 'http://www.w3.org/2000/svg';

/** 属性ごとの形（色が見分けにくい人のため、色だけに頼らない） */
const SHAPES: Record<ElementId, string> = {
  fire: 'M50 3 C66 22 93 38 93 63 A43 35 0 0 1 7 63 C7 38 34 22 50 3Z',
  water: 'M50 5 A45 45 0 1 1 49.9 5Z',
  wood: 'M22 6 H78 A16 16 0 0 1 94 22 V78 A16 16 0 0 1 78 94 H22 A16 16 0 0 1 6 78 V22 A16 16 0 0 1 22 6Z',
  light: 'M50 3 L91 26.5 L91 73.5 L50 97 L9 73.5 L9 26.5Z',
  dark: 'M50 3 L97 50 L50 97 L3 50Z',
};

function svg(tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

export interface IconOptions {
  size?: number;
  locked?: boolean;
}

/** 盤面ピース・一覧用の正方形アイコン */
export function monsterIcon(d: GameData, m: MonsterBase, opts: IconOptions = {}): SVGSVGElement {
  const size = opts.size ?? 56;
  const color = opts.locked ? '#555' : d.elements.get(m.element)!.color;
  const root = svg('svg', { viewBox: '0 0 100 100', width: size, height: size, class: 'mon-icon' }) as SVGSVGElement;
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', opts.locked ? '未解放のモンスター' : m.name);
  root.append(
    svg('path', { d: SHAPES[m.element], fill: color, stroke: '#fff', 'stroke-width': 4, 'stroke-linejoin': 'round' }),
  );
  const text = svg('text', {
    x: 50, y: m.element === 'fire' ? 66 : 60, 'text-anchor': 'middle', 'font-size': m.element === 'dark' ? 26 : 30,
    'font-weight': 800, fill: '#fff', stroke: '#0008', 'stroke-width': 3, 'paint-order': 'stroke',
  });
  text.textContent = opts.locked ? '？' : m.glyph;
  root.append(text);
  return root;
}

/** 全身表示の仮表示。進化段階で大きさが変わる */
export function monsterPortrait(d: GameData, m: MonsterBase, form: MonsterForm, maxSize = 120): HTMLElement {
  const box = document.createElement('div');
  box.className = 'portrait';
  box.style.width = box.style.height = `${maxSize}px`;
  box.append(monsterIcon(d, m, { size: Math.round(maxSize * form.bodyScale) }));
  return box;
}
