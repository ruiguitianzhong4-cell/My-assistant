// 高品質イラスト用の描画道具（512×512 の SVG を組み立てる）。
// 塗り：基本色のグラデーション → 丸みのハイライト → 鱗などの質感 → 内側の影（接地・奥側）→ 縁の光 → 細い輪郭。
// 仕上げに紙のような粒（ノイズ）と、炎のゆらぎ（変位フィルター）を使う。
// PNG に書き出してゲームで使う（scripts/make-art.mjs）。

import { darken, lighten, mix } from '../color';

export type Pt = readonly [number, number] | readonly [number, number, 1];
export const f = (v: number) => (Math.round(v * 10) / 10).toString();
const xy = (p: Pt) => `${f(p[0])} ${f(p[1])}`;

/** 点を通るなめらかな線。3番目に 1 を入れた点は角 */
export function curve(pts: readonly Pt[], closed = true, t = 1): string {
  const n = pts.length;
  if (n < 2) return '';
  const at = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${xy(pts[0])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = p1[2] === 1 ? p1 : [p1[0] + ((p2[0] - p0[0]) * t) / 6, p1[1] + ((p2[1] - p0[1]) * t) / 6] as const;
    const c2 = p2[2] === 1 ? p2 : [p2[0] - ((p3[0] - p1[0]) * t) / 6, p2[1] - ((p3[1] - p1[1]) * t) / 6] as const;
    d += ` C${xy(c1)} ${xy(c2)} ${xy(p2)}`;
  }
  return closed ? `${d}Z` : d;
}

/** 骨（中心線）に沿った太さのある形：首・尾・手足・角。[x, y, 半径] の列。最後の半径 0 で尖る */
export function tube(sp: readonly (readonly [number, number, number])[], roundStart = true): string {
  const n = sp.length;
  const L: Pt[] = [], R: Pt[] = [];
  const tan = (i: number) => {
    const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l] as const;
  };
  for (let i = 0; i < n; i++) {
    const [x, y, r] = sp[i];
    const [tx, ty] = tan(i);
    L.push([x - ty * r, y + tx * r]);
    R.push([x + ty * r, y - tx * r]);
  }
  const last = sp[n - 1];
  const pts: Pt[] = [...L];
  if (last[2] <= 0.01) { pts.pop(); pts.push([last[0], last[1], 1]); R.pop(); }
  else { const [tx, ty] = tan(n - 1); pts.push([last[0] + tx * last[2] * 0.8, last[1] + ty * last[2] * 0.8]); }
  pts.push(...R.reverse());
  if (roundStart) { const [tx, ty] = tan(0); pts.push([sp[0][0] - tx * sp[0][2] * 0.8, sp[0][1] - ty * sp[0][2] * 0.8]); }
  return curve(pts, true);
}

/** 点の列を変形（平行移動・回転・拡大） */
export function tf(pts: readonly Pt[], ox: number, oy: number, rot = 0, sc = 1, flip = false): Pt[] {
  const c = Math.cos((rot * Math.PI) / 180), s = Math.sin((rot * Math.PI) / 180);
  return pts.map(p => {
    const x = (flip ? -p[0] : p[0]) * sc, y = p[1] * sc;
    const q = [ox + x * c - y * s, oy + x * s + y * c] as const;
    return p[2] === 1 ? [q[0], q[1], 1] as const : q;
  });
}

export interface SkinOpts {
  /** 鱗などの模様の id（pattern） */
  tex?: string;
  texOpacity?: number;
  /** 内側の影の強さ */
  ao?: number;
  /** 縁の光の色（省略で無し） */
  rim?: string;
  rimW?: number;
  /** 輪郭の太さ */
  line?: number;
  /** 奥にあるもの（暗く・彩度を落とす） */
  far?: boolean;
  /** 光の向き（グラデーションの角度、度） */
  light?: number;
  /** ハイライトの強さ */
  gloss?: number;
}

export class Paint {
  private defs: string[] = [];
  private out: string[] = [];
  private n = 0;
  readonly ink: string;

  constructor(readonly uid: string, ink = '#170808') {
    this.ink = ink;
    const u = uid;
    this.defs.push(
      `<filter id="${u}bl1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>`,
      `<filter id="${u}bl2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>`,
      `<filter id="${u}bl3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>`,
      `<filter id="${u}bl4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="24"/></filter>`,
      // 炎のゆらぎ：形のふちを乱して、細い舌のように
      `<filter id="${u}fire" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".035 .06" numOctaves="3" seed="7"/>`
        + `<feDisplacementMap in="SourceGraphic" scale="13" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".6"/></filter>`,
      `<filter id="${u}fire2" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".06 .1" numOctaves="2" seed="3"/>`
        + `<feDisplacementMap in="SourceGraphic" scale="12" xChannelSelector="R" yChannelSelector="G"/></filter>`,
      // 外形線：不透明な部分（体）だけを太らせて墨の線を下に敷く（炎や光は半透明なので線が付かない）
      `<filter id="${u}outline" x="-10%" y="-10%" width="120%" height="120%"><feComponentTransfer in="SourceAlpha" result="a"><feFuncA type="discrete" tableValues="${'0 '.repeat(31)}1"/></feComponentTransfer>`
        + `<feMorphology in="a" operator="dilate" radius="3" result="d"/><feFlood flood-color="${ink}"/><feComposite in2="d" operator="in" result="o"/>`
        + `<feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
      // 仕上げの粒（絵の具のざらつき）
      `<filter id="${u}grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="11" result="n"/>`
        + `<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 .78" result="m"/>`
        + `<feComposite in="m" in2="SourceAlpha" operator="in" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>`,
    );
  }

  id(p: string) { return `${this.uid}${p}${(this.n++).toString(36)}`; }
  def(s: string) { this.defs.push(s); return this; }
  add(s: string) { this.out.push(s); return this; }

  /** いまの位置（wrapFrom 用） */
  mark() { return this.out.length; }
  /** mark からあとに描いたものを包む */
  wrapFrom(start: number, open: string, close: string): this {
    const inner = this.out.splice(start).join('');
    this.out.push(open + inner + close);
    return this;
  }
  /** draw の中で描いたものをまとめて包む */
  wrap(open: string, close: string, draw: () => void): this {
    const st = this.out.length;
    draw();
    const inner = this.out.splice(st).join('');
    this.out.push(open + inner + close);
    return this;
  }
  group(attrs: string, draw: () => void) { return this.wrap(`<g ${attrs}>`, '</g>', draw); }
  /** モーション用の部品名 */
  part(name: string, draw: () => void) { return this.wrap(`<g class="p-${name}">`, '</g>', draw); }

  /** 線形グラデーション（角度 deg：0 で左上が明るい） */
  lin(stops: [number, string, number?][], deg = 0): string {
    const id = this.id('g');
    const a = ((deg + 35) * Math.PI) / 180;
    const x1 = 0.5 - Math.cos(a) * 0.5, y1 = 0.5 - Math.sin(a) * 0.5;
    this.def(`<linearGradient id="${id}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(1 - x1)}" y2="${f(1 - y1)}">`
      + stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('') + '</linearGradient>');
    return `url(#${id})`;
  }

  rad(stops: [number, string, number?][], cx = 0.5, cy = 0.5, r = 0.5, user?: [number, number, number]): string {
    const id = this.id('r');
    const at = user ? `gradientUnits="userSpaceOnUse" cx="${f(user[0])}" cy="${f(user[1])}" r="${f(user[2])}"` : `cx="${cx}" cy="${cy}" r="${r}"`;
    this.def(`<radialGradient id="${id}" ${at}>` + stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('') + '</radialGradient>');
    return `url(#${id})`;
  }

  /** 鱗の模様。size：鱗1枚の幅、rot：向き */
  scales(base: string, size = 14, rot = 0, kind: 'scale' | 'plate' | 'hide' = 'scale'): string {
    const id = this.id('p');
    const w = size, h = size * 0.72;
    const dk = darken(base, 0.55), lt = lighten(base, 0.35);
    let body: string;
    if (kind === 'plate') {
      body = `<path d="M0 ${f(h * 0.8)} Q${f(w / 2)} ${f(h * 1.0)} ${f(w)} ${f(h * 0.8)}" fill="none" stroke="${dk}" stroke-width="${f(size * 0.1)}"/><path d="M0 ${f(h * 0.15)} L${f(w)} ${f(h * 0.15)}" stroke="${lt}" stroke-width="${f(size * 0.06)}" opacity=".6"/>`;
    } else if (kind === 'hide') {
      body = `<path d="M${f(w * 0.1)} ${f(h * 0.6)} q${f(w * 0.2)} -${f(h * 0.3)} ${f(w * 0.4)} 0 M${f(w * 0.55)} ${f(h * 0.2)} q${f(w * 0.15)} -${f(h * 0.2)} ${f(w * 0.3)} 0" stroke="${dk}" stroke-width="${f(size * 0.07)}" fill="none" stroke-linecap="round"/>`;
    } else {
      // 重なった鱗：下の縁が暗く、上の面が明るい
      const s = (ox: number, oy: number) => `<path d="M${f(ox)} ${f(oy)} Q${f(ox + w / 2)} ${f(oy + h * 1.15)} ${f(ox + w)} ${f(oy)}" fill="none" stroke="${dk}" stroke-width="${f(size * 0.11)}"/>`
        + `<path d="M${f(ox + w * 0.22)} ${f(oy + h * 0.18)} Q${f(ox + w / 2)} ${f(oy + h * 0.62)} ${f(ox + w * 0.78)} ${f(oy + h * 0.18)}" fill="none" stroke="${lt}" stroke-width="${f(size * 0.06)}" opacity=".55"/>`;
      body = s(0, 0) + s(-w / 2, h / 2) + s(w / 2, h / 2) + s(0, h);
    }
    this.def(`<pattern id="${id}" width="${f(w)}" height="${f(h)}" patternUnits="userSpaceOnUse" patternTransform="rotate(${f(rot)})">${body}</pattern>`);
    return id;
  }

  /**
   * 立体の塗り。d の形を base 色で塗り、光と影、質感、縁の光、輪郭を重ねる。
   */
  skin(d: string, base: string, o: SkinOpts = {}): this {
    const col = o.far ? mix(darken(base, 0.35), '#3a1830', 0.18) : base;
    const cid = this.id('c');
    this.def(`<clipPath id="${cid}"><path d="${d}"/></clipPath>`);
    const g = this.lin([[0, lighten(col, 0.3)], [0.38, col], [0.72, darken(col, 0.32)], [1, darken(col, 0.58)]], o.light ?? 0);
    const gloss = o.gloss ?? 0.22;
    let s = `<path d="${d}" fill="${g}" filter="url(#${this.uid}grain)"/>`;
    s += `<g clip-path="url(#${cid})">`;
    // 丸み：左上に柔らかいハイライト
    if (gloss > 0) s += `<path d="${d}" fill="none" stroke="${lighten(col, 0.6)}" stroke-width="10" opacity="${gloss}" transform="translate(5 6)" filter="url(#${this.uid}bl2)"/>`;
    if (o.tex) s += `<path d="${d}" fill="url(#${o.tex})" opacity="${o.texOpacity ?? 0.55}"/>`;
    // 内側の影（右下の縁にそって暗く）
    const ao = o.ao ?? 0.55;
    if (ao > 0) s += `<path d="${d}" fill="none" stroke="${darken(col, 0.75)}" stroke-width="22" opacity="${ao}" transform="translate(-9 -11)" filter="url(#${this.uid}bl3)"/>`;
    // 縁の光（右上、炎の照り返し）
    if (o.rim) s += `<path d="${d}" fill="none" stroke="${o.rim}" stroke-width="${o.rimW ?? 5}" opacity=".9" transform="translate(-2.5 2.5)" filter="url(#${this.uid}bl1)" style="mix-blend-mode:screen"/>`;
    s += '</g>';
    const lw = o.line ?? 2.4;
    // 内側の線は体の色の濃い色で細く（外形は outline フィルターで太い墨線）
    if (lw > 0) s += `<path d="${d}" fill="none" stroke="${mix(darken(col, 0.72), this.ink, 0.4)}" stroke-width="${f(lw * 0.7)}" stroke-linejoin="round"/>`;
    this.out.push(s);
    return this;
  }

  /** 形の内側だけに描く */
  clip(d: string, draw: () => void): this {
    const cid = this.id('c');
    this.def(`<clipPath id="${cid}"><path d="${d}"/></clipPath>`);
    return this.wrap(`<g clip-path="url(#${cid})">`, '</g>', draw);
  }

  fill(d: string, color: string, opacity = 1, extra = ''): this {
    this.out.push(`<path d="${d}" fill="${color}" opacity="${opacity}" ${extra}/>`);
    return this;
  }
  stroke(d: string, color: string, w: number, opacity = 1, extra = ''): this {
    this.out.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}" ${extra}/>`);
    return this;
  }
  /** ぼかした光（重ねると明るくなる） */
  glow(d: string, color: string, blur: 1 | 2 | 3 | 4, opacity = 1, add = true): this {
    this.out.push(`<path d="${d}" fill="${color}" opacity="${opacity}" filter="url(#${this.uid}bl${blur})"${add ? ' style="mix-blend-mode:screen"' : ''}/>`);
    return this;
  }
  glowLine(d: string, color: string, w: number, blur: 1 | 2 | 3, opacity = 1): this {
    this.out.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(w)}" stroke-linecap="round" opacity="${opacity}" filter="url(#${this.uid}bl${blur})" style="mix-blend-mode:screen"/>`);
    return this;
  }
  circle(x: number, y: number, r: number, fill: string, opacity = 1, extra = ''): this {
    this.out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" opacity="${opacity}" ${extra}/>`);
    return this;
  }

  svg(size = 512): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}"><defs>${this.defs.join('')}</defs>${this.out.join('')}</svg>`;
  }
}

export { darken, lighten, mix };
