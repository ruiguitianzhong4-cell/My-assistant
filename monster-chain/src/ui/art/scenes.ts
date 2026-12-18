// バトルの背景（ステージごとの景色）。画面の上半分（敵のいるところ）に敷く。オリジナルのベクター画。

interface SceneDef {
  sky: [string, string, string];
  /** 太陽・月（なしは null） */
  orb: { x: number; y: number; r: number; color: string } | null;
  far: string;
  near: string;
  /** 景色ごとの飾り */
  deco: 'grass' | 'volcano' | 'lake' | 'forest' | 'dusk' | 'cave';
}

const SCENES: Record<string, SceneDef> = {
  a1_s1: { sky: ['#3a6ab8', '#7ab0e0', '#cfe8d0'], orb: { x: 300, y: 60, r: 26, color: '#fff3c0' }, far: '#5a9a6a', near: '#3f8a4a', deco: 'grass' },
  a1_s2: { sky: ['#3a1428', '#a8402a', '#f0a050'], orb: { x: 80, y: 70, r: 18, color: '#ffd080' }, far: '#5a2a28', near: '#3a1a1c', deco: 'volcano' },
  a1_s3: { sky: ['#1c3a5a', '#4a7a9a', '#a8c8d8'], orb: { x: 290, y: 70, r: 20, color: '#e8f4ff' }, far: '#3a5a78', near: '#2a4a64', deco: 'lake' },
  a1_s4: { sky: ['#0e2a1c', '#245a3a', '#5a9a5a'], orb: null, far: '#1a4028', near: '#123020', deco: 'forest' },
  a1_s5: { sky: ['#2a1a4a', '#8a3a6a', '#f0904a'], orb: { x: 195, y: 190, r: 40, color: '#ffb060' }, far: '#4a2a50', near: '#2a1a38', deco: 'dusk' },
  a1_boss: { sky: ['#0c0818', '#2a1a40', '#4a3060'], orb: null, far: '#22183a', near: '#140e24', deco: 'cave' },
};

const hills = (base: number, amp: number, seed: number, color: string, w = 390) => {
  let d = `M0 300 L0 ${base}`;
  for (let x = 0; x <= w; x += 30) d += ` Q${x + 15} ${base - amp * Math.abs(Math.sin((x + seed) * 0.013))} ${x + 30} ${base - amp * 0.5 * Math.abs(Math.cos((x + seed) * 0.02))}`;
  return `<path d="${d} L${w} 300Z" fill="${color}"/>`;
};

function deco(kind: SceneDef['deco']): string {
  switch (kind) {
    case 'grass': {
      let s = '';
      for (let i = 0; i < 14; i++) { const x = 10 + i * 28, y = 268 + (i % 3) * 6; s += `<path d="M${x} ${y} l-4 -12 M${x} ${y} l0 -15 M${x} ${y} l5 -11" stroke="#6ac06a" stroke-width="2.5" stroke-linecap="round"/>`; }
      for (const [x, y, c] of [[60, 250, '#ff8ac0'], [170, 262, '#ffe27a'], [320, 255, '#fff']] as const) s += `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
      s += '<ellipse cx="90" cy="70" rx="40" ry="12" fill="#fff" opacity=".7"/><ellipse cx="115" cy="62" rx="26" ry="12" fill="#fff" opacity=".7"/><ellipse cx="230" cy="110" rx="34" ry="9" fill="#fff" opacity=".5"/>';
      return s;
    }
    case 'volcano':
      return '<path d="M120 300 L190 120 L215 118 L290 300Z" fill="#4a1e20"/><path d="M190 120 L215 118 L208 150 L200 135 L195 152Z" fill="#ff7a2a"/>'
        + '<ellipse cx="203" cy="112" rx="30" ry="14" fill="#ff9a4a" opacity=".45"/><path d="M203 105 q-20 -40 10 -70 q-10 30 25 45" fill="#5a3a3a" opacity=".6"/>'
        + '<path d="M196 150 q-8 40 -30 80 M210 150 q10 50 30 90" stroke="#ff6a2a" stroke-width="4" fill="none" opacity=".8"/>';
    case 'lake':
      return '<rect x="0" y="225" width="390" height="75" fill="#3a6a8a"/><path d="M0 240 h390 M30 255 h120 M220 262 h140 M80 278 h200" stroke="#a8d8f0" stroke-width="2" opacity=".5"/>'
        + '<rect x="0" y="150" width="390" height="30" fill="#e8f4ff" opacity=".18"/><rect x="0" y="200" width="390" height="22" fill="#e8f4ff" opacity=".22"/>';
    case 'forest': {
      let s = '';
      for (let i = 0; i < 7; i++) { const x = i * 62 - 10; s += `<rect x="${x + 22}" y="120" width="16" height="180" fill="#2a1c14"/><circle cx="${x + 30}" cy="${110 + (i % 2) * 20}" r="${44 + (i % 3) * 8}" fill="#1e5a30"/>`; }
      s += '<path d="M120 0 L160 0 L240 300 L170 300Z" fill="#e8ffb0" opacity=".08"/><path d="M260 0 L285 0 L330 300 L290 300Z" fill="#e8ffb0" opacity=".07"/>';
      for (let i = 0; i < 8; i++) s += `<circle cx="${30 + i * 47}" cy="${180 + (i % 3) * 25}" r="2.2" fill="#d8ff8a" opacity=".8"/>`;
      return s;
    }
    case 'dusk': {
      let s = '';
      for (let i = 0; i < 16; i++) s += `<circle cx="${(i * 97) % 390}" cy="${10 + ((i * 53) % 90)}" r="${1 + (i % 2)}" fill="#fff" opacity=".7"/>`;
      s += '<path d="M300 300 L310 210 L318 300Z M330 300 L338 225 L345 300Z" fill="#1a1028"/>';
      return s;
    }
    case 'cave': {
      let s = '<path d="M0 0 L0 120 Q40 60 80 90 Q120 30 160 70 L180 0Z M390 0 L390 130 Q350 70 320 100 Q280 40 240 70 L220 0Z" fill="#0a0612"/>';
      for (const [x, y, h, c] of [[40, 300, 70, '#5ad0ff'], [70, 300, 45, '#9b6bff'], [330, 300, 80, '#ffd04a'], [360, 300, 50, '#5ad0ff']] as const) {
        s += `<path d="M${x - 10} ${y} L${x} ${y - h} L${x + 10} ${y}Z" fill="${c}" opacity=".75"/><path d="M${x - 3} ${y} L${x} ${y - h} L${x + 3} ${y}Z" fill="#fff" opacity=".5"/>`;
      }
      s += '<ellipse cx="195" cy="240" rx="150" ry="40" fill="#ffd04a" opacity=".08"/>';
      return s;
    }
  }
}

/** ステージの背景（SVG の文字列。390×300） */
export function sceneSvg(stageId: string): string {
  const s = SCENES[stageId] ?? SCENES.a1_s1;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice">`
    + `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.sky[0]}"/><stop offset=".6" stop-color="${s.sky[1]}"/><stop offset="1" stop-color="${s.sky[2]}"/></linearGradient>`
    + (s.orb ? `<radialGradient id="orb"><stop offset=".55" stop-color="${s.orb.color}"/><stop offset="1" stop-color="${s.orb.color}" stop-opacity="0"/></radialGradient>` : '')
    + '</defs><rect width="390" height="300" fill="url(#sky)"/>'
    + (s.orb ? `<circle cx="${s.orb.x}" cy="${s.orb.y}" r="${s.orb.r * 1.8}" fill="url(#orb)"/>` : '')
    + hills(200, 50, 7, s.far)
    + (s.deco === 'volcano' || s.deco === 'forest' || s.deco === 'cave' ? deco(s.deco) : '')
    + hills(250, 35, 91, s.near)
    + (s.deco === 'volcano' || s.deco === 'forest' || s.deco === 'cave' ? '' : deco(s.deco))
    + '</svg>';
}

/** CSS の背景として使える形 */
export function sceneUrl(stageId: string): string {
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(sceneSvg(stageId))}")`;
}
