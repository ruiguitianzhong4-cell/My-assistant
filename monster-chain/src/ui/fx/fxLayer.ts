// 画面全体にかぶせる効果のキャンバス（攻撃の弾・火花・画面の光）。指の操作はさえぎらない。
// 描くのは持ち主の毎フレーム処理（render）から。自分で動かすときは start()。

import { Particles } from './particles';

export class FxLayer {
  readonly canvas: HTMLCanvasElement;
  readonly fx = new Particles();
  private g: CanvasRenderingContext2D | null;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private ro: ResizeObserver | null = null;

  constructor(private host: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'fx-canvas';
    this.g = this.canvas.getContext('2d');
    host.append(this.canvas);
    this.ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.resize()) : null;
    this.ro?.observe(host);
  }

  resize(): void {
    this.dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    this.w = this.host.clientWidth;
    this.h = this.host.clientHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  /** 要素の中心（このキャンバスの座標） */
  centerOf(el: Element): { x: number; y: number } {
    const r = el.getBoundingClientRect();
    const hr = this.host.getBoundingClientRect();
    return { x: r.left + r.width / 2 - hr.left, y: r.top + r.height / 2 - hr.top };
  }

  get size(): { w: number; h: number } {
    return { w: this.w, h: this.h };
  }

  render(): void {
    const g = this.g;
    if (g) {
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      g.clearRect(0, 0, this.w, this.h);
    }
    this.fx.render(g, this.w, this.h);
  }

  /** 自分で毎フレーム描く（バトル以外の画面用） */
  start(): void {
    if (typeof requestAnimationFrame === 'undefined') return;
    if (!this.w) this.resize();
    const loop = () => { this.render(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }

  dispose(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.fx.clear();
    this.canvas.remove();
  }
}
