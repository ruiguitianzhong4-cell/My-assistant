'use strict';
{
// ===== 調整する数字（むずかしさはここ） =====
const CFG = {
  time: 600, faints: 3, potions: 3, heal: 55,
  mhp: 3300, mhpUp: 1.3, matk: 1, matkUp: .26,       // 獣の体力・攻撃（★が1つ上がるごとの増え方）
  wUp: 1.25, aUp: .87,                                 // 武器1段階の威力倍率／防具1段階の被害倍率
  part: { head: 380, tail: 300, leg: 330 },            // 部位のかたさ
  zone: { head: 1.35, tail: 1.05, leg: .9, body: .65 },// 部位ごとの通りやすさ
  hit: { bite: 16, charge: 27, tail: 18, slam: 25 },
  combo: [{ d: 13, a: .2, b: .34, e: .56 }, { d: 14, a: .2, b: .36, e: .6 }, { d: 27, a: .34, b: .48, e: .95 }], // a〜b秒が当たる時間、e秒で終わり
  amber: { max: 3, bite: 75, tail: 70, charge: 120, slam: 95, chain: 1.7, link: 10, feed: 4, grow: [6, 14], pow: 2 }, // 琥珀から返した技の威力。chain=連鎖1つごとの倍率、link=共鳴する距離、feed=3つあるときの吸収で育つ量、grow=「あと少し」「満ちる」までに獣を斬る量（満ちるまで割れない）、pow=全体の倍率
  charge: [0, 26, 50, 88], chargeT: .6,                // ためた段階ごとの威力、1段階の秒数
};
const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const ang = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), ease = t => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ===== 保存 =====
const KEY = 'hunt_proto_v1';
let S = { w: 1, a: 1, star: 1, open: 1, n: 0, m: { scale: 0, horn: 0, tail: 0, core: 0 } };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) S = { ...S, ...o, m: { ...S.m, ...o.m } }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const MAT = { scale: '琥珀の鱗', horn: '折れた角', tail: '尾の結晶', core: '主の琥珀' };
const need = { w: l => ({ scale: 2 + l * 2, horn: l, core: l > 2 ? l - 2 : 0 }), a: l => ({ scale: 2 + l * 2, tail: l, core: l > 2 ? l - 2 : 0 }) };

// ===== 音 =====
let AC, noise;
function audio() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); const b = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b; } if (AC.state !== 'running') AC.resume(); } catch (e) {} }
function tone(type, f0, f1, d, v, at = 0) { if (!AC) return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); }
function hiss(f0, f1, d, v, q = 1) { if (!AC) return; const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + d * .2); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g).connect(AC.destination); s.start(t, Math.random() * .5); s.stop(t + d); }
const SFX = {
  swing: () => hiss(500, 1600, .22, .25), hit: p => { hiss(900, 180, .16, .8, .7); tone('triangle', 170, 50, .18, .5 * p); }, clang: () => { tone('square', 900, 700, .08, .1); hiss(2600, 1200, .1, .3); },
  crack: () => { hiss(3200, 300, .5, .9, .6); [1300, 1750, 2300].forEach((f, i) => tone('sine', f, f * .7, .5, .14, i * .05)); }, hurt: () => { tone('sawtooth', 220, 60, .25, .3); hiss(400, 90, .3, .8); },
  step: () => tone('sine', 75, 34, .16, .32), slam: () => { tone('sine', 95, 25, .6, .9); hiss(300, 60, .5, .9); }, roar: () => { tone('sawtooth', 130, 48, 1.3, .32); tone('sawtooth', 197, 70, 1.2, .2); hiss(700, 160, 1.3, .7); },
  warn: () => tone('sine', 620, 940, .16, .13), up: l => tone('triangle', 420 + l * 190, 440 + l * 200, .2, .22), dodge: () => hiss(900, 300, .2, .2), just: () => { tone('sine', 1250, 1900, .3, .18); tone('sine', 1900, 2500, .3, .1, .07); },
  drink: () => [500, 660, 840].forEach((f, i) => tone('sine', f, f * 1.1, .14, .16, i * .12)), win: () => [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, f, .7, .2, i * .16)), forge: () => { tone('square', 1500, 1200, .15, .1); hiss(4000, 1500, .2, .5); },
};

// ===== 画面 =====
const R = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.outputEncoding = THREE.sRGBEncoding;
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .1, 260);
sc.fog = new THREE.Fog(0xe9a27c, 26, 105);
sc.add(new THREE.HemisphereLight(0xffd3b0, 0x1d4442, .5));
const sun = new THREE.DirectionalLight(0xffbd85, 1.0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); sun.shadow.bias = -.002; sc.add(sun, sun.target);
const mat = (c, o) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
const G = { ico: new THREE.IcosahedronGeometry(1, 1), ico0: new THREE.IcosahedronGeometry(1, 0), box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 6).translate(0, .5, 0), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), oct: new THREE.OctahedronGeometry(1) };
function me(g, m, par, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) { const o = new THREE.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = true; par.add(o); return o; }
const gr = (par, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); par.add(o); return o; };
// 横向き専用。端末が縦のままなら、画面全体を90度回して横長に見せる（at() は指の位置をその向きに直す）
let W = 1, H = 1, rot = false; const at = e => rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
function size() { const w = innerWidth, h = innerHeight; rot = h > w; W = rot ? h : w; H = rot ? w : h; const a = $('app'); a.className = rot ? 'rot' : ''; a.style.width = W + 'px'; a.style.height = H + 'px'; R.setSize(W, H, false); cam.aspect = W / H; cam.fov = 50; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

// ===== 舞台：夕暮れの湿原 =====
const AR = 25, rocks = [];
{
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){vec3 n=normalize(p);float h=n.y;vec3 c=mix(vec3(.94,.62,.47),vec3(.86,.53,.5),smoothstep(0.,.16,h));c=mix(c,vec3(.2,.43,.46),smoothstep(.1,.6,h));float s=dot(n,normalize(vec3(-.5,.2,-.8)));c+=vec3(1.,.75,.45)*smoothstep(.992,.995,s)*.8+vec3(.5,.25,.1)*pow(max(s,0.),14.)*.6;gl_FragColor=vec4(c,1.);}' })); sc.add(sky);
  const g = new THREE.CircleGeometry(110, 60, 0); const pg = new THREE.PlaneGeometry(200, 200, 70, 70); g.dispose(); pg.rotateX(-Math.PI / 2);
  const p = pg.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), n = Math.sin(x * .31 + Math.sin(z * .2)) * Math.cos(z * .27 + 1); p.setY(i, r > AR + 2 ? (Math.min(r - AR - 2, 26) * .13) * (1 + n * .6) : 0); c.setHSL(.38 + n * .06, .34, .16 + n * .035 + Math.random() * .02); if (r < 9) c.lerp(new THREE.Color(0x5a4a2c), .45 * (1 - r / 9)); col.push(c.r, c.g, c.b); }
  pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); pg.computeVertexNormals();
  const gd = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); gd.receiveShadow = true; sc.add(gd);
  const far = [0x9c7068, 0xba8069]; for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + k * .2, d = 92 + k * 30; const o = me(G.cone, new THREE.MeshBasicMaterial({ color: far[k], fog: false }), sc, [Math.sin(a) * d, -4, Math.cos(a) * d], [rnd(18, 30), rnd(13, 26) + k * 9, rnd(16, 26)], [0, a, 0]); o.castShadow = false; }
  const trunk = mat(0x4a3a35), leaf = [mat(0x2d6a5c), mat(0x3b7a5f), mat(0xc96f4a)];
  for (let i = 0; i < 52; i++) { const a = i / 52 * 6.283 + rnd(-.05, .05), d = AR + rnd(4, 24), h = rnd(4, 8), t = gr(sc, Math.sin(a) * d, (d - AR) * .08, Math.cos(a) * d); me(G.cyl, trunk, t, [0, h / 2, 0], [.25, h, .25]); const l = leaf[i % 7 ? i % 2 : 2]; for (let j = 0; j < 3; j++) me(G.ico0, l, t, [rnd(-1, 1), h + j * .8 - .6, rnd(-1, 1)], [2.3 - j * .5, 1.1, 2.3 - j * .5], [0, j, 0]).castShadow = false; }
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(.05, .6, 3).translate(0, .3, 0), mat(0x5c8a55), 900), d = new THREE.Object3D();
  for (let i = 0; i < 900; i++) { const a = rnd(0, 6.283), r = 5 + Math.sqrt(Math.random()) * 33; d.position.set(Math.sin(a) * r, r > AR + 2 ? (r - AR - 2) * .1 : 0, Math.cos(a) * r); d.rotation.set(rnd(-.3, .3), a, rnd(-.3, .3)); d.scale.setScalar(rnd(.6, 1.6)); d.updateMatrix(); grass.setMatrixAt(i, d.matrix); } sc.add(grass);
}
const rockM = mat(0x74807c);
function setRocks() { rocks.forEach(r => sc.remove(r.o)); rocks.length = 0; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .6, d = 16.5, o = gr(sc, Math.sin(a) * d, 0, Math.cos(a) * d); me(G.ico0, rockM, o, [0, 1, 0], [1.6, 2, 1.5], [0, i, .2]); me(G.ico0, rockM, o, [1, .4, .6], [.9, .9, .9], [i, 0, 0]); rocks.push({ o, x: o.position.x, z: o.position.z, r: 1.7 }); } }

// ===== 破片と、剣の軌跡 =====
const PN = 140, parts = [], pm = new THREE.InstancedMesh(G.oct, new THREE.MeshBasicMaterial(), PN), pd = new THREE.Object3D(); pm.frustumCulled = false; sc.add(pm);
for (let i = 0; i < PN; i++) { parts.push({ l: 0, p: V(), v: V(), s: 0 }); pm.setColorAt(i, new THREE.Color(1, 1, 1)); }
let pi = 0; function burst(p, c, n, v = 5, s = .13) { const k = new THREE.Color(c); while (n--) { const q = parts[pi]; q.p.copy(p); q.v.set(rnd(-v, v), rnd(v * .2, v * 1.2), rnd(-v, v)); q.l = q.L = rnd(.35, .8); q.s = s * rnd(.5, 1.5); pm.setColorAt(pi, k); pi = (pi + 1) % PN; } pm.instanceColor.needsUpdate = true; }
function partUp(dt) { for (let i = 0; i < PN; i++) { const q = parts[i]; if (q.l > 0) { q.l -= dt; q.v.y -= 14 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .05) { q.p.y = .05; q.v.multiplyScalar(.5); q.v.y *= -.5; } } pd.position.copy(q.p); pd.scale.setScalar(q.l > 0 ? q.s * q.l / q.L : 0); pd.rotation.set(q.l * 9, q.l * 7, 0); pd.updateMatrix(); pm.setMatrixAt(i, pd.matrix); } pm.instanceMatrix.needsUpdate = true; }
const TN = 12, tg = new THREE.BufferGeometry(), tp = new Float32Array(TN * 6), tc = new Float32Array(TN * 6); { const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix); for (let i = 0; i < TN; i++) for (let j = 0; j < 6; j++) tc[i * 6 + j] = [1, .85, .6][j % 3] * (1 - i / (TN - 1)) * (j < 3 ? .15 : .8); }
tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
const trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, side: 2, depthWrite: false, transparent: true, fog: false })); trail.frustumCulled = false; trail.visible = false; sc.add(trail);
const ring = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, depthWrite: false })); ring.position.y = .06; ring.visible = false; sc.add(ring);
const wave = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2b8, transparent: true, depthWrite: false })); wave.position.y = .1; wave.visible = false; sc.add(wave);
let waveT = 1, waveR = 1; const shock = (x, z, r) => { wave.position.set(x, .1, z); waveT = 0; waveR = r; };

// ===== 狩人 =====
const P = { x: 0, z: 12, yaw: Math.PI, s: 'move', t: 0, hp: 100, lag: 100, st: 100, pot: 3, inv: 0, combo: 0, q: 0, chg: 0, walk: 0 };
{
  const g = P.g = gr(sc), skin = mat(0xe0a883), cloth = mat(0xb23a2e), lea = mat(0x5b4032), met = mat(0xcfd6d2), hair = mat(0x2b2230);
  const b = P.b = gr(g, 0, .92, 0); const t = P.torso = gr(b);
  me(G.box, lea, t, [0, .08, 0], [.42, .22, .28]); me(G.box, cloth, t, [0, .38, 0], [.5, .46, .32]); me(G.box, met, t, [0, .45, .1], [.36, .28, .2]);
  me(G.ico0, met, t, [.33, .55, 0], [.19, .16, .2]); me(G.ico0, met, t, [-.33, .55, 0], [.19, .16, .2]);
  const h = P.head = gr(t, 0, .78, 0); me(G.ico, skin, h, [0, 0, .02], [.17, .2, .17]); me(G.ico, hair, h, [0, .07, -.05], [.2, .19, .19]); me(G.cone, hair, h, [0, .05, -.18], [.09, .4, .09], [-2.3, 0, 0]);
  P.cape = gr(t, 0, .6, -.17); me(G.box, cloth, P.cape, [0, -.42, -.02], [.5, .85, .04]);
  P.legs = [-1, 1].map(s => { const l = gr(b, s * .14, 0, 0); me(G.box, lea, l, [0, -.24, 0], [.18, .5, .2]); const k = gr(l, 0, -.46, 0); me(G.box, met, k, [0, -.2, .01], [.17, .44, .2]); me(G.box, lea, k, [0, -.41, .06], [.18, .1, .32]); l.k = k; return l; });
  const w = P.w = gr(t, 0, .46, .1); w.rotation.order = 'YXZ'; [-1, 1].forEach(s => me(G.box, skin, w, [s * .15, .22, 0], [.12, .48, .13], [0, 0, s * .55]));
  me(G.cyl, lea, w, [0, .55, 0], [.035, .5, .035]); me(G.box, P.gm = mat(0xffb52e, { emissive: 0x9a4c00 }), w, [0, .82, 0], [.46, .1, .14]);
  P.bl = mat(0xdfe8e4, { emissive: 0 }); me(G.box, P.bl, w, [0, 1.6, 0], [.3, 1.5, .06]); me(G.cone, P.bl, w, [0, 2.35, 0], [.21, .45, .042], [0, Math.PI / 6, 0]);
  P.tip = gr(w, 0, 2.7, 0); P.base = gr(w, 0, .95, 0);
}
const pose = { rx: -.75, ry: .5, rz: 0, tx: 0, ty: 0 };

// ===== 獣：コハクヅノ =====
let M;
function buildBeast(star) {
  if (M) { sc.remove(M.g); if (M.cutO) sc.remove(M.cutO); }
  const hp = Math.round(CFG.mhp * CFG.mhpUp ** (star - 1));
  M = { x: 0, z: -4, yaw: 0, y: 0, s: 'idle', t: 0, star, hp, mhp: hp, atk: CFG.matk + CFG.matkUp * (star - 1), pt: { head: CFG.part.head * 1.25 ** (star - 1), tail: CFG.part.tail * 1.25 ** (star - 1), leg: CFG.part.leg * 1.25 ** (star - 1) }, brk: {}, rage: 0, rageAt: .72, weak: 0, cd: 1.2, walk: 0, last: '', q: { neck: 0, ny: 0, pitch: 0, roll: 0, h: 0, tail: 0, tu: 0, jaw: 0 }, glow: 0 };
  const hide = mat(0x4b5f66), dark = mat(0x33434d), belly = mat(0xb59a86), claw = mat(0xe8d9bd);
  const am = M.am = mat(0xffa820, { emissive: 0xff7a00, emissiveIntensity: .25 }); M.hide = hide;
  const g = M.g = gr(sc), b = M.b = gr(g, 0, 2.15, 0);
  me(G.ico, hide, b, [0, .1, .9], [1.35, 1.3, 1.5]); me(G.ico, hide, b, [0, 0, -.8], [1.15, 1.05, 1.45]); me(G.ico, belly, b, [0, -.35, .1], [1, .9, 1.9]);
  for (let i = 0; i < 7; i++) { const z = 1.7 - i * .62, k = 1 - Math.abs(i - 2) * .11; me(G.ico0, dark, b, [0, 1.2 * k + .05, z], [.8 * k, .3, .5], [.25, 0, 0]); me(G.cone, i % 2 ? dark : am, b, [0, 1.3 * k, z], [.2 * k, .95 * k, .24 * k], [-.5, .5, 0]); [-1, 1].forEach(s => me(G.ico0, dark, b, [s * .95 * k, .7 * k, z], [.4, .24, .42], [0, 0, -s * .8])); }
  const n = M.neck = gr(b, 0, .3, 2); me(G.ico, hide, n, [0, .05, .45], [.72, .72, .95]); [-1, 1].forEach(s => me(G.cone, dark, n, [s * .55, .1, .1], [.22, .7, .14], [-1.9, 0, -s * .4]));
  const h = M.head = gr(n, 0, .1, 1.25); me(G.ico, hide, h, [0, .1, .15], [.62, .55, .72]); me(G.box, dark, h, [0, .1, .85], [.62, .42, .8], [.12, 0, 0]); me(G.box, dark, h, [0, .42, .35], [.8, .18, .7], [.2, 0, 0]);
  const j = M.jaw = gr(h, 0, -.2, .3); me(G.box, belly, j, [0, -.08, .45], [.52, .16, .9]); for (let i = 0; i < 3; i++) [-1, 1].forEach(s => { me(G.cone, claw, j, [s * .21, 0, .35 + i * .22], [.05, .17, .05]); me(G.cone, claw, h, [s * .25, -.08, .7 + i * .22], [.05, .17, .05], [3.14, 0, 0]); });
  [-1, 1].forEach(s => me(G.ico0, M.eye = M.eye || new THREE.MeshBasicMaterial({ color: 0xffe27a }), h, [s * .45, .25, .55], [.08, .07, .13]));
  M.horns = [-1, 1].map(s => { const o = gr(h, s * .42, .45, .1); me(G.cone, am, o, [0, 0, 0], [.24, 1, .24], [.35, 0, -s * .75]); me(G.cone, am, o, [s * .6, .66, .3], [.18, 1.15, .18], [1, 0, s * .25]); return o; });
  M.legs = [[-1, 1.15], [1, 1.15], [-1, -1.35], [1, -1.35]].map(([s, z], i) => { const l = gr(b, s * .95, -.1, z); me(G.ico, hide, l, [s * .1, -.35, 0], [.46, .85, .58]); const k = gr(l, s * .12, -1, 0); me(G.cyl, dark, k, [0, -.4, 0], [.27, .95, .3]); me(G.ico0, dark, k, [0, -.86, .12], [.42, .24, .52]); for (let c = -1; c < 2; c++) me(G.cone, claw, k, [c * .22, -.95, .45], [.08, .34, .08], [1.5, 0, 0]); l.k = k; l.f = gr(k, 0, -.6, 0); return l; });
  M.tail = []; let par = b; for (let i = 0; i < 5; i++) { const o = gr(par, 0, i ? 0 : .15, i ? -.92 : -1.9), w = .62 - i * .09; me(G.ico, hide, o, [0, 0, -.42], [w, w, .72]); me(G.cone, i % 2 ? am : dark, o, [0, w * .7, -.4], [.12, .5, .16], [-.6, 0, 0]); M.tail.push(o); par = o; }
  const cl = M.club = gr(par, 0, 0, -1.05); me(G.oct, am, cl, [0, 0, -.2], [.55, .55, .85]); for (let i = 0; i < 5; i++) me(G.cone, am, cl, [0, 0, -.1], [.17, .95, .17], [0, 0, i * 1.257]);
  // 当たる場所
  M.zones = [{ k: 'head', o: gr(h, 0, .1, .5), r: 1 }, { k: 'body', o: gr(b, 0, 0, .8), r: 1.3 }, { k: 'body', o: gr(b, 0, 0, -.9), r: 1.15 }, ...M.legs.map(l => ({ k: 'leg', o: l.f, r: .6 })), { k: 'tail', o: gr(M.tail[1], 0, 0, -.4), r: .65 }, { k: 'tail', o: gr(M.tail[3], 0, 0, -.4), r: .65, far: 1 }, { k: 'tail', o: cl, r: .8, far: 1 }];
  M.zones.forEach(z => z.p = V());
}
const zoneUp = () => { M.g.updateMatrixWorld(true); M.zones.forEach(z => z.o.getWorldPosition(z.p)); };

// ===== 操作 =====
const I = { x: 0, y: 0, atk: 0, keys: {} }; let mode = 'title', T = 0, left = 0, faint = 0, stop = 0, slow = 0, shake = 0, camYaw = Math.PI, camT = 0, endT = 0, won = 0;
const stick = $('stick'), nub = stick.firstChild; let sid = null, sx = 0, sy = 0, cid = null, cx = 0;
function press(id, dn, up) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add('on'); audio(); if (mode === 'hunt') dn(); }); for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { b.classList.remove('on'); up && up(); }); }
press('atk', atkDown, atkUp); press('dod', dodge); press('pot', drink);
$('cv').addEventListener('pointerdown', e => { audio(); if (mode !== 'hunt') return; const [ex, ey] = at(e); if (ex < W * .5 && sid === null) { sid = e.pointerId; sx = Math.max(ex, 64); sy = Math.min(ey, H - 64); stick.style.cssText = `left:${sx}px;top:${sy}px;bottom:auto;opacity:1`; mv(e); } else if (cid === null) { cid = e.pointerId; cx = ex; } });
function mv(e) { const p = at(e); let dx = p[0] - sx, dy = p[1] - sy; const d = Math.hypot(dx, dy), m = Math.min(d, 52); if (d > 0) { dx = dx / d * m; dy = dy / d * m; } nub.style.transform = `translate(${dx}px,${dy}px)`; I.x = d < 8 ? 0 : dx / 52; I.y = d < 8 ? 0 : dy / 52; }
addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); else if (e.pointerId === cid) { const x = at(e)[0]; camYaw -= (x - cx) * .007; cx = x; camT = 1.6; } });
const rel = e => { if (e.pointerId === sid) dropStick(); if (e.pointerId === cid) cid = null; }; addEventListener('pointerup', rel); addEventListener('pointercancel', rel);
function dropStick() { sid = null; I.x = I.y = 0; stick.style.cssText = ''; nub.style.transform = ''; }
const KEYS = { KeyJ: atkDown, KeyK: dodge, Space: dodge, KeyL: drink };
addEventListener('keydown', e => { if (e.repeat) return; I.keys[e.code] = 1; if (e.code === 'Escape') { if (mode === 'hunt') pause(); else if (mode === 'pause') resume(); } if (mode === 'hunt' && KEYS[e.code]) { e.preventDefault(); audio(); KEYS[e.code](); } });
addEventListener('keyup', e => { I.keys[e.code] = 0; if (e.code === 'KeyJ') atkUp(); });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { I.keys = {}; if (mode === 'hunt') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'hunt') pause(); });
function dir() { let x = I.x + (I.keys.KeyD || I.keys.ArrowRight ? 1 : 0) - (I.keys.KeyA || I.keys.ArrowLeft ? 1 : 0), y = I.y + (I.keys.KeyS || I.keys.ArrowDown ? 1 : 0) - (I.keys.KeyW || I.keys.ArrowUp ? 1 : 0); const l = Math.hypot(x, y); if (l < .1) return null; const a = camYaw + Math.atan2(-x, -y); return { a, l: Math.min(l, 1) }; }

// ===== 琥珀：ぎりぎりでよけた技を吸収して塊にし、斬ると撃ち返す =====
const AN = { bite: '噛みつき', tail: '尾', charge: '突進', slam: '飛びかかり' }, ambers = [], shots = []; let chain = 0;
const stage = a => a.g >= CFG.amber.grow[1] ? 2 : a.g >= CFG.amber.grow[0] ? 1 : 0;
const fullM = new THREE.MeshLambertMaterial({ color: 0xffd76a, emissive: 0xff9a10, emissiveIntensity: .9, transparent: true, opacity: .8, flatShading: true, depthWrite: false });
const amM = new THREE.MeshLambertMaterial({ color: 0xffa526, emissive: 0xff7a00, emissiveIntensity: .35, transparent: true, opacity: .55, flatShading: true, depthWrite: false }), coreM = new THREE.MeshBasicMaterial({ color: 0xfff0b8 }), ghM = new THREE.MeshBasicMaterial({ color: 0xffb740, transparent: true, opacity: .62, depthWrite: false, blending: THREE.AdditiveBlending, side: 2 });
// 技の形（塊の中身と、撃ち返すときの幻の両方に使う）
function shape(k, m) {
  const o = new THREE.Group();
  if (k === 'charge') { me(G.ico, m, o, [0, 0, 0], [.6, .6, .9]); [-1, 1].forEach(s => { me(G.cone, m, o, [s * .4, .35, .2], [.2, .9, .2], [.6, 0, -s * .8]); me(G.cone, m, o, [s * 1, .8, .65], [.16, 1, .16], [1.2, 0, s * .3]); }); }
  else if (k === 'tail') { for (let i = 0; i < 4; i++) me(G.ico, m, o, [0, 0, .4 + i * .6], [.42 - i * .06, .42 - i * .06, .4]); me(G.oct, m, o, [0, 0, 3], [.6, .6, .8]); for (let i = 0; i < 5; i++) me(G.cone, m, o, [0, 0, 3], [.16, 1, .16], [0, 0, i * 1.257]); }
  else if (k === 'bite') [-1, 1].forEach(v => { const j = gr(o); j.name = v; me(G.box, m, j, [0, v * .2, .5], [.8, .2, 1.1]); for (let i = 0; i < 3; i++) [-1, 1].forEach(s => me(G.cone, m, j, [s * .32, v * .12, .3 + i * .33], [.09, .32, .09], [v > 0 ? 3.14 : 0, 0, 0])); });
  else { me(G.ico0, m, o, [0, .4, 0], [.6, .8, .6]); [-1, 0, 1].forEach(s => me(G.cone, m, o, [s * .4, -.1, .3], [.18, .9, .18], [2.6, 0, s * .3])); }
  o.traverse(x => x.castShadow = false); return o;
}
function dropAmber(a) { sc.remove(a.o); const i = ambers.indexOf(a); if (i >= 0) ambers.splice(i, 1); }
const clearAmber = () => { links.forEach(l => l.visible = false); while (ambers.length) dropAmber(ambers[0]); while (shots.length) sc.remove(shots.pop().o); };
function absorb(k) {
  if (ambers.length >= CFG.amber.max) { if (ambers.every(a => stage(a) === 2)) say('琥珀がいっぱい！ 割って撃ち返せ', 1.2); else { say(`${AN[k]}の力を琥珀に注いだ！`, 1.2); grow(CFG.amber.feed); } return; } // 3つあるときは、置いてある琥珀が育つ
  const o = gr(sc, P.x, 1.25, P.z); [[0, 0, 0, .85, 1.35], [.6, -.6, .1, .4, .7], [-.55, -.7, -.2, .36, .6]].forEach(c => me(G.oct, amM, o, c.slice(0, 3), [c[3], c[4], c[3]], [0, c[0], -c[0] * .4]));
  const i = shape(k, coreM); i.scale.setScalar(k === 'tail' ? .2 : .36); if (k === 'tail') i.position.z = -.3; o.add(i); o.scale.setScalar(.01); ambers.push({ k, o, x: P.x, z: P.z, t: 0, g: 0, sz: .65 }); M.drain = 1.3; P.took = (P.took || 0) + 1;
  // 獣から光を吸い取る
  const h = M.zones[k === 'tail' && !M.brk.tail ? 9 : 0].p; for (let j = 0; j < 16; j++) { const q = parts[pi], c = pi; burst(h, 0xffc45a, 1, 0, .16); q.p.x += rnd(-.6, .6); q.p.y += rnd(-.5, .5); q.v.set((P.x - q.p.x) * 2.4, (1.6 - q.p.y) * 2.4 + 2.9, (P.z - q.p.z) * 2.4); q.l = q.L = .42; }
  say(`${AN[k]}を吸収した！`, 1.2);
}
const ahead = a => { const dx = a.x - P.x, dz = a.z - P.z, d = Math.hypot(dx, dz); return stage(a) === 2 && d < 2.9 && (d < .9 || Math.abs(ang(Math.atan2(dx, dz) - P.yaw)) < .95); };
function grow(n) { // 獣を斬ると、置いてある琥珀が全部育つ
  let full = 0; ambers.forEach(a => { const b = stage(a); a.g += n; const c = stage(a); burst(V(a.x, 1.4, a.z), 0xffd27a, 2 + (c > b ? 16 : 0), c > b ? 4 : 1.5, .1); if (c > b) { a.t = Math.min(a.t, .12); if (c === 2) { full = a; a.o.children.forEach(m => { if (m.material === amM) m.material = fullM; }); } else SFX.up(1); } });
  if (full) { SFX.just(); const f = ambers.filter(a => stage(a) === 2).length; say(f > 1 ? `満ちた琥珀が${f}つ！` : `${AN[full.k]}の琥珀が満ちた！`, 1.2); }
}
const links = [0, 1, 2].map(() => { const l = me(G.box, ghM, sc); l.castShadow = false; l.visible = false; return l; }), linked = (a, b) => stage(a) === 2 && stage(b) === 2 && Math.hypot(a.x - b.x, a.z - b.z) < CFG.amber.link;
function linkUp() { [[0, 1], [1, 2], [0, 2]].forEach(([i, j], n) => { const a = ambers[i], b = ambers[j], l = links[n]; l.visible = !!(a && b && linked(a, b)); if (l.visible) { l.position.set((a.x + b.x) / 2, .5, (a.z + b.z) / 2); l.scale.set(.1 + Math.sin(T * 6) * .03, .1, Math.hypot(a.x - b.x, a.z - b.z)); l.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); } }); }
function shatter(a, yaw, more) { // yaw の向きへ撃ち返す。獣がだいたいその方向にいれば、少しだけ狙いを助ける
  chain = more ? chain + 1 : 1; const ch = CFG.amber.chain ** (chain - 1), gap = b => Math.hypot(a.x - b.x, a.z - b.z), nx = ambers.filter(b => b !== a && !b.res && linked(a, b)).sort((p, q) => gap(p) - gap(q))[0]; if (nx) nx.res = .32; // 満ちた琥珀が近くにあれば共鳴
  dropAmber(a); const to = Math.atan2(M.x - a.x, M.z - a.z); if (Math.abs(ang(to - yaw)) < .8) yaw = to;
  if (more) { const l = clamp(Math.hypot(M.x - a.x, M.z - a.z) - 3.5, 0, 9); burst(V(a.x, 1.2, a.z), 0xffc04d, 16, 6, .2); a.x += Math.sin(to) * l; a.z += Math.cos(to) * l; yaw = to; } // 共鳴した技は獣に向かって飛び込む
  const o = shape(a.k, ghM); o.position.set(a.x, 1.5, a.z); o.rotation.y = yaw; sc.add(o); shots.push({ k: a.k, o, x: a.x, z: a.z, x0: a.x, z0: a.z, yaw, t: 0, mul: ch * CFG.amber.pow, hit: 0 });
  burst(V(a.x, 1.2, a.z), 0xffc04d, 26, 6, .2); SFX.crack(); shake = Math.max(shake, .25); if (a.k !== 'slam') SFX.swing(); if (more) say(`${chain}連鎖！`, 1.1); else { say(`${AN[a.k]}を撃ち返す！`, .9); }
}
function shotHit(s, r, all) { // 当たったら獣に、または別の琥珀に連鎖
  for (const a of [...ambers]) if (stage(a) === 2 && !a.res && Math.hypot(a.x - s.x, a.z - s.z) < r + 1.6) shatter(a, s.k === 'charge' || s.k === 'bite' ? s.yaw : Math.atan2(M.x - a.x, M.z - a.z), true);
  if (s.hit || won) return; let b = null; for (const z of M.zones) { if (z.gone) continue; const d = Math.hypot(z.p.x - s.x, z.p.z - s.z) - z.r; if (d < r) { const e = d + (z.k === 'body' ? 1.2 : 0); if (!b || e < b.e) b = { e, z }; } } if (!b) return;
  s.hit = 1; P.ad = (P.ad || 0) + 1; const d = Math.round(CFG.amber[s.k] * s.mul * CFG.wUp ** (S.w - 1) * (b.z.k === 'body' ? .85 : 1)); burst(b.z.p, 0xffc04d, 30, 8, .2); pop(d, b.z.p, '#fff3c4', 40); SFX.hit(1.6); SFX.slam(); stop = .14; shake = .55; M.flash = .12; P.asum = (P.asum || 0) + d; damage(b.z.k, d); if (s.k === 'charge' && !won && grounded() && M.s !== 'down') topple(2.4);
}
function amberUp(dt) {
  M.drain = (M.drain || 0) - dt; amM.emissiveIntensity = .35 + Math.sin(T * 3) * .12;
  ambers.forEach(a => { a.t += dt; a.o.scale.setScalar((a.sz = damp(a.sz, [.65, 1, 1.35][stage(a)], 5, dt)) * Math.min(1, a.t * 4 + (a.g ? .5 : 0)) * (1 + Math.max(0, .3 - a.t) * .8)); a.o.rotation.y = Math.sin(a.t * .8) * .25; a.o.position.y = 1.25 + Math.sin(a.t * 2) * .05; });
  for (const a of [...ambers]) if (a.res && (a.res -= dt) <= 0) shatter(a, Math.atan2(M.x - a.x, M.z - a.z), true);
  linkUp();
  for (const s of [...shots]) { s.t += dt; const t = s.t; let end = .5;
    if (s.k === 'charge') { end = 1.05; s.x += Math.sin(s.yaw) * 23 * dt; s.z += Math.cos(s.yaw) * 23 * dt; s.o.scale.setScalar(2.1); shotHit(s, 1.5); if (Math.random() < dt * 40) burst(V(s.x, .4, s.z), 0xffc04d, 2, 2); }
    else if (s.k === 'bite') { const e = Math.min(1, t / .34); s.x = s.x0 + Math.sin(s.yaw) * e * 5; s.z = s.z0 + Math.cos(s.yaw) * e * 5; s.o.scale.setScalar(2.4); s.o.children.forEach(j => j.rotation.x = -j.name * .75 * (1 - e)); if (e > .5) shotHit(s, 1.7); }
    else if (s.k === 'tail') { end = .6; s.o.rotation.y = s.yaw - 3.14 + t / end * 6.283; s.o.scale.setScalar(1.75); s.o.position.y = 1.2; if (t > .12) shotHit(s, 5.6); }
    else { end = .55; s.o.scale.setScalar(2.6); s.o.position.y = Math.max(.6, 5 - t * 16); if (t > .28 && !s.sn) { s.sn = 1; SFX.slam(); shock(s.x, s.z, 6); shake = .5; burst(V(s.x, .2, s.z), 0xffc04d, 30, 8, .2); } if (s.sn) shotHit(s, 6); }
    if (s.k !== 'slam' && s.k !== 'tail') s.o.position.set(s.x, 1.5, s.z); if (t > end) { sc.remove(s.o); shots.splice(shots.indexOf(s), 1); } }
}

// ===== 狩人の動き =====
const free = () => P.s === 'move' || (P.s === 'atk' && P.t > P.mv.b + .06);
function aim(big) { const d = dir(); let best = null, bd = 5.5; M.zones.forEach(z => { if (z.gone) return; const q = Math.hypot(z.p.x - P.x, z.p.z - P.z) - z.r; if (q < bd) { const a = Math.atan2(z.p.x - P.x, z.p.z - P.z), off = Math.abs(ang(a - (d ? d.a : P.yaw))); const s = q + off * (d ? 2.2 : .8); if (!best || s < best.s) best = { s, a, off, q }; } }); const by = !big && best && best.q < 2.4; ambers.forEach(q => { if (by || stage(q) < 2) return; const dx = q.x - P.x, dz = q.z - P.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz), off = Math.abs(ang(a - (d ? d.a : P.yaw))); if (l > .5 && l < 2.9 && off < 1.1) { const s = l - .8 + off * (d ? 2.2 : .8); if (!best || s < best.s) best = { s, a, off }; } }); if (best && (!d || best.off < 1.1)) P.yaw = best.a; else if (d) P.yaw = d.a; }
function swing(mv, i) { aim(mv.big); P.s = 'atk'; P.t = 0; P.mv = mv; P.kind = i; P.hit = 0; P.brk = 0; P.snd = 0; P.chg = 0; }
function atkDown() { I.atk = 1; if (P.s === 'move') { P.s = 'chg'; P.t = 0; P.chg = 0; } else P.q = .35; }
function atkUp() { I.atk = 0; if (P.s === 'chg' && mode === 'hunt') { const l = Math.min(3, Math.floor(P.t / CFG.chargeT)); if (l) swing({ d: CFG.charge[l], a: .16, b: .32, e: .85, big: l }, 2); else nextCombo(); } }
function nextCombo() { const i = P.comboT > 0 ? P.combo : 0; swing(CFG.combo[i], i); P.combo = (i + 1) % 3; P.comboT = 1.3; }
function dodge() { if (!(free() || P.s === 'chg') || P.st < 18) return; const d = dir(); if (d) P.yaw = d.a; P.s = 'dodge'; P.t = 0; P.st -= 24; P.inv = Math.max(P.inv, .36); P.jd = 1; SFX.dodge(); }
function drink() { if (P.s !== 'move' || P.pot < 1 || P.hp >= 100) return; P.s = 'drink'; P.t = 0; P.dk = 0; }
function hurt(kind, fx, fz, mul = 1) {
  if (P.s === 'down' || mode !== 'hunt' || won) return false;
  if (P.s === 'dodge' && P.inv > 0) { if (P.jd) { P.jd = 0; P.st = Math.min(100, P.st + 30); slow = .4; absorb(kind); SFX.just(); } return false; }
  if (P.inv > 0) return false;
  P.hp -= CFG.hit[kind] * mul * M.atk * CFG.aUp ** (S.a - 1) * (M.rage > 0 ? 1.15 : 1); P.s = 'down'; P.t = 0; P.inv = 2; P.chg = 0; const a = Math.atan2(P.x - fx, P.z - fz); P.kx = Math.sin(a) * 9; P.kz = Math.cos(a) * 9; P.yaw = a + Math.PI; SFX.hurt(); shake = .5; stop = .08; $('red').style.opacity = .8;
  burst(V(P.x, 1.1, P.z), 0xff6a4a, 10); if (P.hp <= 0) { P.hp = 0; P.s = 'faint'; faint++; if (faint >= CFG.faints) finish(0, '力尽きた'); else say(`力尽きた… あと${CFG.faints - faint}回`, 2.2); }
  return true;
}
function reach() {
  let best = null; for (const z of M.zones) { if (z.gone) continue; const dx = z.p.x - P.x, dz = z.p.z - P.z, d = Math.hypot(dx, dz) - z.r, off = Math.abs(ang(Math.atan2(dx, dz) - P.yaw)); if (d > 2.5 || (off > 1.2 && d > .3) || z.p.y - z.r > 3.4) continue; const s = d * .8 + off * 1.3; if (!best || s < best.s) best = { s, z }; } return best;
}
function strike() {
  const best = reach();
  // 琥珀を割るのは、獣に届かないとき。ため斬りなら獣が近くにいても割れる
  if (!P.brk && (P.mv.big || !best)) { const a = ambers.filter(ahead).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; if (a) { P.brk = 1; shatter(a, P.yaw, false); } }
  if (!best) return; P.hit = 1; const z = best.z, big = P.mv.big || 0; let k = z.k, d = P.mv.d * CFG.zone[k] * CFG.wUp ** (S.w - 1) * rnd(.95, 1.05); if (M.s === 'down' || M.s === 'stuck') d *= 1.15; d = Math.round(d);
  const at = z.p.clone().lerp(V(P.x, 1.2, P.z), .35); burst(at, k === 'body' ? 0xb7c4c4 : 0xffb63d, 8 + big * 6, 4 + big); pop(d, at, k === 'body' ? '#d5dfdd' : '#ffc04d', 18 + Math.min(d, 90) * .22);
  k === 'body' ? SFX.clang() : SFX.hit(1 + big * .3); stop = .05 + big * .035 + (P.kind === 2 ? .03 : 0); shake = Math.max(shake, .1 + big * .1); M.flash = .1; damage(k, d); if (!won) grow(big ? 2 + big : P.kind === 2 ? 2 : 1);
}
function damage(k, d) {
  if (won) return; M.hp -= d; if (M.s === 'idle' && M.calm) wake();
  if (M.hp <= 0) return die();
  if (k in M.pt) { M.pt[k] -= d; if (M.pt[k] <= 0) {
    if (k === 'leg') { M.pt.leg = CFG.part.leg * 1.25 ** (M.star - 1) * 1.6; if (grounded()) { topple(3.6); say('転倒！ 今が狙い目', 1.5); } }
    else if (!M.brk[k]) { M.brk[k] = 1; SFX.crack(); stop = .16; shake = .5; if (k === 'head') { M.horns[0].visible = false; me(G.cone, M.am, M.horns[1], [0, 0, 0], [.2, .3, .2]); M.horns[1].children[1].visible = false; burst(M.zones[0].p, 0xffb020, 36, 8, .22); say('角を折った！ 突進が弱くなる', 1.9); } else cutTail(); if (grounded()) topple(2.6); } } }
  if (!M.weak && M.hp < M.mhp * .22) { M.weak = 1; M.rage = 0; say('獣が弱ってきた。あと少し！', 2); }
}
const grounded = () => M.y < .3 && M.s !== 'slam' && M.s !== 'dead';
function cutTail() { const o = M.tail[3]; say('尾を切り落とした！', 1.9); burst(o.getWorldPosition(V()), 0xffb020, 34, 7, .2); sc.attach(o); M.cutO = o; M.cv = V(rnd(-3, 3), 6, rnd(-3, 3)); M.zones.forEach(z => { if (z.far) z.gone = 1; }); }
function topple(t) { M.s = 'down'; M.t = 0; M.dur = t; M.act = 0; M.side = Math.random() < .5 ? 1 : -1; ring.visible = false; SFX.slam(); }
function die() { M.hp = 0; M.s = 'dead'; M.t = 0; M.act = 0; ring.visible = false; won = 1; slow = 1.3; SFX.roar(); SFX.crack(); say('狩猟成功', 3.4); setTimeout(SFX.win, 1100); finish(1); }
function wake() { M.calm = 0; M.s = 'roar'; M.t = 0; SFX.roar(); shake = .4; }

function playerUp(dt) {
  P.t += dt; P.inv -= dt; P.q -= dt; P.comboT = (P.comboT || 0) - dt; let sp = 0; const d = dir(), low = P.s === 'move' || P.s === 'chg'; if (P.s !== 'dodge') P.st = Math.min(100, P.st + dt * (P.s === 'move' ? 26 : 12)); P.lag = P.lag > P.hp ? Math.max(P.hp, P.lag - dt * 30) : P.hp;
  const tg = { rx: -.75, ry: .5, rz: 0, tx: 0, ty: 0 }; let k = 12, crouch = 0, roll = 0, lean = 0;
  if (P.s === 'move') { if (d) { P.yaw += ang(d.a - P.yaw) * Math.min(1, dt * 13); sp = 5.6 * d.l; tg.tx = .14 * d.l; } if (P.q > 0 && I.atk) { atkDown(); } else if (P.q > 0) { P.q = 0; nextCombo(); } }
  else if (P.s === 'chg') { if (d) { P.yaw += ang(d.a - P.yaw) * Math.min(1, dt * 8); sp = 1.9 * d.l; } const l = Math.min(3, Math.floor(P.t / CFG.chargeT)); if (l > P.chg) { P.chg = l; SFX.up(l); burst(P.tip.getWorldPosition(V()), 0xffd27a, 8 + l * 4, 2 + l, .1); } if (P.t > .14) { tg.rx = -1.35; tg.ry = -.3; tg.tx = -.18; tg.ty = -.35; crouch = .16; } if (P.t > 4) atkUp(); }
  else if (P.s === 'atk') { const m = P.mv, t = P.t, w = clamp((t - m.a * .55) / (m.b - m.a * .55), 0, 1), e = ease(w); k = 40;
    if (P.kind === 1) { tg.rx = 1.42; tg.ry = lerp(1.9, -1.9, e); tg.ty = lerp(.7, -.6, e); tg.rz = 1.5; } else { tg.rx = lerp(P.kind ? -1.7 : -1.1, P.kind ? 1.9 : 1.75, e); tg.ry = lerp(P.kind ? 0 : .45, P.kind ? 0 : -.25, e); tg.tx = lerp(-.25, .42, e); } lean = e * .1; if (t < m.b) sp = (m.big || P.kind === 2 ? 4.4 : 2.8);
    if (!P.snd && t > m.a * .7) { P.snd = 1; SFX.swing(); } if (t > m.a && t < m.b + .03 && !P.hit) { strike(); }
    if ((m.big || P.kind === 2) && !P.th && w >= 1) { P.th = 1; burst(V(P.x + Math.sin(P.yaw) * 2.4, .1, P.z + Math.cos(P.yaw) * 2.4), 0xa99a70, 8, 3); SFX.step(); } if (w < 1) P.th = 0;
    if (t > m.b + .06 && P.q > 0) { P.q = 0; if (I.atk) { P.s = 'chg'; P.t = 0; P.chg = 0; } else nextCombo(); } else if (t > m.e || (t > m.b + .2 && d && t > m.e * .8)) { P.s = 'move'; P.t = 0; } }
  else if (P.s === 'dodge') { sp = P.t < .4 ? 11.5 * (1 - P.t * 1.2) : 2; roll = Math.min(1, P.t / .42); crouch = .35 * Math.sin(roll * 3.14); if (P.t > .48) { P.s = 'move'; P.t = 0; } }
  else if (P.s === 'drink') { sp = d ? 1.6 * d.l : 0; if (d) P.yaw += ang(d.a - P.yaw) * dt * 6; tg.tx = -.3; if (P.t > .75 && !P.dk) { P.dk = 1; P.pot--; P.hp = Math.min(100, P.hp + CFG.heal); SFX.drink(); burst(V(P.x, 1, P.z), 0x8df0a0, 14, 2.5, .1); } if (P.t > 1.15) P.s = 'move'; }
  else if (P.s === 'down') { const f = Math.max(0, 1 - P.t * 2.2); P.x += P.kx * f * dt; P.z += P.kz * f * dt; lean = -1.45 * (P.t < .85 ? Math.min(1, P.t * 6) : Math.max(0, 1 - (P.t - .85) * 4)); crouch = -lean * .45; if (P.t > 1.1) { P.s = 'move'; P.inv = .9; } }
  else if (P.s === 'faint') { lean = -1.5 * Math.min(1, P.t * 4); crouch = .7 * Math.min(1, P.t * 4); if (P.t > 2.4 && mode === 'hunt' && !endT) { Object.assign(P, { s: 'move', t: 0, hp: 100, lag: 100, st: 100, inv: 3, pot: Math.max(P.pot, 1) }); const a = Math.atan2(-M.x, -M.z); P.x = Math.sin(a) * 21; P.z = Math.cos(a) * 21; P.yaw = a + Math.PI; camYaw = P.yaw; M.cd = 1.5; } }
  P.x += Math.sin(P.yaw) * sp * dt; P.z += Math.cos(P.yaw) * sp * dt;
  // ぶつかり
  if (P.s !== 'dodge' && M.y < 1) M.zones.forEach((z, i) => { if (i === 1 || i === 2) push(z.p.x, z.p.z, 1.45); }); rocks.forEach(r => push(r.x, r.z, r.r + .35)); const rr = Math.hypot(P.x, P.z); if (rr > AR) { P.x *= AR / rr; P.z *= AR / rr; }
  // 体の動き
  for (const n in tg) pose[n] = damp(pose[n], tg[n], k, dt); P.w.rotation.set(pose.rx + (P.s === 'chg' && P.chg ? rnd(-.02, .02) * P.chg : 0), pose.ry, pose.rz * 0); P.torso.rotation.set(pose.tx, pose.ty, 0);
  const run = low || P.s === 'drink' ? sp : 0; P.walk += run * dt * 2.3; const sw = Math.sin(P.walk) * Math.min(1, run / 4) * .85; P.legs[0].rotation.x = P.s === 'atk' ? -.5 : -sw - crouch; P.legs[1].rotation.x = P.s === 'atk' ? .5 : sw - crouch; P.legs[0].k.rotation.x = Math.max(0, -Math.cos(P.walk)) * run * .17 + crouch * 2 + (P.s === 'atk' ? .4 : 0); P.legs[1].k.rotation.x = Math.max(0, Math.cos(P.walk)) * run * .17 + crouch * 2;
  P.cape.rotation.x = damp(P.cape.rotation.x, .1 + sp * .09, 6, dt); P.b.position.y = .92 - crouch * .6 + Math.abs(Math.sin(P.walk)) * run * .012; P.b.rotation.x = roll < 1 ? roll * 6.283 + lean : lean; P.g.position.set(P.x, 0, P.z); P.g.rotation.y = P.yaw; P.g.visible = !(P.inv > 0 && P.s === 'move' && Math.floor(T * 14) % 2);
  P.bl.emissive.setHex(0xff7a10); P.bl.emissiveIntensity = P.s === 'chg' ? P.chg * .28 : 0;
}
function push(x, z, r) { const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d < r && d > .001) { P.x = x + dx / d * r; P.z = z + dz / d * r; } }
function trailUp() { const on = P.s === 'atk' && P.t > P.mv.a * .5 && P.t < P.mv.b + .12; P.g.updateMatrixWorld(true); const a = P.base.getWorldPosition(V()), b = P.tip.getWorldPosition(V()); if (on && !trail.visible) for (let i = 0; i < TN; i++) tp.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); else { tp.copyWithin(6, 0, TN * 6 - 6); tp.set([a.x, a.y, a.z, b.x, b.y, b.z], 0); } trail.visible = on; tg.attributes.position.needsUpdate = true; }

// ===== 獣の動き =====
// 1つの攻撃は「構え（wind）→ 当たる時間（act）→ すき（rec）」
const near = r => Math.hypot(P.x - M.x, P.z - M.z) < r;
function start(k) { M.s = k; M.t = 0; M.did = 0; M.tc = 0; M.ph = 0; M.y0 = M.yaw; M.last = k; SFX.warn(); }
function choose() {
  const dx = P.x - M.x, dz = P.z - M.z, d = Math.hypot(dx, dz), off = Math.abs(ang(Math.atan2(dx, dz) - M.yaw)), c = [];
  if (d < 5.2 && off < .75) c.push('bite', 'bite'); if (d < 5.8 && off > .9) c.push('tail', 'tail'); if (d < 5.5 && off > .4) c.push('tail'); if (d > 5) c.push('charge', 'charge', 'slam'); if (d > 3.5 && M.rage > 0) c.push('slam'); 
  const u = c.filter(k => k !== M.last || Math.random() < .4); return u.length ? u[Math.floor(Math.random() * u.length)] : null;
}
function beastUp(dt0) {
  const v = (M.rage > 0 ? 1.22 : 1) * (M.weak ? .82 : 1) * (M.drain > 0 ? .8 : 1), dt = dt0 * v; M.t += dt; const t = M.t, q = { neck: .12, ny: 0, pitch: 0, roll: 0, h: 0, tail: Math.sin(T * 1.6) * .16, tu: .05, jaw: 0 }; let sp = 0, turn = 0, k = 7, glow = M.rage > 0 ? .55 : .2, act = 0; const to = Math.atan2(P.x - M.x, P.z - M.z), df = ang(to - M.yaw);
  if (M.rage > 0) { M.rage -= dt0; if (M.rage <= 0) say('獣が落ち着いた', 1.2); }
  switch (M.s) {
    case 'idle':
      if (M.calm) { q.neck = .75 + Math.sin(T * 2) * .06; if (mode === 'hunt' && near(8.5)) wake(); break; }
      M.cd -= dt; if (M.hp < M.mhp * M.rageAt && !M.weak && M.rage <= 0) { M.rageAt -= .28; M.rage = 24; M.s = 'roar'; M.t = 0; SFX.roar(); shake = .5; say('獣が怒った！', 1.6); break; }
      q.ny = clamp(df, -.7, .7); if (Math.abs(df) > .25) { turn = Math.sign(df) * 1.7; sp = 1.1; } if (!near(5) && Math.abs(df) < .9) sp = 3.1; if (M.cd <= 0 && !['faint', 'down'].includes(P.s) && !won) { const c = choose(); if (c) start(c); } break;
    case 'roar': k = 9; q.neck = t < .3 ? .5 : -.75; q.pitch = -.12; q.jaw = t > .3 ? .75 : 0; q.ny = Math.sin(t * 30) * .05; glow = 1; if (t > 1.5) { M.s = 'idle'; M.cd = .3; } break;
    case 'bite': if (t < .7) { q.neck = -.55; q.pitch = -.08; q.jaw = .5; turn = clamp(df * 3, -1.4, 1.4); glow = 1.1; } else if (t < .98) { k = 26; q.neck = .75; q.jaw = .1; q.pitch = .14; sp = 5; act = 1; } else { q.neck = .6; if (t > 1.9) end(.6); } if (act) touch('bite', [0], .75); break;
    case 'charge': { const w = M.ph ? .5 : 1.05; if (t < w) { q.neck = .55; q.pitch = .1; q.h = -.2; turn = clamp(df * 4, -2.4, 2.4); glow = 1.4; M.walk += dt * 6; if (Math.random() < dt * 8) burst(M.zones[3].p.clone().setY(.1), 0xa99a70, 3, 3); } else if (t < w + 1.35) { if (!M.did) { M.did = 1; SFX.step(); } act = 1; q.neck = .7; sp = 14; k = 12; glow = 1.4; turn = clamp(df, -.35, .35); touch('charge', [0, 1], M.brk.head ? .1 : .45, M.brk.head ? .7 : 1);
      const hx = M.x + Math.sin(M.yaw) * 3, hz = M.z + Math.cos(M.yaw) * 3, i = rocks.findIndex(r => Math.hypot(r.x - hx, r.z - hz) < r.r + .9); if (i >= 0) { const r = rocks[i]; burst(V(r.x, 1.2, r.z), 0x8d9994, 40, 8, .3); sc.remove(r.o); rocks.splice(i, 1); M.s = 'stuck'; M.t = 0; SFX.slam(); SFX.crack(); shake = .6; say('岩にぶつかって目を回した！', 1.8); } else if (Math.hypot(hx, hz) > AR + 1) M.t = w + 1.35; }
      else { q.neck = .1; sp = Math.max(0, 6 - (t - w - 1.35) * 12); if (t > w + 1.7 && M.rage > 0 && !M.ph) { M.ph = 1; M.t = 0; M.did = 0; M.tc = 0; SFX.warn(); } else if (t > w + 2.3) end(.7); } break; }
    case 'tail': if (t < .9) { q.tail = -.42; q.tu = .12; q.roll = .1; q.ny = .5; q.h = -.15; glow = 1.2; } else if (t < 1.45) { k = 30; const e = (t - .9) / .55; M.yaw = M.y0 + e * 6.283; q.tail = .28; q.tu = -.06; act = 1; if (!M.did) { M.did = 1; hiss(300, 900, .5, .6); } touch('tail', M.brk.tail ? [7] : [7, 8, 9], .3); } else { M.yaw = M.y0; q.tail = .1; if (t > 2.4) end(.7); } break;
    case 'slam': if (t < .85) { q.h = -.7; q.pitch = -.15; q.neck = -.2; turn = clamp(df * 4, -2.5, 2.5); glow = 1.2; const d = Math.min(Math.hypot(P.x - M.x, P.z - M.z), 15); M.tx = M.x + Math.sin(to) * d; M.tz = M.z + Math.cos(to) * d; M.sx = M.x; M.sz = M.z; ring.visible = true; ring.position.set(M.tx, .06, M.tz); ring.scale.setScalar(4.3 * Math.min(1, t * 2)); } else if (t < 1.6) { const e = (t - .85) / .75; M.x = lerp(M.sx, M.tx, e); M.z = lerp(M.sz, M.tz, e); M.y = Math.sin(e * 3.1416) * 3.6; q.pitch = e < .5 ? -.35 : .25; q.neck = -.3; k = 12; } else { if (!M.did) { M.did = 1; M.y = 0; ring.visible = false; SFX.slam(); shake = .6; shock(M.x, M.z, 4.6); for (let i = 0; i < 12; i++) burst(V(M.x + Math.sin(i / 2) * 2.4, .1, M.z + Math.cos(i / 2) * 2.4), 0xa99a70, 2, 4, .2); if (near(4.3)) hurt('slam', M.x, M.z); } M.y = 0; q.h = t < 1.9 ? -.6 : -.1; if (t > 2.8) end(.6); } break;
    case 'stuck': q.neck = .5 + Math.sin(t * 5) * .15; q.ny = Math.sin(t * 3.2) * .4; q.h = -.4; glow = 0; if (t > 3.6) end(.4); break;
    case 'down': k = 8; q.roll = M.side * 1.25; q.h = -1.05; q.neck = .3; glow = 0; q.tail = Math.sin(T * 9) * .3; if (t > M.dur) end(.4); break;
    case 'dead': k = 4; q.roll = 1.35; q.h = -1.2; q.neck = .4; q.jaw = .4; glow = 0; break;
  }
  M.yaw += turn * dt; if (sp) { M.x += Math.sin(M.yaw) * sp * dt; M.z += Math.cos(M.yaw) * sp * dt; } const rr = Math.hypot(M.x, M.z); if (rr > AR - 2) { M.x *= (AR - 2) / rr; M.z *= (AR - 2) / rr; } if (M.s !== 'charge') rocks.forEach(r => { const dx = M.x - r.x, dz = M.z - r.z, d = Math.hypot(dx, dz); if (d < 3.2 && d > .01 && M.y < 1) { M.x = r.x + dx / d * 3.2; M.z = r.z + dz / d * 3.2; } });
  if (M.weak && sp) q.roll += Math.sin(M.walk) * .09; const o = M.q; for (const n in q) o[n] = damp(o[n], q[n], k, dt); M.glow = damp(M.glow, glow, 8, dt); M.am.emissiveIntensity = M.drain > 0 ? 0 : M.glow; M.flash = (M.flash || 0) - dt0; M.hide.emissive.setHex(M.flash > 0 ? 0x140804 : M.rage > 0 ? 0x32100a : 0);
  M.g.position.set(M.x, M.y, M.z); M.g.rotation.y = M.yaw; const pw = M.walk; M.walk += (sp + Math.abs(turn) * .8) * dt * (sp > 6 ? .95 : 1.5); if (sp && M.y === 0 && Math.floor(pw / 3.1416) !== Math.floor(M.walk / 3.1416) && mode === 'hunt') { SFX.step(); if (near(8)) shake = Math.max(shake, .06); }
  M.b.position.y = 2.15 + o.h + Math.sin(T * 2) * .03; M.b.rotation.set(o.pitch, 0, o.roll); M.neck.rotation.set(o.neck * .7, o.ny, 0); M.head.rotation.x = o.neck * .5; M.jaw.rotation.x = o.jaw; M.tail.forEach((s, i) => { if (s !== M.cutO) s.rotation.set(o.tu * (i ? 1 : -2), o.tail + Math.sin(T * 2 - i * .7) * .05, 0); });
  const amp = clamp(sp / 5 + Math.abs(turn) * .2, 0, 1) * .6, fold = Math.max(0, -o.h); M.legs.forEach((l, i) => { const f = M.walk + (i === 0 || i === 3 ? 0 : 3.1416), air = M.y > .2 ? .6 : 0; l.rotation.set(Math.sin(f) * amp - fold * .75 + (i < 2 ? -air : air) - o.pitch, 0, (i % 2 ? 1 : -1) * fold * .3); l.k.rotation.x = Math.max(0, Math.cos(f)) * amp * 1.1 + fold * 1.35 + air * .5; });
  if (M.cutO && M.cv) { M.cv.y -= 18 * dt0; M.cutO.position.addScaledVector(M.cv, dt0); M.cutO.rotation.y += dt0 * 4; if (M.cutO.position.y < .35) { M.cutO.position.y = .35; M.cutO.rotation.x = 0; M.cutO.rotation.z = 0; M.cv = null; SFX.step(); } }
  zoneUp();
}
const end = c => { M.s = 'idle'; M.t = 0; M.cd = rnd(c * 1.2, c * 2.4) * (M.rage > 0 ? .6 : 1); };
function touch(kind, ids, ex, mul = 1) { if (M.tc) return; for (const i of ids) { const z = M.zones[i]; if (z.gone) continue; if (Math.hypot(z.p.x - P.x, z.p.z - P.z) < z.r + ex + .3) { if (hurt(kind, M.x, M.z, mul) || (P.s === 'dodge' && P.inv > 0)) M.tc = 1; return; } } }

// ===== 表示 =====
let msgT = 0; function say(t, d = 1.4) { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = d; }
const dms = Array.from({ length: 10 }, () => { const e = document.createElement('div'); e.className = 'dm'; $('hud').appendChild(e); return { e, t: 1, p: V() }; }); let di = 0;
function pop(n, p, c, s) { const d = dms[di++ % 10]; d.t = 0; d.p.copy(p); d.p.x += rnd(-.4, .4); d.e.textContent = n; d.e.style.color = c; d.e.style.fontSize = s + 'px'; }
const tags = [0, 1, 2].map(() => { const e = document.createElement('div'); e.className = 'tag'; e.hidden = true; $('hud').prepend(e); return e; });
const HINTS = [[1, '左側をなぞって歩く（PCはWASD）'], [7, '「斬る」を続けて押すと3連撃、長押しでため斬り'], [14, '角や尾が光ったら合図。当たる瞬間によけると、技を吸収できる'], [23, '獣を斬るほど、置いた琥珀が全部まとめて育つ'], [32, '満ちた琥珀は斬ると割れる。光の線でつながると、続けて割れて威力が上がる'], [41, '獣が近いときは、ため斬りで琥珀を割れる'], [50, '突進を大岩に誘うと、目を回して動けなくなる']];
let last = {}; const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function hud(dt) {
  $('hp').children[1].style.transform = `scaleX(${P.hp / 100})`; $('hp').children[0].style.transform = `scaleX(${P.lag / 100})`; $('st').firstChild.style.transform = `scaleX(${clamp(P.st / 100, 0, 1)})`;
  put('info', `★${M.star}　残り${CFG.faints - faint}回`); const s = Math.max(0, Math.ceil(left)); put('clock', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); put('pot', `回復 ${P.pot}`); $('pot').style.opacity = P.pot ? 1 : .4; $('dod').style.opacity = P.st < 18 ? .4 : 1;
  const c = P.s === 'chg' ? clamp(P.t / CFG.chargeT / 3, 0, 1) : 0; $('chg').style.background = c > .08 ? `conic-gradient(${['#fff', '#ffe08a', '#ffc04d', '#ff7a59'][P.chg]} ${c * 360}deg,#0004 0)` : 'none';
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0; $('red').style.opacity = Math.max(P.hp < 30 && P.hp > 0 ? .35 + Math.sin(T * 5) * .12 : 0, $('red').style.opacity - dt * 1.6);
  const el = CFG.time - left, h = S.hv !== 2 ? HINTS.filter(x => el > x[0] && el < x[0] + 6)[0] : null; $('hint').hidden = !h; if (h) put('hint', h[1]);
  $('atk').lastChild.data = ambers.some(ahead) && (P.s === 'chg' && P.chg || !reach()) ? '割る' : '斬る';
  tags.forEach((e, i) => { const a = ambers[i]; e.hidden = !a; if (!a) return; const v = V(a.x, 3, a.z).applyMatrix4(cam.matrixWorldInverse), back = v.z > -.5; let x, y, off = back; if (!back) { v.applyMatrix4(cam.projectionMatrix); x = (v.x + 1) * W / 2; y = (1 - v.y) * H / 2; off = x < 40 || x > W - 40 || y > H; } else { x = v.x > 0 ? W : 0; y = H * .5; } const L = x < W / 2; if (off) { x = L ? 70 : W - 70; y = clamp(y, H * .34, H * .46); } const g = stage(a); if (e.t !== a.k + off + L + g) { e.t = a.k + off + L + g; e.classList.toggle('full', g === 2); e.textContent = (off && L ? '◀ ' : '') + AN[a.k] + ['　育て中', '　あと少し', '　割れる'][g] + (off && !L ? ' ▶' : ''); } e.style.transform = `translate(${x}px,${Math.max(y, 70)}px) translate(-50%,-50%)`; });
  dms.forEach(d => { if (d.t > .9) { d.e.style.opacity = 0; return; } d.t += dt; const v = d.p.clone(); v.y += .4 + d.t * 1.4; v.project(cam); d.e.style.opacity = v.z < 1 ? clamp((.9 - d.t) * 4, 0, 1) : 0; d.e.style.transform = `translate(${(v.x + 1) * W / 2}px,${(1 - v.y) * H / 2}px) translate(-50%,-50%) scale(${d.t < .08 ? 1.5 : 1})`; });
}
function camera(dt) {
  if (mode === 'title' || mode === 'camp' || mode === 'res') { const a = T * .06 + .7, r = 9; cam.position.set(M.x + Math.sin(a) * r, 2.3, M.z + Math.cos(a) * r); cam.lookAt(M.x, 2, M.z); return; }
  camT -= dt; const dx = M.x - P.x, dz = M.z - P.z, d = Math.hypot(dx, dz); if (camT < 0 && d > 1.5) { const a = ang(Math.atan2(dx, dz) - camYaw); if (Math.abs(a) > .12) camYaw += clamp(a * 2.6, -2.3, 2.3) * dt * clamp((d - 1.5) / 4, .15, 1); }
  const r = 7.4 + clamp(d - 6, 0, 8) * .12, f = clamp(d * .28, 0, 2.6); const p = V(P.x - Math.sin(camYaw) * r, 3.9, P.z - Math.cos(camYaw) * r), l = V(P.x + Math.sin(camYaw) * f, 1.5, P.z + Math.cos(camYaw) * f);
  const mx = M.x - P.x, mz = M.z - P.z, back = -(mx * Math.sin(camYaw) + mz * Math.cos(camYaw)), side = Math.abs(mx * Math.cos(camYaw) - mz * Math.sin(camYaw)); camera.up = damp(camera.up || 0, back > .4 && side < 3.4 ? 5.5 : d < 3 ? 1.6 : 0, 5, dt); p.y += .4 + camera.up;
  if (camera.cut) { cam.position.copy(p); camera.l = l; camera.cut = 0; } const e = 1 - Math.exp(-9 * dt); cam.position.lerp(p, e); camera.l.lerp(l, e); cam.lookAt(camera.l); shake = Math.max(0, shake - dt * 1.3); if (shake && !calm) { cam.position.x += rnd(-1, 1) * shake * .3; cam.position.y += rnd(-1, 1) * shake * .3; }
}

// ===== 進行 =====
const SCR = ['title', 'camp', 'res', 'pz', 'hud']; const show = (...a) => SCR.forEach(i => $(i).hidden = !a.includes(i));
function startHunt() { clearAmber(); buildBeast(S.star); setRocks(); M.calm = 1; Object.assign(P, { x: 0, z: 13, yaw: Math.PI, s: 'move', t: 0, hp: 100, lag: 100, st: 100, pot: CFG.potions, inv: 0, q: 0, chg: 0, took: 0, ad: 0, asum: 0, combo: 0 }); M.z = -3; M.yaw = 2.2; left = CFG.time; faint = 0; won = 0; endT = 0; slow = stop = shake = 0; ring.visible = false; camYaw = Math.PI; camera.cut = 1; last = {}; dropStick(); I.atk = 0; mode = 'hunt'; show('hud'); say('コハクヅノを狩れ', 2); }
function finish(w, why) { endT = w ? 4.6 : 2.6; finish.r = { w, why }; }
function result() {
  mode = 'res'; dropStick(); ring.visible = false; $('red').style.opacity = 0; $('msg').style.opacity = 0; const { w, why } = finish.r, got = [], add = (k, n, r) => { S.m[k] += n; got.push([MAT[k], n, r]); };
  S.hv = 2; if (w) { S.n++; add('scale', 3 + M.star, '狩猟の報酬'); if (M.brk.head) add('horn', M.star > 2 ? 2 : 1, '角を折った'); if (M.brk.tail) add('tail', M.star > 2 ? 2 : 1, '尾を切った'); if (M.star > 1) add('core', M.star - 1, '★2以上の主から'); if (S.open === M.star && S.open < 5) { S.open++; } } else if (M.mhp - M.hp > M.mhp * .3) add('scale', 2, '落ちていた鱗');
  save(); const s = Math.round(CFG.time - left); $('resT').textContent = w ? '狩猟成功' : '狩猟失敗'; $('resP').textContent = w ? `かかった時間 ${Math.floor(s / 60)}分${s % 60}秒${M.star < 5 && S.open === M.star + 1 ? `。★${S.open}の獣に挑めるようになった` : ''}` : `${why}。獣の体力は残り${Math.ceil(M.hp / M.mhp * 100)}%だった`;
  $('loot').innerHTML = got.map(g => `<li><span>${g[0]}<small>${g[2]}</small></span><b>+${g[1]}</b></li>`).join(''); show('res');
}
function campDraw() {
  $('mats').innerHTML = Object.keys(MAT).map(k => `<div>${MAT[k]}<b>${S.m[k]}</b></div>`).join('');
  $('forge').innerHTML = [['w', '琥珀の大剣', l => `威力 ${Math.round(100 * CFG.wUp ** (l - 1))}`], ['a', '獣鱗のよろい', l => `受けるダメージ ${Math.round(100 * CFG.aUp ** (l - 1))}%`]].map(([k, n, f]) => { const l = S[k], c = need[k](l), max = l >= 6, ok = !max && Object.keys(c).every(m => S.m[m] >= c[m]); return `<div><b>${n} ${l}段</b><small>${f(l)}${max ? '（最大）' : ` → ${f(l + 1).replace(/^\D+/, '')}<br>${Object.keys(c).filter(m => c[m]).map(m => `${MAT[m]} ${S.m[m]}/${c[m]}`).join('、')}`}</small><button class="go" id="f-${k}" data-k="${k}" ${ok ? '' : 'disabled'}>鍛える</button></div>`; }).join('');
  $('star').innerHTML = Array.from({ length: S.open }, (_, i) => `<button id="s-${i + 1}" data-s="${i + 1}" class="${S.star === i + 1 ? 'on' : ''}">★${i + 1}</button>`).join('');
}
function camp() { clearAmber(); mode = 'camp'; if (S.star > S.open) S.star = S.open; campDraw(); show('camp'); }
$('forge').onclick = e => { const k = e.target.dataset.k; if (!k) return; audio(); const c = need[k](S[k]); if (Object.keys(c).some(m => S.m[m] < c[m])) return; for (const m in c) S.m[m] -= c[m]; S[k]++; save(); SFX.forge(); campDraw(); };
$('star').onclick = e => { const s = +e.target.dataset.s; if (s) { S.star = s; save(); campDraw(); } };
function pause() { mode = 'pause'; dropStick(); I.atk = 0; if (P.s === 'chg') P.s = 'move'; show('hud', 'pz'); } function resume() { mode = 'hunt'; show('hud'); }
$('pause').onclick = () => { if (mode === 'hunt' && !endT) pause(); }; $('resume').onclick = resume; $('quit').onclick = () => { ring.visible = false; $('red').style.opacity = 0; camp(); }; $('hunt').onclick = () => { audio(); startHunt(); }; $('start').onclick = () => { audio(); startHunt(); }; $('toCamp').onclick = $('resGo').onclick = () => { audio(); camp(); };

function step(rd) {
  T += rd; let dt = rd; if (stop > 0) { stop -= rd; dt = rd * .04; } else if (slow > 0) { slow -= rd; dt = rd * .35; }
  if (mode === 'hunt') { if (!won) left -= dt; if (left <= 0 && !endT) finish(0, '時間切れ'); playerUp(dt); beastUp(dt); amberUp(dt); trailUp(); if (endT && (endT -= rd) <= 0) return result(); hud(rd); }
  else if (mode !== 'pause') { beastUp(rd); P.g.visible = false; trail.visible = false; }
  if (mode === 'pause') return; partUp(dt); waveT += dt * 2.2; wave.visible = waveT < 1; if (wave.visible) { wave.scale.setScalar(waveR * (.3 + waveT * .8)); wave.material.opacity = 1 - waveT; }
}
let lt = 0; function loop(n) { requestAnimationFrame(loop); const rd = Math.min(.05, (n - lt) / 1000 || .016); lt = n; if (!loop.off) step(rd); camera(rd); const cx = mode === 'hunt' || mode === 'pause' ? (P.x + M.x) / 2 : M.x, cz = mode === 'hunt' || mode === 'pause' ? (P.z + M.z) / 2 : M.z; sun.target.position.set(cx, 0, cz); sun.position.set(cx - 12, 16, cz - 14); R.render(sc, cam); }
buildBeast(1); M.calm = 1; setRocks(); $('start').disabled = false; $('start').textContent = S.n ? 'すぐに狩る' : '狩りに出る'; $('toCamp').hidden = !S.n;
requestAnimationFrame(loop);
window.HUNT = { P, get M() { return M; }, I, S, CFG, step, loop, atkDown, atkUp, dodge, drink, damage, start, ambers, shots, absorb, stage, grow, get mode() { return mode; }, get left() { return left; }, get faint() { return faint; }, cam: a => { camYaw = a; } }; // 動作確認用
}
