// 盤面ピースの絵を種類ごとに1回だけ描いておく（毎フレーム描き直さない）。盤面ピースの大きさは常に同じ。

import type { GameData } from '../../data/registry';
import type { PieceKind } from '../../systems/puzzle/types';
import { COMMON_ART, ELEMENT_SHAPES, GLYPH_LAYOUT } from '../art/shapes';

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
}
