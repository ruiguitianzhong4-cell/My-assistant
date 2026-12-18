// 画面効果の粒（火花・光の輪・飛んでいく弾・画面の光）。見た目だけで、ゲームの時間には関係しない。
// 盤面（BoardView）とバトル画面全体の効果（FxLayer）の両方で使う。

/** dot=丸 / star=星 / spark=線 / ember=光る粒（加算） / leaf=葉 / drop=しずく / smoke=広がる煙 */
export type Shape = 'dot' | 'star' | 'spark' | 'ember' | 'leaf' | 'drop' | 'smoke';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  t0: number; life: number; size: number; color: string; shape: Shape; gravity: number; spin: number;
}
interface Ring { x: number; y: number; t0: number; life: number; radius: number; color: string; width: number }
interface Projectile {
  x0: number; y0: number; x1: number; y1: number; t0: number; ms: number; color: string; size: number;
  arc: number; onArrive?: () => void; done: boolean;
}
interface Flash { t0: number; ms: number; color: string; alpha: number }

export interface BurstOptions {
  count?: number;
  color?: string;
  colors?: readonly string[];
  /** 1秒あたりの速さ（ピクセル） */
  speed?: number;
  size?: number;
  life?: number;
  gravity?: number;
  shape?: Shape;
}

/** 環境が「動きを減らす」設定なら、画面の点滅・揺れを控える */
export function reducedMotion(): boolean {
  try { return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false; } catch { return false; }
}

export const RAINBOW = ['#ff6a6a', '#ffb547', '#ffe27a', '#8af0a8', '#7ae8f8', '#9b8bff', '#ff8ad0'];

export class Particles {
  private parts: Particle[] = [];
  private rings: Ring[] = [];
  private shots: Projectile[] = [];
  private flashes: Flash[] = [];
  private last = 0;

  constructor(private now: () => number = () => performance.now()) {}

  /** 動いている効果の数（テスト用） */
  get count(): number {
    return this.parts.length + this.rings.length + this.shots.length + this.flashes.length;
  }

  burst(x: number, y: number, o: BurstOptions = {}): void {
    const t0 = this.now();
    const n = o.count ?? 12;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
      const sp = (o.speed ?? 160) * (0.5 + Math.random() * 0.7);
      this.parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t0, life: (o.life ?? 500) * (0.7 + Math.random() * 0.5),
        size: (o.size ?? 4) * (0.7 + Math.random() * 0.6),
        color: o.colors ? o.colors[i % o.colors.length] : o.color ?? '#fff', shape: o.shape ?? 'dot', gravity: o.gravity ?? 0,
        spin: Math.random() * Math.PI,
      });
    }
  }

  /** 上から星が降る（幅 w の範囲） */
  rain(w: number, h: number, o: BurstOptions = {}): void {
    const t0 = this.now();
    for (let i = 0; i < (o.count ?? 20); i++) {
      this.parts.push({
        x: Math.random() * w, y: -10 - Math.random() * h * 0.3, vx: (Math.random() - 0.5) * 40, vy: (o.speed ?? 260) * (0.6 + Math.random() * 0.6),
        t0: t0 + Math.random() * 250, life: o.life ?? 900, size: o.size ?? 6,
        color: o.colors ? o.colors[i % o.colors.length] : o.color ?? '#fff', shape: o.shape ?? 'star', gravity: 0, spin: Math.random() * Math.PI,
      });
    }
  }

  ring(x: number, y: number, radius: number, color: string, life = 450, width = 4): void {
    this.rings.push({ x, y, t0: this.now(), life, radius, color, width });
  }

  /** 弾を飛ばす。届いたら onArrive を呼ぶ（その時にダメージ数字などを出す） */
  projectile(x0: number, y0: number, x1: number, y1: number, color: string, ms: number, size = 7, onArrive?: () => void, delayMs = 0): void {
    this.shots.push({ x0, y0, x1, y1, t0: this.now() + delayMs, ms, color, size, arc: (Math.random() - 0.5) * 80, onArrive, done: false });
  }

  flash(color: string, ms = 220, alpha = 0.6): void {
    if (reducedMotion()) return;
    this.flashes.push({ t0: this.now(), ms, color, alpha });
  }

  /** 時間を進めて描く。w,h は描く範囲（CSS ピクセル） */
  render(g: CanvasRenderingContext2D | null, w: number, h: number): void {
    const now = this.now();
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;

    // 弾：届いたら火花を出して消える
    for (const s of this.shots) {
      if (now < s.t0) continue;
      const t = Math.min(1, (now - s.t0) / s.ms);
      const x = s.x0 + (s.x1 - s.x0) * t;
      const y = s.y0 + (s.y1 - s.y0) * t - Math.sin(t * Math.PI) * s.arc;
      // 尾を引く
      this.parts.push({ x, y, vx: 0, vy: 0, t0: now, life: 180, size: s.size * 0.7, color: s.color, shape: 'dot', gravity: 0, spin: 0 });
      if (g) this.drawDot(g, x, y, s.size, s.color, 1, true);
      if (t >= 1 && !s.done) {
        s.done = true;
        this.burst(s.x1, s.y1, { count: 10, color: s.color, speed: 180, size: 4, life: 350 });
        s.onArrive?.();
      }
    }
    this.shots = this.shots.filter(s => !s.done);

    for (const p of this.parts) {
      if (now < p.t0) continue;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy *= p.gravity ? 1 : 0.97;
    }
    this.parts = this.parts.filter(p => now - p.t0 < p.life);
    this.rings = this.rings.filter(r => now - r.t0 < r.life);
    this.flashes = this.flashes.filter(f => now - f.t0 < f.ms);
    if (!g) return;

    for (const f of this.flashes) {
      g.globalAlpha = f.alpha * (1 - (now - f.t0) / f.ms);
      g.fillStyle = f.color;
      g.fillRect(0, 0, w, h);
    }
    for (const r of this.rings) {
      const t = (now - r.t0) / r.life;
      g.globalAlpha = 1 - t;
      g.strokeStyle = r.color;
      g.lineWidth = r.width * (1 - t * 0.6);
      g.beginPath();
      g.arc(r.x, r.y, r.radius * (0.2 + t * 0.8), 0, Math.PI * 2);
      g.stroke();
    }
    for (const p of this.parts) {
      if (now < p.t0) continue;
      const a = 1 - (now - p.t0) / p.life;
      if (p.shape === 'star') this.drawStar(g, p.x, p.y, p.size, p.color, a, p.spin + (now - p.t0) / 200);
      else if (p.shape === 'spark') this.drawSpark(g, p, a);
      else if (p.shape === 'ember') this.drawEmber(g, p, a);
      else if (p.shape === 'leaf') this.drawLeaf(g, p, a, p.spin + (now - p.t0) / 140);
      else if (p.shape === 'drop') this.drawDrop(g, p, a);
      else if (p.shape === 'smoke') this.drawSmoke(g, p, a);
      else this.drawDot(g, p.x, p.y, p.size * (0.5 + a * 0.5), p.color, a, false);
    }
    g.globalAlpha = 1;
  }

  clear(): void {
    this.parts = []; this.rings = []; this.shots = []; this.flashes = [];
  }

  private drawDot(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number, glow: boolean): void {
    g.globalAlpha = a;
    if (glow) {
      const grad = g.createRadialGradient(x, y, 0, x, y, r * 2.2);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
      return;
    }
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
    g.fill();
  }

  private drawStar(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number, rot: number): void {
    g.globalAlpha = a;
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const ang = rot + (Math.PI * i) / 5;
      if (i) g.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
      else g.moveTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
    }
    g.closePath();
    g.fill();
  }

  private drawEmber(g: CanvasRenderingContext2D, p: Particle, a: number): void {
    const r = Math.max(1, p.size * (0.6 + a * 0.6));
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a;
    const grad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.4);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, p.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(p.x - r * 2.4, p.y - r * 2.4, r * 4.8, r * 4.8);
    g.restore();
  }

  private drawLeaf(g: CanvasRenderingContext2D, p: Particle, a: number, rot: number): void {
    g.save();
    g.globalAlpha = a;
    g.translate(p.x, p.y);
    g.rotate(rot);
    g.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(rot * 1.7))); // ひらひら
    g.fillStyle = p.color;
    g.beginPath();
    g.moveTo(-p.size, 0);
    g.quadraticCurveTo(0, -p.size * 0.8, p.size, 0);
    g.quadraticCurveTo(0, p.size * 0.8, -p.size, 0);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = Math.max(0.6, p.size * 0.12);
    g.beginPath();
    g.moveTo(-p.size * 0.8, 0);
    g.lineTo(p.size * 0.8, 0);
    g.stroke();
    g.restore();
  }

  private drawDrop(g: CanvasRenderingContext2D, p: Particle, a: number): void {
    const ang = Math.atan2(p.vy, p.vx);
    const r = p.size;
    g.save();
    g.globalAlpha = a;
    g.translate(p.x, p.y);
    g.rotate(ang);
    g.fillStyle = p.color;
    g.beginPath();
    g.moveTo(r * 2.2, 0);
    g.quadraticCurveTo(r * 0.2, -r, -r * 0.2, -r * 0.9);
    g.arc(-r * 0.2, 0, r * 0.9, -Math.PI / 2, Math.PI / 2, true);
    g.quadraticCurveTo(r * 0.2, r, r * 2.2, 0);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath();
    g.arc(-r * 0.35, -r * 0.3, r * 0.28, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  private drawSmoke(g: CanvasRenderingContext2D, p: Particle, a: number): void {
    const r = p.size * (1 + (1 - a) * 1.8);
    g.globalAlpha = a * 0.55;
    const grad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    grad.addColorStop(0, p.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }

  private drawSpark(g: CanvasRenderingContext2D, p: Particle, a: number): void {
    g.globalAlpha = a;
    g.strokeStyle = p.color;
    g.lineWidth = Math.max(1, p.size * 0.5);
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
    g.stroke();
  }
}
