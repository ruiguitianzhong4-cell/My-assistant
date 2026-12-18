// 盤面ピースの絵を種類ごとに1回だけ描いておく（毎フレーム描き直さない）。盤面ピースの大きさは常に同じ。
// 絵は src/ui/art/orbs.ts の SVG。画像の読みこみが終わるまでは、同じ色と紋章の簡単な絵をキャンバスに直接描く。

import type { GameData } from '../../data/registry';
import type { PieceKind } from '../../systems/puzzle/types';
import { COMMON_ART } from '../art/shapes';
import { ELEMENT_FX, COMMON_FX } from '../art/palette';
import { ORB_EMBLEMS, commonOrbSvg, orbSvg, svgDoc } from '../art/orbs';

export class PieceSprites {
  private cache = new Map<string, HTMLCanvasElement>();

  constructor(_data: GameData, private sizePx: number) {}

  get(key: string, kind: PieceKind): HTMLCanvasElement {
    let c = this.cache.get(key);
    if (!c) {
      c = this.draw(kind);
      this.cache.set(key, c);
    }
    return c;
  }

  private draw(kind: PieceKind): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = c.height = Math.max(1, Math.round(this.sizePx));
    const g = c.getContext('2d');
    if (!g) return c; // テスト環境（canvas なし）
    g.scale(c.width / 100, c.height / 100);
    const col = kind.type === 'element' ? ELEMENT_FX[kind.element] : COMMON_FX[kind.common];
    // すぐ出す簡単な絵
    const grad = g.createRadialGradient(38, 30, 4, 50, 50, 48);
    grad.addColorStop(0, col.glow);
    grad.addColorStop(0.45, col.base);
    grad.addColorStop(1, col.deep);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(50, 50, 44, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    if (kind.type === 'element') {
      g.fill(new Path2D(ORB_EMBLEMS[kind.element].main), 'evenodd');
    } else {
      g.save();
      g.translate(50, 50);
      g.scale(0.52, 0.52);
      g.translate(-50, -50);
      g.fill(new Path2D(COMMON_ART[kind.common].symbol));
      g.restore();
    }
    this.paint(c, kind.type === 'element' ? orbSvg(kind.element) : commonOrbSvg(kind.common));
    return c;
  }

  /** SVG を画像にして、ピースの絵を描きかえる */
  private paint(c: HTMLCanvasElement, inner: string): void {
    if (typeof Image === 'undefined' || typeof navigator === 'undefined' || /jsdom/.test(navigator.userAgent)) return;
    const img = new Image();
    img.onload = () => {
      const g = c.getContext('2d');
      if (!g) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgDoc(inner, c.width))}`;
  }
}
