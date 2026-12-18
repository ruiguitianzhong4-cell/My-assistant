// 仮のモンスター表示。本番の画像ができるまで、属性の色と形＋名前の2文字で見分ける。
// 盤面ピースは常に同じ大きさ。全身表示（portrait）は進化段階で大きさが変わる。

import type { EnemyDef, MonsterBase, MonsterForm } from '../../data/types';
import { ELEMENT_SHAPES as SHAPES, GLYPH_LAYOUT } from '../art/shapes';
import type { GameData } from '../../data/registry';

const NS = 'http://www.w3.org/2000/svg';


function svg(tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

export interface IconOptions {
  size?: number;
  locked?: boolean;
  /** 専用レベルで解放されるアイコン枠 */
  frame?: 'bronze' | 'silver' | 'gold';
  /** 着ているスキン（見た目だけ） */
  skin?: { id: string; fill: string; stroke: string };
}

const FRAME_COLOR = { bronze: '#c8814a', silver: '#d9e2ec', gold: '#ffd04a' } as const;

/** 盤面ピース・一覧用の正方形アイコン */
export function monsterIcon(d: GameData, m: MonsterBase, opts: IconOptions = {}): SVGSVGElement {
  const size = opts.size ?? 56;
  const color = opts.locked ? '#555' : opts.skin?.fill ?? d.elements.get(m.element)!.color;
  const stroke = !opts.locked && opts.skin ? opts.skin.stroke : '#fff';
  const root = svg('svg', { viewBox: '0 0 100 100', width: size, height: size, class: 'mon-icon' }) as SVGSVGElement;
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', opts.locked ? '未解放のモンスター' : m.name);
  if (opts.frame) {
    root.setAttribute('data-frame', opts.frame);
    root.append(svg('circle', { cx: 50, cy: 50, r: 47, fill: 'none', stroke: FRAME_COLOR[opts.frame], 'stroke-width': 5 }));
  }
  root.append(
    svg('path', { d: SHAPES[m.element], fill: color, stroke, 'stroke-width': 4, 'stroke-linejoin': 'round' }),
  );
  if (opts.skin && !opts.locked) root.setAttribute('data-skin', opts.skin.id);
  const text = svg('text', {
    x: 50, y: GLYPH_LAYOUT[m.element].y, 'text-anchor': 'middle', 'font-size': GLYPH_LAYOUT[m.element].size,
    'font-weight': 800, fill: '#fff', stroke: '#0008', 'stroke-width': 3, 'paint-order': 'stroke',
  });
  text.textContent = opts.locked ? '？' : m.glyph;
  root.append(text);
  return root;
}

/** 全身表示の仮表示。進化段階で大きさが変わる */
export function monsterPortrait(d: GameData, m: MonsterBase, form: MonsterForm, maxSize = 120, skin?: IconOptions['skin']): HTMLElement {
  const box = document.createElement('div');
  box.className = 'portrait';
  box.style.width = box.style.height = `${maxSize}px`;
  box.append(monsterIcon(d, m, { size: Math.round(maxSize * form.bodyScale), skin }));
  return box;
}

/** 敵の仮アイコン。味方と見分けるため、暗い地に属性の色のふち */
export function enemyIcon(d: GameData, e: EnemyDef, size = 64): SVGSVGElement {
  const color = d.elements.get(e.element)!.color;
  const root = svg('svg', { viewBox: '0 0 100 100', width: size, height: size, class: 'enemy-icon' }) as SVGSVGElement;
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', e.name);
  root.append(svg('path', { d: SHAPES[e.element], fill: '#2b1830', stroke: color, 'stroke-width': 7, 'stroke-linejoin': 'round' }));
  const lay = GLYPH_LAYOUT[e.element];
  const text = svg('text', { x: 50, y: lay.y, 'text-anchor': 'middle', 'font-size': lay.size, 'font-weight': 800, fill: color });
  text.textContent = e.glyph;
  root.append(text);
  return root;
}
