// 盤面の描画と指の入力。ゲームのルールは PuzzleController にあり、ここは見た目と座標変換だけ。
// - 指の位置をマス単位に直してコントローラーへ渡す（盤面の外に出ても pointer capture で追い続ける）
// - 選択中のピースを光らせ、光る線でつなぐ。チェーン数を指の近くに出す
// - 消去演出は短く（BALANCE.board.clearEffectMs）。消したピースの色の火花、長いチェーンは称号ごとの専用エフェクト

import { BALANCE } from '../../data/balance';
import type { GameData } from '../../data/registry';
import type { PuzzleController } from '../../systems/puzzle/controller';
import type { ClearEvent, Piece } from '../../systems/puzzle/types';
import { PieceSprites } from './pieceSprites';
import { COMMON_ART } from '../art/shapes';
import { Particles, RAINBOW } from '../fx/particles';
import { chainTitleFor } from '../../data/provisional/presentation';
import type { PieceKind } from '../../systems/puzzle/types';

interface Ghost { x: number; y: number; sprite: HTMLCanvasElement; t0: number }
interface Popup { x: number; y: number; text: string; t0: number }

const PIECE_SCALE = 0.86; // マスに対するピースの大きさ
const POPUP_MS = 700;

export class BoardView {
  readonly canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D | null;
  private cell = 40;
  private dpr = 1;
  private sprites!: PieceSprites;
  private ghosts: Ghost[] = [];
  private popups: Popup[] = [];
  private pointer: { x: number; y: number } | null = null;
  private activePointer: number | null = null;
  private unsub: () => void;
  /** 盤面の上の火花など（見た目だけ） */
  readonly particles = new Particles();

  constructor(private ctl: PuzzleController, private data: GameData) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'board-canvas';
    this.g = this.canvas.getContext('2d');
    this.canvas.addEventListener('pointerdown', this.onDown);
    this.canvas.addEventListener('pointermove', this.onMove);
    this.canvas.addEventListener('pointerup', this.onUp);
    this.canvas.addEventListener('pointercancel', this.onCancel);
    this.unsub = ctl.onClear(this.onClear);
  }

  /** 表示の大きさ（CSS ピクセルの幅）を決める。画面サイズが変わったら呼ぶ */
  resize(widthPx: number): void {
    const { cols, rows } = this.ctl.board;
    this.dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    this.cell = widthPx / cols;
    this.canvas.style.width = `${widthPx}px`;
    this.canvas.style.height = `${this.cell * rows}px`;
    this.canvas.width = Math.round(widthPx * this.dpr);
    this.canvas.height = Math.round(this.cell * rows * this.dpr);
    this.sprites = new PieceSprites(this.data, this.cell * PIECE_SCALE * this.dpr);
  }

  dispose(): void {
    this.unsub();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointercancel', this.onCancel);
  }

  /** 画面のピクセル位置 → マス単位（ピース中心が整数） */
  toCell(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return { x: (clientX - r.left) / this.cell - 0.5, y: (clientY - r.top) / this.cell - 0.5 };
  }

  /** マス単位 → 画面のピクセル位置（テスト用） */
  toClient(x: number, y: number): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + (x + 0.5) * this.cell, y: r.top + (y + 0.5) * this.cell };
  }

  private onDown = (e: PointerEvent) => {
    if (this.activePointer !== null) return; // 2本目の指は無視
    this.activePointer = e.pointerId;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* テスト環境 */ }
    const p = this.toCell(e.clientX, e.clientY);
    this.pointer = p;
    this.ctl.pointerDown(p.x, p.y);
    e.preventDefault();
  };

  private onMove = (e: PointerEvent) => {
    if (e.pointerId !== this.activePointer) return;
    const p = this.toCell(e.clientX, e.clientY);
    this.pointer = p;
    this.ctl.pointerMove(p.x, p.y);
  };

  private onUp = (e: PointerEvent) => {
    if (e.pointerId !== this.activePointer) return;
    this.activePointer = null;
    this.pointer = null;
    this.ctl.pointerUp();
  };

  private onCancel = (e: PointerEvent) => {
    if (e.pointerId !== this.activePointer) return;
    this.activePointer = null;
    this.pointer = null;
    this.ctl.pointerCancel();
  };

  private onClear = (ev: ClearEvent) => {
    const now = performance.now();
    if (this.sprites) for (const p of ev.pieces) this.ghosts.push({ x: p.x, y: p.y, sprite: this.sprites.get(p.key, p.kind), t0: now });
    this.clearEffects(ev);
    const last = ev.pieces[ev.pieces.length - 1];
    if (!last) return;
    this.popups.push({ x: last.x, y: last.y, text: `${ev.count}${ev.combo > 1 ? `  ${ev.combo}コンボ` : ''}`, t0: now });
  };

  /** ピースの色（火花の色） */
  colorOf(kind: PieceKind): string {
    if (kind.type === 'common') return COMMON_ART[kind.common].color;
    const el = kind.type === 'element' ? kind.element : this.data.monsters.get(kind.monsterId)?.element;
    return (el && this.data.elements.get(el)?.color) || '#ffffff';
  }

  /** 消したときの火花。長いチェーンは称号ごとの専用エフェクトを足す */
  private clearEffects(ev: ClearEvent): void {
    const cell = this.cell;
    const color = this.colorOf(ev.kind);
    const pts = ev.pieces.map(p => ({ x: (p.x + 0.5) * cell, y: (p.y + 0.5) * cell }));
    for (const p of pts) this.particles.burst(p.x, p.y, { count: 7, colors: [color, '#ffffff'], speed: cell * 3.2, size: cell * 0.08, life: 380 });
    const title = chainTitleFor(ev.count);
    if (!title || pts.length === 0) return;
    const { cols, rows } = this.ctl.board;
    const w = cols * cell, h = rows * cell;
    const c = pts.reduce((a, p) => ({ x: a.x + p.x / pts.length, y: a.y + p.y / pts.length }), { x: 0, y: 0 });
    switch (title.effect) {
      case 'sparkle':
        for (const p of pts) this.particles.burst(p.x, p.y, { count: 3, color: title.color, shape: 'star', speed: cell * 1.5, size: cell * 0.14, life: 600 });
        break;
      case 'ring':
        this.particles.ring(c.x, c.y, cell * 3, title.color, 500, 6);
        this.particles.ring(c.x, c.y, cell * 4.5, '#ffffff', 650, 3);
        break;
      case 'burst':
        this.particles.ring(c.x, c.y, w * 0.8, title.color, 600, 8);
        this.particles.burst(c.x, c.y, { count: 40, colors: [title.color, color, '#fff'], speed: cell * 9, size: cell * 0.12, shape: 'spark', life: 650 });
        this.particles.flash(title.color, 200, 0.35);
        break;
      case 'star':
        this.particles.rain(w, h, { count: 26, colors: [title.color, '#fff', color], speed: cell * 7, size: cell * 0.18 });
        this.particles.ring(c.x, c.y, w, title.color, 700, 8);
        this.particles.flash('#ffffff', 220, 0.4);
        break;
      case 'rainbow':
        this.particles.rain(w, h, { count: 40, colors: RAINBOW, speed: cell * 8, size: cell * 0.2 });
        RAINBOW.forEach((col, i) => setTimeout(() => this.particles.ring(c.x, c.y, w * (0.5 + i * 0.12), col, 700, 6), i * 60));
        this.particles.burst(c.x, c.y, { count: 50, colors: RAINBOW, speed: cell * 10, size: cell * 0.14, shape: 'spark', life: 800 });
        this.particles.flash('#ffffff', 300, 0.5);
        break;
    }
  }

  render(): void {
    const g = this.g;
    if (!g || !this.sprites) return;
    const now = performance.now();
    const { cols, rows } = this.ctl.board;
    const cell = this.cell;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, cols * cell, rows * cell);

    // 盤面の背景
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      g.fillStyle = (r + c) % 2 ? '#2a2450' : '#241f46';
      g.fillRect(c * cell, r * cell, cell, cell);
    }

    const chain = this.ctl.chain;
    const inChain = new Set(chain.map(p => p.id));
    const center = (p: { x: number; y: number }) => ({ x: (p.x + 0.5) * cell, y: (p.y + 0.5) * cell });
    const size = cell * PIECE_SCALE;

    g.save();
    g.beginPath();
    g.rect(0, 0, cols * cell, rows * cell);
    g.clip(); // 盤面の上から落ちてくるピースは盤面の中だけ見せる

    // 選択中のピースの後ろの光
    for (const p of chain) {
      const c = center(p);
      const grad = g.createRadialGradient(c.x, c.y, size * 0.2, c.x, c.y, size * 0.75);
      grad.addColorStop(0, 'rgba(255,240,170,0.9)');
      grad.addColorStop(1, 'rgba(255,200,80,0)');
      g.fillStyle = grad;
      g.fillRect(c.x - size, c.y - size, size * 2, size * 2);
    }

    // ピース
    for (const p of this.ctl.board.all()) {
      if (p.y < -1) continue;
      const c = center(p);
      const s = inChain.has(p.id) ? size * 1.1 : size;
      const dim = this.ctl.chaining && !inChain.has(p.id) && p.key !== chain[0]?.key;
      g.globalAlpha = dim ? 0.45 : 1; // なぞり中は違う種類を少し暗く
      g.drawImage(this.sprites.get(p.key, p.kind), c.x - s / 2, c.y - s / 2, s, s);
      if (this.ctl.isLocked(p.id)) this.drawLock(g, c.x, c.y, s);
    }
    g.globalAlpha = 1;

    // 消去演出（短く）
    const dur = BALANCE.board.clearEffectMs;
    this.ghosts = this.ghosts.filter(gh => now - gh.t0 < dur);
    for (const gh of this.ghosts) {
      const t = (now - gh.t0) / dur;
      const c = center(gh);
      const s = size * (1 + t * 0.6);
      g.globalAlpha = 1 - t;
      g.drawImage(gh.sprite, c.x - s / 2, c.y - s / 2, s, s);
    }
    g.globalAlpha = 1;
    g.restore();

    // 火花・称号のエフェクト
    this.particles.render(g, cols * cell, rows * cell);

    // 光る線（長くなって称号に届くと、その称号の色になる）
    const live = chainTitleFor(chain.length);
    if (chain.length >= 2) this.drawChainLine(g, chain.map(center), live?.effect === 'rainbow' ? RAINBOW[Math.floor(now / 90) % RAINBOW.length] : live?.color);

    // チェーン数（指の近く）
    if (chain.length > 0 && this.pointer) {
      const enough = chain.length >= BALANCE.board.minChain;
      const px = (this.pointer.x + 0.5) * cell, py = (this.pointer.y + 0.5) * cell - cell * 0.9;
      g.font = `900 ${Math.round(cell * 0.6)}px -apple-system, sans-serif`;
      g.textAlign = 'center';
      g.lineWidth = 5;
      g.strokeStyle = '#000a';
      g.strokeText(String(chain.length), px, py);
      g.fillStyle = live ? live.color : enough ? '#ffe27a' : '#fff';
      g.fillText(String(chain.length), px, py);
    }

    // 消したときの数字
    this.popups = this.popups.filter(pp => now - pp.t0 < POPUP_MS);
    for (const pp of this.popups) {
      const t = (now - pp.t0) / POPUP_MS;
      const c = center(pp);
      g.globalAlpha = 1 - t * t;
      g.font = `900 ${Math.round(cell * 0.55)}px -apple-system, sans-serif`;
      g.textAlign = 'center';
      g.lineWidth = 5;
      g.strokeStyle = '#000a';
      g.strokeText(pp.text, c.x, c.y - t * cell);
      g.fillStyle = '#ffe27a';
      g.fillText(pp.text, c.x, c.y - t * cell);
    }
    g.globalAlpha = 1;
  }

  /** 封じられたピース：暗くして鎖の印 */
  private drawLock(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
    g.save();
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(20,16,40,0.6)';
    g.beginPath();
    g.arc(x, y, s * 0.46, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#c9c2e6';
    g.lineWidth = Math.max(2, s * 0.07);
    for (const dx of [-0.14, 0.14]) {
      g.beginPath();
      g.ellipse(x + dx * s, y, s * 0.16, s * 0.1, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  }

  private drawChainLine(g: CanvasRenderingContext2D, pts: { x: number; y: number }[], glow = '#ffd04a'): void {
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.shadowColor = glow;
    g.shadowBlur = this.cell * 0.4;
    g.strokeStyle = glow;
    g.globalAlpha = 0.85;
    g.lineWidth = this.cell * 0.22;
    g.stroke();
    g.shadowBlur = 0;
    g.globalAlpha = 1;
    g.strokeStyle = '#fffbe6';
    g.lineWidth = this.cell * 0.08;
    g.stroke();
    g.restore();
  }

  /** テスト用：いまのピース */
  pieces(): Piece[] {
    return this.ctl.board.all();
  }
}
