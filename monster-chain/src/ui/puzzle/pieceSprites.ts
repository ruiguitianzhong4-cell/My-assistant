// 盤面ピースの絵を種類ごとに1回だけ描いておく（毎フレーム描き直さない）。盤面ピースの大きさは常に同じ。
// モンスターのピースは、属性の形の台座に幼体の顔（絵）。絵の読み込みが終わるまでは名前の2文字で仮に描く。

import type { GameData } from '../../data/registry';
import type { PieceKind } from '../../systems/puzzle/types';
import { COMMON_ART, ELEMENT_SHAPES, GLYPH_LAYOUT } from '../art/shapes';
import { creatureSvg } from '../art/creatures';
import { artForMonster } from '../art/artFor';
import { mix } from '../art/color';
import { tileSvg } from '../components/monsterIcon';

export class PieceSprites {
  private cache = new Map<string, HTMLCanvasElement>();

  constructor(private data: GameData, private sizePx: number) {}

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
    g.lineJoin = 'round';
    if (kind.type === 'monster') {
      const m = this.data.monsters.get(kind.monsterId)!;
      const path = new Path2D(ELEMENT_SHAPES[m.element]);
      g.fillStyle = this.data.elements.get(m.element)!.color;
      g.fill(path);
      g.strokeStyle = '#fff';
      g.lineWidth = 4;
      g.stroke(path);
      const lay = GLYPH_LAYOUT[m.element];
      g.font = `800 ${lay.size}px -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif`;
      g.textAlign = 'center';
      g.lineWidth = 5;
      g.strokeStyle = '#0009';
      g.strokeText(m.glyph, 50, lay.y);
      g.fillStyle = '#fff';
      g.fillText(m.glyph, 50, lay.y);
      this.paintArt(c, m.id, m.element);
    } else if (kind.type === 'element') {
      // 編成にいない属性：属性の形を暗めに描き、属性の字を1文字
      const el = this.data.elements.get(kind.element)!;
      const path = new Path2D(ELEMENT_SHAPES[kind.element]);
      g.globalAlpha = 0.55;
      g.fillStyle = el.color;
      g.fill(path);
      g.globalAlpha = 1;
      g.setLineDash([8, 6]);
      g.strokeStyle = '#ffffffcc';
      g.lineWidth = 4;
      g.stroke(path);
      g.setLineDash([]);
      const lay = GLYPH_LAYOUT[kind.element];
      g.font = `800 ${lay.size + 8}px -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif`;
      g.textAlign = 'center';
      g.fillStyle = '#ffffffdd';
      g.fillText(el.name, 50, lay.y + 3);
    } else {
      const art = COMMON_ART[kind.common];
      g.beginPath();
      g.arc(50, 50, 40, 0, Math.PI * 2);
      g.fillStyle = '#ffffff';
      g.fill();
      g.beginPath();
      g.arc(50, 50, 35, 0, Math.PI * 2);
      g.fillStyle = art.color;
      g.fill();
      g.save();
      g.translate(50, 50);
      g.scale(0.55, 0.55);
      g.translate(-50, -50);
      g.fillStyle = '#fff';
      g.fill(new Path2D(art.symbol));
      g.restore();
    }
    return c;
  }

  /** 絵（SVG）を画像にして、ピースの絵を描きかえる */
  private paintArt(c: HTMLCanvasElement, monsterId: string, element: import('../../data/types').ElementId): void {
    if (typeof Image === 'undefined' || typeof navigator === 'undefined' || /jsdom/.test(navigator.userAgent)) return;
    const color = this.data.elements.get(element)!.color;
    // 盤面では顔が大きく見えるよう、幼体を少し大きめに
    const art = creatureSvg(artForMonster(monsterId, element, color), { stage: 'baby' });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${c.width}" height="${c.height}">`
      + tileSvg(ELEMENT_SHAPES[element], mix(color, '#241d48', 0.35), '#fff', 'p')
      + `<g transform="translate(-3 -6) scale(1.06)">${art}</g></svg>`;
    const img = new Image();
    img.onload = () => {
      const g = c.getContext('2d');
      if (!g) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
}
