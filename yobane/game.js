'use strict';
{
// ===== 調整用の数値（ゲームバランスはここを触る） =====
const T = {
  hp: 100, shotDmg: 6, shotRate: 6, slashDmg: 42, charges: 3, recharge: 1.7,
  dashDist: 7, dashTime: .2, slashRange: 75, slashAngle: .6, perfectWindow: .45,
  bulletSpeed: 34, speed: 62,
  hpOf: { scout: 40, lancer: 75, gunner: 95, boss: 2400 },
  waves: [
    { max: 3, list: ['scout', 'scout', 'scout', 'scout', 'scout'] },
    { max: 4, list: ['scout', 'lancer', 'scout', 'scout', 'lancer', 'scout'] },
    { max: 4, list: ['gunner', 'scout', 'scout', 'gunner', 'scout', 'lancer', 'scout'] },
    { max: 5, list: ['lancer', 'gunner', 'scout', 'lancer', 'scout', 'gunner', 'scout', 'lancer', 'scout'] },
    { max: 1, list: ['boss'] },
  ],
};
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t, ease = (r, dt) => 1 - Math.exp(-r * dt);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ===== 保存（この端末だけ） =====
const KEY = 'yobane-save-1';
let save = { parts: 0, armor: 0, gun: 0, blade: 0, level: 1, best: 0, mute: false, learned: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

// ===== 描画の土台 =====
THREE.ColorManagement.enabled = false;
const renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // 色はシェーダーの中で直接決める
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .3, 900);
let W = 1, H = 1, boundX = 7, baseFov = 62, pixelRatio = Math.min(devicePixelRatio || 1, 2);
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(pixelRatio); renderer.setSize(W, H, false);
  cam.aspect = W / H; baseFov = W < H ? 62 : 52;
  boundX = clamp(7 + (W / H - .5) * 5, 6, 12);
}
addEventListener('resize', resize);

// 夜(0)→夜明け(1) の色
const C = h => new THREE.Color(h);
const PAL = {
  top: ['#080d2c', '#27428c'], mid: ['#1b2a6b', '#c2608e'], hor: ['#6470c0', '#ffc98a'],
  lit: ['#a9b9f5', '#ffe2bd'], shade: ['#182052', '#7a4f8c'],
};
const U = { uTime: { value: 0 }, uScroll: { value: 0 }, uDawn: { value: 0 }, uNoise: { value: null }, uLight: { value: V(-.35, .6, -.7).normalize() } };
for (const k in PAL) { PAL[k] = PAL[k].map(C); U[k] = { value: PAL[k][0].clone() }; }
function setDawn(d) { U.uDawn.value = d; for (const k in PAL) U[k].value.copy(PAL[k][0]).lerp(PAL[k][1], d); }

// つなぎ目のない雲用ノイズ画像
{
  const N = 256, a = new Float32Array(N * N);
  for (let o = 0, f = 4, amp = .5; o < 6; o++, f *= 2, amp *= .52) {
    const g = Array.from({ length: f * f }, Math.random), s = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * f, v = y / N * f, i = u | 0, j = v | 0, p = s(u - i), q = s(v - j), i1 = (i + 1) % f, j1 = (j + 1) % f;
      a[y * N + x] += amp * lerp(lerp(g[j * f + i], g[j * f + i1], p), lerp(g[j1 * f + i], g[j1 * f + i1], p), q);
    }
  }
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = clamp((a[i] - .2) / .6, 0, 1) * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  U.uNoise.value = t;
}

// 空・月・太陽・星
const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: U,
  vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 d;uniform vec3 top,mid,hor;uniform float uDawn,uTime;uniform sampler2D uNoise;
  float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);
    vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.62,y));
    vec3 g=floor(n*130.);float s=step(.9965,h(g))*smoothstep(.55,.1,length(fract(n*130.)-.5));
    c+=s*(.5+.5*sin(uTime*2.+h(g+3.)*60.))*(1.-uDawn)*smoothstep(.08,.3,y);
    vec3 m=normalize(vec3(-.13,.33-.1*uDawn,-1.));float r=length(n-m);
    vec2 q=(n.xy-m.xy)*3.;float cr=texture2D(uNoise,q*.45+.2).r;
    float disc=smoothstep(.152,.149,r);
    c+=vec3(.42,.5,.85)*exp(-r*7.)*.8*(1.-uDawn*.8);
    c=mix(c,mix(vec3(.66,.72,.95),vec3(.97,.96,.93),smoothstep(.35,.75,cr)),disc*(1.-uDawn*.8));
    vec3 u=normalize(vec3(.16,-.06+.13*uDawn,-1.));float k=length(n-u);
    c+=uDawn*(vec3(1.,.62,.3)*exp(-k*4.)*.75+vec3(1.,.95,.8)*smoothstep(.075,.06,k));
    float w=texture2D(uNoise,vec2(n.x*.7+uTime*.002,n.y*5.)).r;
    c=mix(c,hor*1.08,smoothstep(.52,.85,w)*.4*smoothstep(.0,.08,y)*smoothstep(.5,.15,y)*(1.-disc));
    gl_FragColor=vec4(c,1.);}`
}));
sky.renderOrder = -10; scene.add(sky);

// 雲海
const cloudGeo = new THREE.PlaneGeometry(760, 520, 110, 110); cloudGeo.rotateX(-Math.PI / 2); cloudGeo.translate(0, 0, -220);
const clouds = new THREE.Mesh(cloudGeo, new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: `uniform sampler2D uNoise;uniform float uScroll;varying vec3 w;
  void main(){vec3 p=position;w=(modelMatrix*vec4(p,1.)).xyz;vec2 q=vec2(w.x,w.z-uScroll);
    float n=texture2D(uNoise,q*.0045).r;p.y+=(n-.5)*20.+(texture2D(uNoise,q*.014).r-.5)*4.;w.y=p.y;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader: `uniform sampler2D uNoise;uniform float uScroll,uDawn;uniform vec3 lit,shade,hor;varying vec3 w;
  float f(vec2 q){return texture2D(uNoise,q*.0045).r*.6+texture2D(uNoise,q*.014).r*.27+texture2D(uNoise,q*.047).r*.13;}
  void main(){vec2 q=vec2(w.x,w.z-uScroll);float a=f(q),b=f(q+vec2(-3.,-7.));
    float l=clamp(.42+(a-b)*2.7+(a-.5)*1.7,0.,1.);
    vec3 c=mix(shade,lit,l*l*(3.-2.*l));c=mix(shade*.75,c,smoothstep(.2,.45,a));
    float d=length(w.xz-cameraPosition.xz);c=mix(c,hor,smoothstep(60.,390.,d));
    gl_FragColor=vec4(c,1.);}`
}));
clouds.position.y = -22; scene.add(clouds);

// ===== ロボット用の素材：影絵のように面で塗り、月の光で縁を光らせる =====
function mechMat() {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({ uFlash: { value: 0 }, uRim: { value: C('#cfe0ff') } }, U), side: THREE.DoubleSide,
    vertexShader: `attribute vec3 tint;attribute float glow;varying vec3 n,c,w;varying float g;
    void main(){mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m=m*instanceMatrix;
    #endif
      vec4 p=m*vec4(position,1.);w=p.xyz;n=normalize(mat3(m)*normal);c=tint;g=glow;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 n,c,w;varying float g;uniform vec3 uLight,uRim,hor,shade,lit;uniform float uFlash,uDawn;
    void main(){vec3 N=normalize(n),v=cameraPosition-w;float d=length(v);v/=d;
      float l=dot(N,uLight)*.5+.5;l=.3+.35*step(.42,l)+.45*step(.72,l);
      vec3 k=c*mix(shade*1.5+.12,lit,l);
      k+=uRim*pow(1.-abs(dot(N,v)),3.)*.55;
      k=mix(k,hor,smoothstep(50.,330.,d)*.95);
      k=mix(k,c*1.25,g);k=mix(k,vec3(1.),uFlash);
      gl_FragColor=vec4(k,1.);}`
  });
}
// 部品：上下で太さの違う箱。[下幅,下奥行,上幅,上奥行,高さ], 位置, 回転, 色, 発光, 根元基準か
function builder() {
  const P = [], N = [], Tn = [], G = [];
  const api = {
    add([w0, d0, w1, d1, h], pos, rot, col, glow = 0, base = false) {
      let g = new THREE.BoxGeometry(1, 1, 1); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (t ? w1 : w0), (p.getY(i) + (base ? .5 : 0)) * h, p.getZ(i) * (t ? d1 : d0)); }
      g = g.toNonIndexed(); g.applyMatrix4(new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(1, 1, 1)));
      g.computeVertexNormals(); const c = C(col);
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) { Tn.push(c.r, c.g, c.b); G.push(glow); }
      return api;
    },
    both(s, p, r, c, g, b) { api.add(s, p, r, c, g, b); return api.add(s, [-p[0], p[1], p[2]], [r[0], -r[1], -r[2]], c, g, b); },
    geo() {
      const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
      g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('tint', f(Tn, 3)); g.setAttribute('glow', f(G, 1)); return g;
    }
  };
  return api;
}
// 機体は -z 向き。人型を基本に、鳥のくちばしと羽の刃を足す
function bodyParts(b, c) {
  b.add([.95, .6, 1.35, .85, .8], [0, .5, 0], [.12, 0, 0], c.main).add([.5, .3, .8, .3, .5], [0, .55, -.42], [-.25, 0, 0], c.sub)
    .add([.6, .5, .5, .4, .4], [0, -.02, 0], [0, 0, 0], c.dark).add([.45, .5, .9, .65, .4], [0, -.34, .04], [0, 0, 0], c.main)
    .add([.36, .42, .24, .3, .36], [0, 1.14, -.06], [0, 0, 0], c.main).add([.2, .24, .05, .05, .5], [0, 1.1, -.2], [-1.75, 0, 0], c.sub, 0, true)
    .add([.38, .08, .38, .08, .07], [0, 1.18, -.23], [0, 0, 0], c.eye, 1)
    .add([.07, .34, .03, .06, c.crest], [0, 1.25, .1], [.95, 0, 0], c.accent, 0, true)
    .both([.5, .7, .75 * c.bulk, .9 * c.bulk, .6 * c.bulk], [1, .78, 0], [0, 0, -.3], c.main).both([.1, .5, .1, .7, .5], [1.32 * c.bulk, .84, 0], [0, 0, -.3], c.accent)
    .add([.75, .45, .9, .5, .8], [0, .58, .58], [0, 0, 0], c.dark);
}
function legParts(b, c) {
  b.both([.34, .38, .46, .48, .8], [.34, -.75, .24], [-.55, 0, .1], c.dark).both([.58, .66, .36, .42, 1.15], [.45, -1.45, .82], [-.75, 0, .1], c.main)
    .both([.1, .5, .22, .16, .8], [.45, -1.28, .52], [-.75, 0, .1], c.accent).both([.42, .2, .3, .5, .4], [.5, -2, 1.3], [-1, 0, 0], c.dark);
}
function gunArm(b, c, len) {
  b.add([.26, .28, .3, .32, .6], [1.1, .28, -.12], [.4, 0, .1], c.dark).add([.4, .42, .3, .32, .7], [1.12, .02, -.6], [1.35, 0, 0], c.main)
    .add([.2, .34, .14, .2, len], [1.12, -.02, -.7], [-1.57, 0, 0], c.dark, 0, true).add([.12, .4, .08, .1, len * .5], [1.12, .1, -.8], [-1.57, 0, 0], c.accent, 0, true);
}
function wing(b, c, n, len, a0, a1, side) {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0, L = len * (1 - .38 * Math.abs(t - .35)), a = lerp(a0, a1, t);
    b.add([.16, .07, .44, .09, L * .35], [0, 0, i * .05], [.35, 0, -a * side], c.dark, 0, true);
    const q = V(0, L * .33, 0).applyEuler(new THREE.Euler(.35, 0, -a * side));
    b.add([.46, .08, .03, .02, L * .75], [q.x, q.y, q.z + i * .05], [.35, 0, -a * side], i % 2 ? c.sub : c.main, 0, true);
    b.add([.07, .1, .02, .03, L * .6], [q.x, q.y, q.z + i * .05 + .01], [.35, 0, -a * side], c.wingGlow, .9, true);
  }
}
const COL = {
  me: { main: '#f3f0ff', sub: '#5668d8', dark: '#2c3468', accent: '#ff5a3c', eye: '#7ff0ff', wingGlow: '#7ff0ff', crest: .8, bulk: 1 },
  scout: { main: '#4a3560', sub: '#6e4a78', dark: '#1d1733', accent: '#ff5a3c', eye: '#ffb14a', wingGlow: '#ff7a4a', crest: .3, bulk: .85 },
  lancer: { main: '#8c2f45', sub: '#c44a4a', dark: '#2a1530', accent: '#ffb14a', eye: '#ffe08a', wingGlow: '#ffb14a', crest: 1.1, bulk: 1 },
  gunner: { main: '#31476a', sub: '#4d6b8c', dark: '#131a33', accent: '#d64ad0', eye: '#ff8af0', wingGlow: '#ff6ae0', crest: .2, bulk: 1.35 },
  boss: { main: '#241c3c', sub: '#8c2f45', dark: '#120e22', accent: '#ff5a3c', eye: '#ffe08a', wingGlow: '#ff5a3c', crest: 1.6, bulk: 1.4 },
};
const GEO = {};
for (const k of ['scout', 'lancer', 'gunner', 'boss']) {
  const b = builder(), c = COL[k]; bodyParts(b, c); legParts(b, c); gunArm(b, c, k === 'gunner' ? 2.6 : 1.4);
  if (k === 'lancer') b.add([.5, .5, .04, .04, 3.4], [-1.12, 0, -.4], [-1.57, 0, 0], c.accent, 0, true).add([.7, .7, .5, .5, .3], [-1.12, 0, -.4], [-1.57, 0, 0], c.main);
  else b.add([.3, .32, .3, .32, 1.1], [-1.12, .05, -.2], [.7, 0, 0], c.dark);
  const [n, l] = { scout: [1, 2], lancer: [2, 2.6], gunner: [2, 1.7], boss: [5, 4.2] }[k];
  for (const s of [1, -1]) { const w = builder(); wing(w, c, n, l, .5, 2, s); const g = w.geo(), a = g.attributes; for (let i = 0; i < a.position.count; i += 1) {} g.translate(s * .4, .8, .8); merge(b, g); }
  GEO[k] = b.geo2 ? b.geo2() : b.geo();
}
function merge(b, g) { // 羽を本体に合成
  const old = b.geo2 ? b.geo2() : b.geo(), out = new THREE.BufferGeometry();
  for (const n of ['position', 'normal', 'tint', 'glow']) out.setAttribute(n, new THREE.Float32BufferAttribute([...old.attributes[n].array, ...g.attributes[n].array], old.attributes[n].itemSize));
  b.geo2 = () => out;
}
const part = (mat, f) => { const b = builder(); f(b); const m = new THREE.Mesh(b.geo(), mat); m.frustumCulled = false; return m; };
const me = new THREE.Group(), meMat = mechMat(), mp = {};
mp.body = part(meMat, b => bodyParts(b, COL.me)); mp.legs = part(meMat, b => legParts(b, COL.me));
mp.gun = part(meMat, b => gunArm(b, COL.me, 1.9));
mp.arm = part(meMat, b => b.add([.3, .32, .28, .3, .6], [0, -.3, 0], [0, 0, 0], COL.me.dark).add([.3, .34, .42, .46, .75], [0, -.8, -.1], [.25, 0, 0], COL.me.main).add([.12, .12, .12, .12, .5], [0, -1.2, -.2], [1.2, 0, 0], COL.me.accent));
mp.arm.position.set(-1.1, .65, 0);
for (const s of [1, -1]) { const w = part(meMat, b => wing(b, COL.me, 4, 3.1, .35, 2.15, s)); w.position.set(s * .35, .75, .85); mp[s > 0 ? 'wr' : 'wl'] = w; }
me.add(...Object.values(mp)); scene.add(me);

// 雲から突き出した塔（速さを感じさせる目印）
const spires = (() => {
  const b = builder();
  b.add([7, 7, 3, 3, 46], [0, 0, 0], [0, .4, 0], '#3a4484').add([1.2, 1.2, .1, .1, 26], [0, 23, 0], [0, .4, 0], '#3a4484', 0, true).both([1.5, 9, .4, 2, 34], [3.6, -4, 0], [0, .4, .1], '#2c3468').add([4.4, 4.4, 4.4, 4.4, .5], [0, 12, 0], [0, .4, 0], '#ffd9a0', .9);
  const m = new THREE.InstancedMesh(b.geo(), mechMat(), 16); m.frustumCulled = false; scene.add(m);
  const put = (s, z) => { s.x = (Math.random() < .5 ? -1 : 1) * rnd(26, 150); s.z = z; s.y = rnd(-32, -14); s.k = rnd(.6, 1.5); };
  const a = Array.from({ length: 16 }, (_, i) => { const s = {}; put(s, -i * 26); return s; }), M = new THREE.Matrix4();
  return { step(d) { a.forEach((s, i) => { s.z += d; if (s.z > 30) put(s, s.z - 420); M.makeScale(s.k, s.k, s.k).setPosition(s.x, s.y, s.z); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; } };
})();

// ===== 光の点と線：毎フレーム書き直してまとめて描く =====
const blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const dynAttr = (g, n, s, c) => { const a = new THREE.BufferAttribute(new Float32Array(c * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a.array; };
const PMAX = 1800, pg = new THREE.BufferGeometry(), pA = dynAttr(pg, 'position', 3, PMAX), pC = dynAttr(pg, 'col', 4, PMAX), pS = dynAttr(pg, 'ss', 2, PMAX);
const uPx = { value: 1 };
const points = new THREE.Points(pg, new THREE.ShaderMaterial({
  ...blend, uniforms: { uPx },
  vertexShader: `attribute vec4 col;attribute vec2 ss;uniform float uPx;varying vec4 c;varying float s;void main(){c=col;s=ss.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(ss.x*uPx/max(.1,-p.z),900.);}`,
  fragmentShader: `varying vec4 c;varying float s;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a=0.,k=.25;vec3 o=c.rgb;
    if(s<.5){a=pow(max(0.,1.-r),2.2);o=mix(o,vec3(1.),smoothstep(.55,.95,1.-r));}
    else if(s<1.5){a=smoothstep(.12,0.,abs(r-.86));k=.8;}
    else if(s<2.5){vec2 q=abs(p);float m=max(q.x,q.y);a=step(.84,m)*step(m,.95)*step(.5,min(q.x,q.y));k=1.;}
    else if(s<3.5){a=pow(max(0.,1.-r),2.)*.5+max(0.,1.-abs(p.x)*22.)*pow(1.-abs(p.y),3.)*step(r,1.)+max(0.,1.-abs(p.y)*22.)*pow(1.-abs(p.x),3.);a=min(a,1.);o=mix(o,vec3(1.),a*.7);}
    else if(s<4.5){a=smoothstep(1.,.75,r);o=mix(o,vec3(1.),smoothstep(.62,.4,r));k=.95;}
    else{a=pow(max(0.,1.-r),1.5);k=1.;}
    a*=c.a;if(a<.004)discard;gl_FragColor=vec4(o*a,a*k);}`
}));
const LMAX = 1400, lg = new THREE.BufferGeometry(), lA = dynAttr(lg, 'position', 3, LMAX * 4), lC = dynAttr(lg, 'col', 4, LMAX * 4), lU = dynAttr(lg, 'u', 1, LMAX * 4);
{ const ix = new Uint16Array(LMAX * 6); for (let i = 0; i < LMAX; i++) ix.set([0, 1, 2, 2, 1, 3].map(k => k + i * 4), i * 6); lg.setIndex(new THREE.BufferAttribute(ix, 1)); }
const lines = new THREE.Mesh(lg, new THREE.ShaderMaterial({
  ...blend, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 col;attribute float u;varying vec4 c;varying float v;void main(){c=col;v=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec4 c;varying float v;void main(){float e=1.-abs(v),a=smoothstep(0.,.6,e)*c.a;gl_FragColor=vec4(mix(c.rgb,vec3(1.),smoothstep(.55,1.,e)*.85)*a,a*.45);}`
}));
points.frustumCulled = lines.frustumCulled = false; lines.renderOrder = 5; points.renderOrder = 6; scene.add(lines, points);
let pn = 0, ln = 0;
const GLOW = 0, RING = 1, LOCK = 2, FLARE = 3, ORB = 4, SMOKE = 5;
function pt(x, y, z, size, c, a, shape = GLOW) { if (pn >= PMAX || a <= 0) return; pA.set([x, y, z], pn * 3); pC.set([c.r, c.g, c.b, a], pn * 4); pS[pn * 2] = size; pS[pn * 2 + 1] = shape; pn++; }
const t1 = V(), t2 = V(), t3 = V();
function ln2(a, b, w0, w1, c, a0, a1) {
  if (ln >= LMAX) return;
  t1.subVectors(b, a); t2.subVectors(cam.position, a); t3.crossVectors(t1, t2); const l = t3.length(); if (l < 1e-5) return; t3.multiplyScalar(1 / l);
  const i = ln * 4;
  lA.set([a.x - t3.x * w0, a.y - t3.y * w0, a.z - t3.z * w0, a.x + t3.x * w0, a.y + t3.y * w0, a.z + t3.z * w0, b.x - t3.x * w1, b.y - t3.y * w1, b.z - t3.z * w1, b.x + t3.x * w1, b.y + t3.y * w1, b.z + t3.z * w1], i * 3);
  lC.set([c.r, c.g, c.b, a0, c.r, c.g, c.b, a0, c.r, c.g, c.b, a1, c.r, c.g, c.b, a1], i * 4); lU.set([-1, 1, -1, 1], i); ln++;
}
function flush() {
  pg.setDrawRange(0, pn); lg.setDrawRange(0, ln * 6);
  for (const g of [pg, lg]) for (const k in g.attributes) { const a = g.attributes[k], n = (g === pg ? pn : ln * 4) * a.itemSize; a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n)); a.needsUpdate = true; }
  pn = ln = 0;
}
const K = { cyan: C('#7ff0ff'), white: C('#ffffff'), shu: C('#ff5a3c'), fire: C('#ffa040'), pink: C('#ff3fa0'), mag: C('#ff6ae0'), smoke: C('#3a3a66'), gold: C('#ffd26a'), pale: C('#c9d4ff') };

class Trail {
  constructor(n, w, c) { this.p = []; this.n = n; this.w = w; this.c = c; }
  push(x, y, z, flow) { for (const q of this.p) q.z += flow; this.p.unshift(V(x, y, z)); if (this.p.length > this.n) this.p.pop(); }
  draw(a) { const p = this.p, n = this.n; for (let i = 0; i < p.length - 1; i++) { if (p[i + 1].z > cam.position.z - 2) break; ln2(p[i], p[i + 1], this.w * (1 - i / n), this.w * (1 - (i + 1) / n), this.c, a * (1 - i / n), a * (1 - (i + 1) / n)); } }
}

// 粒
const parts = [];
function spark(p, n, spd, c, size, life, shape = GLOW) { for (let i = 0; i < n && parts.length < 700; i++) { const v = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(spd * rnd(.3, 1)); parts.push({ p: p.clone(), v, c, size: size * rnd(.6, 1.3), t: 0, life: life * rnd(.6, 1.2), shape, grow: shape === SMOKE ? 2 : -.6 }); } }
function pop(p, size, c, life, shape, grow = 1) { parts.push({ p: p.clone(), v: V(), c, size, t: 0, life, shape, grow }); }
function boom(p, k = 1) {
  pop(p, 11 * k, K.gold, .35, FLARE, .6); pop(p, 3 * k, K.gold, .5, RING, 5); pop(p, 7 * k, K.fire, .5, GLOW, .8);
  spark(p, 14, 6 * k, K.smoke, 3.4 * k, 1, SMOKE); spark(p, 22, 22 * k, K.fire, 1.1 * k, .6); spark(p, 10, 12 * k, K.shu, 2.6 * k, .5);
}

// ===== 音（すべてその場で合成） =====
const snd = (() => {
  let ac, out, noise, next = 0, step = 0, mode = 0;
  const init = () => {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = save.mute ? 0 : .5; out.connect(comp); comp.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  };
  const env = (v, at, d) => { const g = ac.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0008, at + d); g.connect(out); return g; };
  const tone = (f0, f1, d, v, type = 'square', at = ac.currentTime, lp) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + d); let n = o; if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); n = f; } n.connect(env(v, at, d)); o.start(at); o.stop(at + d); };
  const hiss = (f0, f1, d, v, at = ac.currentTime, type = 'bandpass') => { const s = ac.createBufferSource(); s.buffer = noise; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = .8; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + d); s.connect(f); f.connect(env(v, at, d)); s.start(at, Math.random() * .4); s.stop(at + d); };
  const S = {
    shot: () => tone(1500, 380, .08, .05), hit: () => tone(300, 160, .05, .05), slash: () => { hiss(6000, 700, .28, .6); tone(1900, 240, .22, .12, 'sawtooth'); },
    dash: () => hiss(500, 3200, .25, .4), perfect: () => { tone(880, 1760, .35, .16, 'sine'); tone(1320, 2640, .5, .1, 'sine'); },
    boom: () => { hiss(900, 60, .6, .9, undefined, 'lowpass'); tone(120, 34, .5, .5, 'sine'); }, hurt: () => { tone(220, 60, .35, .3, 'sawtooth'); hiss(1200, 200, .3, .5); },
    warn: () => tone(740, 740, .09, .06), beam: () => { tone(300, 90, .5, .2, 'sawtooth'); hiss(3000, 500, .5, .3); }, pick: () => { tone(520, 1040, .18, .14, 'triangle'); }, no: () => tone(160, 120, .1, .1),
  };
  const bass = [45, 45, 41, 43], arp = [0, 7, 12, 15, 19, 15, 12, 7], hz = n => 440 * 2 ** ((n - 69) / 12);
  return {
    init, play: n => { if (ac && ac.state === 'running' && !save.mute) S[n](); }, vol: () => { if (out) out.gain.value = save.mute ? 0 : .5; }, mode: m => mode = m,
    tick() {
      if (!ac || ac.state !== 'running' || save.mute) return; const q = 60 / 138 / 4; if (next < ac.currentTime) next = ac.currentTime + .05;
      while (next < ac.currentTime + .15) {
        const b = bass[(step >> 4) & 3] + (mode > 1 && (step >> 6) & 1 ? 1 : 0), s = step & 15;
        if (mode) { if (s % 4 === 0) tone(140, 40, .16, .4, 'sine', next); if (s % 4 === 2) hiss(8000, 6000, .05, .1, next, 'highpass'); if (s === 4 || s === 12) hiss(2200, 900, .13, .22, next); if (s % 2 === 0 || mode > 1) tone(hz(b - 12), hz(b - 12), .13, .2, 'sawtooth', next, 420); }
        if (mode || s % 2 === 0) tone(hz(b + 12 + arp[s & 7]), hz(b + 12 + arp[s & 7]), mode ? .14 : .4, mode ? .035 : .05, mode ? 'square' : 'triangle', next, 2200);
        next += q * (mode ? 1 : 1.5); step++;
      }
    }
  };
})();

// ===== ゲームの状態 =====
let G = null, state = 'title', time = 0, slow = 1, slowT = 0, shake = 0, flow = T.speed, dawnTo = 0;
const enemies = [], shots = [], bullets = [], beams = [], missiles = [];
const P = { p: V(), to: V(), v: V(), inv: 0, dash: null, slash: null, spread: 0, swing: 9, roll: 0 };
const trails = [[-2.6, 2.6], [2.6, 2.6], [-.45, -2], [.5, -2]].map(([x, y], i) => ({ x, y, t: new Trail(i < 2 ? 20 : 14, i < 2 ? .13 : .24, i < 2 ? K.pale : K.cyan) }));

const UP = [
  { id: 'rate', n: '連射', d: '自動射撃の間隔が短くなる', max: 3, i: 'M3 7h9M3 12h13M3 17h9M18 8l4 4-4 4', f: () => G.rate *= 1.3 },
  { id: 'dmg', n: '高出力ビーム', d: '自動射撃の威力が35%上がる', max: 3, i: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z', f: () => G.dmg *= 1.35 },
  { id: 'multi', n: '二連装', d: '一度に撃つ弾が1発増える', max: 2, i: 'M7 21V5M4 8l3-4 3 4M17 21V5M14 8l3-4 3 4', f: () => G.multi++ },
  { id: 'mis', n: '羽ミサイル', d: '追いかけるミサイルを定期的に放つ', max: 3, i: 'M4 20c0-8 4-14 14-16-1 10-7 14-14 16zM4 20l8-9', f: () => G.mis += 3 },
  { id: 'blade', n: '長刀', d: '斬撃の威力が50%上がる', max: 3, i: 'M20 3L8 15M5 13l6 6M4 20l3-3', f: () => G.blade *= 1.5 },
  { id: 'wide', n: '衝撃波', d: '斬った敵のまわりの敵も傷つける', max: 1, i: 'M12 12h.01M7 7a7 7 0 000 10M17 7a7 7 0 010 10M4 4a12 12 0 000 16M20 4a12 12 0 010 16', f: () => G.wide = true },
  { id: 'boost', n: '増槽', d: 'ブーストを1回分多くためられる', max: 2, i: 'M7 3h10v18H7zM7 9h10M7 15h10', f: () => { G.maxC++; G.c++; pips(); } },
  { id: 'cool', n: '急速充填', d: 'ブーストの回復が30%速くなる', max: 3, i: 'M13 2L5 14h6l-1 8 8-12h-6z', f: () => G.cool *= .7 },
  { id: 'heal', n: '応急修理', d: '機体を45回復する', max: 9, i: 'M12 4v16M4 12h16', f: () => G.hp = Math.min(G.maxHp, G.hp + 45) },
];
const hpMul = () => 1 + (save.level - 1) * .28, dmgMul = () => 1 + (save.level - 1) * .12;

function show(id) { for (const s of ['title', 'pick', 'pause', 'res']) $(s).hidden = s !== id; $('hud').hidden = !G || id === 'title'; }
let msgT = 0, tipT = 0;
const msg = (s, t = 1.3) => { $('msg').textContent = s; $('msg').style.opacity = 1; msgT = t; };
const tip = s => { if ($('tip').textContent !== s) $('tip').textContent = s; $('tip').style.opacity = s ? 1 : 0; };
function pips() { $('pips').innerHTML = Array.from({ length: G.maxC }, () => '<b><i></i></b>').join(''); }

function reset() {
  for (const e of enemies) { scene.remove(e.m); e.mat.dispose(); }
  for (const a of [enemies, shots, bullets, beams, missiles]) a.length = 0;
  P.p.set(0, -1, 0); P.to.copy(P.p); P.dash = P.slash = null; P.inv = 1; slow = 1; slowT = 0;
}
function start() {
  reset();
  G = { hp: T.hp + save.armor * 10, maxHp: T.hp + save.armor * 10, rate: T.shotRate, dmg: T.shotDmg * (1 + save.gun * .06), multi: 1, mis: 0, blade: 1 + save.blade * .08, wide: false, maxC: T.charges, c: T.charges, cool: T.recharge,
    wave: 0, queue: [], spawnT: 0, shotT: 0, misT: 2, score: 0, kills: 0, perfect: 0, slashN: 0, time: 0, revived: false, got: {}, moved: 0, combo: 0, comboT: 0, clearT: 0 };
  pips(); state = 'play'; show(''); snd.mode(1); wave(0);
}
function wave(i) {
  G.wave = i; G.queue = T.waves[i].list.slice(); G.spawnT = 1; G.clearT = 0; dawnTo = i / 4; state = 'play'; show('');
  const boss = i === 4; msg(boss ? '敵隊長機、接近' : `第${i + 1}波`, boss ? 2.2 : 1.3); if (boss) { snd.mode(2); snd.play('warn'); }
  $('wv').textContent = boss ? '決戦' : `第${i + 1}波 / 5`;
}
function spawn(type) {
  const mat = mechMat(); mat.uniforms.uRim.value = C(type === 'boss' ? '#ff9a7a' : '#d8c8ff');
  const m = new THREE.Mesh(GEO[type], mat), s = { scout: 1.25, lancer: 1.4, gunner: 1.5, boss: 3.2 }[type]; m.scale.setScalar(s); m.frustumCulled = false; scene.add(m);
  const hp = T.hpOf[type] * hpMul(), side = Math.random() < .5 ? -1 : 1;
  const e = { type, m, mat, s, r: 1.9 * s, hp, max: hp, p: V(side * rnd(25, 45), rnd(8, 24), -130), v: V(), to: V(), st: 'in', t: 0, moveT: 0, fire: rnd(1.2, 2.6), flash: 0, trail: new Trail(12, .22 * s, type === 'lancer' ? K.gold : K.shu), pat: 0 };
  goal(e); enemies.push(e); return e;
}
function goal(e) {
  const b = e.type === 'boss', w = boundX * (b ? .8 : 1.5);
  e.to.set(rnd(-w, w), b ? rnd(6, 12) : rnd(-1, 14), b ? rnd(-46, -36) : e.type === 'gunner' ? rnd(-62, -48) : rnd(-50, -32)); e.moveT = rnd(1.2, 2.6);
}
function hitEnemy(e, d, slash) {
  if (e.dead) return; e.hp -= d; e.flash = 1; G.score += Math.round(d);
  if (e.hp > 0) return;
  e.dead = true; boom(e.p, e.type === 'boss' ? 3 : 1.3); snd.play('boom'); shake = Math.max(shake, e.type === 'boss' ? 1.6 : .5);
  G.kills++; G.combo++; G.comboT = 2.5; G.score += (e.type === 'boss' ? 3000 : 150) * Math.min(G.combo, 8);
  if (G.combo > 1 && e.type !== 'boss') msg(`${G.combo} 連撃墜`, .8);
  if (slash) G.c = Math.min(G.maxC, G.c + .5);
  if (e.type === 'boss') { bullets.length = beams.length = missiles.length = 0; slow = .2; slowT = 1.2; }
}
function hurt(d) {
  if (P.inv > 0 || P.dash || P.slash || state !== 'play') return;
  G.hp -= d * dmgMul(); P.inv = .9; shake = 1; G.combo = 0; snd.play('hurt'); spark(P.p, 16, 14, K.shu, 1.2, .5); $('hurt').style.opacity = .6; meMat.uniforms.uFlash.value = 1;
  if (G.hp <= 0) { G.hp = 0; boom(P.p, 2); snd.play('boom'); state = 'dying'; G.clearT = 0; slow = .3; slowT = 1; }
}

// ===== 操作：ドラッグで移動、フリックで回避／斬り込み =====
const scr = V();
function toScreen(p) { scr.copy(p).project(cam); return [(scr.x + 1) / 2 * W, (1 - scr.y) / 2 * H, scr.z]; }
function flick(dx, dy) {
  if (state !== 'play' || P.dash || P.slash) return;
  if (G.c < 1) { snd.play('no'); return; }
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  // 間一髪の回避か
  let near = false; const W1 = T.perfectWindow;
  for (const b of bullets) { const t = (P.p.z - b.p.z) / b.v.z; if (t > 0 && t < W1 && Math.hypot(b.p.x + b.v.x * t - P.p.x, b.p.y + b.v.y * t - P.p.y) < 2.6) near = true; }
  for (const b of beams) if (b.t > b.aim - .3 && b.t < b.aim + b.dur && beamDist(b) < 2.6) near = true;
  for (const e of enemies) if (e.st === 'charge' && e.p.z < 2 && -e.p.z / 75 < W1 && Math.hypot(e.p.x - P.p.x, e.p.y - P.p.y) < 6) near = true;
  // フリックした方向に敵がいれば斬り込む
  const [sx, sy] = toScreen(P.p); let best = null, bs = T.slashAngle;
  for (const e of enemies) {
    if (e.dead || e.p.z < -T.slashRange || e.p.z > 0) continue; const [ex, ey] = toScreen(e.p), a = ex - sx, b = ey - sy, d = Math.hypot(a, b);
    const ang = Math.acos(clamp((a * dx + b * dy) / (d || 1), -1, 1)) + d / H * .25; if (ang < bs || (e.type === 'boss' && d < 60)) { bs = Math.min(ang, bs); best = e; }
  }
  G.c -= 1; P.spread = 1;
  if (best) { P.slash = { e: best, t: 0, from: P.p.clone(), hit: false }; snd.play('dash'); G.slashN++; }
  else { P.dash = { t: 0, from: P.p.clone(), to: V(clamp(P.p.x + dx * T.dashDist, -boundX, boundX), clamp(P.p.y - dy * T.dashDist, -6, 8), 0) }; snd.play('dash'); G.dodged = true; }
  if (near) { G.perfect++; G.score += 300; G.c = Math.min(G.maxC, G.c + 1); slow = .25; slowT = .55; msg('見切り', .8); snd.play('perfect'); pop(P.p, 4, K.cyan, .5, RING, 5); }
}
let ptr = null, hist = [], keys = {};
const cv = $('cv'), wpp = () => 2 * Math.tan(baseFov * Math.PI / 360) * 15 / H * 1.35;
cv.addEventListener('pointerdown', e => { snd.init(); if (ptr !== null) return; ptr = e.pointerId; hist = [[e.clientX, e.clientY, e.timeStamp]]; hist.done = false; try { cv.setPointerCapture(ptr); } catch (_) {} });
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== ptr) return; const n = hist[hist.length - 1], dx = e.clientX - n[0], dy = e.clientY - n[1];
  hist.push([e.clientX, e.clientY, e.timeStamp]); while (hist.length > 2 && e.timeStamp - hist[0][2] > 75) hist.shift();
  const [vx, vy, d] = vel(), sp = Math.hypot(vx, vy);
  if (hist.done) { if (sp < .5) hist.done = false; }
  else if (sp > 1.7 && d > 48) { hist.done = true; flick(vx, vy); return; }
  if (state === 'play' && !P.dash && !P.slash && !hist.done) { const k = wpp(); P.to.x = clamp(P.to.x + dx * k, -boundX, boundX); P.to.y = clamp(P.to.y - dy * k, -6, 8); G.moved += Math.hypot(dx, dy); }
});
const vel = () => { const a = hist[0], b = hist[hist.length - 1], t = Math.max(8, b[2] - a[2]); return [(b[0] - a[0]) / t, (b[1] - a[1]) / t, Math.hypot(b[0] - a[0], b[1] - a[1])]; };
const up = e => {
  if (e.pointerId !== ptr) return; ptr = null;
  if (e.type === 'pointerup' && !hist.done) { const [vx, vy, d] = vel(); if (Math.hypot(vx, vy) > .45 && d > 16 && e.timeStamp - hist[hist.length - 1][2] < 60) flick(vx, vy); }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
document.addEventListener('touchmove', e => { if (e.target === cv) e.preventDefault(); }, { passive: false });
const dirKey = () => [(keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0)];
addEventListener('keydown', e => {
  if (e.repeat) return; keys[e.code] = true; snd.init();
  if (state === 'play' && (e.code === 'Space' || e.code.startsWith('Shift'))) { e.preventDefault(); const [x, y] = dirKey(); flick(x, x || y ? y : -1); }
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
});
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => keys = {});
function togglePause() { if (state === 'play') { state = 'pause'; show('pause'); snd.mode(0); } else if (state === 'pause') { state = 'play'; show(''); snd.mode(G.wave === 4 ? 2 : 1); } }
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); });

// ===== 敵の攻撃 =====
function shoot(e, ox = 0, oy = 0, spd = T.bulletSpeed) {
  const from = e.p.clone().add(V(0, 0, 2)), to = V(P.p.x + ox, P.p.y + oy, 0), t = -from.z / spd;
  bullets.push({ p: from, v: to.clone().sub(from).multiplyScalar(1 / t), to, T: t });
}
function beam(e, ox = 0, aim = 1.1, dur = .35, sweep = 0) { beams.push({ e, t: 0, aim, dur, at: V(P.p.x + ox, P.p.y, 0), ox, sweep, w: e.type === 'boss' ? 1.6 : 1, on: false }); snd.play('warn'); }
const beamDist = b => Math.hypot(b.at.x - P.p.x, b.at.y - P.p.y);
function think(e, dt) {
  e.t += dt; e.fire -= dt; e.moveT -= dt;
  if (e.st === 'in') { if (e.p.distanceTo(e.to) < 9) e.st = 'fly'; }
  else if (e.st === 'fly') {
    if (e.moveT < 0) goal(e);
    if (e.fire < 0) {
      if (e.type === 'scout') { shoot(e); e.fire = rnd(1.8, 3); }
      if (e.type === 'gunner') { beam(e); e.fire = rnd(3.2, 4.4); }
      if (e.type === 'lancer') { e.st = 'ready'; e.t = 0; snd.play('warn'); }
      if (e.type === 'boss') {
        const rage = e.hp < e.max * .5, k = e.pat++ % 4;
        if (k === 0) { const n = rage ? 3 : 2; for (let i = -n; i <= n; i++) shoot(e, i * 3.2, 0, 30); e.fire = 1.5; }
        if (k === 1) { beam(e, 0, 1.1, .5); if (rage) { beam(e, -5, 1.1, .5); beam(e, 5, 1.1, .5); } e.fire = 2.2; }
        if (k === 2) { e.burst = rage ? 8 : 5; e.fire = 2.2; }
        if (k === 3) { e.st = 'ready'; e.t = 0; snd.play('warn'); }
      }
    }
    if (e.burst > 0 && (e.bt = (e.bt || 0) - dt) < 0) { e.bt = .2; e.burst--; shoot(e, rnd(-1, 1), rnd(-1, 1), 40); }
  } else if (e.st === 'ready') { e.to.set(lerp(e.p.x, P.p.x, .5), P.p.y + 2, e.type === 'boss' ? -44 : -38); e.aim = e.t < .75 ? P.p.clone() : e.aim || P.p.clone(); if (e.t > 1.05) { e.st = 'charge'; e.v.copy(e.aim).sub(e.p).normalize().multiplyScalar(75); snd.play('dash'); } }
  if (e.st === 'charge') {
    e.p.addScaledVector(e.v, dt);
    if (Math.abs(e.p.z) < 3 && Math.hypot(e.p.x - P.p.x, e.p.y - P.p.y) < e.r * .85) hurt(22);
    if (e.p.z > 26) { e.p.set(rnd(-30, 30), rnd(14, 24), -130); e.v.set(0, 0, 0); e.st = 'in'; e.trail.p.length = 0; e.fire = rnd(1.8, 3.2); goal(e); }
  } else {
    const k = e.st === 'in' ? 1.7 : e.type === 'boss' ? 1.5 : 2.2; t1.subVectors(e.to, e.p).multiplyScalar(k * 1.6); if (t1.length() > 75) t1.setLength(75); e.v.lerp(t1, ease(4, dt)); e.p.addScaledVector(e.v, dt);
  }
  e.flash = Math.max(0, e.flash - dt * 9); e.mat.uniforms.uFlash.value = e.flash * .75;
  e.m.position.copy(e.p); e.m.rotation.set(e.st === 'charge' ? .5 : clamp(-e.v.y * .015, -.4, .4) + .1, Math.PI + clamp((P.p.x - e.p.x) * .012, -.5, .5), clamp(e.v.x * .025, -.9, .9));
}

// ===== 1フレーム分の進行 =====
function target() { let b = null, s = 1e9; for (const e of enemies) { if (e.dead || e.p.z > -6 || e.p.z < -85) continue; const d = Math.abs(e.p.x - P.p.x) + Math.abs(e.p.y - P.p.y) * .7 - e.p.z * .15; if (d < s) { s = d; b = e; } } return b; }
function step(dt) {
  G.time += dt; P.inv = Math.max(0, P.inv - dt); if ((G.comboT -= dt) < 0) G.combo = 0;
  G.c = Math.min(G.maxC, G.c + dt / G.cool);
  // 自機
  const [kx, ky] = dirKey(); if (kx || ky) { P.to.x = clamp(P.to.x + kx * 17 * dt, -boundX, boundX); P.to.y = clamp(P.to.y - ky * 17 * dt, -6, 8); G.moved += 300 * dt; }
  const ox = P.p.x, oy = P.p.y;
  if (P.slash) {
    const s = P.slash; s.t += dt; const e = s.e, IN = .15;
    if (!s.hit) {
      t1.copy(e.p); t1.z += e.r * .8; P.p.lerpVectors(s.from, t1, Math.min(1, s.t / IN) ** 1.5); P.swing = -.2;
      if (s.t >= IN) {
        s.hit = true; s.back = P.p.clone(); s.t = 0; P.swing = 0; const d = T.slashDmg * G.blade * (e.st === 'charge' || e.st === 'ready' ? 2 : 1);
        snd.play('slash'); shake = Math.max(shake, .5); slow = .12; slowT = .07; s.a = rnd(-.6, .6) + (G.slashN & 1 ? Math.PI : 0); s.c = e.p.clone(); s.r = e.r;
        pop(e.p, 9, K.pink, .25, FLARE, .5); spark(e.p, 16, 26, K.pink, 1, .4);
        if (e.st === 'ready') { e.st = 'fly'; e.fire = 1.5; }
        hitEnemy(e, d, true); if (G.wide) { pop(e.p, 6, K.pink, .4, RING, 5); for (const o of enemies) if (o !== e && o.p.distanceTo(e.p) < 20) hitEnemy(o, d * .5, true); }
      }
    } else { const k = Math.min(1, s.t / .32), q = 1 - (1 - k) ** 3; P.p.lerpVectors(s.back, s.from, q); if (k >= 1) { P.slash = null; P.inv = Math.max(P.inv, .3); P.to.copy(s.from); } }
  } else if (P.dash) {
    const d = P.dash; d.t += dt; const k = Math.min(1, d.t / T.dashTime); P.p.lerpVectors(d.from, d.to, 1 - (1 - k) ** 2.4); P.to.copy(d.to); if (k >= 1) { P.dash = null; P.inv = Math.max(P.inv, .12); }
  } else P.p.lerp(P.to, ease(16, dt));
  P.v.set((P.p.x - ox) / dt, (P.p.y - oy) / dt, 0);

  // 自動射撃
  const tg = target(); G.tg = tg; G.shotT -= dt; G.misT -= dt;
  if (tg && !P.slash && G.shotT < 0) { G.shotT = 1 / G.rate; for (let i = 0; i < G.multi; i++) { const p = P.p.clone().add(V(1.1 + (i - (G.multi - 1) / 2) * .8, .1, -2.4)); shots.push({ p, v: tg.p.clone().sub(p).setLength(150), e: tg, t: 0, d: G.dmg }); } pop(P.p.clone().add(V(1.1, .1, -2.8)), 2.2, K.cyan, .07, GLOW); snd.play('shot'); }
  if (G.mis && tg && G.misT < 0) { G.misT = 3; const al = enemies.filter(e => !e.dead); for (let i = 0; i < G.mis; i++) missiles.push({ p: P.p.clone(), v: V((i % 2 ? 1 : -1) * rnd(14, 26), rnd(6, 22), rnd(-8, 8)), e: al[i % al.length], t: 0, tr: new Trail(14, .16, K.gold) }); }
  for (const s of shots) { s.t += dt; if (!s.e.dead) { t1.subVectors(s.e.p, s.p).setLength(150); s.v.lerp(t1, ease(7, dt)); if (s.p.distanceTo(s.e.p) < s.e.r + 1.5) { hitEnemy(s.e, s.d); spark(s.p, 3, 12, K.cyan, .7, .2); snd.play('hit'); s.t = 9; } } s.p.addScaledVector(s.v, dt); if (s.p.z < -140) s.t = 9; }
  for (const m of missiles) { m.t += dt; if (m.e.dead) m.e = enemies.find(e => !e.dead) || m.e; t1.subVectors(m.e.p, m.p); const d = t1.length(); t1.setLength(70); m.v.lerp(t1, ease(1 + m.t * 7, dt)); m.p.addScaledVector(m.v, dt); m.tr.push(m.p.x, m.p.y, m.p.z, 10 * dt); if (!m.e.dead && d < m.e.r + 1.5) { hitEnemy(m.e, 16 * (1 + save.gun * .06)); pop(m.p, 6, K.fire, .3, FLARE, .6); m.t = 9; } if (m.t > 3) m.t = 9; }

  // 敵と攻撃
  for (const e of enemies) if (!e.dead) think(e, dt);
  for (const b of bullets) { const z = b.p.z; b.p.addScaledVector(b.v, dt); if (z < 1 && b.p.z > -1 && Math.hypot(b.p.x - P.p.x, b.p.y - P.p.y) < 1.35) { if (P.inv <= 0 && !P.dash && !P.slash) { hurt(12); b.p.z = 99; } } }
  for (const b of beams) {
    b.t += dt; if (b.e.dead) { b.t = 99; continue; }
    if (b.t < b.aim - .4) { b.at.x = lerp(b.at.x, P.p.x + b.ox, ease(9, dt)); b.at.y = lerp(b.at.y, P.p.y, ease(9, dt)); }
    if (b.t > b.aim) { if (!b.on) { b.on = true; snd.play('beam'); shake = Math.max(shake, .35); } if (b.t < b.aim + b.dur && beamDist(b) < 1.1 + b.w * .6) hurt(20); }
  }
  const keep = (a, f) => { let j = 0; for (const x of a) if (f(x)) a[j++] = x; a.length = j; };
  keep(shots, s => s.t < 2); keep(missiles, m => m.t < 9); keep(bullets, b => b.p.z < 14); keep(beams, b => b.t < b.aim + b.dur + .15);
  keep(enemies, e => { if (e.dead) { scene.remove(e.m); e.mat.dispose(); } return !e.dead; });

  // 出現と波の終わり
  if (state !== 'play') return;
  if (G.queue.length) { G.spawnT -= dt; if (G.spawnT < 0 && enemies.length < T.waves[G.wave].max) { spawn(G.queue.shift()); G.spawnT = .7; } }
  else if (!enemies.length) { G.clearT += dt; if (G.clearT > (G.wave === 4 ? 1.8 : .9)) G.wave === 4 ? finish(true) : pick(); }
  teach();
}
function teach() {
  if (save.learned || G.wave > 1) return tip('');
  if (G.moved < 260) tip('画面をなぞって機体を動かす（射撃は自動）');
  else if (!G.slashN) tip('敵のいる方向へ、指を素早くはらって斬る');
  else if (!G.dodged) tip('敵のいない方向へはらうと回避。弾をぎりぎりでかわそう');
  else { tip(''); save.learned = true; store(); }
}
function pick() {
  state = 'pick'; tip(''); bullets.length = beams.length = 0; const pool = UP.filter(u => (G.got[u.id] || 0) < u.max && (u.id !== 'heal' || G.hp < G.maxHp * .8)), ch = [];
  while (ch.length < 3) ch.push(pool.splice(Math.random() * pool.length | 0, 1)[0]);
  $('cards').innerHTML = ch.map((u, i) => `<button data-i="${i}"><svg viewBox="0 0 24 24"><path d="${u.i}"/></svg><span><strong>${u.n}</strong>${u.d}</span></button>`).join('');
  const at = performance.now(); // 戦闘の指がそのまま当たる誤選択を防ぐ
  $('cards').onclick = e => { const b = e.target.closest('button'); if (!b || state !== 'pick' || performance.now() - at < 350) return; const u = ch[b.dataset.i]; G.got[u.id] = (G.got[u.id] || 0) + 1; u.f(); snd.play('pick'); P.inv = 1; wave(G.wave + 1); };
  show('pick');
}
function finish(win) {
  state = 'res'; snd.mode(0); tip(''); G.win = win;
  const gain = Math.round(G.kills * 3 + G.perfect * 2 + (win ? 40 : 0)), rec = G.score > save.best;
  $('rt').textContent = win ? '帰還' : '撃墜';
  $('stat').innerHTML = [['得点', G.score.toLocaleString() + (rec ? '（自己最高）' : '')], ['撃墜数', G.kills], ['見切り', G.perfect + ' 回'], ['戦闘時間', Math.round(G.time) + ' 秒'], ['手に入れた部品', gain]].map(r => `<span>${r[0]}</span><b>${r[1]}</b>`).join('');
  G.gain = gain; $('revive').hidden = win || G.revived; show('res');
}
function bank() { if (!G || G.banked) return; G.banked = true; save.parts += G.gain || 0; save.best = Math.max(save.best, G.score); if (G.win) save.level++; store(); }
function title() { reset(); G = null; state = 'title'; dawnTo = 0; snd.mode(0); hangar(); show('title'); }
const HG = [['armor', '装甲', '耐久 +10'], ['gun', '主砲', '威力 +6%'], ['blade', '刀', '威力 +8%']], cost = k => 25 + save[k] * 20;
function hangar() {
  $('lv').textContent = `空域 ${save.level}　部品 ${save.parts}` + (save.best ? `　最高 ${save.best.toLocaleString()}` : '');
  $('hang').innerHTML = HG.map(([k, n, d]) => `<button data-k="${k}" ${save.parts < cost(k) ? 'disabled' : ''}>${n} Lv${save[k] + 1}<small>${d}</small><small>部品 ${cost(k)}</small></button>`).join('');
  $('snd').textContent = save.mute ? '音：なし' : '音：あり';
}
$('hang').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset.k; save.parts -= cost(k); save[k]++; store(); snd.init(); snd.play('pick'); hangar(); };
$('snd').onclick = () => { save.mute = !save.mute; store(); snd.init(); snd.vol(); hangar(); };
$('start').onclick = () => { snd.init(); start(); }; $('pb').onclick = togglePause; $('resume').onclick = togglePause; $('quit').onclick = title;
$('again').onclick = () => { bank(); start(); }; $('home').onclick = () => { bank(); title(); };
$('revive').onclick = () => { G.revived = true; G.hp = G.maxHp * .6; G.c = G.maxC; bullets.length = beams.length = 0; P.inv = 2.5; P.dash = P.slash = null; P.p.set(0, -1, 0); P.to.copy(P.p); state = 'play'; show(''); snd.mode(G.wave === 4 ? 2 : 1); msg('再起動'); pop(P.p, 4, K.cyan, .7, RING, 6); };

// ===== 見た目の更新 =====
const streaks = Array.from({ length: 46 }, () => ({ p: V(rnd(-40, 40), rnd(-14, 26), rnd(-160, 10)), l: rnd(3, 9) })), look = V(0, 1, -40), a1 = V(), a2 = V();
const hudC = {}; const setT = (id, v) => { if (hudC[id] !== v) { hudC[id] = v; $(id).textContent = v; } };
function draw(dt, rdt) {
  const play = !!G, boost = P.dash || P.slash ? 1 : 0;
  flow = lerp(flow, T.speed * (1 + boost * 1.2), ease(8, dt)); const mv = flow * dt; U.uScroll.value += mv; if (U.uScroll.value > 4e5) U.uScroll.value = 0; U.uTime.value = time; spires.step(mv);
  setDawn(lerp(U.uDawn.value, dawnTo, ease(.5, rdt)));
  // 自機の姿勢
  if (!play) { P.p.set(Math.sin(time * .5) * .7, -.6 + Math.sin(time * .9) * .4, 0); P.v.set(Math.cos(time * .5) * 4, 0, 0); }
  me.visible = state !== 'dying' && !(state === 'res' && G && !G.win);
  P.roll = lerp(P.roll, clamp(-P.v.x * .035, -1.1, 1.1), ease(9, dt)); P.spread = lerp(P.spread, boost, ease(boost ? 25 : 5, dt)); P.swing += dt;
  me.scale.setScalar(lerp(me.scale.x, play ? .64 : 1, ease(6, rdt)));
  me.position.copy(P.p); me.rotation.set(-.22 - clamp(P.v.y * .012, -.4, .4) * -1 - boost * .3, clamp(-P.v.x * .012, -.4, .4), P.roll);
  const w = .1 * Math.sin(time * 3) + P.spread * .5; mp.wr.rotation.set(-.1, -.25 + P.spread * .3, -w + .12); mp.wl.rotation.set(-.1, .25 - P.spread * .3, w - .12);
  mp.legs.rotation.x = -P.spread * .3 + Math.sin(time * 2.3) * .04; mp.legs.rotation.z = -P.roll * .25;
  const sw = P.swing; mp.arm.rotation.set(sw < 0 ? 2.6 : sw < .3 ? lerp(2.6, -.6, Math.min(1, sw / .09)) : lerp(mp.arm.rotation.x, .35, ease(8, dt)), 0, sw < .3 ? .7 : -.18);
  meMat.uniforms.uFlash.value = P.inv > .15 && play && state === 'play' && !boost ? (Math.sin(time * 45) > 0 ? .5 : 0) : 0;
  me.updateMatrixWorld();
  // カメラ
  const cz = play ? 15 : 10.5, sl = P.slash ? .3 : 0, tx = P.p.x * .72, ty = P.p.y * .62 + (play ? 2.6 : 1.4), tz = cz + P.p.z * sl, kf = ease(play ? 9 : 3, rdt);
  cam.position.x = lerp(cam.position.x, tx, kf); cam.position.y = lerp(cam.position.y, ty, kf); cam.position.z = lerp(cam.position.z, tz, kf);
  look.set(P.p.x * .55, P.p.y * .4 + (play ? 1.2 : 1), -40); cam.up.set(calm ? 0 : clamp(P.v.x * .002, -.09, .09), 1, 0); cam.lookAt(look);
  shake = Math.max(0, shake - rdt * 2.6); if (!calm && shake > 0) { cam.position.x += rnd(-1, 1) * shake * .35; cam.position.y += rnd(-1, 1) * shake * .35; }
  const f = baseFov + boost * (calm ? 0 : 9); cam.fov = lerp(cam.fov, f, ease(10, rdt)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
  uPx.value = H * pixelRatio / (2 * Math.tan(cam.fov * Math.PI / 360));

  // 風の筋
  for (const s of streaks) { s.p.z += mv * 1.6; if (s.p.z > 14) s.p.set(cam.position.x + rnd(-40, 40), cam.position.y + rnd(-16, 24), rnd(-170, -120)); a1.copy(s.p); a1.z -= s.l * (1 + boost * 2); ln2(a1, s.p, .02, .05, K.pale, 0, .3 + boost * .35); }
  // 噴射と飛行機雲
  if (me.visible) {
    for (const t of trails) { a1.set(t.x, t.y - .3, t.y < 0 ? 1.5 : 1.7).applyMatrix4(me.matrixWorld); if (dt > 0) t.t.push(a1.x, a1.y, a1.z, mv * .55); t.t.draw(t.y < 0 ? .75 : .4); }
    for (const x of [-.28, .28]) { a1.set(x, .12, .9).applyMatrix4(me.matrixWorld); a2.set(x * 1.7, -1.5 - boost * 1.6 - rnd(0, .3), 2 + boost * 2).applyMatrix4(me.matrixWorld); ln2(a1, a2, .24, .02, K.cyan, .8, 0); pt(a1.x, a1.y, a1.z, 1 + boost * 1.6, K.cyan, .7); }
    if (P.slash || P.swing < .3) { a1.set(0, -1.2, -.3).applyMatrix4(mp.arm.matrixWorld); a2.set(0, -2, -3.6).applyMatrix4(mp.arm.matrixWorld); ln2(a1, a2, .26, .1, K.pink, 1, 1); }
  }
  if (P.slash && P.slash.hit) { // 斬撃の弧
    const s = P.slash, k = s.t / .3, R = s.r * 1.5, L = 14; if (k < 1) for (let i = 0; i < L; i++) { const q = j => { const g = s.a - 1.5 + j / L * 3 * Math.min(1, k * 3); return V(s.c.x + Math.cos(g) * R, s.c.y + Math.sin(g) * R * .75, s.c.z + 2 + Math.cos(g - s.a) * 2); }; ln2(q(i), q(i + 1), .7 * Math.sin(i / L * Math.PI), .7 * Math.sin((i + 1) / L * Math.PI), K.pink, 1 - k, 1 - k); }
  }
  // 敵の光と照準
  const canS = G && G.c >= 1;
  for (const e of enemies) {
    if (dt > 0) e.trail.push(e.p.x, e.p.y + .8 * e.s, e.p.z - 1.4 * e.s, e.st === 'charge' ? 0 : -mv * .35); e.trail.draw(.7);
    pt(e.p.x, e.p.y + .7 * e.s, e.p.z - 1.2 * e.s, 3 * e.s, e.type === 'lancer' ? K.gold : K.shu, .55);
    if (e.p.z < -4 && e.p.z > -T.slashRange) pt(e.p.x, e.p.y, e.p.z + e.r, e.r * 3 * (e === G.tg ? 1 : .8), canS ? K.pink : K.pale, e === G.tg ? .95 : .4, LOCK);
    if (e.st === 'ready') { const b = Math.sin(e.t * 34) > -.3 ? 1 : .3; pt(e.p.x, e.p.y, e.p.z + 2, 9 * (1.3 - Math.min(1, e.t)) + 3, K.shu, b, FLARE); if (e.aim) { ln2(e.p, e.aim, .08, .16, K.shu, .5 * b, .7 * b); pt(e.aim.x, e.aim.y, 0, 4.4, K.shu, .9 * b, RING); } }
  }
  for (const s of shots) { a1.copy(s.v).setLength(-4.5).add(s.p); ln2(a1, s.p, .06, .22, K.cyan, 0, 1); pt(s.p.x, s.p.y, s.p.z, 1.6, K.cyan, .6); }
  for (const m of missiles) { m.tr.draw(.8); pt(m.p.x, m.p.y, m.p.z, 1.6, K.gold, 1); }
  for (const b of bullets) {
    a1.copy(b.v).multiplyScalar(-.1).add(b.p); ln2(a1, b.p, .1, .5, K.mag, 0, .8); pt(b.p.x, b.p.y, b.p.z, 5, K.pink, .5); pt(b.p.x, b.p.y, b.p.z, 1.9, K.pink, 1, ORB);
    const t = -b.p.z / b.v.z; if (t > 0 && t < .9 && Math.hypot(b.to.x - P.p.x, b.to.y - P.p.y) < 5) pt(b.to.x, b.to.y, 0, 2.6 + t * 6, K.pink, (1 - t / .9) * .85, RING); // 着弾の予告
  }
  for (const b of beams) {
    if (b.t > 50) continue; a1.copy(b.e.p); a1.z += 3; a2.copy(b.at).sub(a1).multiplyScalar(1.35).add(a1);
    if (b.t < b.aim) { const lock = b.t > b.aim - .4, k = lock && Math.sin(b.t * 60) > 0 ? 1 : .45; ln2(a1, a2, .05, lock ? .16 : .08, K.mag, k, k); pt(b.at.x, b.at.y, 0, 3.4 + (b.aim - b.t) * 5, K.mag, .8 * k + .2, RING); pt(a1.x, a1.y, a1.z, 2 + b.t * 5, K.mag, .8); }
    else { const k = clamp(1 - (b.t - b.aim - b.dur) / .15, 0, 1), w = b.w * k * rnd(.85, 1.1); ln2(a1, a2, w * 1.7, w * 2, K.mag, .6, .5); ln2(a1, a2, w, w * 1.2, K.pink, 1, 1); pt(a1.x, a1.y, a1.z, 9 * w, K.mag, 1, FLARE); }
  }
  let j = 0; for (const p of parts) { p.t += dt; if (p.t >= p.life) continue; parts[j++] = p; p.p.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - Math.min(1, 2.2 * dt)); p.p.z += dt * 8; const k = p.t / p.life; pt(p.p.x, p.p.y, p.p.z, Math.max(.05, p.size * (1 + p.grow * k)), p.c, (1 - k) * (p.shape === SMOKE ? .55 : 1), p.shape); } parts.length = j;
  flush();
  // 計器
  const hu = $('hurt'); if (hu.style.opacity > 0) hu.style.opacity = Math.max(0, hu.style.opacity - rdt * 1.6);
  if (msgT > 0 && (msgT -= rdt) <= 0) $('msg').style.opacity = 0;
  if (G) {
    setT('hpn', '機体 ' + Math.ceil(G.hp)); setT('sc', G.score.toLocaleString()); $('hp').style.transform = `scaleX(${G.hp / G.maxHp})`; $('hpw').className = G.hp < G.maxHp * .3 ? 'low' : '';
    [...$('pips').children].forEach((b, i) => { const k = clamp(G.c - i, 0, 1); b.firstChild.style.transform = `scaleX(${k})`; b.firstChild.style.opacity = k < 1 ? .45 : 1; });
    const b = enemies.find(e => e.type === 'boss'); $('bossw').hidden = !b; if (b) $('bhp').style.transform = `scaleX(${Math.max(0, b.hp / b.max)})`;
  }
}

// ===== ループ =====
let last = 0, slowF = 0, frames = 0;
function advance(rdt) {
  if (slowT > 0) slowT -= rdt; else slow = lerp(slow, 1, ease(10, rdt));
  const frozen = state === 'pause' || state === 'pick', dt = frozen ? 0 : rdt * slow; time += frozen ? 0 : dt;
  if (G && (state === 'play' || state === 'dying') && dt > 0) { step(dt); if (state === 'dying' && (G.clearT += rdt) > 1.5) finish(false); }
  draw(dt, rdt); if (!window.__norender) renderer.render(scene, cam);
}
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (window.__manual) return;
  // 重い端末では解像度を自動で下げる
  if (raw < .2) { frames++; slowF += raw > .024 ? 1 : 0; if (frames >= 90) { if (slowF > 50 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - .35); resize(); } frames = slowF = 0; } }
  snd.tick(); advance(clamp(raw, .001, .04));
}
window.__game = { get G() { return G; }, get state() { return state; }, P, T, enemies, bullets, beams, flick, advance, toScreen, save }; // 自動テスト用
resize(); cam.position.set(0, 1, 11); hangar(); show('title'); requestAnimationFrame(loop);
}
