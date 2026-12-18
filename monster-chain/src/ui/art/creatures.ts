// モンスター・敵の絵（オリジナルのベクター画）。体・頭・耳/角・翼・しっぽ・飾りのパーツを組み合わせて描く。
// - 正面向きで、100×100 の枠の中に足元が下にくるように描く
// - 進化段階で頭と体の比率が変わる（幼体は頭が大きく、最終進化は体が大きい）
// - 最終進化はルートごとに飾りが変わる（A：とげ・鋭い目／B：よろい・結晶／C：光の輪・冠）
// - 返すのは SVG の中身の文字列。画面のアイコンにも、盤面（Canvas）の画像にも同じものを使う

import type { EvolutionStage, RouteIndex } from '../../data/types';
import { darken, lighten, mix } from './color';

export type BodyType = 'beast' | 'bird' | 'serpent' | 'spirit' | 'blob' | 'guardian' | 'golem';
export type EarType = 'none' | 'pointy' | 'round' | 'horns' | 'fins' | 'crest' | 'antlers' | 'beetle' | 'helmet' | 'lure' | 'smallHorns' | 'leafHair' | 'waterHair' | 'hood' | 'stalks';
export type TailType = 'none' | 'dragon' | 'fluffy' | 'flame' | 'fish' | 'tuft' | 'feathers';
export type WingType = 'none' | 'bat' | 'feather' | 'insect';
export type EyeType = 'cute' | 'fierce' | 'gentle' | 'cool' | 'single' | 'many' | 'glow' | 'mean';
export type MouthType = 'smile' | 'fang' | 'beak' | 'grin' | 'none' | 'calm';
export type Extra = 'shell' | 'tree' | 'mane' | 'flowers' | 'tentacles' | 'armor' | 'spear' | 'cape' | 'halo' | 'gem'
  | 'spikes' | 'claws' | 'drip' | 'flames' | 'glowSpots' | 'droplets' | 'belly' | 'collar' | 'legs6' | 'moss' | 'shadow' | 'crown' | 'aura' | 'crystal';

export interface CreatureDef {
  body: BodyType;
  /** 体の色 */
  main: string;
  /** 2番目の色（翼の膜・甲羅・腹など） */
  sub: string;
  /** 目・光る部分の色 */
  accent: string;
  ears?: EarType;
  tail?: TailType;
  /** 翼が生える段階（省略で幼体から） */
  wings?: WingType;
  wingsFrom?: EvolutionStage;
  eyes?: EyeType;
  /** 成体以降の目（省略で eyes と同じ） */
  grownEyes?: EyeType;
  mouth?: MouthType;
  extras?: Extra[];
  /** 成体以降だけの飾り */
  grownExtras?: Extra[];
  /** 角などの色 */
  horn?: string;
}

const STAGES: EvolutionStage[] = ['baby', 'adult', 'final'];
const stageNo = (s: EvolutionStage) => STAGES.indexOf(s);

const LAYOUT = {
  baby: { hx: 50, hy: 47, hr: 22, bx: 50, by: 77, brx: 16, bry: 13, k: 0.6 },
  adult: { hx: 50, hy: 39, hr: 18.5, bx: 50, by: 68, brx: 21, bry: 18, k: 0.85 },
  final: { hx: 50, hy: 33, hr: 16.5, bx: 50, by: 63, brx: 24, bry: 22, k: 1 },
} as const;

const n = (v: number) => (Math.round(v * 10) / 10).toString();
const pt = (x: number, y: number) => `${n(x)} ${n(y)}`;

let uidSeq = 0;

export interface CreatureOptions {
  stage: EvolutionStage;
  route?: RouteIndex;
  /** スキンの色（体の色を置きかえる） */
  fill?: string;
  /** 敵として描く（目つきが悪くなる） */
  enemy?: boolean;
}

/** 絵の SVG の中身（viewBox は 0 0 100 100） */
export function creatureSvg(def: CreatureDef, o: CreatureOptions): string {
  const uid = `c${(uidSeq++).toString(36)}`;
  const st = o.stage;
  const L = LAYOUT[st];
  const grown = stageNo(st) >= 1;
  const final = st === 'final';
  const route = final ? o.route ?? 0 : undefined;

  // 色：スキンは体の色を替える。ルートで少し色合いを変える
  let main = o.fill ?? def.main;
  if (route === 1) main = mix(main, '#ffffff', 0.12);
  if (route === 2) main = mix(main, def.accent, 0.18);
  const sub = def.sub;
  const acc = def.accent;
  const line = darken(main, 0.55);
  const light = lighten(main, 0.45);
  const horn = def.horn ?? '#f4e6c4';

  const extras = new Set<Extra>([...(def.extras ?? []), ...(grown ? def.grownExtras ?? [] : [])]);
  if (route === 0) extras.add('spikes');
  if (route === 1) extras.add('crystal');
  if (route === 2) { extras.add('aura'); extras.add(def.body === 'guardian' ? 'halo' : 'crown'); }
  let eyes: EyeType = (grown ? def.grownEyes : undefined) ?? def.eyes ?? 'cute';
  if (route === 0 && eyes !== 'single' && eyes !== 'many' && eyes !== 'glow') eyes = 'fierce';
  if (o.enemy && eyes === 'cute') eyes = 'mean';
  const wings = def.wings && stageNo(st) >= stageNo(def.wingsFrom ?? 'baby') ? def.wings : 'none';

  const { hx, hy, hr, bx, by, brx, bry, k } = L;
  const sw = 2.2; // 線の太さ
  const stroke = `stroke="${line}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  const fillB = `url(#${uid}b)`;
  const back: string[] = [];
  const mid: string[] = [];
  const front: string[] = [];

  const defs = `<defs>
<radialGradient id="${uid}b" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${main}"/><stop offset="1" stop-color="${darken(main, 0.25)}"/></radialGradient>
<radialGradient id="${uid}s" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${lighten(sub, 0.35)}"/><stop offset="1" stop-color="${darken(sub, 0.2)}"/></radialGradient>
<radialGradient id="${uid}a" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${acc}" stop-opacity=".55"/><stop offset="1" stop-color="${acc}" stop-opacity="0"/></radialGradient>
</defs>`;

  // ---- いちばん後ろ：光・とげ・翼・しっぽ・背中のもの ----
  if (extras.has('aura')) back.push(`<circle cx="50" cy="${n(by - 12)}" r="48" fill="url(#${uid}a)"/>`);
  if (extras.has('shadow')) back.push(`<ellipse cx="50" cy="${n(by)}" rx="${n(brx * 1.9)}" ry="${n(bry * 1.6)}" fill="url(#${uid}a)"/>`);
  if (extras.has('flames') || extras.has('droplets') || extras.has('glowSpots')) {
    const col = extras.has('droplets') ? lighten(acc, 0.3) : acc;
    for (const s of [-1, 1]) {
      const fx = 50 + s * 40, fy = by - bry * 1.2;
      back.push(extras.has('droplets')
        ? `<path d="M${pt(fx, fy - 6)} Q${pt(fx + 4, fy)} ${pt(fx, fy + 3)} Q${pt(fx - 4, fy)} ${pt(fx, fy - 6)}Z" fill="${col}" opacity=".85"/>`
        : `<path d="M${pt(fx, fy - 8)} Q${pt(fx + 5, fy - 1)} ${pt(fx, fy + 4)} Q${pt(fx - 5, fy - 1)} ${pt(fx, fy - 8)}Z" fill="${col}" opacity=".8"/>`);
    }
  }
  if (extras.has('cape')) {
    back.push(`<path d="M${pt(bx - brx * 0.8, by - bry * 0.9)} Q${pt(bx - brx * 1.5, by + bry)} ${pt(bx - brx * 1.2, by + bry * 1.25)} L${pt(bx + brx * 1.2, by + bry * 1.25)} Q${pt(bx + brx * 1.5, by + bry)} ${pt(bx + brx * 0.8, by - bry * 0.9)}Z" fill="${darken(acc, 0.15)}" ${stroke}/>`);
  }
  if (extras.has('spikes')) {
    const cnt = 5;
    for (let i = 0; i < cnt; i++) {
      const a = Math.PI * (1.15 + (i / (cnt - 1)) * 0.7);
      const r0 = hr * 0.9, r1 = hr * (1.55 + (i % 2) * 0.15);
      const a1 = a - 0.18, a2 = a + 0.18;
      back.push(`<path d="M${pt(hx + Math.cos(a1) * r0, hy + Math.sin(a1) * r0)} L${pt(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1)} L${pt(hx + Math.cos(a2) * r0, hy + Math.sin(a2) * r0)}Z" fill="${darken(sub, 0.1)}" ${stroke}/>`);
    }
  }
  if (extras.has('tree')) {
    if (st === 'baby') {
      // 若葉
      back.push(`<path d="M${pt(hx, hy - hr * 0.9)} Q${pt(hx + 1, hy - hr * 1.35)} ${pt(hx, hy - hr * 1.5)}" fill="none" stroke="${darken(sub, 0.2)}" stroke-width="2.5"/>`,
        `<path d="M${pt(hx, hy - hr * 1.45)} Q${pt(hx - 10, hy - hr * 1.9)} ${pt(hx - 13, hy - hr * 1.3)} Q${pt(hx - 5, hy - hr * 1.2)} ${pt(hx, hy - hr * 1.45)}Z" fill="#7fd05a" ${stroke}/>`,
        `<path d="M${pt(hx, hy - hr * 1.45)} Q${pt(hx + 10, hy - hr * 1.9)} ${pt(hx + 13, hy - hr * 1.3)} Q${pt(hx + 5, hy - hr * 1.2)} ${pt(hx, hy - hr * 1.45)}Z" fill="#7fd05a" ${stroke}/>`);
    } else {
      const tx = bx + brx * 0.55, ty = by - bry * 0.9, R = final ? 17 : 13;
      back.push(`<path d="M${pt(tx - 3, ty + 8)} L${pt(tx - 2, ty - R)} L${pt(tx + 3, ty - R)} L${pt(tx + 4, ty + 8)}Z" fill="${sub}" ${stroke}/>`);
      const leaves = [[0, -R * 1.3, R], [-R * 0.8, -R * 0.9, R * 0.75], [R * 0.85, -R * 0.95, R * 0.75], [0, -R * 1.9, R * 0.7]];
      for (const [dx, dy, r] of leaves) back.push(`<circle cx="${n(tx + dx)}" cy="${n(ty + dy)}" r="${n(r)}" fill="#4fae46" ${stroke}/>`);
      for (const [dx, dy, r] of leaves) back.push(`<circle cx="${n(tx + dx - r * 0.3)}" cy="${n(ty + dy - r * 0.3)}" r="${n(r * 0.45)}" fill="#7fd05a"/>`);
      if (final) back.push(`<circle cx="${n(tx - 6)}" cy="${n(ty - R * 1.5)}" r="2.5" fill="#ff8ac0"/><circle cx="${n(tx + 8)}" cy="${n(ty - R * 1.1)}" r="2.5" fill="#ffd04a"/>`);
    }
  }
  if (extras.has('mane')) {
    const cnt = 14, r1 = hr * (final ? 1.75 : 1.55), r0 = hr * 1.05;
    let d = '';
    for (let i = 0; i < cnt * 2; i++) {
      const a = (Math.PI * i) / cnt;
      const r = i % 2 ? r0 : r1;
      d += `${i ? 'L' : 'M'}${pt(hx + Math.cos(a) * r, hy + hr * 0.1 + Math.sin(a) * r)} `;
    }
    back.push(`<path d="${d}Z" fill="url(#${uid}s)" ${stroke}/>`);
  }
  if (wings !== 'none') back.push(...drawWings(wings, L, st, main, sub, acc, stroke));
  if (def.tail && def.tail !== 'none') back.push(drawTail(def.tail, L, main, sub, acc, stroke, fillB));
  if (extras.has('shell')) {
    const sx = bx, sy = by - bry * 0.25, srx = brx * 1.3, sry = bry * 1.05;
    back.push(`<ellipse cx="${n(sx)}" cy="${n(sy)}" rx="${n(srx)}" ry="${n(sry)}" fill="url(#${uid}s)" ${stroke}/>`);
    for (const [dx, dy] of [[-0.55, -0.4], [0.55, -0.4], [0, -0.75], [-0.8, 0.2], [0.8, 0.2]]) {
      back.push(`<path d="M${pt(sx + dx * srx - 5, sy + dy * sry)} l3 -4 l4 0 l3 4 l-3 4 l-4 0Z" fill="${darken(sub, 0.25)}" stroke="${acc}" stroke-width="1.4"/>`);
    }
  }

  // ---- 体 ----
  switch (def.body) {
    case 'beast':
    case 'golem': {
      const golem = def.body === 'golem';
      // 足
      for (const s of [-1, 1]) {
        mid.push(golem
          ? `<rect x="${n(bx + s * brx * 0.5 - 6)}" y="${n(by + bry * 0.55)}" width="12" height="${n(bry * 0.6)}" rx="3" fill="${darken(main, 0.15)}" ${stroke}/>`
          : `<ellipse cx="${n(bx + s * brx * 0.48)}" cy="${n(by + bry * 0.88)}" rx="${n(brx * 0.34)}" ry="${n(bry * 0.28)}" fill="${darken(main, 0.12)}" ${stroke}/>`);
      }
      if (extras.has('legs6')) for (const s of [-1, 1]) for (const j of [0, 1]) {
        mid.push(`<path d="M${pt(bx + s * brx * 0.8, by + j * 5)} l${n(s * 9)} ${n(4 + j * 4)} l${n(s * 2)} 6" fill="none" stroke="${line}" stroke-width="2.6"/>`);
      }
      mid.push(golem
        ? `<rect x="${n(bx - brx)}" y="${n(by - bry)}" width="${n(brx * 2)}" height="${n(bry * 1.8)}" rx="${n(brx * 0.35)}" fill="${fillB}" ${stroke}/>`
        : `<ellipse cx="${n(bx)}" cy="${n(by)}" rx="${n(brx)}" ry="${n(bry)}" fill="${fillB}" ${stroke}/>`);
      if (extras.has('belly') || !golem) mid.push(`<ellipse cx="${n(bx)}" cy="${n(by + bry * 0.18)}" rx="${n(brx * 0.55)}" ry="${n(bry * 0.6)}" fill="${lighten(sub, 0.35)}" opacity=".9"/>`);
      if (extras.has('belly')) for (let i = 0; i < 3; i++) mid.push(`<path d="M${pt(bx - brx * 0.35, by - bry * 0.05 + i * bry * 0.28)} Q${pt(bx, by + bry * 0.05 + i * bry * 0.28)} ${pt(bx + brx * 0.35, by - bry * 0.05 + i * bry * 0.28)}" fill="none" stroke="${darken(sub, 0.25)}" stroke-width="1.2"/>`);
      if (extras.has('moss')) mid.push(`<path d="M${pt(bx - brx, by - bry * 0.5)} q6 -6 12 0 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#5fbf4a" stroke-width="4" stroke-linecap="round"/>`);
      // 腕（前足）
      for (const s of [-1, 1]) mid.push(`<ellipse cx="${n(bx + s * brx * 0.78)}" cy="${n(by + bry * 0.15)}" rx="${n(brx * 0.24)}" ry="${n(bry * 0.38)}" fill="${main}" ${stroke} transform="rotate(${s * -20} ${n(bx + s * brx * 0.78)} ${n(by + bry * 0.15)})"/>`);
      break;
    }
    case 'bird': {
      for (const s of [-1, 1]) mid.push(`<path d="M${pt(bx + s * 6, by + bry * 0.8)} l${n(s * 3)} 7 m${n(-s * 3)} -7 l0 7 m0 -7 l${n(-s * 3)} 7" stroke="#e8a23d" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
      mid.push(`<ellipse cx="${n(bx)}" cy="${n(by)}" rx="${n(brx * 0.9)}" ry="${n(bry * 1.05)}" fill="${fillB}" ${stroke}/>`,
        `<ellipse cx="${n(bx)}" cy="${n(by + bry * 0.2)}" rx="${n(brx * 0.55)}" ry="${n(bry * 0.7)}" fill="${lighten(sub, 0.4)}"/>`);
      break;
    }
    case 'serpent': {
      const coils = st === 'baby' ? 1 : 2;
      for (let i = coils; i >= 0; i--) {
        const cy = by + bry * 0.75 - i * bry * 0.55;
        const rx = brx * (1.25 - i * 0.22);
        mid.push(`<ellipse cx="${n(bx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(bry * 0.38)}" fill="${fillB}" ${stroke}/>`,
          `<path d="M${pt(bx - rx * 0.6, cy + bry * 0.12)} Q${pt(bx, cy + bry * 0.3)} ${pt(bx + rx * 0.6, cy + bry * 0.12)}" fill="none" stroke="${lighten(sub, 0.3)}" stroke-width="2.5"/>`);
      }
      mid.push(`<path d="M${pt(hx - hr * 0.55, hy + hr * 0.5)} Q${pt(bx - brx * 0.6, by - bry * 0.4)} ${pt(bx - brx * 0.2, by - bry * 0.2)} L${pt(bx + brx * 0.4, by - bry * 0.2)} Q${pt(bx + brx * 0.2, by - bry * 0.6)} ${pt(hx + hr * 0.55, hy + hr * 0.5)}Z" fill="${fillB}" ${stroke}/>`,
        `<path d="M${pt(hx, hy + hr * 0.9)} Q${pt(bx - brx * 0.15, by - bry * 0.6)} ${pt(bx + brx * 0.05, by - bry * 0.25)}" fill="none" stroke="${lighten(sub, 0.3)}" stroke-width="4"/>`);
      break;
    }
    case 'spirit':
    case 'guardian': {
      const g = def.body === 'guardian';
      const top = hy + hr * 0.7;
      const hem = by + bry * (g ? 0.75 : 0.95);
      if (g) for (const s of [-1, 1]) mid.push(`<rect x="${n(bx + s * brx * 0.35 - 5)}" y="${n(hem - 4)}" width="10" height="${n(Math.max(6, 92 - hem))}" rx="3" fill="${darken(main, 0.2)}" ${stroke}/>`);
      const waves = g ? `L${pt(bx - brx * 0.95, hem)}`
        : `Q${pt(bx + brx * 0.6, hem + 5)} ${pt(bx + brx * 0.3, hem - 1)} Q${pt(bx, hem + 6)} ${pt(bx - brx * 0.3, hem - 1)} Q${pt(bx - brx * 0.6, hem + 5)} ${pt(bx - brx * 0.95, hem)}`;
      mid.push(`<path d="M${pt(hx - hr * 0.55, top)} L${pt(hx + hr * 0.55, top)} Q${pt(bx + brx * 0.95, by - bry * 0.3)} ${pt(bx + brx * 0.95, hem)} ${waves} Q${pt(bx - brx * 0.95, by - bry * 0.3)} ${pt(hx - hr * 0.55, top)}Z" fill="${g ? `url(#${uid}s)` : fillB}" ${stroke}/>`);
      if (!g) mid.push(`<path d="M${pt(bx - brx * 0.3, by - bry * 0.5)} Q${pt(bx, by + bry * 0.3)} ${pt(bx + brx * 0.3, by - bry * 0.5)}" fill="none" stroke="${lighten(sub, 0.5)}" stroke-width="2" opacity=".8"/>`);
      for (const s of [-1, 1]) mid.push(`<ellipse cx="${n(bx + s * brx * 0.95)}" cy="${n(by - bry * 0.2)}" rx="${n(brx * 0.2)}" ry="${n(bry * 0.35)}" fill="${g ? main : lighten(main, 0.2)}" ${stroke} transform="rotate(${s * -25} ${n(bx + s * brx * 0.95)} ${n(by - bry * 0.2)})"/>`);
      break;
    }
    case 'blob': {
      // 体と頭がひとつ。目は体の上
      const top = hy - hr * 0.9;
      mid.push(`<path d="M${pt(bx - brx * 1.35, by + bry * 0.95)} Q${pt(bx - brx * 1.5, top + 8)} ${pt(bx, top)} Q${pt(bx + brx * 1.5, top + 8)} ${pt(bx + brx * 1.35, by + bry * 0.95)} Q${pt(bx, by + bry * 1.15)} ${pt(bx - brx * 1.35, by + bry * 0.95)}Z" fill="${fillB}" ${stroke}/>`,
        `<ellipse cx="${n(bx - brx * 0.6)}" cy="${n(top + 9)}" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 ${n(bx - brx * 0.6)} ${n(top + 9)})"/>`);
      if (extras.has('drip')) for (const s of [-1, 1]) mid.push(`<path d="M${pt(bx + s * brx * 0.9, by + bry * 0.6)} q${n(s * 2)} 8 0 10 q${n(-s * 3)} -2 0 -10" fill="${main}" ${stroke}/>`);
      break;
    }
  }

  if (extras.has('tentacles')) {
    const cnt = 4;
    const y0 = def.body === 'blob' ? by + bry * 0.7 : by + bry * 0.5;
    for (let i = 0; i < cnt; i++) {
      const x = bx - brx * 1.0 + (i * brx * 2.0) / (cnt - 1);
      const s = x < bx ? -1 : 1;
      const len = 9 + k * 6;
      mid.push(`<path d="M${pt(x - 4, y0)} Q${pt(x + s * 3, y0 + len)} ${pt(x + s * 10, y0 + len * 0.8)} Q${pt(x + s * 12, y0 + len * 0.45)} ${pt(x + s * 8, y0 + len * 0.55)} Q${pt(x + s * 5, y0 + len * 0.6)} ${pt(x + 4, y0)}Z" fill="${darken(main, 0.08)}" ${stroke}/>`,
        `<circle cx="${n(x + s * 3)}" cy="${n(y0 + len * 0.55)}" r="1.3" fill="${lighten(sub, 0.4)}"/>`);
    }
  }
  if (extras.has('armor')) {
    mid.push(`<path d="M${pt(bx - brx * 0.6, by - bry * 0.75)} L${pt(bx + brx * 0.6, by - bry * 0.75)} L${pt(bx + brx * 0.5, by + bry * 0.25)} L${pt(bx, by + bry * 0.55)} L${pt(bx - brx * 0.5, by + bry * 0.25)}Z" fill="${fillB}" ${stroke}/>`,
      `<path d="M${pt(bx, by - bry * 0.55)} L${pt(bx, by + bry * 0.3)}" stroke="${acc}" stroke-width="2"/>`);
    for (const s of [-1, 1]) mid.push(`<ellipse cx="${n(bx + s * brx * 0.85)}" cy="${n(by - bry * 0.7)}" rx="${n(brx * 0.33)}" ry="${n(bry * 0.24)}" fill="${fillB}" ${stroke}/>`);
  }
  if (extras.has('crystal')) {
    for (const s of [-1, 1]) {
      const cx = bx + s * brx * 0.62, cy = by - bry * 0.55;
      mid.push(`<path d="M${pt(cx, cy - 7)} L${pt(cx + 4, cy)} L${pt(cx, cy + 6)} L${pt(cx - 4, cy)}Z" fill="${lighten(acc, 0.4)}" stroke="${darken(acc, 0.3)}" stroke-width="1.4"/>`);
    }
    mid.push(`<path d="M${pt(bx, by - 4)} L${pt(bx + 5, by + 3)} L${pt(bx, by + 10)} L${pt(bx - 5, by + 3)}Z" fill="${lighten(acc, 0.4)}" stroke="${darken(acc, 0.3)}" stroke-width="1.4"/>`);
  }
  if (extras.has('collar')) {
    mid.push(`<path d="M${pt(hx - hr * 0.75, hy + hr * 0.85)} Q${pt(hx, hy + hr * 1.25)} ${pt(hx + hr * 0.75, hy + hr * 0.85)}" fill="none" stroke="${darken(sub, 0.3)}" stroke-width="4"/>`);
    for (const s of [-0.5, 0, 0.5]) mid.push(`<path d="M${pt(hx + s * hr - 2, hy + hr * (1.02 - Math.abs(s) * 0.2))} l2 5 l2 -5Z" fill="#ddd" stroke="${line}" stroke-width="1"/>`);
  }
  if (extras.has('claws')) {
    for (const s of [-1, 1]) {
      const cx = bx + s * brx * 1.45, cy = by - bry * 0.4;
      mid.push(`<path d="M${pt(bx + s * brx * 0.9, by)} Q${pt(bx + s * brx * 1.2, by + 2)} ${pt(cx, cy + 6)}" fill="none" stroke="${line}" stroke-width="5"/>`,
        `<path d="M${pt(cx, cy + 6)} Q${pt(cx + s * 12, cy)} ${pt(cx + s * 4, cy - 10)} L${pt(cx + s * 1, cy - 3)} L${pt(cx - s * 4, cy - 9)} Q${pt(cx - s * 7, cy + 2)} ${pt(cx, cy + 6)}Z" fill="${fillB}" ${stroke}/>`);
    }
  }

  // ---- 頭 ----
  if (def.body !== 'blob') {
    if (def.ears && ['pointy', 'round', 'horns', 'fins', 'smallHorns', 'antlers', 'beetle'].includes(def.ears)) back.push(...drawEars(def.ears, L, st, main, sub, acc, horn, stroke));
    if (def.ears === 'waterHair' || def.ears === 'leafHair') back.push(drawHair(def.ears, L, main, sub, stroke));
    mid.push(def.body === 'golem'
      ? `<rect x="${n(hx - hr)}" y="${n(hy - hr * 0.9)}" width="${n(hr * 2)}" height="${n(hr * 1.8)}" rx="${n(hr * 0.4)}" fill="${fillB}" ${stroke}/>`
      : `<circle cx="${n(hx)}" cy="${n(hy)}" r="${n(hr)}" fill="${fillB}" ${stroke}/>`);
    // 口のまわり（獣は鼻先を明るく）
    if (def.body === 'beast' && def.mouth !== 'beak') front.push(`<ellipse cx="${n(hx)}" cy="${n(hy + hr * 0.45)}" rx="${n(hr * 0.48)}" ry="${n(hr * 0.32)}" fill="${lighten(sub, 0.45)}" opacity=".9"/>`);
    if (def.ears === 'helmet') front.push(...drawHelmet(L, main, sub, acc, stroke, fillB));
    if (def.ears === 'hood') front.push(`<path d="M${pt(hx - hr * 1.2, hy + hr * 0.9)} Q${pt(hx - hr * 1.3, hy - hr * 1.5)} ${pt(hx, hy - hr * 1.35)} Q${pt(hx + hr * 1.3, hy - hr * 1.5)} ${pt(hx + hr * 1.2, hy + hr * 0.9)} Q${pt(hx + hr * 0.8, hy - hr * 0.6)} ${pt(hx, hy - hr * 0.75)} Q${pt(hx - hr * 0.8, hy - hr * 0.6)} ${pt(hx - hr * 1.2, hy + hr * 0.9)}Z" fill="${darken(sub, 0.2)}" ${stroke}/>`);
  }
  if (def.ears === 'crest') {
    for (let i = -1; i <= 1; i++) {
      const cx = hx + i * hr * 0.28, cy = hy - hr * (1.05 + (i === 0 ? 0.15 : 0)) - k * 3;
      back.push(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(hr * 0.15)}" ry="${n(hr * 0.42 * (0.7 + k * 0.4))}" fill="${i ? sub : acc}" ${stroke} transform="rotate(${i * 22} ${n(cx)} ${n(cy + hr * 0.3)})"/>`);
    }
  }
  if (def.ears === 'lure') {
    const tx = hx + hr * 0.2, ty = def.body === 'blob' ? hy - hr * 0.9 : hy - hr;
    back.push(`<path d="M${pt(tx, ty)} Q${pt(tx + 4, ty - 16 * k)} ${pt(tx + 14 * k, ty - 14 * k)}" fill="none" stroke="${line}" stroke-width="2"/>`);
    front.push(`<circle cx="${n(tx + 14 * k)}" cy="${n(ty - 14 * k + 3)}" r="${n(3 + 2 * k)}" fill="${acc}" stroke="#fff" stroke-width="1.2"/><circle cx="${n(tx + 14 * k)}" cy="${n(ty - 14 * k + 3)}" r="${n(7 * k)}" fill="url(#${uid}a)"/>`);
  }
  if (def.ears === 'stalks') {
    for (const s of [-1, 1]) back.push(`<path d="M${pt(hx + s * 6, hy - hr * 0.5)} L${pt(hx + s * 9, hy - hr * 1.3)}" stroke="${line}" stroke-width="3"/><circle cx="${n(hx + s * 9)}" cy="${n(hy - hr * 1.4)}" r="4.5" fill="#fff" ${stroke}/><circle cx="${n(hx + s * 9)}" cy="${n(hy - hr * 1.4)}" r="2.2" fill="#221"/>`);
  }

  // ---- 顔 ----
  if (def.ears !== 'stalks') front.push(...drawEyes(eyes, L, acc, line, def.body === 'blob', st));
  if (st === 'baby' && !o.enemy && eyes !== 'single') for (const s of [-1, 1]) front.push(`<ellipse cx="${n(hx + s * hr * 0.6)}" cy="${n(hy + hr * 0.35)}" rx="${n(hr * 0.15)}" ry="${n(hr * 0.09)}" fill="#ff7aa0" opacity=".55"/>`);
  front.push(drawMouth(def.mouth ?? 'smile', L, line, def.body === 'blob'));

  // ---- 前の飾り ----
  if (extras.has('flowers')) {
    const spots = st === 'baby' ? [[-0.6, -0.75]] : [[-0.65, -0.8], [0.55, -0.9], ...(final ? [[0, -1.1]] : [])];
    for (const [dx, dy] of spots) front.push(flower(hx + dx * hr, hy + dy * hr, 3.2 + k * 1.5, sub, '#ffe27a'));
  }
  if (extras.has('gem')) front.push(`<path d="M${pt(hx, hy - hr * 0.72)} l3.5 4 l-3.5 4 l-3.5 -4Z" fill="${acc}" stroke="#fff" stroke-width="1"/>`);
  if (extras.has('halo')) front.push(`<ellipse cx="${n(hx)}" cy="${n(hy - hr * 1.35)}" rx="${n(hr * 0.7)}" ry="${n(hr * 0.2)}" fill="none" stroke="#ffe27a" stroke-width="3"/><ellipse cx="${n(hx)}" cy="${n(hy - hr * 1.35)}" rx="${n(hr * 0.7)}" ry="${n(hr * 0.2)}" fill="none" stroke="#fff" stroke-width="1" opacity=".8"/>`);
  if (extras.has('crown')) {
    const cy = def.body === 'blob' ? hy - hr * 1.0 : hy - hr * 0.88;
    front.push(`<path d="M${pt(hx - 8, cy)} L${pt(hx - 9, cy - 9)} L${pt(hx - 4, cy - 4)} L${pt(hx, cy - 11)} L${pt(hx + 4, cy - 4)} L${pt(hx + 9, cy - 9)} L${pt(hx + 8, cy)}Z" fill="#ffd04a" stroke="${darken('#ffd04a', 0.5)}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="${n(hx)}" cy="${n(cy - 3)}" r="1.8" fill="${acc}"/>`);
  }
  if (extras.has('spear')) {
    const sx = bx + brx * 1.25;
    front.push(`<path d="M${pt(sx, 92)} L${pt(sx, by - bry * 2.2)}" stroke="#8a6a3a" stroke-width="3"/><path d="M${pt(sx, by - bry * 2.2 - 12)} L${pt(sx + 4, by - bry * 2.2)} L${pt(sx, by - bry * 2.2 + 3)} L${pt(sx - 4, by - bry * 2.2)}Z" fill="#e8eef8" ${stroke}/><circle cx="${n(sx)}" cy="${n(by - bry * 0.2)}" r="3.5" fill="${main}" ${stroke}/>`);
  }

  return `${defs}<g>${back.join('')}${mid.join('')}${front.join('')}</g>`;
}

function flower(x: number, y: number, r: number, petal: string, center: string): string {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    s += `<circle cx="${n(x + Math.cos(a) * r)}" cy="${n(y + Math.sin(a) * r)}" r="${n(r * 0.75)}" fill="${petal}" stroke="${darken(petal, 0.4)}" stroke-width=".8"/>`;
  }
  return `${s}<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.55)}" fill="${center}"/>`;
}

type Layout = (typeof LAYOUT)[EvolutionStage];

function drawWings(type: WingType, L: Layout, st: EvolutionStage, main: string, sub: string, acc: string, stroke: string): string[] {
  const { bx, by, brx, bry, k } = L;
  const out: string[] = [];
  const W = brx * (1.1 + 0.9 * k);
  for (const s of [-1, 1]) {
    if (type === 'bat') {
      const rx = bx + s * brx * 0.45, ry = by - bry * 0.55;
      const tip = [bx + s * W * 1.15, by - bry * (1.3 + k * 0.5)];
      out.push(`<path d="M${pt(rx, ry)} L${pt(tip[0], tip[1])} L${pt(bx + s * W * 1.12, by - bry * 0.1)} Q${pt(bx + s * W * 0.95, by - bry * 0.4)} ${pt(bx + s * W * 0.78, by + bry * 0.05)} Q${pt(bx + s * W * 0.68, by - bry * 0.3)} ${pt(bx + s * W * 0.5, by + bry * 0.2)} Z" fill="${sub}" ${stroke}/>`,
        `<path d="M${pt(rx, ry)} L${pt(tip[0], tip[1])}" stroke="${darken(main, 0.3)}" stroke-width="3"/>`,
        `<path d="M${pt(tip[0] - s * 4, tip[1] + 4)} L${pt(bx + s * W * 0.78, by + bry * 0.05)} M${pt(tip[0] - s * 3, tip[1] + 4)} L${pt(bx + s * W * 1.12, by - bry * 0.1)}" stroke="${darken(sub, 0.35)}" stroke-width="1.2"/>`);
    } else if (type === 'feather') {
      const cnt = st === 'baby' ? 2 : st === 'adult' ? 3 : 4;
      for (let i = cnt - 1; i >= 0; i--) {
        const cx = bx + s * (brx * 0.75 + i * brx * 0.26 * (0.6 + k));
        const cy = by - bry * (0.35 + i * 0.22 * (0.5 + k));
        const fill = i % 2 ? sub : lighten(main, 0.15);
        out.push(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(brx * (0.48 + k * 0.12))}" ry="${n(bry * 0.2)}" fill="${fill}" ${stroke} transform="rotate(${n(s * (-30 - i * 14))} ${n(cx)} ${n(cy)})"/>`);
      }
    } else if (type === 'insect') {
      const cx = bx + s * brx * 1.1, cy = by - bry * 0.9;
      out.push(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(brx * 0.55)}" ry="${n(bry * 0.8)}" fill="${lighten(acc, 0.5)}" opacity=".75" ${stroke} transform="rotate(${s * 30} ${n(cx)} ${n(cy)})"/>`,
        `<ellipse cx="${n(cx - s * 2)}" cy="${n(cy + bry * 0.9)}" rx="${n(brx * 0.35)}" ry="${n(bry * 0.5)}" fill="${lighten(acc, 0.5)}" opacity=".75" ${stroke} transform="rotate(${s * -20} ${n(cx)} ${n(cy + bry * 0.9)})"/>`);
    }
  }
  return out;
}

function drawTail(type: TailType, L: Layout, main: string, sub: string, acc: string, stroke: string, fillB: string): string {
  const { bx, by, brx, bry, k } = L;
  const x0 = bx + brx * 0.5;
  switch (type) {
    case 'dragon': {
      const tip = [bx + brx * (1.45 + k * 0.2), by - bry * (0.6 + k * 0.5)];
      return `<path d="M${pt(x0, by + bry * 0.05)} C${pt(bx + brx * 1.5, by + bry * 0.7)} ${pt(bx + brx * 1.6, by - bry * 0.1)} ${pt(tip[0], tip[1])} C${pt(bx + brx * 1.3, by - bry * 0.1)} ${pt(bx + brx * 1.2, by + bry * 0.4)} ${pt(x0, by + bry * 0.6)}Z" fill="${fillB}" ${stroke}/>`
        + `<path d="M${pt(tip[0], tip[1] - 7)} L${pt(tip[0] + 5, tip[1] + 1)} L${pt(tip[0], tip[1] + 4)} L${pt(tip[0] - 5, tip[1] + 1)}Z" fill="${sub}" ${stroke}/>`;
    }
    case 'fluffy': {
      const cx = bx + brx * 1.05, cy = by - bry * 0.35;
      return `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(brx * 0.42)}" ry="${n(bry * 0.95)}" fill="${fillB}" ${stroke} transform="rotate(28 ${n(cx)} ${n(cy)})"/>`
        + `<ellipse cx="${n(cx + 3)}" cy="${n(cy - bry * 0.55)}" rx="${n(brx * 0.22)}" ry="${n(bry * 0.35)}" fill="${lighten(sub, 0.4)}" transform="rotate(28 ${n(cx)} ${n(cy)})"/>`;
    }
    case 'flame': {
      const cx = bx + brx * 1.05, cy = by - bry * 0.2, h = bry * (1.2 + k * 0.6);
      return `<path d="M${pt(cx - 5, cy + bry * 0.6)} Q${pt(cx - 10, cy - h * 0.3)} ${pt(cx + 2, cy - h)} Q${pt(cx + 1, cy - h * 0.4)} ${pt(cx + 9, cy - h * 0.6)} Q${pt(cx + 12, cy)} ${pt(cx + 3, cy + bry * 0.6)}Z" fill="${acc}" ${stroke}/>`
        + `<path d="M${pt(cx - 1, cy + bry * 0.4)} Q${pt(cx - 3, cy - h * 0.2)} ${pt(cx + 2, cy - h * 0.6)} Q${pt(cx + 6, cy)} ${pt(cx + 2, cy + bry * 0.4)}Z" fill="${lighten(acc, 0.5)}"/>`;
    }
    case 'fish': {
      const cx = bx + brx * 1.2, cy = by + bry * 0.3;
      return `<path d="M${pt(bx + brx * 0.7, by + bry * 0.4)} L${pt(cx + 8, cy - 9)} Q${pt(cx + 3, cy)} ${pt(cx + 8, cy + 9)}Z" fill="${sub}" ${stroke}/>`;
    }
    case 'tuft': {
      const cx = bx + brx * 1.35, cy = by - bry * 0.7;
      return `<path d="M${pt(x0, by + bry * 0.3)} Q${pt(bx + brx * 1.4, by + bry * 0.3)} ${pt(cx, cy)}" fill="none" stroke="${main}" stroke-width="3.5"/>`
        + `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(4 + k * 2)}" fill="${sub}" ${stroke}/>`;
    }
    case 'feathers': {
      let s = '';
      for (const a of [-20, 0, 20]) {
        const cx = bx + brx * 0.9, cy = by + bry * 0.55;
        s += `<ellipse cx="${n(cx + 6)}" cy="${n(cy)}" rx="${n(brx * 0.55)}" ry="${n(bry * 0.14)}" fill="${a ? sub : acc}" ${stroke} transform="rotate(${a - 15} ${n(cx)} ${n(cy)})"/>`;
      }
      return s;
    }
    default:
      return '';
  }
}

function drawEars(type: EarType, L: Layout, st: EvolutionStage, main: string, sub: string, acc: string, horn: string, stroke: string): string[] {
  const { hx, hy, hr, k } = L;
  const out: string[] = [];
  void acc;
  for (const s of [-1, 1]) {
    switch (type) {
      case 'pointy': {
        const len = 1.3 + k * 0.25;
        out.push(`<path d="M${pt(hx + s * hr * 0.2, hy - hr * 0.9)} L${pt(hx + s * hr * 0.85, hy - hr * len)} L${pt(hx + s * hr * 0.9, hy - hr * 0.35)}Z" fill="${main}" ${stroke}/>`,
          `<path d="M${pt(hx + s * hr * 0.4, hy - hr * 0.8)} L${pt(hx + s * hr * 0.8, hy - hr * (len - 0.2))} L${pt(hx + s * hr * 0.8, hy - hr * 0.5)}Z" fill="${lighten(sub, 0.3)}"/>`);
        break;
      }
      case 'round':
        out.push(`<circle cx="${n(hx + s * hr * 0.72)}" cy="${n(hy - hr * 0.72)}" r="${n(hr * 0.36)}" fill="${main}" ${stroke}/>`,
          `<circle cx="${n(hx + s * hr * 0.72)}" cy="${n(hy - hr * 0.72)}" r="${n(hr * 0.18)}" fill="${lighten(sub, 0.3)}"/>`);
        break;
      case 'horns':
      case 'smallHorns': {
        const L2 = type === 'smallHorns' ? 0.45 : 0.25 + k * k * 1.05;
        // 根元から外側へ反り返る角
        out.push(`<path d="M${pt(hx + s * hr * 0.3, hy - hr * 0.82)} Q${pt(hx + s * hr * 0.45, hy - hr * (1.05 + L2 * 0.7))} ${pt(hx + s * hr * (1.0 + L2 * 0.55), hy - hr * (1.0 + L2 * 0.75))} Q${pt(hx + s * hr * 0.85, hy - hr * 0.95)} ${pt(hx + s * hr * 0.7, hy - hr * 0.6)}Z" fill="${horn}" ${stroke}/>`);
        if (type === 'horns' && st !== 'baby') out.push(`<path d="M${pt(hx + s * hr * 0.92, hy - hr * 0.45)} L${pt(hx + s * hr * 1.35, hy - hr * 0.55)} L${pt(hx + s * hr * 0.98, hy - hr * 0.18)}Z" fill="${sub}" ${stroke}/>`);
        break;
      }
      case 'fins':
        out.push(`<path d="M${pt(hx + s * hr * 0.85, hy - hr * 0.35)} L${pt(hx + s * hr * (1.5 + k * 0.3), hy - hr * (0.9 + k * 0.3))} Q${pt(hx + s * hr * 1.35, hy - hr * 0.1)} ${pt(hx + s * hr * (1.5 + k * 0.2), hy + hr * 0.45)} L${pt(hx + s * hr * 0.9, hy + hr * 0.2)}Z" fill="${sub}" ${stroke}/>`,
          `<path d="M${pt(hx + s * hr * 0.95, hy - hr * 0.1)} L${pt(hx + s * hr * 1.35, hy - hr * 0.5)} M${pt(hx + s * hr * 0.95, hy + hr * 0.05)} L${pt(hx + s * hr * 1.35, hy + hr * 0.2)}" stroke="${darken(sub, 0.3)}" stroke-width="1"/>`);
        break;
      case 'antlers': {
        const t = hy - hr * (1.3 + k * 0.6);
        out.push(`<path d="M${pt(hx + s * hr * 0.35, hy - hr * 0.8)} L${pt(hx + s * hr * 0.65, t)} M${pt(hx + s * hr * 0.5, hy - hr * (1.05 + k * 0.3))} L${pt(hx + s * hr * 1.0, hy - hr * (1.2 + k * 0.4))} M${pt(hx + s * hr * 0.6, t + 4)} L${pt(hx + s * hr * 0.35, t - 2)}" fill="none" stroke="${darken(sub, 0.35)}" stroke-width="3.2" stroke-linecap="round"/>`);
        break;
      }
      case 'beetle':
        if (s === 1) out.push(`<path d="M${pt(hx - 4, hy - hr * 0.7)} Q${pt(hx - 6, hy - hr * 1.8)} ${pt(hx, hy - hr * 2.1)} Q${pt(hx + 9, hy - hr * 2.0)} ${pt(hx + 7, hy - hr * 1.7)} Q${pt(hx + 2, hy - hr * 1.6)} ${pt(hx + 4, hy - hr * 0.7)}Z" fill="${horn}" ${stroke}/>`);
        break;
      default:
        break;
    }
  }
  return out;
}

function drawHair(type: 'waterHair' | 'leafHair', L: Layout, main: string, sub: string, stroke: string): string {
  const { hx, hy, hr } = L;
  const fill = type === 'waterHair' ? lighten(sub, 0.1) : '#5fbf4a';
  let s = `<path d="M${pt(hx - hr * 1.05, hy + hr * 0.9)} Q${pt(hx - hr * 1.4, hy - hr * 1.2)} ${pt(hx, hy - hr * 1.25)} Q${pt(hx + hr * 1.4, hy - hr * 1.2)} ${pt(hx + hr * 1.05, hy + hr * 0.9)} Q${pt(hx + hr * 1.3, hy + hr * 1.6)} ${pt(hx + hr * 0.6, hy + hr * 1.5)} L${pt(hx - hr * 0.6, hy + hr * 1.5)} Q${pt(hx - hr * 1.3, hy + hr * 1.6)} ${pt(hx - hr * 1.05, hy + hr * 0.9)}Z" fill="${fill}" ${stroke}/>`;
  if (type === 'leafHair') for (const sx of [-1, 1]) s += `<path d="M${pt(hx + sx * hr * 0.6, hy - hr * 1.05)} q${n(sx * 8)} -8 ${n(sx * 12)} -2 q${n(-sx * 6)} 6 ${n(-sx * 12)} 2Z" fill="#7fd05a" ${stroke}/>`;
  if (type === 'waterHair') s += `<path d="M${pt(hx, hy - hr * 1.25)} Q${pt(hx + 4, hy - hr * 1.7)} ${pt(hx + 1, hy - hr * 1.9)} Q${pt(hx - 3, hy - hr * 1.6)} ${pt(hx, hy - hr * 1.25)}Z" fill="${fill}" ${stroke}/>`;
  void main;
  return s;
}

function drawHelmet(L: Layout, main: string, sub: string, acc: string, stroke: string, fillB: string): string[] {
  const { hx, hy, hr } = L;
  return [
    `<path d="M${pt(hx - hr * 1.05, hy + hr * 0.1)} Q${pt(hx - hr * 1.1, hy - hr * 1.15)} ${pt(hx, hy - hr * 1.15)} Q${pt(hx + hr * 1.1, hy - hr * 1.15)} ${pt(hx + hr * 1.05, hy + hr * 0.1)} L${pt(hx + hr * 0.75, hy - hr * 0.2)} L${pt(hx - hr * 0.75, hy - hr * 0.2)}Z" fill="${fillB}" ${stroke}/>`,
    `<path d="M${pt(hx, hy - hr * 1.15)} Q${pt(hx + hr * 0.4, hy - hr * 2.0)} ${pt(hx + hr * 1.1, hy - hr * 1.7)} Q${pt(hx + hr * 0.5, hy - hr * 1.5)} ${pt(hx + 2, hy - hr * 1.1)}Z" fill="${acc}" ${stroke}/>`,
    `<path d="M${pt(hx, hy - hr * 1.1)} L${pt(hx, hy - hr * 0.25)}" stroke="${lighten(sub, 0.2)}" stroke-width="2"/>`,
    `<path d="M${pt(hx - hr * 1.0, hy - hr * 0.1)} l${n(hr * 0.25)} ${n(hr * 0.9)} M${pt(hx + hr * 1.0, hy - hr * 0.1)} l${n(-hr * 0.25)} ${n(hr * 0.9)}" stroke="${darken(main, 0.4)}" stroke-width="3"/>`,
  ];
}

function drawEyes(type: EyeType, L: Layout, acc: string, line: string, blob: boolean, st: EvolutionStage): string[] {
  const { hx, hy, hr } = L;
  const ey = blob ? hy + hr * 0.2 : hy + hr * 0.02;
  const dx = hr * (blob ? 0.45 : 0.4);
  const r = hr * (st === 'baby' ? 0.22 : 0.19);
  const out: string[] = [];
  const pupil = (x: number, y: number, rr: number, color = '#1e1630') =>
    `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rr)}" ry="${n(rr * 1.15)}" fill="${color}"/><circle cx="${n(x - rr * 0.35)}" cy="${n(y - rr * 0.45)}" r="${n(rr * 0.38)}" fill="#fff"/><circle cx="${n(x + rr * 0.35)}" cy="${n(y + rr * 0.4)}" r="${n(rr * 0.16)}" fill="#fff" opacity=".8"/>`;
  switch (type) {
    case 'cute':
      for (const s of [-1, 1]) out.push(pupil(hx + s * dx, ey, r));
      break;
    case 'gentle':
      for (const s of [-1, 1]) out.push(`<path d="M${pt(hx + s * dx - r, ey + r * 0.1)} Q${pt(hx + s * dx, ey - r * 1.1)} ${pt(hx + s * dx + r, ey + r * 0.1)}" fill="none" stroke="#1e1630" stroke-width="2.4" stroke-linecap="round"/>`);
      break;
    case 'cool':
      for (const s of [-1, 1]) {
        const x = hx + s * dx;
        out.push(`<ellipse cx="${n(x)}" cy="${n(ey)}" rx="${n(r * 0.95)}" ry="${n(r * 0.9)}" fill="#fff" stroke="${line}" stroke-width="1"/>`,
          `<circle cx="${n(x)}" cy="${n(ey + r * 0.1)}" r="${n(r * 0.6)}" fill="${acc}"/><circle cx="${n(x)}" cy="${n(ey + r * 0.1)}" r="${n(r * 0.3)}" fill="#1e1630"/>`,
          `<path d="M${pt(x - r * 1.1, ey - r * 0.35)} L${pt(x + r * 1.1, ey - r * 0.35)}" stroke="${line}" stroke-width="2.4" stroke-linecap="round"/>`);
      }
      break;
    case 'fierce':
    case 'mean':
      for (const s of [-1, 1]) {
        const x = hx + s * dx;
        out.push(`<ellipse cx="${n(x)}" cy="${n(ey)}" rx="${n(r)}" ry="${n(r * 0.85)}" fill="#fff" stroke="${line}" stroke-width="1"/>`,
          `<ellipse cx="${n(x + s * r * 0.15)}" cy="${n(ey + r * 0.1)}" rx="${n(r * 0.45)}" ry="${n(r * 0.7)}" fill="${type === 'mean' ? '#e8303a' : acc}"/><ellipse cx="${n(x + s * r * 0.15)}" cy="${n(ey + r * 0.1)}" rx="${n(r * 0.16)}" ry="${n(r * 0.55)}" fill="#1e1630"/>`,
          `<path d="M${pt(x - s * r * 1.3, ey - r * 1.15)} L${pt(x + s * r * 1.1, ey - r * 0.25)}" stroke="${line}" stroke-width="3" stroke-linecap="round"/>`);
      }
      break;
    case 'single': {
      const R = hr * 0.42;
      out.push(`<circle cx="${n(hx)}" cy="${n(ey)}" r="${n(R)}" fill="#fff" stroke="${line}" stroke-width="1.5"/>`,
        `<circle cx="${n(hx)}" cy="${n(ey)}" r="${n(R * 0.62)}" fill="${acc}"/><ellipse cx="${n(hx)}" cy="${n(ey)}" rx="${n(R * 0.18)}" ry="${n(R * 0.5)}" fill="#1e1630"/><circle cx="${n(hx - R * 0.3)}" cy="${n(ey - R * 0.35)}" r="${n(R * 0.18)}" fill="#fff"/>`);
      break;
    }
    case 'many':
      for (const [x, y, rr] of [[-dx, 0, r * 0.9], [dx, 0, r], [0, -r * 1.7, r * 0.7], [dx * 1.6, -r * 1.3, r * 0.5]] as const) {
        out.push(`<circle cx="${n(hx + x)}" cy="${n(ey + y)}" r="${n(rr)}" fill="#fff" stroke="${line}" stroke-width="1"/><circle cx="${n(hx + x)}" cy="${n(ey + y)}" r="${n(rr * 0.55)}" fill="${acc}"/><circle cx="${n(hx + x)}" cy="${n(ey + y)}" r="${n(rr * 0.25)}" fill="#1e1630"/>`);
      }
      break;
    case 'glow':
      for (const s of [-1, 1]) out.push(`<ellipse cx="${n(hx + s * dx)}" cy="${n(ey)}" rx="${n(r * 1.2)}" ry="${n(r * 0.8)}" fill="${acc}" opacity=".5"/><ellipse cx="${n(hx + s * dx)}" cy="${n(ey)}" rx="${n(r * 0.75)}" ry="${n(r * 0.5)}" fill="#fff"/>`);
      break;
  }
  return out;
}

function drawMouth(type: MouthType, L: Layout, line: string, blob: boolean): string {
  const { hx, hy, hr } = L;
  const my = hy + hr * (blob ? 0.7 : 0.45);
  const w = hr * 0.22;
  switch (type) {
    case 'smile':
      // 口を少しあけた笑顔
      return `<path d="M${pt(hx - w, my - 1)} Q${pt(hx, my + w * 1.3)} ${pt(hx + w, my - 1)}Z" fill="#8a2a3a" stroke="${line}" stroke-width="1.6" stroke-linejoin="round"/>`
        + `<path d="M${pt(hx - w * 0.45, my + w * 0.45)} Q${pt(hx, my + w * 0.2)} ${pt(hx + w * 0.45, my + w * 0.45)} Q${pt(hx, my + w * 0.75)} ${pt(hx - w * 0.45, my + w * 0.45)}Z" fill="#ff8a9a"/>`;
    case 'calm':
      return `<path d="M${pt(hx - w * 0.7, my)} Q${pt(hx, my + 2.5)} ${pt(hx + w * 0.7, my)}" fill="none" stroke="${line}" stroke-width="1.6" stroke-linecap="round"/>`;
    case 'fang':
      return `<path d="M${pt(hx - w * 1.2, my - 1)} Q${pt(hx, my + 4)} ${pt(hx + w * 1.2, my - 1)}" fill="#7a2030" stroke="${line}" stroke-width="1.8" stroke-linejoin="round"/>`
        + `<path d="M${pt(hx - w * 0.8, my)} l1.3 3.2 l1.3 -3 M${pt(hx + w * 0.8, my)} l-1.3 3.2 l-1.3 -3" fill="#fff" stroke="${line}" stroke-width=".7"/>`;
    case 'beak':
      return `<path d="M${pt(hx - w * 1.1, my - 3)} L${pt(hx + w * 1.1, my - 3)} L${pt(hx, my + 4)}Z" fill="#f5a63a" stroke="${darken('#f5a63a', 0.5)}" stroke-width="1.4" stroke-linejoin="round"/>`;
    case 'grin':
      return `<path d="M${pt(hx - w * 1.6, my - 2)} Q${pt(hx, my + 6)} ${pt(hx + w * 1.6, my - 2)} Z" fill="#2a0c18" stroke="${line}" stroke-width="1.6"/>`
        + `<path d="M${pt(hx - w * 1.2, my - 1)} l2 3 l2 -3 l2 3 l2 -3 l2 3 l2 -3" fill="none" stroke="#fff" stroke-width="1"/>`;
    default:
      return '';
  }
}
