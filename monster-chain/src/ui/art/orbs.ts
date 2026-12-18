// 盤面の玉の絵（属性玉と共通ピース）。モンスターの顔は描かず、属性ごとの紋章と色で見分ける。
// - 属性玉：丸い宝玉。火＝炎、水＝しずく、木＝若葉、光＝八芒星、闇＝三日月
// - 共通ピース：六角形の宝石（玉と形を変えて、1個でも消せることが分かるように）
// SVG（viewBox 100）で作り、盤面では1回だけ画像にしてキャンバスへ焼きこむ。

import type { ElementId } from '../../data/types';
import type { CommonPieceType } from '../../systems/puzzle/types';
import { ELEMENT_FX, COMMON_FX } from './palette';
import { lighten, darken } from './color';
import { COMMON_ART } from './shapes';

/** n 個の角を持つ星形（外の半径を角ごとに変えられる） */
function starPath(cx: number, cy: number, outer: readonly number[], inner: number, rot = -Math.PI / 2): string {
  const n = outer.length;
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? inner : outer[i / 2];
    const a = rot + (Math.PI * i) / n;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`);
  }
  return `M${pts.join(' L')}Z`;
}

/** 属性の紋章（中心 50,50）。fill は呼ぶ側で付ける */
export const ORB_EMBLEMS: Record<ElementId, { main: string; detail?: string; mask?: string }> = {
  fire: {
    main: 'M50 20 C56 32 67 38 67 55 C67 66 59 75 50 75 C41 75 33 67 33 56 C33 47 39 43 41 35 C45 41 46 45 49 47 C46 37 46 29 50 20 Z',
    detail: 'M50 49 C55 56 59 59 59 65 C59 70 55 74 50 74 C45 74 42 70 42 66 C42 60 48 57 50 49 Z',
  },
  water: {
    main: 'M50 20 C58 33 68 43 68 56 A18 18 0 0 1 32 56 C32 43 42 33 50 20 Z',
    detail: 'M37 58 Q43.5 52 50 58 T63 58',
  },
  wood: {
    main: 'M48 74 C47 64 48 56 50 48 C42 59 30 56 26 41 C38 36 48 42 50 48 C51 36 60 26 75 26 C75 42 64 51 52 50 C51 58 51 66 52 74 Z',
    detail: 'M50 48 L34 42 M52 49 L68 33',
  },
  light: {
    main: starPath(50, 50, [29, 17, 29, 17, 29, 17, 29, 17], 9),
  },
  dark: {
    // 三日月（大きい円から、ずらした円を切り抜く）＋小さな星
    main: 'M50 22 A28 28 0 1 0 50 78 A28 28 0 1 0 50 22 Z',
    mask: 'M62 18 A24 24 0 1 0 62 66 A24 24 0 1 0 62 18 Z',
    detail: starPath(66, 62, [8, 8, 8, 8], 2.4),
  },
};

const HEX = 'M50 5 L88 27 L88 73 L50 95 L12 73 L12 27 Z';

let seq = 0;

/** 属性玉の SVG（中身だけ。viewBox 100） */
export function orbSvg(element: ElementId): string {
  const c = ELEMENT_FX[element];
  const id = `o${(seq++).toString(36)}`;
  const em = ORB_EMBLEMS[element];
  const maskDef = em.mask
    ? `<mask id="${id}m"><rect width="100" height="100" fill="#fff"/><path d="${em.mask}" fill="#000"/></mask>` : '';
  const maskAttr = em.mask ? ` mask="url(#${id}m)"` : '';
  const detail = !em.detail ? ''
    : element === 'water' || element === 'wood'
      ? `<path d="${em.detail}" fill="none" stroke="${darken(c.base, 0.35)}" stroke-width="3.2" stroke-linecap="round"/>`
      : element === 'dark'
        ? `<path d="${em.detail}" fill="#fff"/>`
        : `<path d="${em.detail}" fill="${c.base}"/>`;
  return `<defs>
<radialGradient id="${id}b" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="${lighten(c.glow, 0.25)}"/><stop offset=".38" stop-color="${c.base}"/><stop offset=".82" stop-color="${c.deep}"/><stop offset="1" stop-color="${darken(c.deep, 0.4)}"/></radialGradient>
<linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${lighten(c.glow, 0.35)}"/></linearGradient>
<filter id="${id}g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>${maskDef}
</defs>
<circle cx="50" cy="51" r="45" fill="${darken(c.deep, 0.55)}"/>
<circle cx="50" cy="50" r="44" fill="url(#${id}b)"/>
<circle cx="50" cy="50" r="37.5" fill="none" stroke="${c.glow}" stroke-opacity=".35" stroke-width="1.6"/>
<path d="M18 66 A36 36 0 0 0 82 66 A40 28 0 0 1 18 66 Z" fill="${c.glow}" opacity=".28"/>
<g${maskAttr}><path d="${em.main}" fill="${c.glow}" filter="url(#${id}g)" opacity=".95"/>
<path d="${em.main}" fill="url(#${id}e)" stroke="${darken(c.deep, 0.2)}" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/></g>
${detail}
<ellipse cx="35" cy="24" rx="15" ry="7.5" transform="rotate(-28 35 24)" fill="#fff" opacity=".55"/>
<circle cx="25" cy="36" r="2.6" fill="#fff" opacity=".7"/>
<circle cx="50" cy="50" r="44" fill="none" stroke="${darken(c.deep, 0.45)}" stroke-width="2.4"/>`;
}

/** 共通ピースの SVG（六角形の宝石） */
export function commonOrbSvg(common: CommonPieceType): string {
  const c = COMMON_FX[common];
  const id = `q${(seq++).toString(36)}`;
  return `<defs>
<linearGradient id="${id}b" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${lighten(c.glow, 0.3)}"/><stop offset=".45" stop-color="${c.base}"/><stop offset="1" stop-color="${c.deep}"/></linearGradient>
<filter id="${id}g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<path d="${HEX}" transform="translate(0 1.5)" fill="${darken(c.deep, 0.5)}"/>
<path d="${HEX}" fill="url(#${id}b)" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/>
<path d="M50 5 L50 50 L88 27 Z M12 73 L50 50 L50 95 Z" fill="#fff" opacity=".14"/>
<path d="M88 73 L50 50 L88 27 Z" fill="#000" opacity=".12"/>
<g transform="translate(50 50) scale(.52) translate(-50 -50)">
<path d="${COMMON_ART[common].symbol}" fill="${c.glow}" filter="url(#${id}g)"/>
<path d="${COMMON_ART[common].symbol}" fill="#fff" stroke="${darken(c.deep, 0.2)}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/></g>
<path d="M24 26 L44 14" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>`;
}

/** 完成した SVG 文書（画像にするとき用） */
export function svgDoc(inner: string, size: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">${inner}</svg>`;
}
