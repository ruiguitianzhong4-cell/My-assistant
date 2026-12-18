// モンスター・敵の表示。属性の形の台座（色が見分けにくい人のため形でも属性がわかる）の上に、モンスターの絵を描く。
// 全身表示（portrait）は台座なしで絵だけ。進化段階で体の大きさが変わる。

import type { EnemyDef, MonsterBase, MonsterForm } from '../../data/types';
import { ELEMENT_SHAPES as SHAPES } from '../art/shapes';
import { creatureSvg } from '../art/creatures';
import { artForEnemy, artForMonster } from '../art/artFor';
import { darken, lighten, mix } from '../art/color';
import type { GameData } from '../../data/registry';
import { monsterImageUrl, STAGE_SCALE } from '../art/images';

const NS = 'http://www.w3.org/2000/svg';

function svgRoot(size: number, cls: string, label: string): SVGSVGElement {
  const root = document.createElementNS(NS, 'svg') as SVGSVGElement;
  root.setAttribute('viewBox', '0 0 100 100');
  root.setAttribute('width', String(size));
  root.setAttribute('height', String(size));
  root.setAttribute('class', cls);
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', label);
  return root;
}

export interface IconOptions {
  size?: number;
  locked?: boolean;
  /** 専用レベルで解放されるアイコン枠 */
  frame?: 'bronze' | 'silver' | 'gold';
  /** 着ているスキン（見た目だけ） */
  skin?: { id: string; fill: string; stroke: string };
  /** 描く姿（省略で幼体） */
  form?: MonsterForm;
}

/** 画像素材（PNG）を SVG の中に置く。x,y,w は 100×100 の座標 */
const imageTag = (url: string, x: number, y: number, w: number, cls = 'mon-img') =>
  `<image class="${cls}" href="${url}" x="${x}" y="${y}" width="${w}" height="${w}" preserveAspectRatio="xMidYMax meet" decoding="async"/>`;

const FRAME_COLOR = { bronze: '#c8814a', silver: '#d9e2ec', gold: '#ffd04a' } as const;
let seq = 0;

/** 属性の形の台座（SVG の文字列） */
export function tileSvg(shape: string, color: string, edge: string, id: string): string {
  return `<defs><radialGradient id="${id}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${lighten(color, 0.15)}"/><stop offset="1" stop-color="${darken(color, 0.35)}"/></radialGradient></defs>`
    + `<path d="${shape}" fill="url(#${id})" stroke="${edge}" stroke-width="4" stroke-linejoin="round"/>`;
}

/** 絵の大きさをアイコンの中に合わせる */
const fit = (inner: string, scale = 0.9, dy = 2) => `<g transform="translate(${50 - 50 * scale} ${50 - 50 * scale + dy}) scale(${scale})">${inner}</g>`;

/** 一覧・ボタン用の正方形アイコン */
export function monsterIcon(d: GameData, m: MonsterBase, opts: IconOptions = {}): SVGSVGElement {
  const size = opts.size ?? 56;
  const elColor = d.elements.get(m.element)!.color;
  const root = svgRoot(size, 'mon-icon', opts.locked ? '未解放のモンスター' : m.name);
  const id = `t${(seq++).toString(36)}`;
  const tile = tileSvg(SHAPES[m.element], mix(elColor, '#241d48', opts.locked ? 0.8 : 0.45), opts.locked ? '#666' : opts.skin?.stroke ?? '#fff', id);
  const form = opts.form;
  const url = monsterImageUrl(m.id, form, opts.skin?.id);
  const art = url ? imageTag(url, 3, 2, 94)
    : fit(creatureSvg(artForMonster(m.id, m.element, elColor), { stage: form?.stage ?? 'baby', route: form?.route, fill: opts.skin?.fill }));
  // 未解放は黒いシルエット
  const sil = opts.locked ? `<filter id="${id}k"><feColorMatrix type="matrix" values="0 0 0 0 .08  0 0 0 0 .06  0 0 0 0 .14  0 0 0 1 0"/></filter>` : '';
  root.innerHTML = tile + sil + `<g${opts.locked ? ` filter="url(#${id}k)"` : ''}>${art}</g>`
    + (opts.locked ? '<text x="50" y="62" text-anchor="middle" font-size="30" font-weight="800" fill="#bbb">？</text>' : '')
    + (opts.frame ? `<circle cx="50" cy="50" r="47" fill="none" stroke="${FRAME_COLOR[opts.frame]}" stroke-width="5"/>` : '');
  if (opts.frame) root.setAttribute('data-frame', opts.frame);
  if (opts.skin && !opts.locked) root.setAttribute('data-skin', opts.skin.id);
  return root;
}

/** 全身表示。台座なしで、足元に影 */
export function monsterPortrait(d: GameData, m: MonsterBase, form: MonsterForm, maxSize = 120, skin?: IconOptions['skin']): HTMLElement {
  const box = document.createElement('div');
  box.className = 'portrait';
  box.style.width = box.style.height = `${maxSize}px`;
  const root = svgRoot(maxSize, 'mon-icon mon-portrait', form.name);
  const url = monsterImageUrl(m.id, form, skin?.id);
  // 画像素材は全部いっぱいに描いてあるので、姿の段階で大きさを変える（足元はそろえる）
  const k = STAGE_SCALE[form.stage], w = 100 * k;
  root.innerHTML = '<ellipse cx="50" cy="93" rx="30" ry="5" fill="#000" opacity=".3"/>'
    + (url ? `<g class="mon-body">${imageTag(url, 50 - w / 2, 98 - w, w)}</g>`
      : creatureSvg(artForMonster(m.id, m.element, d.elements.get(m.element)!.color), { stage: form.stage, route: form.route, fill: skin?.fill }));
  if (skin) root.setAttribute('data-skin', skin.id);
  root.setAttribute('data-form', form.id);
  box.append(root);
  return box;
}

/** 敵のアイコン。味方と見分けるため、暗い台座に属性の色のふち */
export function enemyIcon(d: GameData, e: EnemyDef, size = 64): SVGSVGElement {
  const color = d.elements.get(e.element)!.color;
  const root = svgRoot(size, 'enemy-icon', e.name);
  const id = `t${(seq++).toString(36)}`;
  const stage = e.rank === 'normal' || e.rank === 'strong' ? 'adult' : 'final';
  root.innerHTML = tileSvg(SHAPES[e.element], '#2b1830', color, id)
    + fit(creatureSvg(artForEnemy(e.id, e.element, color), { stage, enemy: true }), 0.92, 1);
  return root;
}
