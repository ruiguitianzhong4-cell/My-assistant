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

  // ---- 素材。ch=使う模様 s=細かさ b=凹凸の深さ m=色のむら r=ざらつき（0=鏡 1=つや消し） me=金属らしさ rim=ふちに回る夕日
  const KIND = {
    hide: { ch: [.3, .7, 0], s: .62, b: .035, m: .5, r: .62, rim: .55 }, plate: { ch: [.5, .5, 0], s: .4, b: .045, m: .5, r: .45, rim: .6 }, feather: { ch: [.15, 0, .85], s: .55, b: .035, m: .42, r: .6, rim: .8 }, belly: { ch: [.5, .3, .2], s: .7, b: .025, m: .3, r: .7, rim: .4 },
    bone: { ch: [.4, 0, .6], s: .9, b: .012, m: .35, r: .38, rim: .4 }, stone: { ch: [.65, .35, 0], s: .3, b: .09, m: .6, r: .86, rim: .25 }, bark: { ch: [.3, 0, .7], s: .5, b: .06, m: .5, r: .95, rim: .3 }, leaf: { ch: [.6, .4, 0], s: .55, b: .09, m: .6, r: .85, rim: .5 },
    steel: { ch: [.35, 0, .65], s: 1.5, b: .0025, m: .16, r: .24, me: 1, rim: .25 }, iron: { ch: [.7, .3, 0], s: 1.6, b: .006, m: .3, r: .42, me: .9, rim: .3 }, leather: { ch: [.3, .7, 0], s: 3.2, b: .006, m: .35, r: .6, rim: .35 }, cloth: { ch: [.3, 0, .7], s: 2.6, b: .006, m: .3, r: .92, rim: .6 }, skin: { ch: [1, 0, 0], s: 1.5, b: .002, m: .12, r: .55, rim: .5 },
    gem: { ch: [1, 0, 0], s: .3, b: .01, m: .06, r: .07, rim: 0, gem: 1 },
  };
  const f = v => Number(v).toFixed(4);
  function mat(c, o = {}) {
    const { k = 'hide', ...rest } = o, q = KIND[k], m = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: q.r, metalness: q.me || 0, envMapIntensity: q.me ? 1.5 : q.gem ? 1.7 : .55, ...rest });
    m.onBeforeCompile = s => { s.uniforms.tD = uD;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vOP = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        #ifdef USE_INSTANCING
        vOP = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) + instanceMatrix[3].xyz * .37;
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D tD; varying vec3 vOP;
        vec2 pl(vec3 p, vec3 n) { vec3 a = abs(n); return a.x > a.y && a.x > a.z ? p.zy : a.y > a.z ? p.xz : p.xy; } // 面の向きに合う方向から模様を貼る
        float hD(vec2 p) { return dot(texture2D(tD, p).rgb, vec3(${q.ch.map(f)})); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 oN = normalize(cross(dFdx(vOP), dFdy(vOP))); vec2 pu = pl(vOP, oN) * ${f(q.s)}; float hd = hD(pu); diffuseColor.rgb *= 1. + (hd - .52) * ${f(q.m * 2)};`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (.5 - hd) * .35 * ${f(q.gem ? .2 : 1)}, .05, 1.);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1), far = clamp(1. - (vViewPosition.z - 10.) / 30., 0., 1.); vec3 g = sign(dt) * ((hD(pu + dFdx(pu)) - hd) * r1 + (hD(pu + dFdy(pu)) - hd) * r2) * ${f(q.b)} * far; normal = normalize(abs(dt) * normal - g); }`)
        .replace('#include <output_fragment>', `{ vec3 vv = normalize(vViewPosition); float fr = pow(1. - clamp(dot(normal, vv), 0., 1.), 3.); ${q.gem ? `
          vec3 ov = inverseTransformDirection(vv, viewMatrix); float a = texture2D(tD, pl(vOP * .33 - ov * .22, oN)).r, b = texture2D(tD, pl(vOP * 1.1 + ov * .35, oN)).g, fc = .5 + .5 * sin(dot(oN, vec3(5.1, 7.7, 3.9)) + dot(oN, ov) * 3.); // 奥の濁り、きらめき、面ごとの明暗（見る向きで動く）
          vec3 deep = diffuseColor.rgb * diffuseColor.rgb; outgoingLight = outgoingLight * .5 + mix(deep * .12, diffuseColor.rgb * .85, smoothstep(.3, .85, a * .7 + fc * .45)) * .7 + emissive * (.25 + a * .9) + (diffuseColor.rgb + .25) * (pow(b, 14.) * .5 + fr * 1.1);` : `outgoingLight += vec3(1., .52, .3) * (diffuseColor.rgb * .8 + .12) * fr * ${f(q.rim)} * (.35 + .65 * clamp(normal.y + .4, 0., 1.));`} }
        #include <output_fragment>`); };
    m.customProgramCacheKey = () => 'm' + k; return m;
  }

  // ---- 空（映り込みにも使う）
  const SKY = `vec3 skyC(vec3 n) { float h = n.y; vec3 c = mix(vec3(1.02, .40, .20), vec3(.72, .24, .22), smoothstep(0., .15, h)); c = mix(c, vec3(.10, .15, .24), smoothstep(.08, .55, h)); float s = dot(n, normalize(vec3(-.5, .2, -.8)));
    return c + vec3(1., .42, .14) * pow(max(s, 0.), 10.) * .55 + vec3(1.6, .8, .35) * pow(max(s, 0.), 90.) * .5; }`;
  const skyM = env => new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: { tD: uD, uT }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p; uniform sampler2D tD; uniform float uT; ${SKY}
    void main() { vec3 n = normalize(p); vec3 c = skyC(n); float s = dot(n, normalize(vec3(-.5, .2, -.8))); ${env ? 'c = mix(c, vec3(.03, .055, .05), smoothstep(.02, -.12, n.y)); c += vec3(3., 1.5, .7) * smoothstep(.97, .99, s);' : `
      vec2 q = n.xz / (n.y + .12); float a = texture2D(tD, q * vec2(.035, .1) + uT * .0006).r, b = texture2D(tD, q * vec2(.09, .24) - uT * .0009).r, k = smoothstep(.47, .72, a * .7 + b * .35) * smoothstep(.02, .14, n.y) * smoothstep(.75, .3, n.y); // たなびく雲
      c = mix(c, mix(vec3(.42, .20, .24), vec3(1.5, .62, .30), pow(max(s, 0.), 5.)), k * .75); c += vec3(3.6, 1.7, .7) * smoothstep(.9945, .9958, s);`} gl_FragColor = vec4(c, 1.); }` });

  // ---- 地面：泥と草のむら、空を映す水たまり
  const wetAt = (x, z) => { const s = (u, v) => { const X = ((u % 1 + 1) % 1) * N, Y = ((v % 1 + 1) % 1) * N; return det[((Y | 0) % N * N + (X | 0) % N) * 4] / 255; }; return s(x * .021 + .13, z * .021 + .4) * .75 + s(x * .07, z * .07) * .25; };
  function ground() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, envMapIntensity: .6 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { tD: uD, uT }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tD; uniform float uT; varying vec3 vW;').replace('#include <color_fragment>', `#include <color_fragment>
        vec3 d1 = texture2D(tD, vW.xz * .16).rgb, d2 = texture2D(tD, vW.zx * .045 + .3).rgb, d3 = texture2D(tD, vW.xz * .55).rgb; float wm = texture2D(tD, vW.xz * .021 + vec2(.13, .4)).r * .75 + texture2D(tD, vW.xz * .07).r * .25, flatA = 1. - smoothstep(26., 30., length(vW.xz));
        float gh = d1.r * .42 + d3.r * .34 + texture2D(tD, vW.zx * 1.45).r * .24, wet = smoothstep(.60, .635, wm - gh * .06 + .025) * flatA, damp = smoothstep(.47, .61, wm) * flatA;
        diffuseColor.rgb *= .55 + gh * .95; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105, .066, .04) * (.5 + gh), smoothstep(.45, .7, d2.r + (d1.r - .5) * .5) * .7); diffuseColor.rgb *= mix(1., .5, damp); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .02, .02), wet * .9);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(.96, .72, damp), .1, wet);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float nf = clamp(1. - (vViewPosition.z - 6.) / 26., 0., 1.); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 g = sign(dt) * (dFdx(gh) * r1 + dFdy(gh) * r2) * .12 * nf; vec3 rough = normalize(abs(dt) * normal - g);
          vec2 rp = vec2(texture2D(tD, vW.xz * .13 + uT * vec2(.012, .007)).r, texture2D(tD, vW.zx * .13 - uT * vec2(.009, .012)).r) - .5; vec3 wn = normalize((viewMatrix * vec4(rp.x * .1, 1., rp.y * .1, 0.)).xyz); normal = normalize(mix(rough, wn, wet)); }`).replace('#include <output_fragment>', 'outgoingLight = min(outgoingLight, vec3(1.15, .8, .55)); // まぶしすぎると獣の合図が見えなくなる\n#include <output_fragment>'); };
    return m;
  }
  // ---- 草：風になびく
  function grass(n, spot) {
    const g = new THREE.BufferGeometry(), p = [], h = [0, .4, .75, 1], w = [.045, .04, .024, 0], ix = []; h.forEach((y, i) => { const b = y * y * .3; p.push(-w[i], y, b, w[i], y, b); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.setAttribute('normal', new THREE.Float32BufferAttribute(h.flatMap(() => [0, 1, .3, 0, 1, .3]), 3));
    const m = new THREE.MeshLambertMaterial({ side: 2 }); m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vH;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vH = position.y; vec2 ip = instanceMatrix[3].xz; float wd = sin(uT * 1.5 + ip.x * .35 + ip.y * .22) * .6 + sin(uT * 3.7 + ip.x * 1.3) * .22 + .35; transformed.z += wd * .34 * vH * vH;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .3 + vH * 1.15;').replace('#include <output_fragment>', 'outgoingLight += diffuseColor.rgb * vec3(1., .5, .22) * vH * vH * .5;\n#include <output_fragment>'); }; // 夕日が葉先に透ける
    const o = new THREE.InstancedMesh(g, m, n), d = new THREE.Object3D(), c = new THREE.Color(); d.rotation.order = 'YXZ'; for (let i = 0; i < n; i++) { const [x, y, z, s, hue] = spot(i); d.position.set(x, y, z); d.rotation.set((Math.random() - .5) * .5, Math.random() * 6.283, 0); d.scale.set(s < 1 ? s * 1.9 : s, s * (.7 + Math.random() * .7), s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); o.setColorAt(i, c.setHex(hue)); } o.receiveShadow = true; o.frustumCulled = false; return o;
  }
  // ---- 漂う光の粒と、地を這う霧
  function air(sc) {
    const n = 150, p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 26; p.set([Math.sin(a) * r, .3 + Math.random() * 5, Math.cos(a) * r], i * 3); k[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
    const px = { value: 1 }, mo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, px }, vertexShader: 'attribute float k; uniform float uT, px; varying float a; void main() { vec3 p = position; p.x += sin(uT * .3 + k * 40.) * 1.2; p.y += sin(uT * .5 + k * 70.) * .5; p.z += cos(uT * .24 + k * 55.) * 1.2; a = .35 + .65 * pow(.5 + .5 * sin(uT * (1. + k) + k * 90.), 3.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = px * (26. + k * 34.) / max(1., -v.z); }', fragmentShader: 'varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(2.6, 1.35, .5) * pow(max(0., 1. - d), 2.2) * a, 1.); }' })); mo.frustumCulled = false; sc.add(mo);
    const fg = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xf0a583, transparent: true, opacity: .13, depthWrite: false, fog: false })), a = i / 12 * 6.283; s.scale.set(26, 5, 1); s.userData = { a, r: 27 + i % 3 * 6 }; sc.add(s); return s; });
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
      void main() { vec3 c = texture2D(t, u).rgb; if (k > 0.) c += texture2D(b1, u).rgb * .34 + texture2D(b2, u).rgb * .28; c = film(c * .92); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.12); c += vec3(-.004, .006, .010) * (1. - l) * (1. - l); // 暗い所を少し青緑に
        vec2 d = u - .5; c *= 1. - dot(d, d) * .55; c = pow(max(c, 0.), vec3(1. / 2.2)); c += (fract(sin(dot(gl_FragCoord.xy + fract(uT) * 60., vec2(12.9898, 78.233))) * 43758.5) - .5) * .012; gl_FragColor = vec4(c, 1.); }`);
  }
  const rt = (w, h, s = 0) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, samples: s, depthBuffer: !!s, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  function size(w, h) { if (!R) return; W = w; H = h; const pr = Math.min(devicePixelRatio, [1.2, 1.6, 2][q]); R.setPixelRatio(pr); R.setSize(w, h, false); [A, ...bl].forEach(o => o && o.dispose()); if (!hdr) return; const x = w * pr, y = h * pr; A = rt(x, y, q ? 4 : 2); bl = [rt(x / 4, y / 4), rt(x / 4, y / 4), rt(x / 10, y / 10), rt(x / 10, y / 10)]; }
  function pass(m, to, set) { for (const k in set) m.uniforms[k].value = set[k]; tri.material = m; R.setRenderTarget(to); R.render(tri, cv); }
  // 90コマごとに平均の間隔を見て、もたつくなら画質を1段落とす。落としても速くならなければ（省電力モードなど、端末側の上限）元に戻して、そのままにする
  let sum = 0, n = 0, last = 0, fixed = false, was = 0;
  function watch(now) { const d = now - last; last = now; if (fixed || d > 200 || d <= 0) return; sum += d; if (++n < 90) return; const av = sum / n; sum = n = 0; if (was) { if (av > was * .88) { fixed = true; quality(Math.min(2, q + 1)); return; } was = 0; } if (av > 23 && q > 0) { was = av; quality(q - 1); } }
  function quality(v) { q = v; size(W, H); }
  function draw(sc, cam, t) {
    uT.value = t; if (!hdr) return R.render(sc, cam); R.setRenderTarget(A); R.render(sc, cam); const g = q > 0, p = (o, a, b) => new THREE.Vector2(a / o.width, b / o.height);
    if (g) { pass(ms.pick, bl[0], { t: A.texture, px: p(A, 1, 1) }); pass(ms.blur, bl[1], { t: bl[0].texture, px: p(bl[0], 1, 0) }); pass(ms.blur, bl[0], { t: bl[1].texture, px: p(bl[0], 0, 1) }); pass(ms.blur, bl[2], { t: bl[0].texture, px: p(bl[2], 1, 0) }); pass(ms.blur, bl[3], { t: bl[2].texture, px: p(bl[2], 0, 1) }); pass(ms.blur, bl[2], { t: bl[3].texture, px: p(bl[2], 1.6, 0) }); pass(ms.blur, bl[3], { t: bl[2].texture, px: p(bl[2], 0, 1.6) }); }
    pass(ms.out, null, { t: A.texture, b1: bl[0].texture, b2: bl[3].texture, k: g ? 1 : 0, uT: t });
  }
  return { mat, sky: () => skyM(0), ground, grass, wetAt, air, shade, setup, size, draw, watch, quality(v) { fixed = true; quality(v); }, get q() { return q; }, get hdr() { return hdr; }, get info() { return R.info; } };
})();
