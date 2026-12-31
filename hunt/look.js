'use strict';
// 質感：素材の細かな凹凸、結晶の光、映り込み、仕上げ（にじむ光・色の調整）、自動の画質切り替え。画像ファイルは使わず、模様も計算で作る。
THREE.ColorManagement.legacyMode = false;
const LOOK = (() => {
  // ---- 模様（1枚の画像に3種類）：R=むら G=うろこ・石のひび B=すじ。くり返しても継ぎ目が出ない
  const N = 256, det = new Uint8Array(N * N * 4); {
    let seed = 7; const rd = () => (seed = seed * 16807 % 2147483647) / 2147483647, grid = n => Float32Array.from({ length: n * n }, rd);
    const noise = (g, n, x, y) => { const X = Math.floor(x), Y = Math.floor(y), s = t => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), q = (i, j) => g[((Y + j) % n) * n + (X + i) % n]; return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; };
    const g8 = grid(8), g16 = grid(16), g32 = grid(32), g64 = grid(64), C = 11, pts = Array.from({ length: C * C }, () => [rd() * .8 + .1, rd() * .8 + .1, rd()]), l1 = grid(48), l2 = grid(96);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = (y * N + x) * 4; det[i] = 255 * (noise(g8, 8, u * 8, v * 8) * .45 + noise(g16, 16, u * 16, v * 16) * .28 + noise(g32, 32, u * 32, v * 32) * .17 + noise(g64, 64, u * 64, v * 64) * .1);
      const cx = Math.floor(u * C), cy = Math.floor(v * C); let a = 9, b = 9, h = 0; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const p = pts[((cy + j + C) % C) * C + (cx + k + C) % C], d = Math.hypot(cx + k + p[0] - u * C, cy + j + p[1] - v * C); if (d < a) { b = a; a = d; h = p[2]; } else if (d < b) b = d; }
      det[i + 1] = 255 * Math.min(1, Math.min(1, (b - a) * 2.6) * (.72 + h * .18) + Math.max(0, .3 - a) * .3); det[i + 2] = 255 * (noise(l1, 48, u * 48, v * 3) * .6 + noise(l2, 96, u * 96, v * 6) * .4); det[i + 3] = 255;
    } }
  const tD = new THREE.DataTexture(det, N, N); tD.wrapS = tD.wrapT = THREE.RepeatWrapping; tD.minFilter = THREE.LinearMipmapLinearFilter; tD.magFilter = THREE.LinearFilter; tD.generateMipmaps = true; tD.anisotropy = 4; tD.needsUpdate = true;
  const uT = { value: 0 }, uD = { value: tD };
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#fff9'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

  // ---- 素材ごとの凹凸の地図（RG=傾き B=高さ）。くり返しても継ぎ目が出ない
  const tiles = {}, TILE = (() => {
    let seed = 99; const rd = () => (seed = seed * 16807 % 2147483647) / 2147483647, S = t => t * t * (3 - 2 * t);
    const nz = (n, m = n) => { const g = Float32Array.from({ length: n * m }, rd); return (u, v) => { const x = u * n, y = v * m, X = Math.floor(x), Y = Math.floor(y), a = S(x - X), b = S(y - Y), q = (i, j) => g[((Y + j) % m + m) % m * n + ((X + i) % n + n) % n]; return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; }; };
    const cell = n => { const g = Array.from({ length: n * n }, () => [rd() * .84 + .08, rd() * .84 + .08, rd()]), o = [0, 0, 0]; return (u, v) => { const x = u * n, y = v * n, X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9, h = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = g[((Y + j) % n + n) % n * n + ((X + i) % n + n) % n], d = Math.hypot(X + i + p[0] - x, Y + j + p[1] - y); if (d < a) { b = a; a = d; h = p[2]; } else if (d < b) b = d; } o[0] = a; o[1] = b; o[2] = h; return o; }; };
    const rg = x => 1 - Math.abs(x * 2 - 1);
    return {
      scale: () => { const w = nz(8), w2 = nz(9), c = cell(19), f = nz(64), l = nz(5); return (u, v) => { const [a, b, h] = c(u + (w(u, v) - .5) * .06, v + (w2(u, v) - .5) * .06), e = Math.min(1, (b - a) * 3.2); return S(e) * (.55 + h * .2) + Math.max(0, .55 - a) * .35 + f(u, v) * .08 + l(u, v) * .1; }; },
      wrinkle: () => { const w = nz(7), w2 = nz(6), c = cell(34), r = nz(6, 26), f = nz(90); return (u, v) => { const [a, b] = c(u, v); return Math.min(1, (b - a) * 2.4) * .35 + rg(r(u + w2(u, v) * .1, v + w(u, v) * .12)) * .45 + f(u, v) * .12; }; },
      plume: () => { const f = nz(120, 24), m = nz(6); return (u, v) => { let h = 0; for (let k = 0; k < 2; k++) { const y = v * 12 + k * .5, x = u * 9 + (Math.floor(y) % 2) * .5 + k * .25, fx = x - Math.floor(x) - .5, fy = y - Math.floor(y), e = fy - fx * fx * 1.7; h = Math.max(h, e > 0 ? (1 - e) * (.8 + k * .1) : 0); } return h * .7 + f(u, v) * .2 + m(u, v) * .15; }; },
      grain: () => { const a = nz(60, 5), b = nz(110, 9), m = nz(8); return (u, v) => a(u, v) * .5 + b(u, v) * .3 + m(u, v) * .3; },
      bark: () => { const w = nz(6), a = nz(16, 4), b = nz(34, 9), f = nz(80); return (u, v) => rg(a(u + w(u, v) * .08, v)) * .6 + rg(b(u, v)) * .25 + f(u, v) * .15; },
      stone: () => { const a = nz(5), b = nz(11), c = nz(24), d = nz(52), e = nz(100), k = nz(7); return (u, v) => a(u, v) * .3 + b(u, v) * .24 + c(u, v) * .2 + d(u, v) * .16 + e(u, v) * .12 - Math.max(0, rg(k(u, v)) - .9) * 2.2; },
      metal: () => { const m = nz(7), f = nz(150, 6), g = nz(6, 130), c = cell(9), d = nz(90); return (u, v) => { const [a] = c(u, v); return .5 + m(u, v) * .2 - Math.max(0, .28 - a) * .5 - (f(u, v) > .86 ? .12 : 0) - (g(u, v) > .88 ? .1 : 0) + d(u, v) * .07; }; },
      hammer: () => { const c = cell(13), d = nz(80), m = nz(6), p = nz(26); return (u, v) => { const [a] = c(u, v); return a * .55 + d(u, v) * .12 + m(u, v) * .2 - Math.max(0, p(u, v) - .74) * .9; }; },
      weave: () => { const m = nz(6), f = nz(70); return (u, v) => { const x = u * 40, y = v * 40, k = (Math.floor(x) + Math.floor(y)) % 2; return (k ? Math.sin((x % 1) * 3.14) : Math.sin((y % 1) * 3.14)) * .45 + m(u, v) * .35 + f(u, v) * .2; }; },
      pore: () => { const a = nz(80), b = nz(20), m = nz(6); return (u, v) => a(u, v) * .4 + b(u, v) * .3 + m(u, v) * .3; },
      soil: () => { const a = nz(7), b = nz(17), c = nz(40), d = nz(96), k = cell(22), m = cell(9); return (u, v) => { const [p, , h] = k(u, v), q = h > .55 ? Math.max(0, .42 - p) * 1.5 : 0, [r, , h2] = m(u, v), z = h2 > .75 ? Math.max(0, .24 - r) * 2 : 0; return a(u, v) * .25 + b(u, v) * .22 + c(u, v) * .2 + d(u, v) * .16 + q * .45 + z * .5; }; },
    };
  })();
  function tile(k) { if (tiles[k]) return tiles[k]; const n = k === 'scale' || k === 'stone' || k === 'soil' ? 512 : 256, h = TILE[k](), H = new Float32Array(n * n), a = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = h(x / n, y / n); const g = n / 256 * 3.2, c = q => Math.max(0, Math.min(255, 127.5 + q * 127.5 * g));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; a[i * 4] = c(H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]); a[i * 4 + 1] = c(H[(y + 1) % n * n + x] - H[(y + n - 1) % n * n + x]); a[i * 4 + 2] = Math.max(0, Math.min(255, H[i] * 255)); a[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(a, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return tiles[k] = { value: t }; }

  // ---- 遠くの空気：太陽の方ほど明るくかすむ
  const SUN = 'normalize(vec3(-.5, .27, -.8))';
  THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif'; THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogP = mvPosition.xyz;\n#endif';
  THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; varying vec3 vFogP; uniform float fogNear; uniform float fogFar;\n#endif';
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    { float fd = length(vFogP), ff = 1. - exp(-pow(max(fd - fogNear, 0.) / fogFar, 1.25)); vec3 fw = normalize((vec4(vFogP, 0.) * viewMatrix).xyz); float fs = max(dot(fw, ${SUN}), 0.); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * (1. + vec3(1.5, .8, .32) * pow(fs, 5.)), ff); }
    #endif`;

  // ---- 素材。t=凹凸の地図 s=細かさ b=凹凸の深さ m=色のむら r=ざらつき（0=鏡 1=つや消し） me=金属らしさ rim=ふちに回る夕日 mud=足もとの泥
  const KIND = {
    hide: { t: 'scale', s: .88, b: .85, m: .7, r: .58, rim: .3 }, plate: { t: 'grain', s: .5, b: .9, m: .7, r: .42, rim: .3 }, feather: { t: 'plume', s: .62, b: .6, m: .6, r: .66, rim: .45 }, quill: { t: 'grain', s: 1.6, b: .35, m: .45, r: .5, rim: .4 }, belly: { t: 'wrinkle', s: .7, b: .7, m: .5, r: .5, rim: .3 },
    bone: { t: 'grain', s: .9, b: .5, m: .6, r: .36, rim: .25 }, stone: { t: 'stone', s: .3, b: 1.5, m: 1, r: .88, rim: .12, moss: 1 }, bark: { t: 'bark', s: .42, b: 1.6, m: 1.1, r: .95, rim: .15, moss: .6 },
    steel: { t: 'metal', s: 1.1, b: .35, m: .5, r: .3, me: .92, rim: .15 }, iron: { t: 'hammer', s: 1.6, b: .4, m: .4, r: .38, me: .95, rim: .2 }, leather: { t: 'wrinkle', s: 2.4, b: .8, m: .7, r: .55, rim: .22 }, cloth: { t: 'weave', s: 2.2, b: .5, m: .6, r: .95, rim: .35 }, fur: { t: 'grain', s: 3, b: .8, m: .9, r: .95, rim: .7 }, skin: { t: 'pore', s: 2, b: .22, m: .25, r: .5, rim: .3 }, eye: { t: 'pore', s: 1, b: 0, m: .3, r: .06, rim: 0 },
    gem: { t: 'grain', s: .6, b: .4, m: .6, r: .16, rim: 0, gem: 1 },
  };
  const f = v => Number(v).toFixed(4);
  function mat(c, o = {}) {
    const { k = 'hide', ...rest } = o, q = KIND[k], tx = tile(q.t), m = new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: q.r, metalness: q.me || 0, envMapIntensity: q.me ? 1.9 : q.gem ? 1.5 : 1, ...rest });
    m.onBeforeCompile = s => { s.uniforms.tD = uD; s.uniforms.tB = tx;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP, vON; varying mat3 vRM;').replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        mat3 rM = mat3(instanceMatrix); vec3 rs = vec3(length(rM[0]), length(rM[1]), length(rM[2]));
        #else
        mat3 rM = mat3(1.); vec3 rs = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        #endif
        #ifdef USE_SKINNING
        rM = mat3(skinMatrix); rs = vec3(1.);
        #endif
        vRM = mat3(normalize(normalMatrix * rM[0]), normalize(normalMatrix * rM[1]), normalize(normalMatrix * rM[2])); vOP = position * rs; vON = normal / rs;
        #ifdef USE_INSTANCING
        vOP += instanceMatrix[3].xyz * .37;
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D tD, tB; varying vec3 vOP, vON; varying mat3 vRM;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 oN = normalize(vON), bw = pow(abs(oN), vec3(4.)); bw /= bw.x + bw.y + bw.z; vec3 bp = vOP * ${f(q.s)}, bx = texture2D(tB, bp.zy).rgb, by = texture2D(tB, bp.xz).rgb, bz = texture2D(tB, bp.xy).rgb; // 3方向から貼って混ぜる
        float hd = bx.b * bw.x + by.b * bw.y + bz.b * bw.z; vec3 bg = vec3(0., bx.g - .5, bx.r - .5) * bw.x + vec3(by.r - .5, 0., by.g - .5) * bw.y + vec3(bz.r - .5, bz.g - .5, 0.) * bw.z;
        float big = texture2D(tD, (vOP.xy + vOP.zy * .7) * .11).r; ${q.gem ? 'diffuseColor.rgb = mix(vec3(.075, .055, .038), diffuseColor.rgb, smoothstep(.3, .75, vColor.r + (hd - .5) * .7)); // 根元は岩のような殻\n' : ''}diffuseColor.rgb *= max(.12, 1. + (hd - .52) * ${f(q.m * 1.7)}) * (.78 + big * .44);
        ${q.moss ? `{ float up = dot(normalize(vNormal), (viewMatrix * vec4(0., 1., 0., 0.)).xyz), mo = smoothstep(.35, .75, up * .75 + hd * .35 + (big - .5) * .9) * ${f(q.moss)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.072, .083, .034) * (.5 + hd), mo); }` : ''}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (.5 - hd) * ${f(q.gem ? .1 : q.me ? .5 : .45)} + (big - .5) * ${f(q.me ? .5 : .15)}, .05, 1.);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 g = vRM * (bg * ${f(q.b * 2)}); normal = normalize(normal - (g - normal * dot(g, normal))); }`)
        .replace('#include <output_fragment>', `{ vec3 vv = normalize(vViewPosition); float fr = pow(1. - clamp(dot(normal, vv), 0., 1.), 3.); ${q.gem ? `
          vec3 ov = normalize(vec3(dot(vRM[0], vv), dot(vRM[1], vv), dot(vRM[2], vv))); vec3 ip = vOP - ov * .16; float a = texture2D(tD, (abs(oN.y) > .7 ? ip.xz : abs(oN.x) > abs(oN.z) ? ip.zy : ip.xy) * .55).r, b = texture2D(tD, (abs(oN.x) > .6 ? ip.zy : ip.xy) * 1.3 + ov.xz * .2).g, fc = .5 + .5 * sin(dot(oN, vec3(5.1, 7.7, 3.9)) + dot(oN, ov) * 3.); // 奥の濁り・ひび・面ごとの明暗（見る向きで動く）
          float tip = smoothstep(.25, 1., vColor.r), cr = 1. - smoothstep(.0, .12, b); vec3 lit = diffuseColor.rgb * mix(.12, 1.5, smoothstep(.32, .72, a)) * (.35 + fc * .5); outgoingLight = outgoingLight * (.75 - .3 * tip) + lit * tip * .75 + emissive * (.15 + a) * (.2 + .8 * tip) + diffuseColor.rgb * cr * .5 * tip + (diffuseColor.rgb * 1.4 + .06) * fr * .7;` : `outgoingLight += vec3(1., .62, .36) * (diffuseColor.rgb * .85 + .04) * fr * ${f(q.rim)} * (.25 + .75 * clamp((vec4(normal, 0.) * viewMatrix).y + .4, 0., 1.));`} }
        #include <output_fragment>`); };
    m.customProgramCacheKey = () => 'n' + k; return m;
  }

  // ---- 空（映り込みにも使う）
  const SKY = `vec3 skyC(vec3 n) { float h = max(n.y, 0.); vec3 c = mix(vec3(.86, .56, .34), vec3(.50, .42, .42), smoothstep(0., .22, h)); c = mix(c, vec3(.13, .20, .32), smoothstep(.12, .7, h)); float s = max(dot(n, ${SUN}), 0.);
    return c * (.72 + .5 * pow(s, 3.)) + vec3(1., .52, .2) * pow(s, 9.) * .55 + vec3(1.8, 1.05, .5) * pow(s, 60.) * .5; }`;
  const skyM = env => new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: { tD: uD, uT }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p; uniform sampler2D tD; uniform float uT; ${SKY}
    void main() { vec3 n = normalize(p); vec3 c = skyC(n); float s = dot(n, ${SUN}); ${env ? 'c = mix(c, vec3(.16, .13, .085), smoothstep(.02, -.12, n.y)); c += vec3(3., 1.5, .7) * smoothstep(.97, .99, s);' : `
      vec2 q = n.xz / (n.y + .16); float a = texture2D(tD, q * vec2(.05, .075) + uT * .0006).r, b = texture2D(tD, q * vec2(.15, .21) - uT * .0009).r, e = texture2D(tD, q * vec2(.42, .5) + uT * .001).r, d = a * .62 + b * .27 + e * .13, k = smoothstep(.43, .60, d) * smoothstep(.0, .1, n.y); // 厚みのある雲。太陽側のふちが光る
      float a2 = texture2D(tD, (q + vec2(-.35, -.55)) * vec2(.05, .075) + uT * .0006).r, li = clamp(.5 + (a - a2) * 3.4, 0., 1.), sp = pow(max(s, 0.), 4.);
      c = mix(c, mix(vec3(.17, .17, .21), mix(vec3(.62, .47, .40), vec3(2., 1.15, .6), sp), li * (1. - k * .45) + sp * .25), k * .88); c += vec3(5., 3., 1.5) * smoothstep(.9962, .9975, s) * (1. - k * .8);`} gl_FragColor = vec4(c, 1.); }` });

  // ---- 地面：泥と草のむら、空を映す水たまり
  const wetAt = (x, z) => { const s = (u, v) => { const X = ((u % 1 + 1) % 1) * N, Y = ((v % 1 + 1) % 1) * N; return det[((Y | 0) % N * N + (X | 0) % N) * 4] / 255; }; return s(x * .021 + .13, z * .021 + .4) * .75 + s(x * .07, z * .07) * .25; };
  function ground() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, envMapIntensity: .75 }), tx = tile('soil');
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { tD: uD, uT, tB: tx }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tD, tB; uniform float uT; varying vec3 vW;').replace('#include <color_fragment>', `#include <color_fragment>
        vec3 g1 = texture2D(tB, vW.xz * .21).rgb, g2 = texture2D(tB, vW.zx * .063 + .37).rgb, g3 = texture2D(tB, vW.xz * .73 + .2).rgb; float n1 = texture2D(tD, vW.xz * .021 + vec2(.13, .4)).r, n2 = texture2D(tD, vW.xz * .07).r, n3 = texture2D(tD, vW.zx * .045 + .3).r, n4 = texture2D(tB, vW.zx * 1.7).b, wm = n1 * .75 + n2 * .25, flatA = 1. - smoothstep(26., 30., length(vW.xz));
        float gh = g1.b * .45 + g3.b * .33 + g2.b * .3, wet = smoothstep(.60, .65, wm - (gh - .5) * .16 + .02) * flatA, damp = smoothstep(.46, .62, wm) * flatA, gr = smoothstep(.40, .56, n3 * .7 + n2 * .3 + (gh - .5) * .5) * (1. - damp * .85); // 草のある所と、土のむき出しの所
        vec3 soil = mix(vec3(.105, .072, .045), vec3(.21, .155, .10), smoothstep(.3, .75, gh)), turf = diffuseColor.rgb * mix(vec3(.55), vec3(1.25, 1.2, .95), smoothstep(.25, .8, n4 * .6 + g3.b * .5));
        diffuseColor.rgb = mix(soil, turf, gr) * (.45 + gh * .95) * mix(1., .42, damp); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.014, .017, .014), wet * .9);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(.97, .5 + (.5 - gh) * .4, damp), .06, wet);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 g = ((g1.rg - .5) * 1.1 + (g2.gr - .5) * .9 + (g3.rg - .5) * .9) * (1. - wet * .96); vec2 rp = vec2(texture2D(tD, vW.xz * .13 + uT * vec2(.012, .007)).r, texture2D(tD, vW.zx * .13 - uT * vec2(.009, .012)).r) - .5; g += rp * .12 * wet; vec3 q = (viewMatrix * vec4(g.x, 0., g.y, 0.)).xyz; normal = normalize(normal - q); }`).replace('#include <output_fragment>', 'outgoingLight = min(outgoingLight, vec3(1.05, .82, .6)); // まぶしすぎると獣の合図が見えなくなる\n#include <output_fragment>'); };
    return m;
  }
  // ---- 草と葉：絵を抜いた板。風になびき、夕日が透ける
  function plant(tex, { sway = .3, thru = .5, cut = .42, base = .35 } = {}) {
    const m = new THREE.MeshLambertMaterial({ side: 2, map: tex, alphaTest: cut }); m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vH;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vH = clamp(position.y, 0., 1.); vec2 ip = instanceMatrix[3].xz + position.xz * .3; float wd = sin(uT * 1.4 + ip.x * .35 + ip.y * .22) * .6 + sin(uT * 3.5 + ip.x * 1.3 + position.y) * .22 + .3; transformed.xz += wd * ${f(sway)} * vH * vH * vec2(.4, 1.);`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize(vNormal); // 裏から見ても同じ明るさに');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= ${f(base)} + vH * ${f(1.15 - base)};`).replace('#include <output_fragment>', `{ vec3 fw = normalize((vec4(-vViewPosition, 0.) * viewMatrix).xyz); outgoingLight += diffuseColor.rgb * vec3(1.5, 1.05, .5) * (.25 + pow(max(dot(fw, ${SUN}), 0.), 3.) * 1.6) * ${f(thru)} * (.3 + vH); }\n#include <output_fragment>`).replace('varying vec3 vLightFront', 'varying vec3 vLightFront'); s.vertexShader = s.vertexShader.replace('varying float vH;', 'varying float vH; varying vec3 vVP;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvVP = -mvPosition.xyz;'); s.fragmentShader = s.fragmentShader.replace('varying float vH;', 'varying float vH; varying vec3 vVP;').replace('-vViewPosition', '-vVP'); };
    m.customProgramCacheKey = () => 'p' + [sway, thru, base]; return m;
  }
  // ---- 漂う光の粒と、地を這う霧
  function air(sc) {
    const n = 150, p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 26; p.set([Math.sin(a) * r, .3 + Math.random() * 5, Math.cos(a) * r], i * 3); k[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
    const px = { value: 1 }, mo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, px }, vertexShader: 'attribute float k; uniform float uT, px; varying float a; void main() { vec3 p = position; p.x += sin(uT * .3 + k * 40.) * 1.2; p.y += sin(uT * .5 + k * 70.) * .5; p.z += cos(uT * .24 + k * 55.) * 1.2; a = .35 + .65 * pow(.5 + .5 * sin(uT * (1. + k) + k * 90.), 3.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = px * (26. + k * 34.) / max(1., -v.z); }', fragmentShader: 'varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.5, 1.0, .55) * pow(max(0., 1. - d), 2.2) * a, 1.); }' })); mo.frustumCulled = false; sc.add(mo);
    const fg = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xd9b595, transparent: true, opacity: .10, depthWrite: false, fog: false })), a = i / 12 * 6.283; s.scale.set(26, 5, 1); s.userData = { a, r: 27 + i % 3 * 6 }; sc.add(s); return s; });
    return { px, up(t) { fg.forEach((s, i) => { const a = s.userData.a + t * .006; s.position.set(Math.sin(a) * s.userData.r, 1.3 + Math.sin(t * .2 + i) * .3, Math.cos(a) * s.userData.r); }); } };
  }
  // 足もとの濃い影
  const shade = (sc, r) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: 0x02090a, transparent: true, opacity: .62, depthWrite: false, fog: false })); o.position.y = .025; o.scale.set(r, 1, r); o.renderOrder = -1; sc.add(o); return o; };

  // ---- 仕上げ：明るい所をにじませ、色を整えて画面に出す
  let R, q = 2, hdr = true, A, bl = [], tri, cv, ms = {}, W = 1, H = 1;
  function setup(r, sc) {
    R = r; const gl = R.getContext(); hdr = !!(R.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))); R.shadowMap.type = THREE.PCFSoftShadowMap; if (!hdr) { R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1; }
    try { const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyM(1))); const pm = new THREE.PMREMGenerator(R); sc.environment = pm.fromScene(es, .02).texture; pm.dispose(); } catch (e) { console.warn(e); }
    tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); tri.frustumCulled = false; cv = new THREE.Camera(); const V = 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', mk = (un, fr) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(un.map(k => [k, { value: null }])), vertexShader: V, fragmentShader: 'varying vec2 u; ' + fr });
    ms.pick = mk(['t', 'px'], 'uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.) * px; c += min(texture2D(t, u + o).rgb, vec3(6.)); } c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.85, 1.9, l), 1.); }');
    ms.blur = mk(['t', 'px'], 'uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, u).rgb * .227; c += (texture2D(t, u + px * 1.385).rgb + texture2D(t, u - px * 1.385).rgb) * .316; c += (texture2D(t, u + px * 3.231).rgb + texture2D(t, u - px * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }');
    ms.out = mk(['t', 'b1', 'b2', 'k', 'uT'], `uniform sampler2D t, b1, b2; uniform float k, uT; vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main() { vec3 c = texture2D(t, u).rgb; if (k > 0.) c += texture2D(b1, u).rgb * .34 + texture2D(b2, u).rgb * .28; c = film(c * .92); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.02); c = mix(c, c * c * (3. - 2. * c), .35); c += vec3(-.004, .006, .010) * (1. - l) * (1. - l); // 暗い所を少し青緑に
        vec2 d = u - .5; c *= 1. - dot(d, d) * .55; c = pow(max(c, 0.), vec3(1. / 2.2)); c += (fract(sin(dot(gl_FragCoord.xy + fract(uT) * 60., vec2(12.9898, 78.233))) * 43758.5) - .5) * .012; gl_FragColor = vec4(c, 1.); }`);
  }
  const rt = (w, h, s = 0) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, samples: s, depthBuffer: !!s, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  function size(w, h) { if (!R) return; W = w; H = h; const pr = Math.min(devicePixelRatio, [1.2, 1.6, 2][q]); R.setPixelRatio(pr); R.setSize(w, h, false); [A, ...bl].forEach(o => o && o.dispose()); if (!hdr) return; const x = w * pr, y = h * pr; A = rt(x, y, q ? 4 : 2); bl = [rt(x / 4, y / 4), rt(x / 4, y / 4), rt(x / 10, y / 10), rt(x / 10, y / 10)]; }
  function pass(m, to, set) { for (const k in set) m.uniforms[k].value = set[k]; tri.material = m; R.setRenderTarget(to); R.render(tri, cv); }
  // 90コマごとに平均の間隔を見て、もたつくなら画質を1段ずつ落とす。いちばん下まで落としても速くならなければ（省電力モードなど、端末側の上限）元に戻して、そのままにする
  let sum = 0, n = 0, last = 0, fixed = false, was = 0, q0 = 2, onQ = null;
  function watch(now) { const d = now - last; last = now; if (fixed || d > 200 || d <= 0) return; sum += d; if (++n < 90) return; const av = sum / n; sum = n = 0; if (was && av < was * .88) was = 0; if (av <= 23) return; if (q > 0) { if (!was) { was = av; q0 = q; } quality(q - 1); } else if (was) { fixed = true; quality(q0); } }
  function quality(v) { q = v; size(W, H); if (onQ) onQ(q); }
  function draw(sc, cam, t) {
    uT.value = t; if (!hdr) return R.render(sc, cam); R.setRenderTarget(A); R.render(sc, cam); const g = q > 0, p = (o, a, b) => new THREE.Vector2(a / o.width, b / o.height);
    if (g) { pass(ms.pick, bl[0], { t: A.texture, px: p(A, 1, 1) }); pass(ms.blur, bl[1], { t: bl[0].texture, px: p(bl[0], 1, 0) }); pass(ms.blur, bl[0], { t: bl[1].texture, px: p(bl[0], 0, 1) }); pass(ms.blur, bl[2], { t: bl[0].texture, px: p(bl[2], 1, 0) }); pass(ms.blur, bl[3], { t: bl[2].texture, px: p(bl[2], 0, 1) }); pass(ms.blur, bl[2], { t: bl[3].texture, px: p(bl[2], 1.6, 0) }); pass(ms.blur, bl[3], { t: bl[2].texture, px: p(bl[2], 0, 1.6) }); }
    pass(ms.out, null, { t: A.texture, b1: bl[0].texture, b2: bl[3].texture, k: g ? 1 : 0, uT: t });
  }
  return { mat, soft, sky: () => skyM(0), SKY, SUN, uT, uD, ground, plant, wetAt, air, shade, setup, size, draw, watch, quality(v) { fixed = true; quality(v); }, set onQ(f) { onQ = f; }, warm: (sc, cam) => R.compile(sc, cam), get q() { return q; }, get hdr() { return hdr; }, get info() { return R.info; } };
})();
