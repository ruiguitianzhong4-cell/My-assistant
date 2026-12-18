// 炎竜ヴォルグ（高品質イラスト）。左向き・斜め前から見た構図。
// 姿：baby 幼体／adult 成体／final 0 覇炎竜・1 烈火竜・2 竜騎王。
// 1枚＝1つの姿。背景透過。scripts/make-art.mjs で PNG にする。

import { Paint, curve, tube, tf, f, darken, lighten, mix, type Pt } from './paint';

import type { HqForm as VolgForm } from './index';

interface Pal { body: string; belly: string; horn: string; membrane: string; eye: string; fire: [string, string, string]; armor?: string }

const PAL: Record<VolgForm, Pal> = {
  baby: { body: '#d8452a', belly: '#f6c27a', horn: '#efe0c4', membrane: '#b8341f', eye: '#ffd84a', fire: ['#ff4a12', '#ff9a1a', '#fff2a0'] },
  adult: { body: '#c9381f', belly: '#f0b060', horn: '#eadcc0', membrane: '#9e2418', eye: '#ffd23a', fire: ['#ff3a0a', '#ff8a12', '#ffe680'] },
  final_0: { body: '#b4261a', belly: '#e89a48', horn: '#e6d4b0', membrane: '#7e160f', eye: '#ffe03a', fire: ['#ff2a08', '#ff7a10', '#ffe060'] },
  final_1: { body: '#e0501e', belly: '#ffc874', horn: '#fff0c8', membrane: '#ff6a1a', eye: '#fff4a0', fire: ['#ff5a10', '#ffb020', '#fffbd0'] },
  final_2: { body: '#a82418', belly: '#e8a650', horn: '#f4e4bc', membrane: '#6e1410', eye: '#ffe86a', fire: ['#ff3a10', '#ff9a20', '#fff0a0'], armor: '#e2a83a' },
};

/** 形ごとの骨組み（512 の座標） */
interface Rig {
  /** 体（胴）の骨：腰 → 胸 */
  torso: [number, number, number][];
  neck: [number, number, number][];
  /** 頭のつけ根・回転・大きさ */
  head: [number, number, number, number];
  jaw: number;
  tail: [number, number, number][];
  /** 前足（手前）：肩・ひじ・手首 */
  armN: [number, number, number][];
  armF: [number, number, number][];
  legN: [number, number, number][];
  legF: [number, number, number][];
  /** 翼：肩・手首・指先（手前の翼） */
  wingN?: { root: [number, number]; wrist: [number, number]; tips: [number, number][] };
  wingF?: { root: [number, number]; wrist: [number, number]; tips: [number, number][] };
  hornLen: number;
  /** 背中のとげの数 */
  spines: number;
}

const RIG: Record<'baby' | 'adult' | 'final', Rig> = {
  baby: {
    torso: [[300, 392, 70], [268, 340, 66], [244, 300, 50]],
    neck: [[240, 300, 42], [224, 268, 38], [214, 246, 36]],
    head: [214, 222, 6, 1.45],
    jaw: 10,
    tail: [[338, 420, 40], [392, 446, 30], [440, 432, 21], [462, 396, 13], [456, 362, 6], [440, 346, 0]],
    armN: [[226, 330, 21], [206, 378, 17], [196, 416, 15]],
    armF: [[268, 326, 17], [276, 372, 14], [262, 402, 12]],
    legN: [[318, 400, 44], [290, 440, 28], [262, 456, 18]],
    legF: [[262, 420, 30], [236, 448, 20], [214, 458, 15]],
    wingN: { root: [290, 290], wrist: [336, 238], tips: [[372, 222], [384, 262], [364, 296], [326, 312]] },
    hornLen: 0.5,
    spines: 4,
  },
  adult: {
    torso: [[318, 372, 62], [276, 306, 64], [244, 262, 50]],
    neck: [[244, 262, 40], [222, 210, 32], [208, 168, 28], [200, 146, 27]],
    head: [196, 134, 10, 1.3],
    jaw: 18,
    tail: [[352, 404, 38], [412, 438, 28], [462, 418, 19], [484, 372, 12], [474, 326, 6], [452, 300, 0]],
    armN: [[226, 290, 22], [196, 336, 17], [170, 324, 14]],
    armF: [[268, 288, 18], [282, 334, 14], [262, 356, 12]],
    legN: [[328, 382, 42], [354, 428, 24], [328, 458, 16], [306, 472, 13]],
    legF: [[266, 404, 28], [250, 446, 18], [226, 466, 13]],
    wingN: { root: [280, 232], wrist: [356, 120], tips: [[452, 84], [478, 168], [452, 238], [388, 270]] },
    wingF: { root: [248, 226], wrist: [250, 96], tips: [[200, 30], [150, 64], [150, 130], [196, 190]] },
    hornLen: 0.85,
    spines: 7,
  },
  final: {
    torso: [[326, 366, 74], [276, 292, 78], [236, 238, 58]],
    neck: [[236, 240, 46], [212, 186, 37], [200, 140, 31], [196, 116, 30]],
    head: [190, 104, 14, 1.4],
    jaw: 28,
    tail: [[362, 404, 44], [424, 440, 32], [474, 414, 22], [496, 360, 13], [482, 310, 6], [456, 282, 0]],
    armN: [[218, 274, 27], [180, 328, 20], [146, 306, 17]],
    armF: [[266, 270, 22], [288, 324, 17], [266, 352, 14]],
    legN: [[332, 384, 50], [366, 432, 28], [338, 464, 19], [310, 478, 15]],
    legF: [[262, 404, 32], [246, 448, 21], [218, 470, 15]],
    wingN: { root: [282, 212], wrist: [378, 70], tips: [[498, 14], [530, 124], [508, 228], [420, 270]] },
    wingF: { root: [244, 204], wrist: [246, 50], tips: [[196, -30], [128, 4], [112, 84], [170, 168]] },
    hornLen: 1.15,
    spines: 9,
  },
};

const pick = (form: VolgForm): Rig => RIG[form.startsWith('final') ? 'final' : (form as 'baby' | 'adult')];

/** ベジェの途中の点 */
const lerp = (a: readonly number[], b: readonly number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as const;

export function volgSvg(form: VolgForm, size = 512, skinBody?: string): string {
  const pal = { ...PAL[form], ...(skinBody ? { body: skinBody, membrane: darken(skinBody, 0.25) } : {}) };
  const rig = pick(form);
  const fin = form.startsWith('final');
  const route = fin ? Number(form.slice(-1)) : -1;
  const p = new Paint(`v${form.replace('_', '')}`);
  const [fr, fo, fy] = pal.fire;
  const rim = lighten(fo, 0.15);
  const scaleTex = p.scales(pal.body, fin ? 13 : 15, -20);
  const scaleTexFar = p.scales(darken(pal.body, 0.3), 13, -20);
  const bellyTex = p.scales(pal.belly, 24, 0, 'plate');

  // ---------- 背景の光（属性の気配） ----------
  p.group('class="bg"', () => {
    p.add(`<ellipse cx="300" cy="478" rx="${fin ? 200 : 160}" ry="${fin ? 30 : 24}" fill="${p.rad([[0, fy, 0.6], [0.4, fr, 0.3], [1, fr, 0]])}"/>`);
  });
  // 足元の溶岩の照り返しと影
  p.add(`<ellipse cx="300" cy="476" rx="${fin ? 150 : 120}" ry="14" fill="#1a0505" opacity=".55" filter="url(#${p.uid}bl2)"/>`);

  // ---------- 炎のたてがみ・背後の炎（覇炎竜・烈火竜） ----------
  const fireTongue = (x: number, y: number, h: number, w: number, lean: number) =>
    curve([[x - w / 2, y, 1], [x - w * 0.45, y - h * 0.35], [x - w * 0.1 + lean * 0.3, y - h * 0.7], [x + lean, y - h, 1], [x + w * 0.25 + lean * 0.4, y - h * 0.55], [x + w / 2, y - h * 0.2], [x + w / 2, y, 1]]);
  const fireBlob = (draw: (k: number) => string, big = 1) => {
    p.group(`filter="url(#${p.uid}fire)" opacity=".93"`, () => {
      p.fill(draw(1), fr, 1);
      p.fill(draw(0.72), fo, 1);
      p.fill(draw(0.42), fy, 1);
    });
    p.glow(draw(1.1), fo, big > 1 ? 4 : 3, 0.55);
  };

  // ---------- ここから体（外形線をつける） ----------
  const bodyStart = p.mark();
  // ---------- 奥の翼 ----------
  const wing = (w: NonNullable<Rig['wingF']>, far: boolean) => {
    const { root, wrist, tips } = w;
    const memb = far ? darken(pal.membrane, 0.35) : pal.membrane;
    // 膜のふち：指先の間が内側へたわむ
    const pts: Pt[] = [[root[0], root[1], 1], [wrist[0], wrist[1], 1]];
    for (let i = 0; i < tips.length; i++) {
      const t = tips[i];
      pts.push([t[0], t[1], 1]);
      const nx = tips[i + 1] ?? [root[0] + 6, root[1] + 46];
      const m = lerp(t, nx, 0.5), c = lerp(m, wrist, 0.22);
      pts.push([c[0], c[1]]);
    }
    const d = curve(pts, true, 0.9);
    if (route === 1 && !far) p.glow(d, fo, 4, 0.7);
    // 膜：根元が暗く、ふちが透けて明るい（炎で照らされる）
    const mg = p.rad([[0, darken(memb, 0.45)], [0.55, memb], [1, lighten(memb, route === 1 ? 0.5 : 0.28)]], 0, 0, 0, [wrist[0], wrist[1], Math.hypot(tips[1][0] - wrist[0], tips[1][1] - wrist[1]) * 1.15]);
    p.add(`<path d="${d}" fill="${mg}"/>`);
    p.clip(d, () => {
      // 膜の血管・しわ
      for (const t of tips) {
        const a = lerp(wrist, t, 0.35), b = lerp(root, t, 0.5);
        p.stroke(curve([[a[0], a[1]], [b[0] + 8, b[1] + 6], [lerp(b, t, 0.6)[0], lerp(b, t, 0.6)[1]]], false), darken(memb, 0.5), 1.4, 0.55);
      }
      p.stroke(d, darken(memb, 0.7), 26, 0.5, `transform="translate(-10 12)" filter="url(#${p.uid}bl3)"`);
      if (route === 1 && !far) {
        p.stroke(d, fy, 10, 0.8, `filter="url(#${p.uid}bl2)" style="mix-blend-mode:screen"`);
      }
    });
    p.stroke(d, p.ink, 2.2, 0.9);
    // 骨（腕と指）
    const bone = far ? darken(pal.body, 0.4) : pal.body;
    p.skin(tube([[root[0], root[1], far ? 8 : 11], [lerp(root, wrist, 0.5)[0], lerp(root, wrist, 0.5)[1] - 6, far ? 7 : 9], [wrist[0], wrist[1], far ? 6 : 8]]), bone, { tex: far ? scaleTexFar : scaleTex, texOpacity: 0.4, line: 2, rim: far ? undefined : rim, far });
    for (const t of tips) {
      const m = lerp(wrist, t, 0.5);
      p.skin(tube([[wrist[0], wrist[1], far ? 4.5 : 6], [m[0] + 4, m[1] - 4, far ? 3 : 4], [t[0], t[1], 0.6]]), bone, { line: 1.6, ao: 0.3, far, gloss: 0.3 });
    }
    // 手首の爪
    const cl: Pt[] = [[wrist[0] - 7, wrist[1] + 2], [wrist[0] - 4, wrist[1] - 22, 1], [wrist[0] + 6, wrist[1] - 2]];
    p.skin(curve(cl), pal.horn, { line: 1.6, ao: 0.3, far });
  };
  if (rig.wingF) p.part('wing-far', () => wing(rig.wingF!, true));
  if (rig.wingN) p.part('wing', () => wing(rig.wingN!, false));

  // ---------- 奥の足 ----------
  p.part('legs-far', () => {
    p.skin(tube(rig.legF), pal.body, { tex: scaleTexFar, texOpacity: 0.5, far: true, line: 2.2 });
    const ft = rig.legF[rig.legF.length - 1];
    foot(ft[0], ft[1], ft[2], true);
    p.skin(tube(rig.armF), pal.body, { tex: scaleTexFar, texOpacity: 0.5, far: true, line: 2.2 });
    const hd = rig.armF[rig.armF.length - 1];
    hand(hd[0], hd[1], hd[2], true, 0);
  });

  // ---------- 尾 ----------
  p.part('tail', () => {
    const t = rig.tail;
    const d = tube(t);
    p.skin(d, pal.body, { tex: scaleTex, rim, ao: 0.6 });
    // 尾の腹側（明るい帯）
    const under = tube(t.map(([x, y, r]) => [x + r * 0.15, y + r * 0.55, r * 0.42] as [number, number, number]));
    p.clip(d, () => p.skin(under, pal.belly, { tex: bellyTex, texOpacity: 0.5, line: 0, ao: 0.4, gloss: 0.1 }));
    // 尾の背のとげ
    for (let i = 1; i < t.length - 1; i++) {
      const [x, y, r] = t[i];
      const back = lerp(t[i], t[i + 1], 0.5);
      spikeAt(x - r * 0.3, y - r * 0.85, -100 + i * 12, r * 0.9, r * 0.55);
      void back;
    }
    const tip = t[t.length - 1];
    if (form === 'final_1' || form === 'final_0') fireBlob(k => fireTongue(tip[0], tip[1] + 8, 70 * k, 40 * k, 14), 2);
    else if (form === 'baby') fireBlob(k => fireTongue(tip[0], tip[1] + 6, 40 * k, 26 * k, 6));
    else {
      // 槍の穂先のような尾の先
      const blade: Pt[] = [[tip[0] - 14, tip[1] + 10], [tip[0] - 4, tip[1] - 30, 1], [tip[0] + 16, tip[1] + 4], [tip[0] + 2, tip[1] + 12, 1]];
      p.skin(curve(blade), form === 'final_2' ? pal.armor! : pal.horn, { line: 2, rim });
    }
  });

  // ---------- 体 ----------
  const torsoD = tube(rig.torso);
  const neckD = tube(rig.neck, false);
  p.part('body', () => {
    // 背中のとげ（胴と首の後ろ）
    const back = [...rig.neck].reverse().concat(rig.torso.slice().reverse()).reverse();
    void back;
    const spineLine: [number, number, number][] = [...rig.torso.slice().reverse(), ...rig.neck.slice(1)];
    for (let i = 0; i < rig.spines; i++) {
      const t = (i + 0.5) / rig.spines;
      const k = t * (spineLine.length - 1), j = Math.min(spineLine.length - 2, Math.floor(k));
      const a = spineLine[j], b = spineLine[j + 1];
      const q = lerp(a, b, k - j);
      const r = a[2] + (b[2] - a[2]) * (k - j);
      const len = r * (fin ? 0.75 : 0.55) * (1 - t * 0.35);
      if (form === 'final_0' || form === 'final_1') {
        fireBlob(kk => fireTongue(q[0] + r * 0.75, q[1] - r * 0.25 + 6, len * 2 * kk, r * 0.9 * kk, 18));
      }
      spikeAt(q[0] + r * 0.72, q[1] - r * 0.4, -40 - t * 40, len, r * 0.5);
    }
    p.skin(torsoD, pal.body, { tex: scaleTex, rim, ao: 0.6, rimW: 7 });
    p.skin(neckD, pal.body, { tex: scaleTex, rim, ao: 0.5 });
    // 胸と首の前の腹板
    const bellyD = tube([
      ...rig.torso.map(([x, y, r]) => [x - r * 0.42, y + r * 0.12, r * 0.55] as [number, number, number]),
    ].reverse());
    const throatD = tube(rig.neck.map(([x, y, r]) => [x - r * 0.45, y + r * 0.12, r * 0.52] as [number, number, number]), false);
    p.clip(torsoD, () => p.skin(bellyD, pal.belly, { tex: bellyTex, texOpacity: 0.7, line: 1.6, ao: 0.45, gloss: 0.35 }));
    p.clip(neckD, () => p.skin(throatD, pal.belly, { tex: bellyTex, texOpacity: 0.7, line: 1.6, ao: 0.4, gloss: 0.35 }));
    // 首と胴のつなぎの影
    const nb = rig.neck[0];
    p.clip(torsoD, () => p.fill(`M${f(nb[0] - 60)} ${f(nb[1] - 40)} q60 -20 120 0 l0 30 q-60 20 -120 0Z`, darken(pal.body, 0.6), 0.35, `filter="url(#${p.uid}bl2)"`));
    // 溶岩のひび（最終・覇炎竜と竜騎王）
    if (fin) {
      const [hx, hy] = [rig.torso[1][0], rig.torso[1][1]];
      const cr = [
        `M${hx + 20} ${hy - 40} l14 22 l-6 18 l16 20`, `M${hx + 46} ${hy + 10} l-12 16 l10 22`, `M${hx - 2} ${hy + 50} l18 10 l4 18`,
        `M${rig.tail[1][0] - 10} ${rig.tail[1][1] - 18} l16 8 l10 -6`,
      ];
      p.clip(torsoD, () => cr.slice(0, 3).forEach(c => { p.glowLine(c, fo, 6, 1, 0.9); p.stroke(c, fy, 1.6, 1); }));
    }
    if (form === 'final_2') {
      // 胸のよろい：胸の前に段になった金の板（体の線に沿って）
      const [cx, cy, cr2] = rig.torso[2];
      const [mx2, my2, mr2] = rig.torso[1];
      const gold = pal.armor!;
      for (let i = 3; i >= 0; i--) {
        const t = i / 3;
        const x = cx + (mx2 - cx) * t - cr2 * 0.35, y = cy + (my2 - cy) * t + cr2 * 0.1, w = (cr2 + (mr2 - cr2) * t) * 0.62;
        const d = curve([[x - w, y - w * 0.15], [x - w * 0.3, y - w * 0.55], [x + w * 0.7, y - w * 0.42], [x + w * 0.95, y + w * 0.1, 1], [x + w * 0.1, y + w * 0.5], [x - w * 0.9, y + w * 0.35, 1]]);
        p.clip(torsoD, () => {
          p.skin(d, darken(gold, 0.08 * i), { line: 2, rim: '#fff2b0', gloss: 0.55, ao: 0.45 });
          p.stroke(curve([[x - w * 0.8, y + w * 0.05], [x, y - w * 0.15], [x + w * 0.75, y - w * 0.05]], false), '#6a3a08', 1.6, 0.6);
        });
      }
      p.circle(cx - cr2 * 0.3, cy + cr2 * 0.05, 9, p.rad([[0, '#fff'], [0.3, '#ff6a3a'], [1, '#7a0a0a']]));
      p.glow(`M${f(cx - cr2 * 0.3 - 14)} ${f(cy + cr2 * 0.05)} a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0`, '#ff6a3a', 2, 0.7);
    }
  });

  // ---------- 手前の足 ----------
  p.part('legs', () => {
    const leg = rig.legN;
    // 太もも：大きな筋肉のかたまり
    const thigh: Pt[] = [[leg[0][0] - leg[0][2] * 0.9, leg[0][1] - leg[0][2] * 0.5], [leg[0][0] + leg[0][2] * 0.3, leg[0][1] - leg[0][2] * 1.05],
      [leg[0][0] + leg[0][2] * 1.0, leg[0][1] - leg[0][2] * 0.2], [leg[1][0] + leg[1][2] * 0.9, leg[1][1]], [leg[1][0] - leg[1][2] * 0.6, leg[1][1] + leg[1][2] * 0.4]];
    p.skin(tube(leg.slice(1)), pal.body, { tex: scaleTex, rim, ao: 0.55 });
    p.skin(curve(thigh), pal.body, { tex: scaleTex, rim, ao: 0.55, rimW: 6 });
    p.stroke(curve([[leg[0][0] - leg[0][2] * 0.4, leg[0][1] - leg[0][2] * 0.2], [leg[0][0] + leg[0][2] * 0.2, leg[0][1] + leg[0][2] * 0.2], [leg[1][0], leg[1][1] - leg[1][2] * 0.6]], false), darken(pal.body, 0.6), 2, 0.5);
    const ft = leg[leg.length - 1];
    foot(ft[0], ft[1], ft[2], false);
    if (form === 'final_2') {
      // ひざ当て
      const [kx, ky, kr] = leg[1];
      p.skin(curve([[kx - kr, ky - kr * 0.4], [kx, ky - kr * 1.3, 1], [kx + kr * 1.1, ky - kr * 0.2], [kx + kr * 0.2, ky + kr * 0.9]]), pal.armor!, { line: 2, rim: '#fff2b0', gloss: 0.5 });
    }
  });

  // ---------- 頭 ----------
  p.part('head', () => head());

  // ---------- 手前の腕 ----------
  p.part('arms', () => {
    const arm = rig.armN;
    p.skin(tube(arm), pal.body, { tex: scaleTex, rim, ao: 0.5 });
    // 肩の筋肉
    const [sx, sy, sr] = arm[0];
    p.skin(curve([[sx - sr * 1.1, sy + sr * 0.2], [sx - sr * 0.4, sy - sr * 1.05], [sx + sr * 0.9, sy - sr * 0.6], [sx + sr * 0.8, sy + sr * 0.8], [sx - sr * 0.2, sy + sr * 1.2]]), pal.body, { tex: scaleTex, rim, ao: 0.5 });
    if (form === 'final_2') {
      const gold = pal.armor!;
      for (let i = 2; i >= 0; i--) {
        const oy = sy - sr * 0.8 + i * sr * 0.62, w = sr * (1.7 - i * 0.28);
        const plate: Pt[] = [[sx - w * 1.05, oy + sr * 0.45, 1], [sx - w * 0.7, oy - sr * 0.3], [sx, oy - sr * (i === 0 ? 0.85 : 0.45)], [sx + w * 0.75, oy - sr * 0.25], [sx + w * 1.0, oy + sr * 0.4, 1], [sx + w * 0.2, oy + sr * 0.3], [sx - w * 0.5, oy + sr * 0.38]];
        const d = curve(plate);
        p.skin(d, i === 0 ? gold : darken(gold, 0.12 * i), { line: 2.2, rim: '#fff2b0', gloss: 0.6, ao: 0.5 });
        p.clip(d, () => p.stroke(curve([[sx - w * 0.85, oy + sr * 0.2], [sx, oy + sr * 0.02], [sx + w * 0.8, oy + sr * 0.2]], false), '#7a4a10', 2, 0.7));
      }
      spikeAt(sx - sr * 0.2, sy - sr * 1.35, -105, sr * 1.0, sr * 0.45, '#fff0c8');
      spikeAt(sx + sr * 0.6, sy - sr * 1.15, -70, sr * 0.7, sr * 0.38, '#fff0c8');
    } else if (fin) {
      spikeAt(sx - sr * 0.2, sy - sr * 0.9, -115, sr * 0.8, sr * 0.45);
      spikeAt(sx + sr * 0.4, sy - sr * 0.7, -80, sr * 0.6, sr * 0.4);
    }
    const hd = arm[arm.length - 1];
    hand(hd[0], hd[1], hd[2], false, form === 'baby' ? 0 : 1);
    if (form === 'final_1') fireBlob(k => fireTongue(sx, sy - sr * 0.4, 46 * k, 30 * k, 10));
  });

  p.wrapFrom(bodyStart, `<g filter="url(#${p.uid}outline)">`, '</g>');
  // ---------- 火の粉 ----------
  const embers = fin ? 16 : form === 'adult' ? 8 : 4;
  let seed = 17;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < embers; i++) {
    const x = 60 + rnd() * 420, y = 30 + rnd() * 420, r = 1.2 + rnd() * (fin ? 3 : 2.2);
    if (Math.hypot(x - 280, y - 300) < 150) continue;
    p.circle(x, y, r * 2.4, fo, 0.55, `filter="url(#${p.uid}bl1)"`);
    p.circle(x, y, r * 0.8, fy, 0.95);
  }

  // ================= 部品 =================
  function spikeAt(x: number, y: number, deg: number, len: number, w: number, col = pal.horn) {
    const r = (deg * Math.PI) / 180;
    const tx = x + Math.cos(r) * len, ty = y + Math.sin(r) * len;
    const nx = -Math.sin(r) * w / 2, ny = Math.cos(r) * w / 2;
    const c = [x + Math.cos(r + 0.25) * len * 0.55, y + Math.sin(r + 0.25) * len * 0.55];
    p.skin(`M${f(x + nx)} ${f(y + ny)} Q${f(c[0])} ${f(c[1])} ${f(tx)} ${f(ty)} L${f(x - nx)} ${f(y - ny)}Z`, col, { line: 1.6, ao: 0.4, gloss: 0.35, far: false });
  }

  function claw(x: number, y: number, deg: number, len: number, far: boolean) {
    const r = (deg * Math.PI) / 180;
    const tx = x + Math.cos(r) * len, ty = y + Math.sin(r) * len;
    const w = len * 0.42;
    const nx = -Math.sin(r) * w / 2, ny = Math.cos(r) * w / 2;
    const c = [x + Math.cos(r - 0.5) * len * 0.75, y + Math.sin(r - 0.5) * len * 0.75];
    p.skin(`M${f(x + nx)} ${f(y + ny)} Q${f(c[0] + nx)} ${f(c[1] + ny)} ${f(tx)} ${f(ty)} Q${f(c[0])} ${f(c[1])} ${f(x - nx)} ${f(y - ny)}Z`, far ? darken(pal.horn, 0.4) : pal.horn, { line: 1.4, ao: 0.35, gloss: 0.45 });
  }

  function foot(x: number, y: number, r: number, far: boolean) {
    const col = far ? pal.body : pal.body;
    // 足：前へ伸びる3本の指
    for (let i = 2; i >= 0; i--) {
      const ang = 175 - i * 18;
      const a = (ang * Math.PI) / 180;
      const len = r * (2.1 - Math.abs(i - 1) * 0.35);
      const ex = x + Math.cos(a) * len, ey = Math.min(476, y + Math.sin(a) * len + 8);
      p.skin(tube([[x, y, r * 0.75], [ex, ey, r * 0.45]]), col, { tex: far ? scaleTexFar : scaleTex, texOpacity: 0.4, line: 1.8, far, ao: 0.4 });
      claw(ex - r * 0.25, ey + 1, 160 + i * 6, r * 0.9, far);
    }
    p.skin(curve([[x - r * 1.1, y + r * 0.2], [x - r * 0.2, y - r * 1.0], [x + r * 1.0, y - r * 0.2], [x + r * 0.6, y + r * 0.8], [x - r * 0.8, y + r * 0.9]]), col, { tex: far ? scaleTexFar : scaleTex, texOpacity: 0.5, far, line: 2 });
    claw(x + r * 0.7, y + r * 0.2, 60, r * 0.6, far); // 後ろの爪
  }

  function hand(x: number, y: number, r: number, far: boolean, spread: number) {
    // 指を開いた手（spread 1 でつかみかかる）
    const base = far ? 120 : spread ? 150 : 100;
    for (let i = 0; i < 3; i++) {
      const ang = base + (i - 1) * (spread ? 32 : 20);
      const a = (ang * Math.PI) / 180;
      const len = r * (spread ? 1.9 : 1.4);
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      p.skin(tube([[x, y, r * 0.55], [ex, ey, r * 0.38]]), pal.body, { far, line: 1.8, ao: 0.4 });
      claw(ex, ey, ang + (spread ? 18 : 25), r * (spread ? 1.1 : 0.85), far);
    }
    p.skin(curve([[x - r, y], [x, y - r * 0.95], [x + r, y], [x, y + r * 0.9]]), pal.body, { far, tex: far ? scaleTexFar : scaleTex, texOpacity: 0.4, line: 2 });
  }

  function head() {
    const [hx, hy, rot, sc] = rig.head;
    const baby = form === 'baby';
    const jaw = rig.jaw;
    const T = (pts: readonly Pt[], r2 = rot) => tf(pts, hx, hy, r2, sc);
    // 頭の上の形（つけ根が原点、左向き）。幼体は丸く短い鼻先
    const k = baby ? 0.72 : 1; // 鼻先の長さ
    const upper: Pt[] = baby
      ? [[24, -34], [0, -52], [-28, -50], [-50, -38, 1], [-66, -26], [-78, -14], [-80, -2], [-70, 4], [-40, 4], [-12, 6], [10, 14], [28, 2]]
      : [[32, -40], [6, -58], [-20, -56], [-38, -48, 1], [-58, -36], [-88 * k, -28], [-108 * k, -24], [-120 * k, -12, 1], [-112 * k, -1], [-80 * k, -2], [-44, 0], [-14, 4], [12, 16], [34, 4]];
    const lowerLocal: Pt[] = baby
      ? [[8, 4], [-20, 8], [-52, 10], [-64, 14, 1], [-58, 22], [-30, 24], [0, 20], [14, 10]]
      : [[8, 2], [-30, 8], [-70 * k, 10], [-98 * k, 12, 1], [-92 * k, 26], [-60 * k, 32], [-26, 30], [6, 24], [18, 8]];
    const lower = T(lowerLocal, rot + jaw);
    const up = T(upper);
    const upD = curve(up), lowD = curve(lower);
    // 角（奥）
    const hl = rig.hornLen;
    // 角：後ろへ流れてから先が上へ反る。根元が暗く先が象牙色
    const hornSpine = (ox: number, oy: number, r: number, lift: number): [number, number, number][] => {
      const loc: [number, number, number][] = [[ox, oy, r], [ox + 30 * hl, oy - 22 * hl - lift, r * 0.78], [ox + 64 * hl, oy - 32 * hl - lift * 1.4, r * 0.52], [ox + 96 * hl, oy - 26 * hl - lift * 2.2, r * 0.26], [ox + 116 * hl, oy - 8 * hl - lift * 3.4, 0]];
      return loc.map(([x, y, rr]) => { const q = tf([[x, y]], hx, hy, rot, sc)[0]; return [q[0], q[1], rr * sc]; });
    };
    const hornPath = (sp: [number, number, number][]) => tube(sp);
    const hornCol = pal.horn;
    const hornFill = (far: boolean) => p.lin([[0, mix(pal.body, '#1a0604', far ? 0.75 : 0.55)], [0.3, mix('#7a4a2a', hornCol, far ? 0.2 : 0.35)], [0.7, far ? darken(hornCol, 0.3) : hornCol], [1, far ? darken(hornCol, 0.15) : '#fffaf0']], -70);
    const farSp = hornSpine(16, -38, 9, 6);
    const farHorn = hornPath(farSp);
    p.add(`<path d="${farHorn}" fill="${hornFill(true)}" stroke="${p.ink}" stroke-width="2"/>`);
    // 口の中（開いているとき）
    if (jaw > 4) {
      const mouth = curve([...T([[-106 * k, -2], [-40, 0], [6, 8]]), ...[...lower].slice(1, 5).reverse()], true);
      p.fill(mouth, '#3a0608');
      const throat = T([[-30, 10]])[0];
      p.circle(throat[0], throat[1], 22 * sc, p.rad([[0, fy, 0.95], [0.4, fo, 0.7], [1, fr, 0]]));
      // 舌
      const tg = T([[-10, 14], [-50, 20], [-70, 16], [-56, 26], [-14, 24]], rot + jaw * 0.6);
      p.fill(curve(tg), '#c8303a', 0.95);
      // 炎の息（覇炎竜）
    }
    // 下あご
    p.skin(lowD, pal.body, { tex: scaleTex, texOpacity: 0.35, ao: 0.55, rim, line: 2.2 });
    p.clip(lowD, () => p.skin(curve(T(lowerLocal.map(([x, y]) => [x, y + 6] as Pt), rot + jaw)), pal.belly, { line: 0, ao: 0.3, tex: bellyTex, texOpacity: 0.5 }));
    // 下の牙
    if (jaw > 4) {
      const lt = T(baby ? [[-56, 12], [-40, 10]] : [[-84 * k, 10], [-62 * k, 8], [-40, 6], [-20, 6]], rot + jaw);
      lt.forEach((q, i) => tooth(q[0], q[1], -90 + rot + jaw, (baby ? 6 : 11 - i * 1.2) * sc));
    }
    // 上の頭
    p.skin(upD, pal.body, { tex: scaleTex, texOpacity: 0.45, ao: 0.5, rim, rimW: 6, line: 2.4 });
    // 頬・あご下の明るい鱗
    p.clip(upD, () => {
      p.fill(curve(T([[-100 * k, -4], [-60, -6], [-20, -2], [8, 10], [-20, 10], [-90 * k, 4]])), pal.belly, 0.55);
    });
    // 上の牙
    const ut = T(baby ? [[-70, 2], [-50, 4]] : [[-100 * k, -2], [-84 * k, -1], [-66 * k, 0], [-46, 0], [-28, 2]]);
    ut.forEach((q, i) => tooth(q[0], q[1], 90 + rot, (baby ? 7 : i === 1 ? 15 : 10) * sc));
    // 鼻すじ・額の稜線
    p.stroke(curve(T([[-104 * k, -14], [-70 * k, -24], [-40, -34]]), false), darken(pal.body, 0.55), 2.2 * sc, 0.6);
    p.stroke(curve(T([[-100 * k, -16], [-72 * k, -26]]), false), lighten(pal.body, 0.5), 1.4 * sc, 0.5);
    // 鼻の穴と煙
    const ns = T([[-110 * k, -16]])[0];
    p.fill(`M${f(ns[0] - 5)} ${f(ns[1])} q5 -5 10 0 q-5 3 -10 0Z`, '#2a0505');
    p.glow(`M${f(ns[0] - 6)} ${f(ns[1] - 4)} a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0`, fo, 1, 0.7);
    // 目：つり上がった光る目と、怒った眉の骨
    const e = T([baby ? [-34, -28] : [-34, -34]])[0];
    const ew = (baby ? 22 : 24) * sc, eh = (baby ? 15 : 11) * sc;
    const eyeD = curve(tf([[-ew / 2, eh * 0.35, 1], [-ew * 0.1, -eh * 0.6], [ew / 2, -eh * 0.75, 1], [ew * 0.1, eh * 0.55]], e[0], e[1], rot - 8, 1));
    p.fill(eyeD, '#2a0606');
    p.glow(eyeD, pal.eye, 2, 0.95);
    p.fill(eyeD, p.rad([[0, '#fffbe0'], [0.45, pal.eye], [1, darken(pal.eye, 0.4)]]));
    p.add(`<ellipse cx="${f(e[0] + 1)}" cy="${f(e[1] - 0.5)}" rx="${f(baby ? 3.6 * sc : 1.8 * sc)}" ry="${f(eh * 0.6)}" fill="#2a0404" transform="rotate(${f(rot - 8)} ${f(e[0])} ${f(e[1])})"/>`);
    p.circle(e[0] - ew * 0.18, e[1] - eh * 0.22, Math.max(1.4, 2.2 * sc), '#fff');
    p.stroke(eyeD, p.ink, 1.8, 1);
    // 眉の骨（目の上にかぶさる）
    const brow = T(baby ? [[-48, -40], [-30, -46], [-14, -44], [-20, -38], [-36, -36]] : [[-56, -40], [-36, -54, 1], [-6, -60], [-10, -48], [-34, -43]]);
    p.skin(curve(brow), darken(pal.body, 0.1), { line: 2, ao: 0.4, rim });
    // 頬のとげ・えらの飾り
    if (!baby) {
      const cheek = [[22, -6, 40, 16], [16, 8, 34, 34], [26, -22, 46, -6]] as const;
      cheek.forEach(([x0, y0, x1, y1], i) => {
        const a = T([[x0, y0]])[0], b = T([[x1 * (0.8 + hl * 0.3), y1]])[0];
        const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
        spikeAt(a[0], a[1], ang, Math.hypot(b[0] - a[0], b[1] - a[1]), (9 - i * 2) * sc);
      });
    }
    // 角（手前）：根元に節のある太い角
    if (fin) {
      // 下の段の短い角
      const sub = hornSpine(18, -24, 8, -10).map(([x, y, r], i) => [x, y, r * (i === 0 ? 1 : 0.9)] as [number, number, number]).slice(0, 4);
      sub[3] = [sub[3][0], sub[3][1], 0];
      const d2 = tube(sub);
      p.add(`<path d="${d2}" fill="${hornFill(false)}"/>`);
      p.stroke(d2, darken(hornCol, 0.7), 1.4, 0.8);
    }
    const nearSp = hornSpine(2, -44, 12, 2);
    const nearHorn = hornPath(nearSp);
    p.add(`<path d="${nearHorn}" fill="${hornFill(false)}"/>`);
    p.clip(nearHorn, () => {
      // 節（リング）と上側のつや
      for (let i = 1; i < nearSp.length - 1; i++) {
        for (const t of [0.0, 0.5]) {
          const a0 = nearSp[i - 1], a1 = nearSp[i];
          const q = lerp(a0, a1, 0.5 + t), rr = a1[2] * 1.2;
          const ang = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]);
          const nx = -Math.sin(ang) * rr, ny = Math.cos(ang) * rr;
          p.stroke(`M${f(q[0] + nx)} ${f(q[1] + ny)} Q${f(q[0] + Math.cos(ang) * 4)} ${f(q[1] + Math.sin(ang) * 4)} ${f(q[0] - nx)} ${f(q[1] - ny)}`, darken(hornCol, 0.6), 1.5, 0.7);
        }
      }
      p.stroke(curve(nearSp.map(([x, y, r]) => [x - r * 0.1, y - r * 0.55] as Pt), false), '#fff6e0', 2.4, 0.55, `filter="url(#${p.uid}bl1)"`);
      p.stroke(nearHorn, darken(hornCol, 0.8), 14, 0.45, `transform="translate(-4 6)" filter="url(#${p.uid}bl2)"`);
    });
    p.stroke(nearHorn, p.ink, 2.2, 0.95);
    // 鼻先の小さな角
    if (!baby) {
      const a = T([[-78 * k, -26]])[0];
      spikeAt(a[0], a[1], -100 + rot, 16 * sc * hl, 8 * sc);
    }
    if (form === 'final_2') {
      // 王冠のような角飾り
      const c = T([[-14, -50]])[0];
      const w = 36 * sc;
      const crownPts: Pt[] = [[c[0] - w / 2, c[1] + 6, 1], [c[0] - w / 2 - 4, c[1] - 18, 1], [c[0] - w * 0.2, c[1] - 6, 1], [c[0], c[1] - 30, 1], [c[0] + w * 0.2, c[1] - 6, 1], [c[0] + w / 2 + 4, c[1] - 18, 1], [c[0] + w / 2, c[1] + 6, 1]];
      p.skin(curve(crownPts), pal.armor!, { line: 2, rim: '#fff2b0', gloss: 0.55 });
      p.circle(c[0], c[1] - 6, 5, p.rad([[0, '#fff'], [0.4, '#ff5a3a'], [1, '#6a0a0a']]));
    }
    if (form === 'final_0') {
      // 頭の後ろの炎のたてがみ
      const back = T([[30, -20]])[0];
      fireBlob(kk => fireTongue(back[0] + 6, back[1] + 24, 80 * kk, 46 * kk, 26), 2);
    }
  }

  function tooth(x: number, y: number, deg: number, len: number) {
    const r = (deg * Math.PI) / 180;
    const w = len * 0.42;
    const nx = -Math.sin(r) * w / 2, ny = Math.cos(r) * w / 2;
    const tx = x + Math.cos(r) * len, ty = y + Math.sin(r) * len;
    p.add(`<path d="M${f(x + nx)} ${f(y + ny)} Q${f(x + Math.cos(r) * len * 0.6 + nx * 0.3)} ${f(y + Math.sin(r) * len * 0.6 + ny * 0.3)} ${f(tx)} ${f(ty)} L${f(x - nx)} ${f(y - ny)}Z" fill="#fff8ea" stroke="${p.ink}" stroke-width="1.1" stroke-linejoin="round"/>`);
  }

  // 全体に粒の質感
  void mix;
  return p.svg(size);
}
