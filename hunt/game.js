'use strict';
{
// ===== 調整する数字（むずかしさはここ） =====
const CFG = {
  time: 600, faints: 3, potions: 3, heal: 55,
  mhp: 4500, mhpUp: 1.3, matk: 1, matkUp: .26,       // 獣の体力・攻撃（★が1つ上がるごとの増え方）
  wUp: 1.25, aUp: .87, cUp: 1.08,                                 // 武器1段階の威力倍率／防具1段階の被害倍率
  part: { head: 380, tail: 300, leg: 330 },            // 部位のかたさ
  zone: { head: 1.35, tail: 1.05, leg: .9, body: .65 },// 部位ごとの通りやすさ
  dodge: { cost: 24, inv: .36, end: .42, again: .3 },   // よける：使うスタミナ、当たらない秒数、終わる秒数、続けてよけられる秒数
  hit: { peck: 11, dart: 10, gust: 13, dive: 21, bite: 16, charge: 27, tail: 18, slam: 25, gulp: 24, spit: 13, spin: 19, wave: 15 },
  // 武器。combo：a〜b秒が当たる時間、e秒で終わり、k は動きの種類（0=右から 1=左から 2=大振り）。charge：ためた段階ごとの威力
  weapon: {
    gs: { name: '琥珀の大剣', note: '重い一撃。3段階のため斬り', lv: 'w', reach: 2.5, run: 5.6, cost: 24, wear: 1, chargeT: .6, charge: [0, 26, 50, 88], rel: [{ a: .16, b: .32, e: .85, p: 'ag' }, { a: .18, b: .38, e: .95, p: 'ma' }, { a: .26, b: .46, e: 1.05, p: 'to' }],
      combo: [{ d: 13, a: .2, b: .34, e: .56, k: 0, p: 'ke' }, { d: 14, a: .2, b: .36, e: .6, k: 1, p: 'ya' }, { d: 27, a: .34, b: .48, e: .95, k: 2, p: 'ou' }] },
    ds: { name: '瑠璃の双剣', note: '素早い5連撃。ためると駆け抜ける', lv: 'w2', reach: 2.1, run: 6.5, cost: 17, wear: .5, chargeT: .38, charge: [0, 24, 42], rel: [{ a: .06, b: .3, e: .5, p: 'dr' }, { a: .06, b: .34, e: .56, p: 'dz' }],
      combo: [{ d: 7, a: .08, b: .18, e: .3, k: 0, p: 'd1' }, { d: 7, a: .08, b: .18, e: .3, k: 1, p: 'd2' }, { d: 8, a: .08, b: .18, e: .3, k: 0, p: 'd3' }, { d: 8, a: .08, b: .2, e: .32, k: 1, p: 'd4' }, { d: 17, a: .16, b: .28, e: .52, k: 2, p: 'd5' }] },
  },
  // 吸収した技。back=持ち込んだ技が戻るまでに吸収する回数。数字は「撃つ」の威力。spill=持ちきれずあふれた分の倍率、sync=斬りに合わせた倍率、just=ため斬りを光った瞬間に離したときの倍率、justT=光っている秒数
  // wear=纏ったとき1回斬るごとの追加（撃つ威力に対する割合）、wearT=纏う秒数、hold=長押しとみなす秒数
  tech: { max: 3, back: 3, spill: .3, bite: 140, tail: 135, charge: 180, slam: 165, peck: 135, dart: 140, gust: 170, dive: 170, gulp: 170, spit: 140, spin: 170, wave: 150, sync: 1.2, just: 1.65, justT: .22, wear: .165, wearT: 11, hold: .32 },
};
const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const ang = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), ease = t => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// 斬りの動き。w=振りかぶり、f=振り抜き。t〜: rx=刃の倒れ ry=刃の左右 rz=振る面の傾き（lx,ly は左手の剣）／tx,ty,tz=上体の前後・ひねり・傾き by=腰の沈み hop=浮き flip=宙返り ll,lr=左右の足 jump=途中で跳ぶ高さ
const MOVES = {
  ke: { w: { rx: 1.25, ry: -2.2, rz: -.42, ty: -.75, tx: -.12, by: .03, ll: -.15, lr: .3 }, f: { rx: 1.5, ry: 1.95, rz: -.42, ty: .8, tx: .34, by: .17, ll: -.75, lr: .55 } },   // 袈裟斬り：右上から左下
  ya: { w: { rx: 1.45, ry: 2.25, rz: -.28, ty: .95, tx: .15, by: .16, ll: .45, lr: -.45 }, f: { rx: 1.4, ry: -2.15, rz: -.34, ty: -.9, tx: .12, by: .1, ll: .5, lr: -.7 } },  // 返しの薙ぎ：左下から右上
  ou: { w: { rx: -2.25, ry: .1, tx: -.42, by: -.06, hop: .3, ll: .35, lr: -.6 }, f: { rx: 1.98, ry: 0, tx: .62, by: .36, ll: -.95, lr: .65 } },                               // 大上段からの叩き斬り
  ag: { w: { rx: 1.5, ry: -2.3, rz: .38, ty: -.95, tx: .3, by: .28, ll: -.5, lr: .4 }, f: { rx: 1.2, ry: 1.7, rz: 1, ty: .75, tx: -.2, by: -.08, hop: .25, ll: -.2, lr: .45 } }, // ため1：切り上げ
  ma: { w: { rx: 1.45, ry: -1.5, ty: -1, tx: .15, by: .24, ll: -.5, lr: .5 }, f: { rx: 1.5, ry: -.5, ty: 6.95, tx: .2, by: .26, ll: -.6, lr: .5 } },                          // ため2：回転斬り
  to: { w: { rx: -2.3, tx: -.3, by: .38, ll: -.9, lr: .4 }, f: { rx: 1.98, tx: .65, by: .42, flip: 6.283, ll: -1, lr: .7 }, jump: 1.5 },                                          // ため3：宙返りからの叩き割り
  d1: { w: { rx: 1.15, ry: -1.9, rz: -.4, ty: -.7, lx: 2, ly: -.9 }, f: { rx: 1.5, ry: 1.7, rz: -.4, ty: .7, tx: .25, by: .12, lx: 2.1, ly: -1.2, ll: -.6, lr: .5 } },
  d2: { lh: 1, w: { rx: 2, ry: 1, lx: 1.15, ly: 1.9, ty: .7, by: .1, ll: .4, lr: -.4 }, f: { rx: 2.1, ry: 1.2, lx: 1.5, ly: -1.8, ty: -.75, tx: .25, by: .12, ll: .5, lr: -.6 } },
  d3: { w: { rx: 1.6, ry: -2, rz: .45, ty: -.8, tx: .3, by: .24, lx: 2, ly: -1 }, f: { rx: 1.2, ry: 1.6, rz: .95, ty: .75, tx: -.1, by: -.04, hop: .12, lx: 2.2, ly: -1, ll: -.3, lr: .5 } },
  d4: { lh: 1, w: { rx: 1.5, ry: .6, lx: 1.45, ly: .5, ty: .6, by: .14 }, f: { rx: 1.5, ry: .3, lx: 1.45, ly: -.6, ty: -6.1, tx: .15, by: .16, ll: .4, lr: -.5 } },
  d5: { w: { rx: -1.5, ry: -.7, lx: -1.5, ly: .7, tx: -.4, hop: .35, ll: .3, lr: -.7 }, f: { rx: 1.75, ry: .75, lx: 1.75, ly: -.75, tx: .6, by: .34, ll: -.9, lr: .6 } },
  dr: { w: { rx: 1.5, ry: -.9, lx: 1.5, ly: .9, tx: .4, by: .2 }, f: { rx: 1.5, ry: -.5, lx: 1.5, ly: .5, ty: 6.283, tx: .35, by: .2, ll: -.8, lr: .8 } },
  dz: { w: { rx: 1.5, ry: -.9, lx: 1.5, ly: .9, tx: .4, by: .24 }, f: { rx: 1.5, ry: -.4, lx: 1.5, ly: .4, ty: 12.566, tx: .35, by: .22, ll: -.8, lr: .8 }, jump: .5 },
};
// ===== 保存 =====
const KEY = 'hunt_proto_v1';
let S = { w: 1, w2: 1, wp: 'gs', a: 1, bs: 'horn', bgm: true, se: true, star: 1, open: 1, open2: 1, open3: 1, c: 1, tech: [], bring: '', n: 0, tut: 0, m: { scale: 0, horn: 0, tail: 0, feather: 0, crest: 0, wing: 0, jade: 0, fang: 0, fin: 0, core: 0 } };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) S = { ...S, ...o, m: { ...S.m, ...o.m } }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const MAT = { scale: '琥珀の鱗', horn: '折れた角', tail: '尾の結晶', feather: '瑠璃の羽', crest: '割れた冠', wing: '翼の結晶', jade: '翡翠の鱗', fang: '欠けた牙', fin: '背びれの結晶', core: '主の結晶' };
const need = { w: l => ({ scale: 2 + l * 2, horn: l, core: l > 2 ? l - 2 : 0 }), w2: l => ({ feather: 2 + l * 2, crest: l, wing: l > 1 ? l - 1 : 0, core: l > 2 ? l - 2 : 0 }), c: l => ({ jade: 2 + l * 2, fang: l, fin: l > 1 ? l - 1 : 0, core: l > 2 ? l - 2 : 0 }), a: l => ({ scale: 2 + l * 2, tail: l, core: l > 2 ? l - 2 : 0 }) };
const WP = () => CFG.weapon[S.wp] || CFG.weapon.gs, POW = () => CFG.wUp ** (S[WP().lv] - 1), TPOW = () => POW() * CFG.cUp ** (S.c - 1); // TPOW=技の威力（護符で上がる）
// 獣ごとの名前・壊れる場所・もらえる素材
const BEAST = {
  horn: { name: 'コハクヅノ', col: '#ffb02e', part: ['角', '尾'], tech: ['bite', 'tail', 'charge', 'slam'], note: '突進と尾のなぎ払い', open: 'open', head: '角を折った！ 突進が弱くなる', tail: '尾を切り落とした！', mats: ['scale', 'horn', 'tail'], got: ['角を折った', '尾を切った'] },
  bird: { name: 'ルリハネ', col: '#5b9bff', part: ['冠', '翼'], tech: ['peck', 'dart', 'gust', 'dive'], note: '空を飛び、羽の矢と旋風', open: 'open2', head: '冠を割った！ ついばみが弱くなる', tail: '翼を壊した！ 羽の矢が減る', mats: ['feather', 'crest', 'wing'], got: ['冠を割った', '翼を壊した'] },
  fin: { name: 'ヒスイビレ', col: '#35d9a0', part: ['牙', '背びれ'], tech: ['gulp', 'spit', 'spin', 'wave'], note: '泥に潜り、真下から食い上げる', open: 'open3', head: '牙を欠いた！ 食い上げが弱くなる', tail: '背びれを割った！ 飛び出したあとのすきが大きい', mats: ['jade', 'fang', 'fin'], got: ['牙を欠いた', '背びれを割った'] },
}, BS = () => BEAST[M.sp];

// ===== 音（中身は sound.js） =====
const { audio, SFX, hiss } = SND;

// ===== 画面 =====
const R = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: false, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.outputEncoding = THREE.sRGBEncoding;
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .1, 260);
sc.fog = new THREE.Fog(0x9a7f68, 14, 95);
sc.add(new THREE.HemisphereLight(0xa9bcd6, 0x6a5a40, 1.15));
const sun = new THREE.DirectionalLight(0xffc490, 3.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 70 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 3; sc.add(sun, sun.target); const fill = new THREE.DirectionalLight(0xb9cbe6, .75); fill.position.set(14, 9, 18); sc.add(fill); // 手前からの空の明かり
LOOK.setup(R, sc); const mat = LOOK.mat; // 素材の決まりは look.js
const G = { ico: new THREE.IcosahedronGeometry(1, 2), ico0: new THREE.IcosahedronGeometry(1, 0), box: (() => { const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), r = .16; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const k of 'xyz') v[k] = Math.abs(v[k]) < .3 ? Math.sign(v[k]) * (.5 - r) : v[k]; c.copy(v).clampScalar(-.5 + r, .5 - r); v.sub(c); if (v.lengthSq()) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); } return g; })(), /* 角を丸めた箱 */ cone4: new THREE.ConeGeometry(1, 1, 4).translate(0, .5, 0), cyl4: new THREE.CylinderGeometry(1, 1, 1, 4), cone: new THREE.ConeGeometry(1, 1, 6).translate(0, .5, 0), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), oct: new THREE.OctahedronGeometry(1), scute: BODY.scute(), feather: BODY.feather(), claw: BODY.tube([[0, 0, 0], [0, .4, .35], [0, .75, .3], [0, 1, -.6]], [1, .8, .5, .03], { seg: 7, n: 8, dark: .5 }), clu0: BODY.cluster(5, 1), clu1: BODY.cluster(4, 2), clu2: BODY.cluster(6, 3) }, MUD = new THREE.Color(0x4a3a29);
function me(g, m, par, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) { const o = new THREE.Mesh(BODY.white(g), m); o.position.set(...p); o.receiveShadow = true; o.scale.set(...s); o.rotation.set(r[0], r[1], r[2], r[3] || 'XYZ'); o.castShadow = true; par.add(o); return o; }
const gr = (par, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); par.add(o); return o; };
// 横向き専用。端末が縦のままなら、画面全体を90度回して横長に見せる（at() は指の位置をその向きに直す）
let W = 1, H = 1, rot = false; const at = e => rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
function size() { const w = innerWidth, h = innerHeight; rot = h > w; W = rot ? h : w; H = rot ? w : h; const a = $('app'); a.className = rot ? 'rot' : ''; a.style.width = W + 'px'; a.style.height = H + 'px'; LOOK.size(W, H); cam.aspect = W / H; cam.fov = 50; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

// ===== 舞台：夕暮れの湿原 =====
const AR = 25, rocks = [];
const land = WORLD.build(sc, AR, mat);
LOOK.onQ = q => { land.lawn([.45, .75, 1][q]); const n = q ? 2048 : 1024; if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } };
const air = LOOK.air(sc), feetP = LOOK.shade(sc, .62), feetM = LOOK.shade(sc, 2.6);
const rockM = mat(0x8c877c, { k: 'stone' }), rockG = [1, 5, 6].map(i => BODY.rock(i, 11));
function setRocks() { rocks.forEach(r => sc.remove(r.o)); rocks.length = 0; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .6, d = 16.5, o = gr(sc, Math.sin(a) * d, 0, Math.cos(a) * d); me(rockG[i % 3], rockM, o, [0, .75, 0], [1.9, 2.3, 1.8], [0, i * 1.7, .12]); me(rockG[(i + 1) % 3], rockM, o, [1.1, .25, .7], [1, .9, 1.1], [0, i, 0]); me(rockG[(i + 2) % 3], rockM, o, [-1.2, .1, .5], [.7, .55, .6], [0, i, 0]); rocks.push({ o, x: o.position.x, z: o.position.z, r: 1.7 }); } }

// ===== 破片と、剣の軌跡 =====
const PN = 140, parts = [], pm = new THREE.InstancedMesh(G.oct, new THREE.MeshBasicMaterial(), PN), pd = new THREE.Object3D(); pm.frustumCulled = false; sc.add(pm);
for (let i = 0; i < PN; i++) { parts.push({ l: 0, p: V(), v: V(), s: 0 }); pm.setColorAt(i, new THREE.Color(1, 1, 1)); }
const DIRT = new Set([0x7a5a3c, 0xa99a70]), puffs = Array.from({ length: 26 }, () => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: LOOK.soft, transparent: true, opacity: 0, depthWrite: false })); o.visible = false; o.l = 0; o.v = V(); sc.add(o); return o; }); let pui = 0;
function puff(p, c, v) { const o = puffs[pui++ % 26]; o.l = o.L = rnd(.7, 1.3); o.position.copy(p); o.position.y += .15; o.v.set(rnd(-v, v) * .35, rnd(.3, 1.1), rnd(-v, v) * .35); o.s = rnd(.5, .9) * (1 + v * .1); o.material.color.setHex(c).multiplyScalar(1.1); o.material.rotation = rnd(0, 6.283); }
const UPV = V(0, 1, 0), PV = V();
let pi = 0; function burst(p, c, n, v = 5, s = .13) { const k = new THREE.Color(c); while (n--) { if (DIRT.has(c) && n % 3 === 0) puff(p, c, v); const q = parts[pi]; q.p.copy(p); q.v.set(rnd(-v, v), rnd(v * .2, v * 1.2), rnd(-v, v)); q.l = q.L = rnd(.35, .8); q.s = s * rnd(.5, 1.5); pm.setColorAt(pi, k); pi = (pi + 1) % PN; } pm.instanceColor.needsUpdate = true; }
function partUp(dt) { for (let i = 0; i < PN; i++) { const q = parts[i]; if (q.l > 0) { q.l -= dt; q.v.y -= 14 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .05) { q.p.y = .05; q.v.multiplyScalar(.5); q.v.y *= -.5; } } pd.position.copy(q.p); { const k = q.l > 0 ? q.s * q.l / q.L : 0, z = q.v.length(); pd.scale.set(k * .32, k * (.5 + z * .22), k * .32); if (z > .1) pd.quaternion.setFromUnitVectors(UPV, PV.copy(q.v).divideScalar(z)); } pd.updateMatrix(); pm.setMatrixAt(i, pd.matrix); } pm.instanceMatrix.needsUpdate = true; for (const o of puffs) { o.visible = o.l > 0; if (!o.visible) continue; o.l -= dt; const e = 1 - o.l / o.L; o.position.addScaledVector(o.v, dt); o.v.multiplyScalar(1 - dt * 2); o.scale.setScalar(o.s * (1 + e * 2.4)); o.material.opacity = Math.max(0, .5 * (1 - e) ** 1.5); } }
const TN = 40, SUB = 5, tg = new THREE.BufferGeometry(), tp = new Float32Array(TN * 6), tc = new Float32Array(TN * 6); { const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix); for (let i = 0; i < TN; i++) for (let j = 0; j < 6; j++) tc[i * 6 + j] = (1 - i / (TN - 1)) ** 1.5 * (j < 3 ? .06 : .95); }
tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
{ const u = []; for (let i = 0; i < TN; i++) u.push(i / (TN - 1), 0, i / (TN - 1), 1); tg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); }
const streak = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); for (let y = 0; y < 128; y++) { const v = 1 - y / 128, l = 255 * (v ** 3 * .22 + Math.random() ** 5 * v * .8 + (v > .94 ? .75 : 0)); const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, `rgb(${l},${l},${l})`); g.addColorStop(1, `rgb(${l * .5},${l * .5},${l * .5})`); x.fillStyle = g; x.fillRect(0, y, 64, 1); } return new THREE.CanvasTexture(c); })();
const trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: streak, vertexColors: true, blending: THREE.AdditiveBlending, side: 2, depthWrite: false, transparent: true, fog: false })); trail.frustumCulled = false; trail.visible = false; sc.add(trail);
const ring = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, depthWrite: false })); ring.position.y = .06; ring.visible = false; sc.add(ring);
const wave = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2b8, transparent: true, depthWrite: false })); wave.position.y = .1; wave.visible = false; sc.add(wave);
// 当たった所に走る、斬り傷の光
const cutG = new THREE.BufferGeometry(); cutG.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, .055, 0, 1, 0, 0, 0, -.055, 0], 3)); cutG.setIndex([0, 2, 1, 0, 3, 2]);
const cuts = Array.from({ length: 6 }, () => { const o = new THREE.Mesh(cutG, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, side: 2, fog: false })); o.visible = false; o.t = 1; sc.add(o); return o; }); let cui = 0;
function cutFx(p, a, c, s) { const o = cuts[cui++ % 6]; o.t = 0; o.s = s; o.a = a + rnd(-.15, .15); o.position.copy(p); o.material.color.setHex(c); }
function cutUp(dt) { for (const o of cuts) { o.visible = o.t < 1; if (!o.visible) continue; o.t += dt * 5; o.quaternion.copy(cam.quaternion); o.rotateZ(o.a); const e = Math.min(1, o.t * 3.5); o.scale.set(o.s * e, o.s * (1.6 - o.t), 1); o.material.opacity = Math.max(0, 1 - o.t); } }
const CUTA = { ke: -.7, ya: .35, ou: 1.5, ag: .9, ma: 0, to: 1.57, d1: -.7, d2: .7, d3: .8, d4: 0, d5: .75, dr: 0, dz: 0 };
let waveT = 1, waveR = 1; const shock = (x, z, r) => { wave.position.set(x, .1, z); waveT = 0; waveR = r; };

const eyeM = { x: mat(0x050404, { k: 'eye' }), w: mat(0xa89c8c, { k: 'eye' }) }, eyeG = BODY.white(new THREE.SphereGeometry(1, 16, 12));
// ===== 狩人 =====
const P = { slots: [], took: 0, log: {}, x: 0, z: 12, yaw: Math.PI, s: 'move', t: 0, hp: 100, lag: 100, st: 100, pot: 3, inv: 0, combo: 0, q: 0, chg: 0, walk: 0 };
{ // 革と鉄の重ね着。体は1枚の皮、鎧は硬い部品
  const g = P.g = gr(sc), skin = mat(0xffffff, { k: 'skin' }), lea = mat(0xffffff, { k: 'leather' }), leaH = mat(0x5a3f2c, { k: 'leather' }), met = mat(0x77746f, { k: 'iron' }), cloth = mat(0xffffff, { k: 'cloth' }), fur = mat(0x64503c, { k: 'fur' }), hair = mat(0x2e2320, { k: 'fur' }), bone = mat(0xcbb999, { k: 'bone' });
  const b = P.b = gr(g, 0, .92, 0), t = P.torso = gr(b), h = P.head = gr(t, 0, .78, 0);
  P.legs = [-1, 1].map(s => { const l = gr(b, s * .13, 0, 0); l.k = gr(l, 0, -.46, 0); return l; });
  P.arms = [-1, 1].map(s => { const a = gr(t, s * .235, .54, -.01); a.f = gr(a, 0, -.31, 0); return a; });
  const bones = [b, t, h, ...P.legs.flatMap(l => [l, l.k]), ...P.arms.flatMap(a => [a, a.f])], B = BODY.start(g, bones), L1 = 0x4a3323, L2 = 0x33251c, SK = 0xc08a66, RED = 0x5e231b, DK = 0x2b2a2a;
  B.layer('lea').c(t, [0, .06, .01], [0, .34, .015], .155, .175, L1, .1).e(t, [0, .42, .03], [.215, .17, .145], L1, [0, 0, 0], .1).e(t, [0, .45, -.05], [.2, .17, .11], L1, [0, 0, 0], .1).c(t, [-.17, .53, -.01], [.17, .53, -.01], .085, .085, L1, .1).e(b, [0, 0, 0], [.18, .13, .15], L2, [0, 0, 0], .1);
  P.legs.forEach((l, i) => { const s = i ? 1 : -1; B.c(l, [s * .005, .0, 0], [0, -.42, .015], .115, .078, L2, .08).e(l, [0, -.12, -.05], [.1, .16, .09], L2, [0, 0, 0], .08).c(l.k, [0, .02, .015], [0, -.36, 0], .08, .058, L1, .06).e(l.k, [0, -.12, -.035], [.068, .13, .07], L1, [0, 0, 0], .06).c(l.k, [0, -.39, -.02], [0, -.415, .15], .06, .05, L2, .05); });
  P.arms.forEach((a, i) => { const s = i ? 1 : -1; B.c(a, [0, 0, 0], [0, -.3, 0], .078, .058, L1, .07, i + 1).e(a, [0, -.12, .02], [.066, .1, .068], L1, [0, 0, 0], .06, i + 1).c(a.f, [0, 0, 0], [0, -.27, 0], .06, .042, L2, .05, i + 1).e(a.f, [0, -.08, 0], [.062, .1, .06], L2, [0, 0, 0], .05, i + 1); });
  const M0 = { cell: .026, s: 26 }; B.mesh(lea, { ...M0, lay: 'lea', paint: (p, n, c) => { c.multiplyScalar(p.y < .5 ? .55 + p.y * .9 : 1); } });
  B.layer('skin').e(h, [0, .035, .0], [.098, .125, .115], SK, [0, 0, 0], .05).e(h, [0, -.045, .045], [.07, .075, .075], SK, [0, 0, 0], .05).c(h, [0, .015, .11], [0, -.02, .13], .014, .02, SK, .03).c(h, [0, -.18, -.015], [0, -.05, -.01], .062, .058, SK, .05).e(h, [0, .03, .1], [.075, .012, .03], SK, [0, 0, 0], .03).e(h, [.1, .0, 0], [.018, .032, .02], SK, [0, 0, 0], .02).e(h, [-.1, .0, 0], [.018, .032, .02], SK, [0, 0, 0], .02); [-1, 1].forEach(s => { B.cut(h, [s * .04, .02, .115], [.026, .016, .022], [0, 0, 0], .025); me(eyeG, eyeM.w, h, [s * .037, .018, .094], [.014, .012, .012]); me(eyeG, eyeM.x, h, [s * .036, .018, .102], [.007, .009, .007]); }); B.mesh(skin, { cell: .014, s: 26, lay: 'skin' });
  B.layer('hair').e(h, [0, .06, -.025], [.116, .115, .118], 0xffffff, [0, 0, 0], .05).e(h, [0, -.02, -.07], [.1, .12, .07], 0xffffff, [0, 0, 0], .05).cut(h, [0, -.055, .14], [.1, .1, .09], [0, 0, 0], .03); B.mesh(hair, { cell: .022, s: 26, lay: 'hair', bump: p => (BODY.noise(p.x * 40, p.y * 9, p.z * 40) - .5) * .02 });
  // 布：腰から下がる裂けた布と、えり巻き
  B.layer('cloth').e(h, [0, -.06, .035], [.1, .075, .1], RED, [0, 0, 0], .05).e(h, [0, -.12, .0], [.1, .08, .1], RED, [0, 0, 0], .06).c(t, [-.12, .6, -.06], [.12, .6, -.06], .07, .07, RED, .06).c(t, [-.12, .6, .05], [.12, .6, .05], .062, .062, RED, .06).c(t, [-.13, .59, -.05], [-.13, .59, .05], .066, .066, RED, .06).c(t, [.13, .59, -.05], [.13, .59, .05], .066, .066, RED, .06).e(b, [0, .1, 0], [.2, .075, .17], RED, [0, 0, 0], .05); B.mesh(cloth, { cell: .026, s: 26, lay: 'cloth', bump: (p, n) => Math.sin(p.y * 90 + p.x * 14 + Math.sin(p.z * 30)) * .006 });
  // 髪
  for (let i = 0; i < 46; i++) { const a = i * 2.4, u = i / 46, y = .115 - u * .12, r = .04 + u * .075, x = Math.sin(a) * r, z = Math.cos(a) * r - .02; if (z > .055 && y < .07) continue; me(BODY.tube([[0, 0, 0], [x * .5, .03, z * .5 - .02], [x * 1.1, -.04 - u * .03, z * 1.2 - .06]], [.028, .026, .004], { seg: 5, n: 5, dark: .6 }), hair, h, [x * .72, y, z * .8]); }
  for (let i = 0; i < 9; i++) me(BODY.tube([[0, 0, 0], [rnd(-.03, .03), .03, -.09], [rnd(-.05, .05), -.12, -.15], [rnd(-.07, .07), -.32 - rnd(0, .08), -.12]], [.03, .034, .024, .004], { seg: 5, n: 8, dark: .6 }), hair, h, [0, .06, -.1]);
  me(BODY.tube([[-.105, .05, .02], [-.07, .065, .1], [0, .07, .125], [.07, .065, .1], [.105, .05, .02]], [.018, .024, .028, .024, .018], { seg: 6, n: 14, flat: .5, dark: 1 }), met, h); // 額当て
  // 毛皮のえり
  for (let i = 0; i < 190; i++) { const a = i * 2.4, r = .115 + (i % 6) * .017, x = Math.sin(a) * r * 1.45, z = Math.cos(a) * r - .05; if (z > .09) continue; const q = rnd(.045, .085); me(BODY.tube([[0, 0, 0], [x * .22, .02, z * .3], [x * .5, -q, z * .7 - .02]], [.015, .019, .002], { seg: 4, n: 4, dark: .45 }), fur, t, [x, .635 - (i % 6) * .014, z]); }
  // 肩当て・籠手・すね当て・腰の板（少しずつ重ねる）
  const pl = (o, p, s, r, m = met) => me(G.scute, m, o, p, s, r);
  P.arms.forEach((a, i) => { const s = i ? 1 : -1; for (let k = 0; k < 3; k++) pl(a, [s * (.075 + k * .02), .085 - k * .07, 0], [.135 - k * .012, .09, .11], [0, -s * 1.571, -s * (.75 + k * .2), 'ZYX']); me(G.claw, bone, a, [s * .06, .1, -.02], [.026, .15, .026], [-.3, 0, -s * .9]);
    pl(a.f, [s * .05, -.11, 0], [.066, .06, .15], [-1.571, -s * 1.571, 0, 'YXZ']); for (const y of [-.05, -.18]) me(BODY.tube(Array.from({ length: 9 }, (_, e) => [Math.sin(e / 8 * 6.283) * .062, 0, Math.cos(e / 8 * 6.283) * .062]), [.009, .009], { seg: 5, n: 18, dark: 1 }), leaH, a.f, [0, y, 0], [1, 1.8, 1]); });
  P.legs.forEach((l, i) => { const s = i ? 1 : -1; pl(l.k, [0, -.17, .072], [.08, .06, .2], [-1.5, 3.14, 0, 'YXZ']); pl(l.k, [0, .02, .092], [.075, .08, .085], [-1.4, 3.14, 0, 'YXZ']); pl(l, [s * .125, -.12, 0], [.125, .07, .19], [-1.62, -s * 1.571, 0, 'YXZ']); pl(l, [s * .06, -.1, -.125], [.105, .06, .17], [-1.62, -s * .5, 0, 'YXZ'], leaH); for (const y of [-.1, -.3]) me(BODY.tube(Array.from({ length: 9 }, (_, e) => [Math.sin(e / 8 * 6.283) * .078, 0, Math.cos(e / 8 * 6.283) * .078]), [.01, .01], { seg: 5, n: 18, dark: 1 }), leaH, l.k, [0, y, -.005], [1, 1.8, 1]); });
  pl(t, [0, .4, .172], [.18, .07, .17], [-1.5, 3.14, 0, 'YXZ']); for (let k = 0; k < 3; k++) pl(t, [0, .47 - k * .115, -.172 + k * .004], [.17 - k * .02, .07, .11], [-1.5, 0, 0, 'YXZ'], k ? leaH : met);
  me(BODY.tube(Array.from({ length: 13 }, (_, e) => [Math.sin(e / 12 * 6.283) * .185, 0, Math.cos(e / 12 * 6.283) * .16]), [.02, .02], { seg: 6, n: 26, dark: 1 }), leaH, t, [0, .1, 0], [1, 1.6, 1]); me(BODY.tube([[-.2, .56, .06], [-.05, .4, .185], [.12, .22, .18], [.2, .1, .06]], [.017, .017], { seg: 5, n: 14, dark: 1 }), leaH, t); me(BODY.tube([[-.2, .56, -.06], [-.04, .4, -.165], [.12, .22, -.17], [.2, .1, -.06]], [.017, .017], { seg: 5, n: 14, dark: 1 }), leaH, t);
  me(G.box, met, t, [0, .1, .165], [.075, .06, .03]); me(G.box, leaH, t, [-.19, .03, -.06], [.07, .11, .12]); me(G.box, leaH, t, [.17, .03, -.1], [.1, .1, .07]); for (let i = 0; i < 3; i++) me(G.claw, bone, t, [.06 - i * .05, .055, .17], [.012, .07, .012], [3.14, 0, 0]);
  // 腰布と短いマント。1コマごとにゆれる
  P.cape = gr(t, 0, .58, -.2); P.rag = []; const rag = (par, w0, w1, len, c, arc, seed) => { const o = new THREE.PlaneGeometry(1, 1, 8, 9), q = o.attributes.position, C = []; for (let i = 0; i < q.count; i++) { const x = q.getX(i) * 2, y = .5 - q.getY(i), tear = 1 - (y > .75 ? BODY.noise(x * 5 + seed, seed, 1) * .28 * (y - .75) * 4 : 0), a = x * arc; q.setXYZ(i, Math.sin(a) / arc * lerp(w0, w1, y) * .5, -y * len * tear, (1 - Math.cos(a)) / arc * lerp(w0, w1, y) * .5); const k = (.55 + .45 * Math.cos(x * 9 + seed)) * .35 + .65 - y * .3; C.push(k, k, k); } o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = me(o, mat(c, { k: 'cloth', side: 2 }), par); m.frustumCulled = false; P.rag.push({ o, b: q.array.slice(), len, seed }); return m; };
  rag(P.cape, .44, .58, .62, 0x5e231b, 1.1, 1); P.skirt = [rag(gr(b, 0, .1, -.13), .34, .44, .5, 0x521e17, .9, 4), rag(gr(b, 0, .1, .14), .2, .22, .42, 0x521e17, .5, 7)]; P.skirt[1].rotation.y = 0;
  B.weld(g, [P.cape, ...P.skirt.map(m => m.parent)]);
  // 武器
  P.bl = mat(0xb9b7b0, { k: 'steel', emissive: 0 }); const bl2 = P.bl2 = mat(0xa9b4c2, { k: 'steel', emissive: 0 }), lap = mat(0x2456c8, { k: 'gem', emissive: 0x0a2a90 }), amb = mat(0xd9801c, { k: 'gem', emissive: 0x7a3a00 });
  const wp = P.wp = gr(t, 0, .46, .1), w = P.w = gr(wp), wl = P.wl = gr(t, -.3, .46, .05); w.rotation.order = wl.rotation.order = 'YXZ'; P.au = [];
  const au = (par, y, h, x) => { const o = me(G.box, P.bl, par, [0, y, 0], [x, h, .2]); o.castShadow = false; o.visible = false; o.w = x; P.au.push(o); };
  const blade = (pts, th, bev) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const o = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * .9, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 1 }); o.translate(0, 0, -th / 2); o.deleteAttribute('uv'); return BODY.flat(o); };
  const hand = (par, y, s) => { const o = gr(par, 0, y, 0); me(BODY.white(new THREE.SphereGeometry(1, 12, 9)), leaH, o, [0, 0, .01], [.055, .05, .06]); for (let i = 0; i < 4; i++) me(BODY.tube([[-.035, 0, -.01], [-.03, 0, -.052], [.018, 0, -.058], [.045, 0, -.02]], [.016, .017, .016, .011], { seg: 5, n: 6, dark: .8 }), leaH, o, [0, -.036 + i * .024, 0], [s, 1, 1]); pl(o, [0, .0, .055], [.05, .03, .05], [-1.571, 0, 0, 'YXZ']); return o; };
  const wrap = (par, y0, y1, r) => { me(BODY.tube([[0, y0, 0], [0, y1, 0]], [r, r], { seg: 9, n: 30, ridge: .16, freq: 11, dark: 1 }), leaH, par); };
  const a = P.gs = gr(w); wrap(a, .2, .86, .029); me(BODY.crystal(5), amb, a, [0, .2, 0], [.05, .1, .05], [3.14, 0, 0]); P.grips = [hand(a, .7, 1), hand(a, .4, -1)];
  // 片側だけに刃のある、ぶ厚い大剣。背は鋸のように欠けている
  me(blade([[-.1, .98], [-.2, 1.12], [-.17, 1.3], [-.235, 1.75], [-.25, 2.2], [-.17, 2.55], [.06, 2.86], [.1, 2.6], [.17, 2.42], [.12, 2.3], [.19, 2.0], [.13, 1.9], [.18, 1.55], [.12, 1.44], [.16, 1.12], [.09, .98]], .05, .045), P.bl, a);
  me(blade([[-.035, 1.08], [-.09, 1.7], [-.07, 2.2], [.02, 2.42], [.05, 1.9], [.045, 1.08]], .085, .02), met, a); for (let i = 0; i < 4; i++) me(BODY.crystal(20 + i), amb, a, [-.01, 1.2 + i * .27, 0], [.032, .17, .085], [0, 0, .1]);
  me(blade([[-.24, .86], [-.3, 1.02], [-.12, .97], [0, 1.08], [.12, .97], [.26, 1.06], [.22, .87], [0, .8]], .075, .02), met, a); wrap(a, .97, 1.12, .07); [-1, 1].forEach(s => me(G.claw, bone, a, [s * .2, .93, 0], [.035, .26, .035], [0, 0, -s * 1.1])); au(a, 1.85, 1.95, .46);
  P.dsR = gr(w, .3, 0, -.05); P.dsL = gr(wl); [P.dsR, P.dsL].forEach((d, i) => { const s = i ? -1 : 1; wrap(d, .38, .62, .025); d.h = hand(d, .5, s); me(BODY.crystal(9), lap, d, [0, .39, 0], [.04, .09, .04], [3.14, 0, 0]);
    me(blade([[-.05, .66], [-.105, .95], [-.1, 1.35], [-.02, 1.78], [.075, 1.86], [.05, 1.6], [.1, 1.42], [.045, 1.3], [.085, 1.0], [.05, .66]].map(([x, y]) => [x * s, y]).sort(() => 0), .03, .03), bl2, d); me(blade([[-.02, .7], [-.045, 1.1], [0, 1.42], [.025, 1.1], [.02, .7]].map(([x, y]) => [x * s, y]), .05, .01), met, d); me(blade([[-.13, .6], [-.16, .72], [0, .69], [.15, .74], [.12, .61], [0, .57]].map(([x, y]) => [x * s, y]), .05, .015), met, d); for (let k = 0; k < 2; k++) me(BODY.crystal(30 + k), lap, d, [0, .76 + k * .2, 0], [.022, .13, .05]); au(d, 1.25, 1.2, .26); });
  P.tips = [[gr(a, 0, .95, 0), gr(a, 0, 2.8, 0)], [gr(P.dsR, 0, .65, 0), gr(P.dsR, 0, 1.8, 0)], [gr(P.dsL, 0, .65, 0), gr(P.dsL, 0, 1.8, 0)]];
}
// 手を武器の握りに合わせて腕を曲げ、布をゆらす
const PO = [V(-.7, -.6, -.35), V(.7, -.6, -.35)];
function limbs() {
  P.torso.updateMatrixWorld(true); const ds = S.wp === 'ds', to = ds ? [P.dsL.h, P.dsR.h] : [P.grips[1], P.grips[0]];
  P.arms.forEach((a, i) => { const q = P.torso.worldToLocal(to[i].getWorldPosition(V())); BODY.reach(a, a.f, .31, .28, q, PO[i]); });
  const mv = Math.min(1, Math.hypot(P.x - (P.lx ?? P.x), P.z - (P.lz ?? P.z)) * 9); P.lx = P.x; P.lz = P.z; P.fl = lerp(P.fl || 0, mv, .15); P.rag.forEach(r => { const q = r.o.attributes.position, b = r.b; for (let i = 0; i < q.count; i++) { const x = b[i * 3], y = -b[i * 3 + 1] / r.len; q.array[i * 3 + 2] = b[i * 3 + 2] + Math.sin(T * (2 + P.fl * 9) - y * 5 + x * 7 + r.seed) * y * y * (.025 + P.fl * .05); q.array[i * 3] = x + Math.sin(T * 2.3 - y * 4 + r.seed) * y * y * .02; } q.needsUpdate = true; r.o.computeVertexNormals(); });
}
const tips = () => P.tips[S.wp !== 'ds' ? 0 : P.s === 'atk' && MOVES[P.mv.p].lh ? 2 : 1], tipAt = () => tips()[1].getWorldPosition(V());
const equip = () => { const d = S.wp === 'ds'; P.gs.visible = !d; P.dsR.visible = P.dsL.visible = d; $('atkI').setAttribute('href', d ? '#i-twin' : '#i-sword'); };
const poseL = { rx: -.5, ry: -.4 }, pose = { rx: -.75, ry: .5, rz: 0, tx: 0, ty: 0, tz: 0, hop: 0, flip: 0, ll: 0, lr: 0, by: 0 };

// ===== 獣：コハクヅノ =====
let M;
function buildBeast(star, baby) {
  if (M) { if (M.B) M.B.free(); sc.remove(M.g); if (M.cutO) sc.remove(M.cutO); }
  const sp = !baby && BEAST[S.bs] ? S.bs : 'horn', hp = Math.round({ horn: 1, bird: .85, fin: .8 }[sp] * CFG.mhp * CFG.mhpUp ** (star - 1));
  clearFoes(); M = { sp, by: { horn: 2.15, bird: 1.95, fin: 1.3 }[sp], x: 0, z: -4, yaw: 0, y: 0, s: 'idle', t: 0, star, hp, mhp: hp, atk: CFG.matk + CFG.matkUp * (star - 1), pt: { head: CFG.part.head * 1.25 ** (star - 1), tail: CFG.part.tail * 1.25 ** (star - 1), leg: CFG.part.leg * 1.25 ** (star - 1) }, brk: {}, rage: 0, rageAt: .72, weak: 0, cd: 1.2, walk: 0, last: '', q: { neck: 0, ny: 0, pitch: 0, roll: 0, h: 0, tail: 0, tu: 0, jaw: 0, wing: 0, flap: 0, z: 0 }, glow: 0, dig: 0 };
  ({ horn: buildHorn, bird: buildBird, fin: buildFin })[sp]();
  M.k = baby ? .6 : 1; M.g.scale.setScalar(M.k); M.zones.forEach(z => { z.p = V(); if (baby) z.r *= .72; });
}
const FLESH = 0x6a2a24;
// 目：濡れた玉に、縦長の瞳。k=大きさ
function eye(par, p, k, s, c) { const o = gr(par, ...p); o.rotation.y = s * 1.15; me(eyeG, eyeM[c] = eyeM[c] || mat(c, { k: 'eye', emissive: c, emissiveIntensity: .12 }), o, [0, 0, 0], [k, k, k]); me(eyeG, eyeM.x, o, [0, 0, k * .52], [k * .2, k * .72, k * .56]); return o; }
const ANI = n => BODY.fbm(n.x * 1.6, n.y * 1.6, n.z * 1.6);
function buildHorn() { // 重い肩と太い首。角と背に琥珀が育った、泥だらけの獣
  const hide = mat(0xffffff, { k: 'hide' }), dark = mat(0x4b4640, { k: 'plate' }), claw = mat(0x3a332c, { k: 'bone' }), tooth = mat(0xc9b78f, { k: 'bone' }), horn = mat(0x8a7a62, { k: 'bone' });
  const am = M.am = mat(0xb8640c, { k: 'gem', emissive: 0xff6a00, emissiveIntensity: .25 }); M.hide = hide;
  const g = M.g = gr(sc), b = M.b = gr(g, 0, 2.15, 0), n = M.neck = gr(b, 0, .3, 2), h = M.head = gr(n, 0, .1, 1.25), j = M.jaw = gr(h, 0, -.2, .3);
  M.legs = [[-1, 1.15], [1, 1.15], [-1, -1.35], [1, -1.35]].map(([s, z]) => { const l = gr(b, s * .95, -.1, z); l.k = gr(l, s * .12, -1, 0); l.f = gr(l.k, 0, -.6, 0); return l; });
  M.tail = []; let par = b; for (let i = 0; i < 5; i++) { par = gr(par, 0, i ? 0 : .15, i ? -.92 : -1.9); M.tail.push(par); } const cl = M.club = gr(par, 0, 0, -1.05);
  const H = 0x5f5444, H2 = 0x3d3831, BL = 0x97815f, bones = [b, n, h, j, ...M.legs.flatMap(l => [l, l.k]), ...M.tail, cl], B = BODY.start(g, bones); M.B = B;
  // 胴
  B.c(b, [0, .1, 1.0], [0, .02, -.9], 1.02, .84, H, .35).e(b, [0, .72, .95], [.66, .62, 1.05], H2, [.12, 0, 0], .45).e(b, [0, -.5, .15], [.78, .6, 1.5], BL, [0, 0, 0], .4).e(b, [0, .18, -1.3], [.9, .82, .85], H, [0, 0, 0], .4).c(b, [0, 1.2, 1.3], [0, .85, -1.9], .2, .16, H2, .4).e(b, [0, -.05, 1.75], [.72, .7, .5], H, [0, 0, 0], .4).c(b, [0, -.85, 1.5], [0, -.6, -.6], .22, .3, BL, .4);
  [-1, 1].forEach(s => { B.c(b, [s * .5, 1.0, .75], [s * .98, -.05, 1.3], .3, .4, H, .3).e(b, [s * .72, .05, .2], [.34, .62, .55], H, [0, 0, 0], .35).c(b, [s * .55, .75, -1.15], [s * .85, .1, -1.35], .3, .4, H, .3); for (let i = 0; i < 4; i++) B.c(b, [s * .6, .62, .15 - i * .33], [s * (.9 - i * .04), -.35, .3 - i * .3], .07, .1, H, .16); });
  // 首と頭
  B.c(n, [0, .1, -.4], [0, .1, 1.0], .82, .56, H, .35).c(n, [0, .55, -.3], [0, .5, 1.05], .32, .24, H2, .35).e(n, [0, -.5, .45], [.2, .42, .75], BL, [0, 0, 0], .35); [-1, 1].forEach(s => B.c(n, [s * .5, .25, -.3], [s * .34, .05, 1.05], .28, .24, H, .2));
  B.e(h, [0, .14, .1], [.47, .42, .6], H, [0, 0, 0], .25).c(h, [0, .14, .5], [0, .02, 1.2], .32, .23, H, .22).e(h, [0, .0, 1.33], [.24, .2, .2], H2, [0, 0, 0], .12).c(h, [0, .36, .3], [0, .24, 1.15], .16, .1, H2, .15);
  [-1, 1].forEach(s => { B.c(h, [s * .2, .36, .82], [s * .52, .42, .12], .1, .17, H2, .12).e(h, [s * .37, -.06, .2], [.2, .3, .4], H, [0, 0, 0], .16).c(h, [s * .3, .06, .55], [s * .15, -.05, 1.25], .11, .1, H, .1).cut(h, [s * .43, .2, .56], [.13, .1, .15], [0, 0, 0], .09).cut(h, [s * .13, .07, 1.47], [.05, .05, .1], [0, s * .5, 0], .05).c(h, [s * .3, .42, .05], [s * .5, .56, .06], .22, .24, H2, .12); });
  B.c(j, [0, -.1, -.1], [0, -.04, 1.0], .22, .16, BL, .15, 1).e(j, [0, -.02, .5], [.27, .1, .6], FLESH, [0, 0, 0], .06, 1).c(j, [0, .06, .2], [0, .05, .85], .1, .06, 0x8a4038, .05, 1); [-1, 1].forEach(s => B.c(j, [s * .3, -.04, -.1], [s * .13, -.03, .98], .13, .1, H, .1, 1)); B.c(j, [0, -.2, .8], [0, -.38, .72], .09, .03, H2, .1, 1);
  // 脚
  M.legs.forEach((l, i) => { const s = i % 2 ? 1 : -1, f = i < 2, k = l.k; if (f) B.e(l, [s * .06, -.15, 0], [.42, .62, .5], H, [0, 0, 0], .3).c(l, [s * .1, -.4, .05], [s * .12, -.95, 0], .36, .28, H, .2).e(l, [s * .14, -.5, -.2], [.24, .4, .24], H, [0, 0, 0], .2); else B.e(l, [s * .04, -.2, .08], [.44, .75, .66], H, [.25, 0, 0], .3).c(l, [s * .1, -.6, .1], [s * .12, -1, -.06], .32, .24, H, .2);
    B.c(k, [0, .03, f ? 0 : -.06], [0, -.68, .02], .27, .2, H, .18).e(k, [0, -.12, -.16], [.17, .32, .16], H, [0, 0, 0], .15).e(k, [0, -.02, .16], [.17, .2, .13], H2, [0, 0, 0], .12).e(k, [0, -.86, .1], [.33, .17, .36], H2, [0, 0, 0], .15); for (let c = -1; c < 2; c++) B.c(k, [c * .19, -.84, .22], [c * .25, -.93, .46], .14, .11, H2, .07); B.c(k, [0, -.86, -.12], [0, -.93, -.25], .13, .1, H2, .1); });
  // 尾（切れる先の2節は別の皮）
  const tl = (i, g0) => { const w = .6 - i * .085; B.c(M.tail[i], [0, 0, .25], [0, 0, -.92], w, w - .085, H, .2, g0).c(M.tail[i], [0, w * .7, .2], [0, w * .62, -.9], .13, .1, H2, .15, g0).c(M.tail[i], [0, -w * .45, .2], [0, -w * .4, -.9], w * .62, w * .5, BL, .2, g0); }; for (let i = 0; i < 3; i++) tl(i, 0); B.e(M.tail[2], [0, 0, -.98], [.3, .3, .1], FLESH, [0, 0, 0], .05); tl(3, 2); tl(4, 2); B.c(M.tail[4], [0, 0, -.8], [0, 0, -1.2], .26, .36, H2, .2, 2);
  const paint = (p, m, c) => { const a = ANI(p), y = p.y, up = m.y; c.multiplyScalar(.72 + a * .62); if (up > .3 && y > 2.2) c.multiplyScalar(1 - (up - .3) * .45); const st = Math.sin(p.z * 3.4 + a * 7 + Math.abs(p.x) * 1.5); if (st > .45 && y > 1.6) c.multiplyScalar(1 - (st - .45) * .55); const mud = clamp((.95 - y) * 1.3 + (a - .5) * 1.2, 0, .85); c.lerp(MUD, mud); }, bump = (p, m) => (BODY.fbm(p.x * 2.6, p.y * 2.6, p.z * 2.6) - .5) * .09 - Math.max(0, .1 - Math.abs(BODY.noise(p.x * 1.6 + 5, p.y * 3.4, p.z * 3.8) - .5)) * .32;
  B.mesh(hide, { cell: .075, key: 'horn', groups: [0, 1], paint, bump }); const tip = B.mesh(hide, { cell: .075, key: 'hornT', groups: [2], paint, bump, holder: M.tail[3] }); tip.position.set(0, 0, 0);
  // 甲板と琥珀のこぶ
  for (let i = 0; i < 8; i++) { const z = 1.75 - i * .5, y = [.98, 1.2, 1.28, 1.16, 1.0, .92, .92, .86][i], k = 1 - Math.abs(i - 2) * .08; me(G.scute, dark, b, [0, y + .06, z], [.36 * k, .72 * k, .42], [.16, 0, 0]); [-1, 1].forEach(s => { me(G.scute, dark, b, [s * .42 * k, y - .06, z - .12], [.31 * k, .5 * k, .38], [.16, 0, -s * .55]); me(G.scute, dark, b, [s * .76 * k, y - .33, z - .05], [.27 * k, .42, .34], [.16, 0, -s * .95]); }); }
  [[0, 1.32, .72, .62], [.18, 1.2, .05, .5], [-.16, 1.1, -.55, .42], [.1, .98, -1.25, .34], [-.4, 1.12, .5, .38], [.45, 1.1, .85, .34]].forEach(([x, y, z, s], i) => me(G['clu' + i % 3], am, b, [x, y - .12, z], [s * .85, s, s * .85], [-.45, i, -x * .8]));
  for (let i = 0; i < 4; i++) [-1, 1].forEach(s => me(G.scute, dark, n, [s * (.3 + i * .09), .66 - i * .16, .25 + (i % 2) * .22], [.24, .36, .34], [.1, 0, -s * (.4 + i * .3)]));
  for (let i = 0; i < 6; i++) [-1, 1].forEach(s => { me(G.claw, tooth, j, [s * (.21 - i * .018), .03, .3 + i * .13], [.028, .1 + (i === 4 ? .08 : 0) + (i % 2) * .03, .028], [.1, 0, -s * .15]); me(G.claw, tooth, h, [s * (.24 - i * .02), -.08, .56 + i * .135], [.03, .11 + (i === 4 ? .08 : 0) + (i % 2) * .03, .03], [3.05, 0, s * .1]); });
  [-1, 1].forEach(s => { eye(h, [s * .4, .19, .55], .07, s, 0xb06a10); for (let i = 0; i < 3; i++) me(G.claw, horn, h, [s * (.46 + i * .02), .1 - i * .17, -.12 - i * .04], [.07, .34 - i * .06, .07], [-1.75, 0, -s * .5]); }); me(G.claw, horn, h, [0, .28, 1.1], [.1, .3, .12], [.25, 0, 0]); me(G.claw, horn, h, [0, .33, .82], [.07, .18, .08], [.2, 0, 0]);
  M.legs.forEach(l => { for (let c = -1; c < 2; c++) me(G.claw, claw, l.k, [c * .26, -.9, .5], [.085, .3, .08], [1.75, 0, 0]); }); M.legs.slice(0, 2).forEach((l, i) => { const s = i ? 1 : -1; for (let e = 0; e < 3; e++) me(G.scute, dark, l, [s * (.44 - e * .02), .1 - e * .3, .02], [.27, .16, .24], [-1.45, -s * 1.571, 0, 'YXZ']); });
  M.tail.forEach((o, i) => { const w = .6 - i * .085; for (let e = 0; e < 2; e++) me(G.scute, dark, o, [0, w * .82, -.12 - e * .46], [.2 - i * .02, .26, .3], [.1, 0, 0]); if (i % 2) me(G.clu1, am, o, [0, w * .8, -.4], [.24, .32, .24], [-.6, i, 0]); });
  for (let i = 0; i < 9; i++) { const a = i * 2.4; me(G['clu' + i % 3], am, cl, [Math.cos(a) * .2, Math.sin(a) * .2, -.1 - (i % 3) * .2], [.36, .62 - (i % 2) * .15, .36], [Math.sin(a) * 1.4 - .3, 0, -Math.cos(a) * 1.4]); } me(BODY.rock(4, 5), am, cl, [0, 0, -.25], [.46, .44, .6]);
  M.horns = [-1, 1].map(s => { const o = gr(h, s * .44, .5, .08); me(BODY.tube([[0, -.1, 0], [s * .3, .1, -.18], [s * .72, .32, .0], [s * .86, .74, .42], [s * .72, 1.28, .98]], [.25, .23, .185, .12, .012], { seg: 12, n: 30, ridge: .05, freq: 11, dark: .22 }), am, o); me(BODY.tube([[s * .5, .2, -.1], [s * .72, .16, -.42], [s * .8, .4, -.7]], [.1, .08, .008], { seg: 8, n: 12, ridge: .05, dark: .4 }), am, o); return o; });
  B.weld(M.tail[3], [], M.tail[3]); B.weld(g, [M.tail[3], ...M.horns]);
  M.zones = [{ k: 'head', o: gr(h, 0, .1, .5), r: 1 }, { k: 'body', o: gr(b, 0, 0, .8), r: 1.3 }, { k: 'body', o: gr(b, 0, 0, -.9), r: 1.15 }, ...M.legs.map(l => ({ k: 'leg', o: l.f, r: .6 })), { k: 'tail', o: gr(M.tail[1], 0, 0, -.4), r: .65 }, { k: 'tail', o: gr(M.tail[3], 0, 0, -.4), r: .65, far: 1 }, { k: 'tail', o: cl, r: .8, far: 1 }];
}
// 瑠璃の結晶をまとう大きな鳥。尾の代わりに、両方の翼が壊れる場所になる
function buildBird() {
  const hide = M.hide = mat(0xffffff, { k: 'feather' }), pale = mat(0x6f6656, { k: 'quill' }), dark = mat(0x182b52, { k: 'quill' }), tealM = mat(0x245468, { k: 'quill' }), claw = mat(0x2a2622, { k: 'bone' }), beak = mat(0x4a3c34, { k: 'bone' }), am = M.am = mat(0x1c48a8, { k: 'gem', emissive: 0x1f66ff, emissiveIntensity: .25 });
  const g = M.g = gr(sc), b = M.b = gr(g, 0, M.by, 0), n = M.neck = gr(b, 0, .6, 1.15), h = M.head = gr(n, 0, 1, .35), j = M.jaw = gr(h, 0, -.08, .3); M.tail = [];
  M.legs = [-1, 1].map(s => { const l = gr(b, s * .42, -.45, 0); l.k = gr(l, 0, -.65, 0); l.f = gr(l.k, 0, -.4, 0); return l; }); M.wings = [-1, 1].map(s => { const w = gr(b, s * .7, .5, .45), o = gr(w, s * 1.75, 0, 0); return { w, o, s, cr: [], c: gr(w, s * 1.5, 0, -.3) }; });
  const W0 = 0x5f5648, BU = 0x1f3354, BD = 0x141f36, LG = 0x6b5238, bones = [b, n, h, j, ...M.legs.flatMap(l => [l, l.k]), ...M.wings.flatMap(w => [w.w, w.o])], B = BODY.start(g, bones); M.B = B;
  B.c(b, [0, .2, .7], [0, .1, -.8], .6, .36, BU, .3).e(b, [0, .08, .72], [.5, .64, .7], W0, [-.45, 0, 0], .35).e(b, [0, -.1, -.1], [.4, .42, .8], W0, [.25, 0, 0], .3).c(b, [0, .3, 1.1], [0, -.25, .7], .2, .14, W0, .3).c(b, [0, .15, -.7], [0, .22, -1.35], .42, .16, BD, .3).c(b, [0, .7, .5], [0, .45, -.7], .24, .2, BD, .3).c(b, [0, .3, .8], [0, .6, 1.2], .56, .42, W0, .3);
  B.c(n, [0, -.1, -.1], [0, .5, .18], .42, .3, W0, .25).c(n, [0, .4, .15], [0, 1, .3], .3, .24, W0, .2).c(n, [0, .1, -.3], [0, 1, .1], .22, .17, BU, .22);
  B.e(h, [0, .1, .02], [.27, .27, .36], BU, [0, 0, 0], .15).c(h, [0, .1, .25], [0, .04, .48], .2, .13, W0, .12); [-1, 1].forEach(s => B.c(h, [s * .1, .27, .36], [s * .25, .27, -.1], .055, .08, BD, .07).cut(h, [s * .24, .14, .2], [.07, .07, .1], [0, 0, 0], .05));
  M.legs.forEach((l, i) => { const s = i ? 1 : -1; B.e(l, [s * .02, -.12, .02], [.31, .55, .42], W0, [.1, 0, 0], .25).c(l, [0, -.4, .02], [0, -.68, -.04], .2, .1, W0, .15).c(l.k, [0, .02, -.04], [0, -.72, .02], .095, .075, LG, .08).e(l.k, [0, 0, -.06], [.11, .13, .12], LG, [0, 0, 0], .08); for (let c = -1; c < 2; c++) { const a = c * .42; B.c(l.k, [0, -.76, .02], [Math.sin(a) * .28, -.76, Math.cos(a) * .28], .07, .06, LG, .05).c(l.k, [Math.sin(a) * .28, -.76, Math.cos(a) * .28], [Math.sin(a) * .5, -.84, Math.cos(a) * .5], .06, .045, LG, .04); } B.c(l.k, [0, -.74, 0], [0, -.83, -.28], .065, .045, LG, .05); });
  M.wings.forEach(({ w, o, s }) => { B.c(w, [-s * .1, -.05, .0], [s * .8, .05, .14], .3, .17, BU, .25).c(w, [s * .8, .05, .14], [s * 1.75, 0, .02], .17, .12, BU, .12).c(o, [0, 0, .02], [s * .9, 0, .0], .12, .08, BD, .1).c(o, [s * .9, 0, 0], [s * 1.5, 0, -.12], .08, .035, BD, .08); });
  B.mesh(hide, { cell: .06, key: 'bird', s: 11, paint: (p, m, c) => { const a = ANI(p); c.multiplyScalar(.72 + a * .6); if (p.y > 1 && Math.sin(p.y * 13 + p.z * 5 + a * 9) > .55 && c.b < c.r * 1.2) c.multiplyScalar(.6); if (p.y < .9) c.lerp(MUD, clamp((.55 - p.y) * 1.2 + (a - .5), 0, .7)); }, bump: p => (BODY.fbm(p.x * 5, p.y * 5, p.z * 5) - .5) * .05 });
  const fe = (m, par, p, L, w, rx, ry = 0, rz = 0) => { const o = me(G.feather, m, par, p, [w, L, w * .16], [rx, ry, rz]); return o; };
  // 首まわり・胸・背・尾の羽
  for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { const a = (i + r * .5) / 13 * 6.283, k = .36 - r * .035; fe(Math.cos(a) < .1 ? dark : pale, n, [Math.sin(a) * k, .02 + r * .2, Math.cos(a) * k + r * .06 + .02], .5 - r * .06, .17, 2.75, a, 0).rotation.order = 'YXZ'; }
  for (let i = 0; i < 40; i++) { const z = .75 - (i % 8) * .24, s = (Math.floor(i / 8) - 2) * .26, y = .66 - Math.abs(s) * .5 - Math.abs(z - .3) * .16; fe(i % 5 ? dark : tealM, b, [s, y, z], .55, .24, -1.42, 0, -s * .5); }
  for (let k = 0; k < 2; k++) for (let i = -4; i < 5; i++) fe(k ? tealM : dark, b, [i * .06, .22 - k * .06, -1.1], k ? 1.35 - Math.abs(i) * .05 : 2.5 - Math.abs(i) * .16, .3, -1.72 + k * .1, 0, -i * .13);
  for (let i = 0; i < 26; i++) { const a = i * 2.4; fe(pale, M.legs[i % 2], [Math.sin(a) * .22, -.05 - (i % 6) * .08, Math.cos(a) * .26], .34, .13, 2.9, a).rotation.order = 'YXZ'; }
  [[0, .84, .6, .42], [.1, .8, .15, .34], [-.08, .74, -.25, .28], [0, .62, -.65, .22]].forEach(([x, y, z, s], i) => me(G['clu' + i % 3], am, b, [x, y - .08, z], [s, s * 1.2, s], [-.5, i, 0]));
  // くちばし・目・鶏冠
  me(BODY.tube([[0, .02, 0], [0, .08, .3], [0, .02, .62], [0, -.2, .8]], [.17, .14, .085, .008], { seg: 12, n: 18, flat: 1.15, dark: .8 }), beak, h, [0, .06, .34]); me(BODY.tube([[0, 0, 0], [0, -.03, .28], [0, -.02, .55]], [.12, .09, .015], { seg: 10, n: 12, flat: .5, dark: .8 }), beak, j, [0, .02, .05]);
  [-1, 1].forEach(s => { eye(h, [s * .215, .14, .19], .055, s, 0xc07812); for (let i = 0; i < 4; i++) fe(dark, h, [s * .2, .2 - i * .04, -.05], .4 - i * .04, .12, -1.9 - i * .12, s * .5, 0); });
  M.horns = [-1, 0, 1].map(i => me(BODY.tube([[0, 0, 0], [0, .5, .06], [0, 1, -.35]], [.11, .08, .006], { seg: 6, n: 10, flat: 1.4, dark: .3 }), am, h, [i * .13, .28, -.05], [1, i ? .75 : 1.05, 1], [-.75, 0, -i * .4]));
  M.legs.forEach(l => { for (let c = -1; c < 2; c++) { const a = c * .42; me(G.claw, claw, l.k, [Math.sin(a) * .49, -.82, Math.cos(a) * .49], [.045, .2, .05], [1.9, a, 0]).rotation.order = 'YXZ'; } me(G.claw, claw, l.k, [0, -.81, -.27], [.045, .2, .05], [1.9, 3.14, 0]).rotation.order = 'YXZ'; for (let i = 0; i < 5; i++) me(G.scute, beak, l.k, [0, -.1 - i * .13, .075], [.075, .05, .1], [-1.55, 3.14, 0, 'YXZ']); });
  // 翼：短い羽を2段、長い羽を1段。結晶の羽（cr）は壊れると消える
  M.wings.forEach(({ w, o, s, cr }) => { for (let i = 0; i < 9; i++) { const x = s * (.05 + i * .21); fe(dark, w, [x, -.03, -.02], 1.5 + i * .06, .34, -1.6, 0, -s * .02 * i); fe(tealM, w, [x, .05, .06], .85, .3, -1.52, 0, 0); fe(dark, w, [x, .1, .12], .46, .24, -1.45, 0, 0); } for (let i = 0; i < 8; i++) { const x = s * (.05 + i * .2), a = s * i * .1; fe(dark, o, [x, -.02, -.02], 1.95 - i * .05, .3, -1.6, 0, a); fe(tealM, o, [x, .04, .03], .85, .25, -1.52, 0, a); fe(dark, o, [x, .07, .06], .42, .2, -1.45, 0, a); }
    for (let i = 0; i < 5; i++) { const c = fe(i % 2 ? am : dark, o, [s * (.2 + i * .32), .03, -.05], i % 2 ? 1.7 : 2.1 - i * .08, i % 2 ? .2 : .28, -1.57, 0, s * i * .17); cr.push(c); } cr.push(me(G.clu2, am, w, [s * 1.7, .06, .1], [.3, .42, .3], [-.3, 0, -s * .3])); });
  B.weld(g, [...M.horns, ...M.wings.flatMap(w => w.cr)]);
  M.zones = [{ k: 'head', o: gr(h, 0, .1, .3), r: .85 }, { k: 'body', o: gr(b, 0, 0, .6), r: 1.05 }, { k: 'body', o: gr(b, 0, 0, -.6), r: .95 }, ...M.legs.map(l => ({ k: 'leg', o: l.f, r: .5 })), ...M.wings.map(w => ({ k: 'tail', o: w.c, r: .85 }))]; M.zones.forEach(z => z.r *= 1.18);
}
// 泥に潜る、平たく大きな獣。背びれの翡翠だけを出して近づき、真下から食い上げる
function buildFin() {
  const hide = M.hide = mat(0xffffff, { k: 'belly' }), dark = mat(0x3c342e, { k: 'plate' }), fin = mat(0x5a4238, { k: 'quill' }), claw = mat(0x2c2722, { k: 'bone' }), tooth = mat(0xc6b68e, { k: 'bone' }), am = M.am = mat(0x15795a, { k: 'gem', emissive: 0x08b070, emissiveIntensity: .25 });
  const g = M.g = gr(sc), b = M.b = gr(g, 0, M.by, 0), n = M.neck = gr(b, 0, .05, 1.85), h = M.head = gr(n, 0, .06, .75), j = M.jaw = gr(h, 0, -.1, .25), f = M.fin = gr(b, 0, .55, 0);
  M.legs = [[-1, 1.05], [1, 1.05], [-1, -1.15], [1, -1.15]].map(([s, z]) => { const l = gr(b, s * 1.1, -.12, z); l.k = gr(l, s * .32, -.42, 0); l.f = gr(l.k, 0, -.3, 0); return l; }); M.tail = []; let par = b; for (let i = 0; i < 5; i++) { par = gr(par, 0, 0, i ? -.85 : -1.95); M.tail.push(par); }
  const H = 0x5d4a3a, H2 = 0x3a2f28, BL = 0xa08c68, bones = [b, n, h, j, f, ...M.legs.flatMap(l => [l, l.k]), ...M.tail], B = BODY.start(g, bones); M.B = B;
  B.e(b, [0, .02, .85], [1.22, .72, 1.3], H, [0, 0, 0], .35).e(b, [0, .0, -.65], [1.02, .64, 1.5], H, [0, 0, 0], .4).e(b, [0, -.3, .1], [1.02, .46, 1.9], BL, [0, 0, 0], .3).c(b, [0, .58, 1.4], [0, .5, -1.8], .22, .18, H2, .35); [-1, 1].forEach(s => { B.c(b, [s * .8, .36, 1.6], [s * .72, .3, -1.6], .26, .2, H2, .3); for (let i = 0; i < 3; i++) B.c(b, [s * .5, .5, .2 - i * .45], [s * 1.0, -.1, .3 - i * .45], .08, .1, H, .2); });
  B.e(n, [0, .02, .2], [.98, .6, .85], H, [0, 0, 0], .4).e(n, [0, -.28, .3], [.8, .4, .8], BL, [0, 0, 0], .3); [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) B.cut(n, [s * (.98 - i * .02), -.05, .42 - i * .26], [.12, .34, .05], [.35, s * .3, 0], .06); });
  // 平たく広い上あご
  B.e(h, [0, .14, .25], [.86, .36, .8], H, [0, 0, 0], .3).e(h, [0, .1, 1.0], [.74, .2, .82], H, [.05, 0, 0], .25).c(h, [0, .36, .1], [0, .26, 1.5], .2, .13, H2, .25).c(h, [-.42, .1, 1.62], [.42, .1, 1.62], .14, .14, H2, .16); [-1, 1].forEach(s => { B.c(h, [s * .82, .02, .1], [s * .5, .04, 1.6], .15, .13, H2, .14).e(h, [s * .55, .42, .32], [.24, .22, .3], H2, [0, 0, 0], .14).cut(h, [s * .7, .47, .44], [.12, .1, .13], [0, 0, 0], .06).cut(h, [s * .16, .2, 1.72], [.05, .04, .1], [0, 0, 0], .05); for (let i = 0; i < 5; i++) B.e(h, [s * (.34 + (i % 2) * .14), .3 - i * .015, .75 + i * .19], [.08, .07, .08], H2, [0, 0, 0], .08); });
  B.e(j, [0, -.16, .6], [.7, .17, 1.0], BL, [0, 0, 0], .2, 1).e(j, [0, -.05, .75], [.56, .1, .8], FLESH, [0, 0, 0], .06, 1).c(j, [0, .02, .3], [0, .04, 1.1], .16, .1, 0x8a4038, .08, 1); [-1, 1].forEach(s => B.c(j, [s * .74, -.06, -.15], [s * .44, -.06, 1.42], .14, .12, H, .12, 1)); B.c(j, [-.42, -.06, 1.44], [.42, -.06, 1.44], .13, .13, H, .12, 1);
  M.legs.forEach((l, i) => { const s = i % 2 ? 1 : -1, k = l.k; B.e(l, [s * .0, -.06, 0], [.46, .38, .44], H, [0, 0, 0], .3).c(l, [s * .05, -.08, 0], [s * .34, -.42, .02], .3, .21, H, .2).c(k, [0, .02, 0], [0, -.5, .04], .2, .15, H, .14).e(k, [0, -.62, .14], [.32, .1, .34], H2, [0, 0, 0], .12); for (let c = -1.5; c < 2; c++) B.c(k, [c * .14, -.62, .2], [c * .24, -.67, .52], .085, .06, H2, .07); });
  M.tail.forEach((o, i) => { const w = .62 - i * .095; B.c(o, [0, 0, .25], [0, 0, -.85], w * .92, (w - .095) * .92, H, .2).c(o, [0, w * .6, .2], [0, w * .55, -.8], .12, .08, H2, .15).c(o, [0, -w * .35, .2], [0, -w * .35, -.8], w * .6, w * .45, BL, .18); });
  B.mesh(hide, { cell: .075, key: 'fin', paint: (p, m, c) => { const a = ANI(p), bl = BODY.noise(p.x * 3.2 + 7, p.y * 3.2, p.z * 3.2); c.multiplyScalar(.7 + a * .65); if (bl > .62 && p.y > 1) c.multiplyScalar(1 - (bl - .62) * 2.2); if (m.y > .2) c.lerp(MUD, clamp((a - .42) * 1.5, 0, .5)); c.lerp(MUD, clamp((.75 - p.y) * 1.1 + (a - .5), 0, .8)); }, bump: p => (BODY.fbm(p.x * 3, p.y * 3, p.z * 3) - .5) * .1 + Math.max(0, BODY.noise(p.x * 5, p.y * 5, p.z * 5) - .68) * .22 - Math.max(0, .09 - Math.abs(BODY.noise(p.x * 1.5 + 9, p.y * 4, p.z * 4) - .5)) * .3 }); hide.roughness = .36; // ぬめった皮
  for (let i = 0; i < 8; i++) [-1, 1].forEach(s => { me(G.scute, dark, b, [s * (.84 - Math.abs(i - 3) * .03), .47 - Math.abs(i - 3) * .02, 1.75 - i * .47], [.2, .3, .32], [.14, 0, -s * .5]); if (i % 2) me(G.scute, dark, b, [s * (1.1 - Math.abs(i - 3) * .04), .16, 1.75 - i * .47], [.17, .22, .28], [.14, 0, -s * 1.1]); });
  // 背びれ：翡翠の柱と、その間に張った膜
  M.fins = [.95, 1.45, 1.8, 1.6, 1.15, .75].map((H0, i) => me(BODY.tube([[0, -.12, .1], [0, .35, .0], [0, .75, -.28], [0, 1, -.75]], [.15, .12, .08, .006], { seg: 7, n: 12, flat: 1.9, ridge: .05, dark: .25 }), i % 2 ? dark : am, f, [0, 0, 1.25 - i * .55], [1, H0, 1], [0, 0, 0])); M.fins.forEach((o, i) => { if (i % 2) me(G['clu' + i % 3], am, o, [0, .1, -.05], [.42, .42, .42], [-.3, i, 0]); }); const web = (z, a, q, m = fin, par = f) => { const o = new THREE.PlaneGeometry(1, 1, 8, 6), p = o.attributes.position, C = []; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5, e = lerp(a, q, u), sag = 1 - Math.sin(u * 3.1416) * .32 - BODY.noise(u * 9 + z, 3, 1) * .12; p.setXYZ(i, Math.sin(u * 9.4 + v * 2) * .035, v * e * .8 * sag, z - u * .55 - v * v * .55 * .8); const k = .55 + v * .5 - Math.abs(Math.sin(u * 12.56)) * .15; C.push(k, k, k); } o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.computeVertexNormals(); return me(o, m, par); }; fin.side = 2; M.web = M.fins.slice(1).map((o, i) => web(1.25 - i * .55, M.fins[i].scale.y, o.scale.y));
  [-1, 1].forEach(s => { eye(h, [s * .66, .475, .42], .085, s, 0x8f9a24); me(BODY.tube([[0, 0, 0], [s * .35, .1, .25], [s * .75, -.15, .2], [s * 1.05, -.3, -.3]], [.05, .038, .024, .004], { seg: 6, n: 16, dark: .8 }), fin, h, [s * .62, .02, 1.45]); });
  for (let i = 0; i < 9; i++) [-1, 1].forEach(s => { const z = .3 + i * .135; me(G.claw, tooth, j, [s * (.68 - i * .03), .02, z], [.035, .13 + (i % 3 === 1 ? .1 : 0), .035], [0, 0, -s * .12]); me(G.claw, tooth, h, [s * (.72 - i * .028), -.05, z + .3], [.035, .13 + (i % 3 === 0 ? .1 : 0), .035], [3.14, 0, s * .1]); }); for (let i = -3; i < 4; i++) { me(G.claw, tooth, j, [i * .11, .02, 1.5], [.035, .16, .035]); me(G.claw, tooth, h, [i * .12 + .05, -.02, 1.7], [.035, .17, .035], [3.14, 0, 0]); }
  M.horns = [-1, 1].map(s => me(BODY.tube([[0, -.1, 0], [s * .12, .35, .12], [s * .14, .75, .05], [s * .02, 1.12, -.18]], [.15, .125, .08, .008], { seg: 9, n: 18, ridge: .04, dark: .25 }), am, j, [s * .56, .0, 1.3]));
  M.legs.forEach(l => { for (let c = -1.5; c < 2; c++) me(G.claw, claw, l.k, [c * .25, -.66, .55], [.05, .22, .05], [1.75, 0, 0]); });
  M.tail.forEach((o, i) => { const w = .62 - i * .095; for (let e = 0; e < 2; e++) me(G.scute, dark, o, [0, w * .72, -.1 - e * .42], [.17 - i * .015, .3, .28], [.1, 0, 0]); if (i > 1) { const q = web(0, .5 + i * .1, .5 + i * .16, fin, o); q.position.set(0, w * .35, .1); q.scale.z = 1.7; const u = web(0, .35 + i * .05, .35 + i * .08, fin, o); u.position.set(0, -w * .3, .1); u.scale.set(1, -1, 1.7); } if (i > 2) me(G.clu0, am, o, [0, w * .55, -.4], [.22, .4, .22], [-.7, 0, 0]); });
  B.weld(g, [...M.horns, ...M.fins, ...M.web]);
  M.zones = [{ k: 'head', o: gr(h, 0, .05, .75), r: 1 }, { k: 'body', o: gr(b, 0, 0, .8), r: 1.25 }, { k: 'body', o: gr(b, 0, 0, -.8), r: 1.1 }, ...M.legs.map(l => ({ k: 'leg', o: l.f, r: .5 })), { k: 'tail', o: gr(f, 0, .6, -.1), r: 1 }, { k: 'body', o: gr(M.tail[2], 0, 0, -.4), r: .6 }];
}
// 獣が飛ばすもの（羽の矢・旋風・泥弾・泥波）
const foes = [], clearFoes = () => { while (foes.length) sc.remove(foes.pop().o); };
const enemyM = { dart: new THREE.MeshBasicMaterial({ color: new THREE.Color(.6, 1.6, 3) }), gust: new THREE.MeshBasicMaterial({ color: 0xe9ffd0, transparent: true, opacity: .55, depthWrite: false, side: 2 }), mud: mat(0x7a5a3c, { k: 'stone' }), ball: new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.4, 1.5) }) };
function spitOut() { const id = {}, n = M.rage > 0 ? 5 : 3; for (let i = 0; i < n; i++) { const a = i ? rnd(0, 6.283) : 0, d = i ? rnd(2.2, 4) : 0, o = gr(sc, P.x + Math.sin(a) * d, 0, P.z + Math.cos(a) * d); const b = me(G.ico, enemyM.ball, o, [0, 0, 0], [.42, .42, .42]), rg = new THREE.Mesh(ring.geometry, ring.material); rg.position.y = .07; rg.scale.setScalar(1.7); o.add(rg); foes.push({ k: 'spit', id, o, b, sx: M.zones[0].p.x - o.position.x, sz: M.zones[0].p.z - o.position.z, t: -i * .16, end: 1, r: 1.7 }); } hiss(300, 1400, .3, .6, 1.5); }
function mudWave(da = 0) { const a = M.yaw + da, o = gr(sc, M.x + Math.sin(a) * 2.5, 0, M.z + Math.cos(a) * 2.5); for (let i = -4; i < 5; i++) me(G.cone, i % 2 ? enemyM.mud : M.am, o, [i * .55, -.1, -Math.abs(i) * .12], [.42, 1.5 - Math.abs(i) * .13, .4], [.45, i, 0]); o.rotation.y = a; foes.push({ k: 'wave', id: {}, o, a, t: 0, end: 1.9, r: 1.2 }); hiss(200, 600, .6, .8); }
const caught = f => { if (!f.id.d && (hurt(f.k, f.k === 'wave' ? M.x : f.o.position.x + .01, f.k === 'wave' ? M.z : f.o.position.z) || (P.s === 'dodge' && P.inv > 0))) f.id.d = 1; };
function volley() { const n = M.brk.tail ? 1 : 2, to = Math.atan2(P.x - M.x, P.z - M.z), id = {}; for (let i = -n; i <= n; i++) { const a = to + i * .2, o = gr(sc, M.x + Math.sin(a) * 1.8, 1.3, M.z + Math.cos(a) * 1.8); me(G.cone, enemyM.dart, o, [0, 0, -.6], [.16, 1.5, .06], [1.571, 0, 0]); o.rotation.y = a; foes.push({ k: 'dart', id, o, vx: Math.sin(a) * 15, vz: Math.cos(a) * 15, t: 0, end: 1.9, r: .45 }); } hiss(1800, 500, .3, .5, 2); }
function twister() { const o = shape('gust'); o.traverse(m => { if (m.isMesh) m.material = enemyM.gust; }); o.position.set(M.x + Math.sin(M.yaw) * 2.4, 1.5, M.z + Math.cos(M.yaw) * 2.4); sc.add(o); foes.push({ k: 'gust', id: {}, o, vx: 0, vz: 0, t: 0, end: M.brk.tail ? 2.4 : 3.6, r: 1.05 }); hiss(250, 700, .8, .6); }
function foeUp(dt) { for (const f of [...foes]) { f.t += dt;
    if (f.k === 'spit' || f.k === 'wave') { const p = f.o.position; let off = f.t > f.end || won;
      if (f.k === 'spit') { const e = clamp(f.t / f.end, 0, 1); f.o.visible = f.t > 0; f.b.position.set(f.sx * (1 - e), 1.2 * (1 - e) + Math.sin(e * 3.1416) * 4.5, f.sz * (1 - e)); if (off && !won) { SFX.step(); burst(V(p.x, .2, p.z), 0x7dffd0, 10, 5, .14); if (Math.hypot(p.x - P.x, p.z - P.z) < f.r) caught(f); } }
      else { p.x += Math.sin(f.a) * 12 * dt; p.z += Math.cos(f.a) * 12 * dt; f.o.scale.y = Math.min(1, f.t * 6, (f.end - f.t) * 5 + .01); if (Math.random() < dt * 40) burst(V(p.x, .2, p.z), 0x7a5a3c, 2, 4); const dx = P.x - p.x, dz = P.z - p.z; if (Math.abs(dx * Math.sin(f.a) + dz * Math.cos(f.a)) < .7 && Math.abs(dx * Math.cos(f.a) - dz * Math.sin(f.a)) < 2.7) caught(f); }
      if (off) { sc.remove(f.o); foes.splice(foes.indexOf(f), 1); } continue; }
    if (f.k === 'gust') { const a = Math.atan2(P.x - f.o.position.x, P.z - f.o.position.z), v = 4.7; f.vx = damp(f.vx, Math.sin(a) * v, 2.2, dt); f.vz = damp(f.vz, Math.cos(a) * v, 2.2, dt); f.o.rotation.y += dt * 12; f.o.scale.setScalar(Math.min(1, f.t * 3)); if (Math.random() < dt * 20) burst(f.o.position.clone().setY(.2), 0xa99a70, 1, 3); }
    f.o.position.x += f.vx * dt; f.o.position.z += f.vz * dt; let gone = f.t > f.end || won; if (!f.id.d && Math.hypot(f.o.position.x - P.x, f.o.position.z - P.z) < f.r + .35 && (hurt(f.k, f.o.position.x, f.o.position.z) || (P.s === 'dodge' && P.inv > 0))) { f.id.d = 1; gone = true; } if (f.id.d && f.k === 'dart') gone = true; if (gone) { sc.remove(f.o); foes.splice(foes.indexOf(f), 1); } } }
const zoneUp = () => { M.g.updateMatrixWorld(true); M.zones.forEach(z => z.o.getWorldPosition(z.p)); };

// ===== 操作 =====
const I = { x: 0, y: 0, atk: 0, keys: {} }; let mode = 'title', T = 0, left = 0, faint = 0, stop = 0, slow = 0, shake = 0, camYaw = Math.PI, camT = 0, endT = 0, won = 0;
const stick = $('stick'), nub = stick.firstChild; let sid = null, sx = 0, sy = 0, cid = null, cx = 0;
function press(id, dn, up) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add('on'); audio(); if (mode === 'hunt') dn(); }); for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { b.classList.remove('on'); up && up(); }); }
press('atk', atkDown, atkUp); press('dod', dodge); [0, 1, 2].forEach(i => press('t' + i, () => slotDown(i), () => slotUp(i))); press('pot', drink);
$('cv').addEventListener('pointerdown', e => { audio(); if (mode !== 'hunt') return; const [ex, ey] = at(e); if (ex < W * .5 && sid === null) { sid = e.pointerId; sx = Math.max(ex, 64); sy = Math.min(ey, H - 64); stick.style.cssText = `left:${sx}px;top:${sy}px;bottom:auto;opacity:1`; mv(e); } else if (cid === null) { cid = e.pointerId; cx = ex; } });
function mv(e) { const p = at(e); let dx = p[0] - sx, dy = p[1] - sy; const d = Math.hypot(dx, dy), m = Math.min(d, 52); if (d > 0) { dx = dx / d * m; dy = dy / d * m; } nub.style.transform = `translate(${dx}px,${dy}px)`; I.x = d < 8 ? 0 : dx / 52; I.y = d < 8 ? 0 : dy / 52; }
addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); else if (e.pointerId === cid) { const x = at(e)[0]; camYaw -= (x - cx) * .007; cx = x; camT = 1.6; } });
const rel = e => { if (e.pointerId === sid) dropStick(); if (e.pointerId === cid) cid = null; }; addEventListener('pointerup', rel); addEventListener('pointercancel', rel);
function dropStick() { sid = null; I.x = I.y = 0; stick.style.cssText = ''; nub.style.transform = ''; }
const KEYS = { KeyJ: atkDown, KeyK: dodge, Space: dodge, KeyL: drink, KeyU: () => slotDown(0), KeyI: () => slotDown(1), KeyO: () => slotDown(2) };
addEventListener('keydown', e => { if (e.repeat) return; I.keys[e.code] = 1; if (e.code === 'Escape') { if (mode === 'hunt') pause(); else if (mode === 'pause') resume(); } if (mode === 'hunt' && KEYS[e.code]) { e.preventDefault(); audio(); KEYS[e.code](); } });
addEventListener('keyup', e => { I.keys[e.code] = 0; if (e.code === 'KeyJ') atkUp(); const i = ['KeyU', 'KeyI', 'KeyO'].indexOf(e.code); if (i >= 0) slotUp(i); });
for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, audio, { passive: true }); // iPhone は指を離したときに音が出せるようになる
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { I.keys = {}; if (mode === 'hunt') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'hunt') pause(); SND.sleep(document.hidden); });
function dir() { let x = I.x + (I.keys.KeyD || I.keys.ArrowRight ? 1 : 0) - (I.keys.KeyA || I.keys.ArrowLeft ? 1 : 0), y = I.y + (I.keys.KeyS || I.keys.ArrowDown ? 1 : 0) - (I.keys.KeyW || I.keys.ArrowUp ? 1 : 0); const l = Math.hypot(x, y); if (l < .1) return null; const a = camYaw + Math.atan2(-x, -y); return { a, l: Math.min(l, 1) }; }

// ===== 吸収した技：撃つ・剣に纏う・斬りに合わせる =====
const AN = { bite: '噛みつき', tail: '尾', charge: '突進', slam: '飛びかかり', peck: 'ついばみ', dart: '羽の矢', gust: '旋風', dive: '急降下', gulp: '食い上げ', spit: '泥弾', spin: 'きりもみ', wave: '泥波' }, SN = { bite: '噛み', tail: '尾', charge: '突進', slam: '飛び', peck: '突き', dart: '羽矢', gust: '旋風', dive: '急降', gulp: '食上', spit: '泥弾', spin: '錐揉', wave: '泥波' }, TC = { bite: 0xff6b57, tail: 0x74e0bd, charge: 0xffc04d, slam: 0xb9a0ff, peck: 0xffa06b, dart: 0x62b8ff, gust: 0xc8f06a, dive: 0xff8ad8, gulp: 0x3fe0a0, spit: 0x9df5e6, spin: 0xe6e06a, wave: 0xd9a06c },
  TR = { bite: 'part', peck: 'part', tail: 'reach', dart: 'reach', charge: 'step', gust: 'step', slam: 'trip', dive: 'trip', gulp: 'trip', spit: 'reach', spin: 'part', wave: 'step' } /* 纏ったときの性質 */, shots = [], css = k => '#' + TC[k].toString(16).padStart(6, '0'), GM = {};
for (const k in TC) GM[k] = new THREE.MeshBasicMaterial({ color: TC[k], transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending, side: 2 });
// 技の形（撃ったときの幻）
const TOR = new THREE.TorusGeometry(1, .13, 5, 14);
function shape(k) {
  const o = new THREE.Group(), m = GM[k];
  if (k === 'charge') { me(G.ico, m, o, [0, 0, 0], [.6, .6, .9]); [-1, 1].forEach(s => { me(G.cone, m, o, [s * .4, .35, .2], [.2, .9, .2], [.6, 0, -s * .8]); me(G.cone, m, o, [s * 1, .8, .65], [.16, 1, .16], [1.2, 0, s * .3]); }); }
  else if (k === 'tail') { for (let i = 0; i < 4; i++) me(G.ico, m, o, [0, 0, .4 + i * .6], [.42 - i * .06, .42 - i * .06, .4]); me(G.oct, m, o, [0, 0, 3], [.6, .6, .8]); for (let i = 0; i < 5; i++) me(G.cone, m, o, [0, 0, 3], [.16, 1, .16], [0, 0, i * 1.257]); }
  else if (k === 'dart') for (let i = -2; i < 3; i++) me(G.cone, m, o, [i * .55, 0, -Math.abs(i) * .3], [.14, 1.5, .05], [1.571, 0, -i * .16]);
  else if (k === 'spit') for (let i = -1; i < 2; i++) me(G.ico0, m, o, [i * .7, 0, -Math.abs(i) * .5], [.42, .42, .42]);
  else if (k === 'spin') { me(G.cone, m, o, [0, 0, 0], [.75, 2, .75], [1.571, 0, 0]); for (let i = 0; i < 4; i++) me(TOR, m, o, [0, 0, i * .45 - .2], [.85 - i * .17, .85 - i * .17, 1], [0, .3, 0]); }
  else if (k === 'wave') for (let i = -4; i < 5; i++) me(G.cone, m, o, [i * .5, -.75, -Math.abs(i) * .14], [.4, 1.3 - Math.abs(i) * .1, .35], [.45, i, 0]);
  else if (k === 'gulp') [-1, 1].forEach(s => { const j = gr(o); j.name = s; me(G.box, m, j, [0, .5, s * .35], [.9, 1.2, .2], [s * .3, 0, 0]); for (let i = -1; i < 2; i++) me(G.cone, m, j, [i * .3, 1, s * .3], [.1, .4, .1], [-s * .8, 0, 0]); });
  else if (k === 'gust') for (let i = 0; i < 6; i++) me(TOR, m, o, [Math.sin(i) * .12, -1.2 + i * .62, Math.cos(i) * .12], [.45 + i * .2, .45 + i * .2, 1], [1.571, 0, 0]);
  else if (k === 'dive') { me(G.cone, m, o, [0, 0, .3], [.4, 1.5, .4], [2.2, 0, 0]); [-1, 1].forEach(s => me(G.cone, m, o, [s * .2, .3, 0], [.5, 1.9, .08], [-.5, 0, -s * 1.1])); }
  else if (k === 'bite' || k === 'peck') [-1, 1].forEach(v => { const j = gr(o); j.name = v; me(G.box, m, j, [0, v * .2, .5], [.8, .2, 1.1]); for (let i = 0; i < 3; i++) [-1, 1].forEach(s => me(G.cone, m, j, [s * .32, v * .12, .3 + i * .33], [.09, .32, .09], [v > 0 ? 3.14 : 0, 0, 0])); });
  else { me(G.ico0, m, o, [0, .4, 0], [.6, .8, .6]); [-1, 0, 1].forEach(s => me(G.cone, m, o, [s * .4, -.1, .3], [.18, .9, .18], [2.6, 0, s * .3])); }
  o.traverse(x => x.castShadow = false); return o;
}
const aura = { set visible(v) { P.au.forEach(o => o.visible = v); }, set material(m) { P.au.forEach(o => o.material = m); }, scale: { set x(v) { P.au.forEach(o => o.scale.x = o.w * v / .46); } } };
const clearTech = () => { while (shots.length) sc.remove(shots.pop().o); clearFoes(); P.slots = []; P.own = ''; P.oc = 0; P.wear = null; P.ready = -1; P.slot = null; aura.visible = false; };
function absorb(k) {
  M.drain = 1.3; P.took++; if (!P.got.includes(k)) P.got.push(k); let back = 0; if (P.own && !P.slots[0] && ++P.oc >= CFG.tech.back) { P.slots[0] = P.own; back = 1; } SFX.absorb(Math.min(2, P.slots.length));
  const h = M.zones[M.sp === 'horn' && k === 'tail' && !M.brk.tail ? 9 : 0].p; for (let j = 0; j < 18; j++) { const q = parts[pi]; burst(h, TC[k], 1, 0, .17); q.p.x += rnd(-.6, .6); q.p.y += rnd(-.5, .5); q.v.set((P.x - q.p.x) * 2.4, (1.3 - q.p.y) * 2.4 + 2.9, (P.z - q.p.z) * 2.4); q.l = q.L = .42; }
  if (P.slots.length >= CFG.tech.max) { say(back ? `持ち込んだ${AN[P.own]}が戻った！` : `あふれた${AN[k]}を撃ち返す！`, 1.2); return cast(k, 0, CFG.tech.spill); } // 持ちきれない分は、その場で撃ち返す
  P.slots.push(k); say(back ? `${AN[k]}を吸収！ 持ち込んだ${AN[P.own]}が戻った` : `${AN[k]}を吸収した！`, 1.2);
}
// 技のボタン（同時押しはいらない）：1回押すと構える → 斬ると合わせ技。構えた技をもう1回押すと撃つ。長押しで纏う
const canTech = () => mode === 'hunt' && !won && P.s !== 'down' && P.s !== 'faint';
// 持ち込んだ技は、いつも1つ目のボタンに入る。使うと空き（null）になり、CFG.tech.back 回吸収すると戻る
function take(i) { if (P.own && i === 0) { const k = P.slots[0]; P.slots[0] = null; P.oc = 0; if (P.ready === 0) P.ready = -1; return k; } const k = P.slots.splice(i, 1)[0]; if (P.ready === i) P.ready = -1; else if (P.ready > i) P.ready--; return k; }
function slotDown(i) { if (!canTech() || !P.slots[i]) return; P.slot = { i, t: 0, again: P.ready === i }; if (P.ready !== i) { P.ready = i; SFX.ready(); burst(tipAt(), TC[P.slots[i]], 8, 2, .1); } }
function slotUp(i) { const h = P.slot; if (!h || h.i !== i) return; P.slot = null; if (!h.again || !canTech() || !P.slots[i]) return; const k = take(i); say(`${AN[k]}を撃つ！`, .9); cast(k); }
function wear(k) { P.wear = { k, t: CFG.tech.wearT }; aura.material = GM[k]; aura.visible = true; say(`剣に${AN[k]}を纏った！`, 1.2); SFX.wear(); burst(tipAt(), TC[k], 24, 4, .14); }
function cast(k, fx, mul = 1) { // fx は見た目だけ（合わせ技の幻）
  const d = Math.hypot(M.x - P.x, M.z - P.z), yaw = Math.atan2(M.x - P.x, M.z - P.z), over = ['slam', 'dive', 'gulp'].includes(k) && d < 13; const x = over ? M.x : P.x, z = over ? M.z : P.z;
  const o = shape(k); o.position.set(x, 1.5, z); o.rotation.y = yaw; sc.add(o); shots.push({ k, o, x, z, x0: x, z0: z, yaw, t: 0, fx, mul: k === 'gust' ? mul * .22 : mul, hit: fx ? 1 : 0 }); burst(V(P.x, 1.3, P.z), TC[k], 18, 5, .16); if (!fx) { SFX.cast(k); shake = Math.max(shake, .2); }
}
function blow(z, d, k, sz) { const weak = sz < 30; burst(z.p, TC[k], 28, 8, .2); pop(d, z.p, css(k), sz); SFX.hit(1.6); SFX.slam(); M.flash = .12; damage(z.k, d); if (M.y > 1.2 && !weak && !won) { M.y *= .5; topple(3.4); say('撃ち落とした！', 1.5); } else if ((k === 'charge' || k === 'dive' || k === 'gulp') && !weak && !won && grounded() && M.s !== 'down') topple(2.2); }
function shotHit(s, r) {
  if (s.hit || won) return; let b = null; for (const z of M.zones) { if (!live(z)) continue; const d = Math.hypot(z.p.x - s.x, z.p.z - s.z) - z.r; if (d < r) { const e = d + (z.k === 'body' ? 1.2 : 0); if (!b || e < b.e) b = { e, z }; } } if (!b) return;
  s.hit = 1; stop = .12; shake = .5; const d = Math.round(CFG.tech[s.k] * s.mul * TPOW() * (b.z.k === 'body' ? .85 : 1)); P.log.cast += d; blow(b.z, d, s.k, s.mul < 1 ? 24 : 36);
}
function syncHit(k) { const z = P.lz, just = P.mv.just, d = Math.round(CFG.tech[k] * (just ? CFG.tech.just : CFG.tech.sync) * (1 + (P.mv.big || 0) * .12) * TPOW()); cast(k, 1); stop = just ? .2 : .13; shake = just ? .7 : .5; camera.kick = just ? 1.6 : 1; cutFx(z.p, .7, TC[k], just ? 5 : 3.6); if (just) cutFx(z.p, -.7, 0xffffff, 5); just ? SFX.just() : SFX.sync(); if (just) { shock(z.p.x, z.p.z, 4); } P.log.sync += d; if (just) P.log.just++; P.log.syncN++; say(just ? `ぴったり！ ${AN[k]}斬り！` : `${AN[k]}斬り！`, 1.1); blow(z, d, k, just ? 50 : 40); }
function techUp(dt, rd) {
  M.drain = (M.drain || 0) - dt; if (P.slot && canTech()) { P.slot.t += rd; if (P.slot.t > CFG.tech.hold) { const i = P.slot.i; P.slot = null; if (P.slots[i]) wear(take(i)); } }
  const rk = P.slots[P.ready]; aura.visible = !!(P.wear || rk); if (rk && !P.wear) { aura.material = GM[rk]; aura.scale.x = .36 + Math.sin(T * 9) * .04; } // 構えている間も剣がうっすら光る
  if (P.wear) { P.wear.t -= dt; aura.material = GM[P.wear.k]; aura.scale.x = .46 + Math.sin(T * 14) * .06; if (Math.random() < dt * 22) burst(tipAt(), TC[P.wear.k], 1, 1, .1); if (P.wear.t <= 0) { P.wear = null; aura.visible = false; } }
  for (const s of [...shots]) { s.t += dt; const t = s.t; let end = .5;
    if (s.k === 'charge' || s.k === 'spin' || s.k === 'wave') { end = 1.05; if (s.k === 'spin') s.o.rotateZ(dt * 22); s.x += Math.sin(s.yaw) * 23 * dt; s.z += Math.cos(s.yaw) * 23 * dt; s.o.scale.setScalar(2.1); shotHit(s, 1.5); if (Math.random() < dt * 40) burst(V(s.x, .4, s.z), TC[s.k], 2, 2); }
    else if (s.k === 'dart' || s.k === 'spit') { end = .8; s.x += Math.sin(s.yaw) * 27 * dt; s.z += Math.cos(s.yaw) * 27 * dt; s.o.scale.setScalar(1.3); shotHit(s, 1.4); if (s.hit) s.t = end; }
    else if (s.k === 'gust') { end = 2.2; const u = Math.atan2(M.x - s.x, M.z - s.z), g = Math.hypot(M.x - s.x, M.z - s.z); if (g > .5) { s.x += Math.sin(u) * 9 * dt; s.z += Math.cos(u) * 9 * dt; } s.o.rotation.y += dt * 14; if (s.hit === 1 && (s.n = (s.n || 0) + 1) < 5) { s.hit = 0; s.nx = t + .22; } if (t > (s.nx || 0) && !s.fx) shotHit(s, 2); if (s.fx && t > .5) s.t = end; }
    else if (s.k === 'bite' || s.k === 'peck') { const e = Math.min(1, t / .34); s.x = s.x0 + Math.sin(s.yaw) * e * 6; s.z = s.z0 + Math.cos(s.yaw) * e * 6; s.o.scale.setScalar(2.4); s.o.children.forEach(j => j.rotation.x = -j.name * .75 * (1 - e)); if (e > .3) shotHit(s, 1.7); }
    else if (s.k === 'tail') { end = .6; s.o.rotation.y = s.yaw - 3.14 + t / end * 6.283; s.o.scale.setScalar(1.75); s.o.position.y = 1.2; if (t > .12) shotHit(s, 5.6); }
    else if (s.k === 'gulp') { end = .6; s.o.scale.setScalar(2.3); s.o.position.y = Math.min(.6, -3 + t * 14); s.o.children.forEach(j => j.rotation.x = j.name * .5 * clamp(1 - t * 4, 0, 1)); if (t > .2 && !s.sn) { s.sn = 1; SFX.slam(); shock(s.x, s.z, 4); shake = .5; burst(V(s.x, .2, s.z), TC.gulp, 30, 8, .2); } if (s.sn) shotHit(s, 4); }
    else { end = .55; s.o.scale.setScalar(2.6); s.o.position.y = Math.max(.6, 5 - t * 16); if (t > .28 && !s.sn) { s.sn = 1; SFX.slam(); shock(s.x, s.z, 5); shake = .5; burst(V(s.x, .2, s.z), TC.slam, 30, 8, .2); } if (s.sn) shotHit(s, 4.5); if (s.k === 'dive') s.o.rotation.x = .6; }
    if (!['slam', 'tail', 'gulp'].includes(s.k)) s.o.position.set(s.x, 1.5, s.z); if (t > end) { sc.remove(s.o); shots.splice(shots.indexOf(s), 1); } }
}

// ===== 狩人の動き =====
function aim() { const d = dir(); let best = null, bd = 5.5; M.zones.forEach(z => { if (!live(z)) return; const q = Math.hypot(z.p.x - P.x, z.p.z - P.z) - z.r; if (q < bd) { const a = Math.atan2(z.p.x - P.x, z.p.z - P.z), off = Math.abs(ang(a - (d ? d.a : P.yaw))); const s = q + off * (d ? 2.2 : .8); if (!best || s < best.s) best = { s, a, off, q }; } }); if (best && (!d || best.off < 1.1)) P.yaw = best.a; else if (d) P.yaw = d.a; }
function swing(mv, i) { aim(); P.s = 'atk'; P.t = 0; P.mv = mv; P.kind = mv.k ?? 2; P.hit = 0; P.snd = 0; P.chg = 0; }
function atkDown() { I.atk = 1; if (P.s === 'move') { P.s = 'chg'; P.t = 0; P.chg = 0; } else P.q = .35; }
function atkUp() { I.atk = 0; if (P.s === 'chg' && mode === 'hunt') { const w = WP(), l = Math.min(w.charge.length - 1, Math.floor(P.t / w.chargeT)); if (l) swing({ d: w.charge[l], ...w.rel[l - 1], big: l, k: 2, just: P.t - l * w.chargeT < CFG.tech.justT }, 2); else nextCombo(); } }
function nextCombo() { const i = P.comboT > 0 ? P.combo : 0; const c = WP().combo; swing(c[i % c.length], i); P.combo = (i + 1) % c.length; P.comboT = 1.3; }
// よける：押した瞬間に、斬り・ため・回復を中断して動く。どうしても動けない間（倒れているなど）に押した分は .35秒だけ覚えておく
function dodge() { P.dq = .35; tryDodge(); }
function tryDodge() { const c = CFG.dodge; if (!(['move', 'chg', 'atk', 'drink'].includes(P.s) || (P.s === 'dodge' && P.t > c.again)) || P.st < 12) return; const d = dir(); if (d) P.yaw = d.a; P.dq = 0; P.q = 0; P.s = 'dodge'; P.t = 0; P.st = Math.max(0, P.st - WP().cost); P.inv = Math.max(P.inv, c.inv); P.jd = 1; stop = 0; SFX.dodge(); }
function drink() { if (P.s !== 'move' || P.pot < 1 || P.hp >= 100) return; P.s = 'drink'; P.t = 0; P.dk = 0; }
function hurt(kind, fx, fz, mul = 1) {
  if (P.s === 'down' || mode !== 'hunt' || won) return false;
  if (P.s === 'dodge' && P.inv > 0) { if (P.jd) { P.jd = 0; P.st = Math.min(100, P.st + 30); slow = .4; absorb(kind); } return false; }
  if (P.inv > 0) return false;
  if (P.wear) { P.wear = null; aura.visible = false; } P.slot = null; P.hp -= tut ? 0 : CFG.hit[kind] * mul * M.atk * CFG.aUp ** (S.a - 1) * (M.rage > 0 ? 1.15 : 1); P.s = 'down'; P.t = 0; P.inv = 2; P.chg = 0; const a = Math.atan2(P.x - fx, P.z - fz); P.kx = Math.sin(a) * 9; P.kz = Math.cos(a) * 9; P.yaw = a + Math.PI; SFX.hurt(); shake = .5; stop = .08; $('red').style.opacity = .8;
  burst(V(P.x, 1.1, P.z), 0xff6a4a, 10); if (P.hp <= 0) { P.hp = 0; P.s = 'faint'; faint++; if (faint >= CFG.faints) finish(0, '力尽きた'); else say(`力尽きた… あと${CFG.faints - faint}回`, 2.2); }
  return true;
}
function reach() {
  let best = null; for (const z of M.zones) { if (!live(z)) continue; const dx = z.p.x - P.x, dz = z.p.z - P.z, d = Math.hypot(dx, dz) - z.r, off = Math.abs(ang(Math.atan2(dx, dz) - P.yaw)); if (d > (P.wear && TR[P.wear.k] === 'reach' ? 1.7 : 0) + WP().reach || (off > 1.2 && d > .3) || z.p.y - z.r > 3.4) continue; const s = d * .8 + off * 1.3; if (!best || s < best.s) best = { s, z }; } return best;
}
function strike() {
  const best = reach();
  if (!best) return; P.hit = 1; P.hits++; P.lz = best.z; const z = best.z, big = P.mv.big || 0; let k = z.k, d = P.mv.d * CFG.zone[k] * POW() * rnd(.95, 1.05); if (M.s === 'down' || M.s === 'stuck') d *= 1.15; d = Math.round(d);
  const at = z.p.clone().lerp(V(P.x, 1.2, P.z), .35); burst(at, k === 'body' ? 0xb7c4c4 : 0xffb63d, 8 + big * 6, 4 + big); pop(d, at, k === 'body' ? '#d5dfdd' : '#ffc04d', 18 + Math.min(d, 90) * .22);
  k === 'body' ? SFX.clang() : SFX.hit(1 + big * .3, S.wp); stop = .05 + big * .035 + (P.kind === 2 ? .03 : 0); shake = Math.max(shake, .1 + big * .1); M.flash = .1; { const c = k === 'body' ? 0xb9d0d0 : 0xffdf9a, s = 1.5 + big * .7 + (P.kind === 2 ? .6 : 0), a = CUTA[P.mv.p]; cutFx(at, a, c, s); if (P.mv.p === 'd5' || big === 3) cutFx(at, -a, c, s); if (P.kind === 2) camera.kick = Math.max(camera.kick || 0, .5 + big * .2); } damage(k, d);
  const e = P.wear; if (e && !won) { const x = Math.round(CFG.tech[e.k] * CFG.tech.wear * WP().wear * [1, 1, 1.5][P.kind] * (1 + big * .5) * TPOW()); burst(at, TC[e.k], 14, 6, .16); pop(x, at.clone().setY(at.y + .7), css(e.k), 26); if (TR[e.k] === 'trip') shock(at.x, at.z, 2.6); P.log.wear += x; damage(k, x); if (TR[e.k] === 'part' && !won && k in M.pt && M.pt[k] > 1) M.pt[k] = Math.max(1, M.pt[k] - x); } // 纏い：噛む=部位を壊しやすい、尾=遠くまで届く、突進=踏み込みが伸びる、飛び=転ばせやすい
  if (e && TR[e.k] === 'trip' && !won && k !== 'leg') { M.pt.leg -= 14 * WP().wear; if (M.pt.leg <= 0) damage('leg', 1); }
  if (P.slots[P.ready] && !won) syncHit(take(P.ready));
}
function damage(k, d) {
  if (won || tut) return; M.hp -= d; if (M.s === 'idle' && M.calm) wake();
  if (M.hp <= 0) return die();
  if (M.under && (M.dig += d) > 40 * 1.25 ** (M.star - 1)) { M.dig = 0; M.under = 0; topple(3.8); say('背びれを斬って、引きずり出した！', 1.8); burst(V(M.x, .3, M.z), 0x7a5a3c, 30, 7, .2); return; }
  if (k in M.pt) { M.pt[k] -= d; if (M.pt[k] <= 0) {
    if (k === 'leg') { M.pt.leg = CFG.part.leg * 1.25 ** (M.star - 1) * 1.6; if (grounded()) { topple(3.6); say('転倒！ 今が狙い目', 1.5); } }
    else if (!M.brk[k]) { M.brk[k] = 1; SFX.crack(); stop = .16; shake = .5; if (k === 'head') { if (M.sp !== 'horn') { M.horns.forEach((o, i) => { o.scale.y = i === 1 ? .3 : .2; }); burst(M.zones[0].p, M.am.color.getHex(), 36, 8, .22); say(BS().head, 1.9); } else { M.horns[0].visible = false; me(G.clu1, M.am, M.head, [-.5, .5, .06], [.3, .3, .3], [0, 0, .7]); M.horns[1].children[1].visible = false; burst(M.zones[0].p, 0xffb020, 36, 8, .22); say(BS().head, 1.9); } } else cutTail(); if (grounded()) topple(2.6); } } }
  if (!M.weak && M.hp < M.mhp * .22) { M.weak = 1; M.rage = 0; say('獣が弱ってきた。あと少し！', 2); }
}
const LIE = { horn: -1.62, bird: -1.42, fin: -.68 }; // 倒れたとき、体が地面に着く高さ
const grounded = () => M.y < .3 && !['slam', 'dive', 'gulp', 'dead'].includes(M.s), live = z => !z.gone && !(M.under && z.k !== 'tail'); // 潜っている間は、背びれにしか当たらない
function cutTail() { if (M.sp === 'fin') { say(BS().tail, 1.9); M.fins.forEach((o, i) => { o.scale.y *= i % 2 ? .3 : .55; }); M.web.forEach(o => { o.scale.y = .38; }); burst(M.zones[7].p, 0x35d9a0, 36, 8, .2); return; } if (M.sp === 'bird') { say(BS().tail, 1.9); M.wings.forEach(w => { w.cr.forEach((c, i) => { if (i % 2 || i > 4) c.visible = false; }); burst(w.c.getWorldPosition(V()), 0x62a8ff, 18, 7, .2); }); return; } const o = M.tail[3]; say(BS().tail, 1.9); burst(o.getWorldPosition(V()), 0xffb020, 34, 7, .2); sc.attach(o); M.cutO = o; M.cv = V(rnd(-3, 3), 6, rnd(-3, 3)); M.zones.forEach(z => { if (z.far) z.gone = 1; }); }
function topple(t) { M.s = 'down'; M.t = 0; M.dur = t; M.act = 0; M.side = Math.random() < .5 ? 1 : -1; ring.visible = false; SFX.slam(); }
function die() { M.hp = 0; M.s = 'dead'; M.t = 0; M.act = 0; ring.visible = false; won = 1; slow = 1.3; SFX.roar(M.sp); SFX.crack(); say('狩猟成功', 3.4); setTimeout(SFX.win, 900);  finish(1); }
function wake() { M.calm = 0; $('banN').textContent = BS().name; $('banS').textContent = BS().note; const b = $('ban'); b.classList.remove('go2'); void b.offsetWidth; b.classList.add('go2'); msgT = .01; M.s = 'roar'; M.t = 0; SFX.roar(M.sp); shake = .4; }

function playerUp(dt) {
  P.dq = (P.dq || 0) - dt; if (P.dq > 0) tryDodge();
  P.t += dt; P.inv -= dt; P.q -= dt; P.comboT = (P.comboT || 0) - dt; let sp = 0; const d = dir(), low = P.s === 'move' || P.s === 'chg'; if (P.s !== 'dodge') P.st = Math.min(100, P.st + dt * (P.s === 'move' ? 26 : 12)); P.lag = P.lag > P.hp ? Math.max(P.hp, P.lag - dt * 30) : P.hp;
  const ds = S.wp === 'ds', tl = { rx: -.45, ry: -.5 }; if (ds && P.s !== 'atk') { tl.rx = P.s === 'chg' ? -1 : 2.25; tl.ry = P.s === 'chg' ? .5 : -.5; }
  const tg = { rx: -.75, ry: .5, rz: 0, tx: 0, ty: 0, tz: 0, hop: 0, flip: 0, ll: 0, lr: 0, by: 0 }; let k = 12, crouch = 0, roll = 0, lean = 0;
  if (P.s === 'move') { if (d) { P.yaw += ang(d.a - P.yaw) * Math.min(1, dt * 13); sp = WP().run * d.l; tg.tx = .14 * d.l; } if (P.q > 0 && I.atk) { atkDown(); } else if (P.q > 0) { P.q = 0; nextCombo(); } }
  else if (P.s === 'chg') { if (d) { P.yaw += ang(d.a - P.yaw) * Math.min(1, dt * 8); sp = 1.9 * d.l; } const l = Math.min(WP().charge.length - 1, Math.floor(P.t / WP().chargeT)); if (l > P.chg) { P.chg = l; SFX.up(l); burst(tipAt(), 0xffd27a, 8 + l * 4, 2 + l, .1); } if (P.t > .14) { tg.rx = -1.35; tg.ry = -.3; tg.tx = -.18 - P.chg * .05; tg.ty = -.35 - P.chg * .14; crouch = .16 + P.chg * .06; } if (P.t > 4) atkUp(); }
  else if (P.s === 'atk') { const m = P.mv, t = P.t, w = clamp((t - m.a * .55) / (m.b - m.a * .55), 0, 1), e = ease(w); k = 40;
    // 振りかぶる → 一気に斬り抜く → 少し行き過ぎて止める → 構えに戻す
    const mo = MOVES[m.p], t0 = m.a * .82, t1 = m.b, u = t < t0 ? 0 : clamp((t - t0) / (t1 - t0), 0, 1), cut = 1 - (1 - u) ** 2.4, G0 = ds ? { rx: 2.25, ry: .5, lx: 2.25, ly: -.5 } : { rx: -.75, ry: .5 }, full = Math.round((mo.f.ty || 0) / 6.283) * 6.283;
    const pick = (o, n) => o[n] ?? (n in G0 && n !== 'rz' ? G0[n] : 0), back = ease(clamp((t - m.b - (m.e - m.b) * .3) / ((m.e - m.b) * .8), 0, 1)), over = t > t1 ? Math.min(1, (t - t1) * 9) * .06 : 0;
    const val = n => { const a = pick(mo.w, n), b = pick(mo.f, n), g = n === 'ty' ? full : n === 'flip' ? b : pick({}, n); return t < t0 ? a * (1 - (1 - Math.min(1, t / t0)) ** 3) + pick({}, n) * (1 - Math.min(1, t / t0)) ** 3 : lerp(a + (b - a) * (cut + over), g, back); };
    for (const n in tg) tg[n] = val(n); if (ds) { tl.rx = val('lx'); tl.ry = val('ly'); } if (mo.jump && u > 0 && u < 1) tg.hop += Math.sin(u * 3.1416) * mo.jump; crouch = 0; k = 75;
    if (t < m.b) sp = (ds ? (m.big ? 15 : 3.6) : m.big || P.kind === 2 ? 4.4 : 2.8) * (P.wear && TR[P.wear.k] === 'step' ? (ds ? 1.4 : 2.1) : 1);
    if (!P.snd && t > m.a * .7) { P.snd = 1; SFX.swing(S.wp); } if (t > m.a && t < m.b + .03 && !P.hit) { strike(); }
    if ((m.big || P.kind === 2) && !P.th && w >= 1) { P.th = 1; burst(V(P.x + Math.sin(P.yaw) * 2.4, .1, P.z + Math.cos(P.yaw) * 2.4), 0xa99a70, 8, 3); SFX.step(); } if (w < 1) P.th = 0;
    if (t > m.b + .06 && P.q > 0) { P.q = 0; if (I.atk) { P.s = 'chg'; P.t = 0; P.chg = 0; } else nextCombo(); } else if (t > m.e || (t > m.b + .2 && d && t > m.e * .8)) { P.s = 'move'; P.t = 0; } }
  else if (P.s === 'dodge') { const c = CFG.dodge.end; sp = lerp(17.5, 4, Math.min(1, P.t / c)); roll = Math.min(1, P.t / c); crouch = .35 * Math.sin(roll * 3.14); if (P.t > c) { P.s = 'move'; P.t = 0; } }
  else if (P.s === 'drink') { sp = d ? 1.6 * d.l : 0; if (d) P.yaw += ang(d.a - P.yaw) * dt * 6; tg.tx = -.3; if (P.t > .75 && !P.dk) { P.dk = 1; P.pot--; P.hp = Math.min(100, P.hp + CFG.heal); SFX.drink(); burst(V(P.x, 1, P.z), 0x8df0a0, 14, 2.5, .1); } if (P.t > 1.15) P.s = 'move'; }
  else if (P.s === 'down') { const f = Math.max(0, 1 - P.t * 2.2); P.x += P.kx * f * dt; P.z += P.kz * f * dt; lean = -1.45 * (P.t < .85 ? Math.min(1, P.t * 6) : Math.max(0, 1 - (P.t - .85) * 4)); crouch = -lean * .45; if (P.t > 1.1) { P.s = 'move'; P.inv = .9; } }
  else if (P.s === 'faint') { lean = -1.5 * Math.min(1, P.t * 4); crouch = .7 * Math.min(1, P.t * 4); if (P.t > 2.4 && mode === 'hunt' && !endT) { Object.assign(P, { s: 'move', t: 0, hp: 100, lag: 100, st: 100, inv: 3, pot: Math.max(P.pot, 1) }); const a = Math.atan2(-M.x, -M.z); P.x = Math.sin(a) * 21; P.z = Math.cos(a) * 21; P.yaw = a + Math.PI; camYaw = P.yaw; M.cd = 1.5; } }
  P.x += Math.sin(P.yaw) * sp * dt; P.z += Math.cos(P.yaw) * sp * dt;
  // ぶつかり
  if (P.s !== 'dodge' && !(P.s === 'atk' && ds && P.mv.big) && M.y < 1 && !M.under) M.zones.forEach((z, i) => { if (i === 1 || i === 2) push(z.p.x, z.p.z, 1.45 * M.k); }); rocks.forEach(r => push(r.x, r.z, r.r + .35)); const rr = Math.hypot(P.x, P.z); if (rr > AR) { P.x *= AR / rr; P.z *= AR / rr; }
  // 体の動き
  if (ds && P.s !== 'atk' && P.s !== 'chg') { tg.rx = 2.25; tg.ry = .5; } for (const n in tl) poseL[n] = damp(poseL[n], tl[n], k, dt); P.wl.rotation.set(poseL.rx, poseL.ry, 0); if (P.s !== 'atk') { pose.ty = ang(pose.ty); pose.flip = ang(pose.flip); }
  for (const n in tg) pose[n] = damp(pose[n], tg[n], k, dt); P.w.rotation.set(pose.rx + (P.s === 'chg' && P.chg ? rnd(-.02, .02) * P.chg : 0), pose.ry, 0); P.wp.rotation.z = pose.rz; P.torso.rotation.set(pose.tx, pose.ty * .82, pose.tz); P.b.rotation.y = pose.ty * .18;
  const run = low || P.s === 'drink' ? sp : 0; P.walk += run * dt * 2.3; const sw = Math.sin(P.walk) * Math.min(1, run / 4) * .85; P.legs[0].rotation.x = P.s === 'atk' ? pose.ll - pose.by : -sw - crouch; P.legs[1].rotation.x = P.s === 'atk' ? pose.lr - pose.by : sw - crouch; P.legs[0].k.rotation.x = Math.max(0, -Math.cos(P.walk)) * run * .17 + crouch * 2 + (P.s === 'atk' ? pose.by * 2 + Math.max(0, -pose.ll) * .7 : 0); P.legs[1].k.rotation.x = Math.max(0, Math.cos(P.walk)) * run * .17 + crouch * 2 + (P.s === 'atk' ? pose.by * 2 + Math.max(0, -pose.lr) * .7 : 0);
  P.cape.rotation.x = damp(P.cape.rotation.x, .1 + sp * .09, 6, dt); P.b.position.y = .92 + pose.hop - (crouch + pose.by) * .6 + Math.abs(Math.sin(P.walk)) * run * .012; P.b.rotation.x = (roll < 1 ? roll * 6.283 + lean : lean) + pose.flip; P.g.position.set(P.x, 0, P.z); P.g.rotation.y = P.yaw; P.g.visible = !(P.inv > 0 && P.s === 'move' && Math.floor(T * 14) % 2);
  const fl = P.s === 'chg' && P.chg && P.t - P.chg * WP().chargeT < CFG.tech.justT; P.bl.emissive.setHex(fl ? 0xffffff : 0xff7a10); P.bl2.emissive.copy(P.bl.emissive); P.bl2.emissiveIntensity = P.bl.emissiveIntensity = fl ? 1 : P.s === 'chg' ? P.chg * .28 : 0;
}
function push(x, z, r) { const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d < r && d > .001) { P.x = x + dx / d * r; P.z = z + dz / d * r; } }
const TB = [V(), V()]; // 前のコマの、剣の根元と先
function trailUp() { // コマとコマの間も弧でつないで、なめらかな軌跡にする
  const on = P.s === 'atk' && P.t > P.mv.a * .8 && P.t < P.mv.b + .1; P.g.updateMatrixWorld(true); const a = tips()[0].getWorldPosition(V()), b = tipAt(), put = (n, p, q) => tp.set([p.x, p.y, p.z, q.x, q.y, q.z], n * 6);
  if (on && !trail.visible) for (let i = 0; i < TN; i++) put(i, a, b); else { tp.copyWithin(SUB * 6, 0, TN * 6 - SUB * 6); const l0 = TB[1].distanceTo(TB[0]), d0 = TB[1].clone().sub(TB[0]), d1 = b.clone().sub(a); for (let i = 0; i < SUB; i++) { const e = 1 - i / SUB, p = TB[0].clone().lerp(a, e), d = d0.clone().lerp(d1, e); d.setLength(l0 || 1); put(i, p, p.clone().add(d)); } }
  TB[0].copy(a); TB[1].copy(b); trail.visible = on; tg.attributes.position.needsUpdate = true; if (on) { const k = P.wear ? P.wear.k : P.slots[P.ready]; trail.material.color.setHex(k ? TC[k] : P.mv.just ? 0xfff2c0 : P.mv.big ? 0xffb050 : S.wp === 'ds' ? 0xa9d2ff : 0xffe6c4); }
}

// ===== 獣の動き =====
// 1つの攻撃は「構え（wind）→ 当たる時間（act）→ すき（rec）」
const near = r => Math.hypot(P.x - M.x, P.z - M.z) < r;
function start(k) { M.s = k; M.t = 0; M.dig = 0; M.did = 0; M.tc = 0; M.ph = 0; M.y0 = M.yaw; M.last = k; SFX.warn(); }
function choose() {
  const dx = P.x - M.x, dz = P.z - M.z, d = Math.hypot(dx, dz), off = Math.abs(ang(Math.atan2(dx, dz) - M.yaw)), c = [];
  if (M.sp === 'fin') { if (d < 5 && off < .75) c.push('bite', 'bite'); if (d < 9 && off < 1) c.push('spin'); if (d > 3.5) c.push('spit', 'wave'); if (d > 4.5 || M.rage > 0) c.push('gulp', 'gulp'); if (off > 1) c.push('wave'); }
  else if (M.sp === 'bird') { if (d < 4.4 && off < .8) c.push('peck', 'peck'); if (d < 7) c.push('gust'); if (d > 3.8 || off > 1) c.push('dart'); if (d > 5) c.push('dart', 'dive'); if (M.rage > 0) c.push('dive'); } else {
  if (d < 5.2 && off < .75) c.push('bite', 'bite'); if (d < 5.8 && off > .9) c.push('tail', 'tail'); if (d < 5.5 && off > .4) c.push('tail'); if (d > 5) c.push('charge', 'charge', 'slam'); if (d > 3.5 && M.rage > 0) c.push('slam'); }
  const u = c.filter(k => k !== M.last || Math.random() < .4); return u.length ? u[Math.floor(Math.random() * u.length)] : null;
}
function beastUp(dt0) {
  const v = (M.rage > 0 ? 1.22 : 1) * (M.weak ? .82 : 1) * (M.drain > 0 ? .8 : 1), dt = dt0 * v; M.t += dt; const t = M.t, q = { neck: .12, ny: 0, pitch: 0, roll: 0, h: 0, tail: Math.sin(T * 1.6) * .16, tu: .05, jaw: 0, wing: 0, flap: Math.sin(T * 2) * .04, z: 0 }; let sp = 0, turn = 0, k = 7, glow = M.rage > 0 ? .55 : .2, act = 0; const to = Math.atan2(P.x - M.x, P.z - M.z), df = ang(to - M.yaw);
  if (M.rage > 0) { M.rage -= dt0; if (M.rage <= 0) say('獣が落ち着いた', 1.2); }
  if (M.s !== 'gulp') { M.under = 0; if (M.y < 0) M.y = Math.min(0, M.y + 14 * dt); } if (M.s !== 'spin') M.rl = 0; if (M.y > 0 && !['slam', 'dive', 'gulp'].includes(M.s)) M.y = Math.max(0, M.y - 14 * dt);
  switch (M.s) {
    // --- ルリハネ ---
    case 'peck': if (t < .55) { q.neck = -.95; q.jaw = .3; q.wing = .55; q.z = -.45; q.pitch = -.2; turn = clamp(df * 4, -2.6, 2.6); glow = 1.2; } else if (t < .78) { k = 34; q.neck = 1.2; q.z = .5; q.pitch = .25; q.wing = .2; sp = 6; act = 1; } else if (t < 1.1) { q.neck = -.6; q.wing = .4; turn = clamp(df * 4, -2, 2); glow = 1.2; if (!M.did) { M.did = 1; M.tc = 0; SFX.warn(); } } else if (t < 1.32) { k = 34; q.neck = 1.2; q.z = .5; q.pitch = .25; q.wing = .2; sp = 6; act = 1; } else { q.neck = .5; if (t > 2.2) end(.6); } if (act) touch('peck', [0], .6, M.brk.head ? .7 : 1); break;
    case 'dart': { const two = M.rage > 0; q.wing = 1; if (t < .85) { q.flap = .75; q.neck = -.35; q.pitch = -.2; turn = clamp(df * 5, -3, 3); glow = 1.4; if (t > .12 && t < .45) sp = -6; } else { k = 24; q.flap = -.5; if (!M.did) { M.did = 1; volley(); } if (two && t > 1.15 && t < 1.4) q.flap = .75; if (two && t > 1.4 && M.did === 1) { M.did = 2; volley(); } if (t > (two ? 2.4 : 2)) end(.6); } break; }
    case 'gust': q.wing = 1; if (t < 1) { k = 20; q.flap = Math.sin(t * 22) * .6; q.pitch = -.15; q.neck = .3; turn = clamp(df * 3, -2, 2); glow = 1.3; } else { q.flap = -.35; if (!M.did) { M.did = 1; twister(); } if (t > 2.3) end(.7); } break;
    case 'dive': q.wing = 1; if (t < 1.35) { k = 14; q.flap = Math.sin(t * 16) * .55; q.pitch = -.15; turn = clamp(df * 5, -3, 3); glow = 1.4; M.y = ease(clamp((t - .15) / .7, 0, 1)) * 4.6; const d = Math.min(Math.hypot(P.x - M.x, P.z - M.z), 16); M.tx = M.x + Math.sin(to) * d; M.tz = M.z + Math.cos(to) * d; M.sx = M.x; M.sz = M.z; ring.visible = t > .4; ring.position.set(M.tx, .06, M.tz); ring.scale.setScalar(2.4); } else if (t < 1.8) { k = 20; if (!M.did) { M.did = 1; hiss(400, 1500, .45, .6); } const e = (t - 1.35) / .45; M.x = lerp(M.sx, M.tx, e); M.z = lerp(M.sz, M.tz, e); M.y = 4.6 * (1 - e * e); q.pitch = .75; q.wing = .35; q.neck = .2; if (e > .6) touch('dive', [0, 1], .5); } else { if (M.did === 1) { M.did = 2; M.y = 0; ring.visible = false; SFX.slam(); shake = .4; shock(M.x, M.z, 3); } q.h = -.55; q.neck = .7; q.wing = .5; if (t > (M.brk.tail ? 3.8 : 3.1)) end(.6); } break;
    // --- ヒスイビレ ---
    case 'gulp': { const A = .7, B = A + (M.rage > 0 ? 1.4 : 1.9), C = B + .55, D = C + .42; M.under = t > .45 && t < C ? 1 : 0;
      if (t < A) { q.pitch = .3; q.neck = .5; M.y = -2 * ease(t / A); if (Math.random() < dt * 40) burst(V(M.x + rnd(-1.4, 1.4), .1, M.z + rnd(-2, 2)), 0x7a5a3c, 2, 4); }
      else if (t < B) { M.y = -2; glow = 1; turn = clamp(df * 6, -5, 5); const d = Math.hypot(P.x - M.x, P.z - M.z); sp = Math.min(8.5, d * 3); if (Math.random() < dt * 45) burst(V(M.x, .1, M.z), 0x7a5a3c, 2, 3.5); }
      else if (t < C) { glow = 1.5; M.y = damp(M.y, -3.6, 8, dt); if (!M.ph) { M.ph = 1; SFX.warn(); } ring.visible = true; ring.position.set(M.x, .06, M.z); ring.scale.setScalar(2.8 * Math.min(1, (t - B) * 4)); if (Math.random() < dt * 60) burst(V(M.x + rnd(-2, 2), .1, M.z + rnd(-2, 2)), 0x7a5a3c, 1, 5); }
      else if (t < D) { const e = (t - C) / (D - C); k = 30; M.y = lerp(-3, 2.3, 1 - (1 - e) ** 2); q.pitch = -1.15; q.jaw = e < .6 ? .95 : 0; q.neck = -.4; if (!M.did) { M.did = 1; ring.visible = false; SFX.slam(); shake = .5; shock(M.x, M.z, 3.4); for (let i = 0; i < 10; i++) burst(V(M.x, .2, M.z), 0x7a5a3c, 3, 8, .22); } if (!M.tc && e > .08 && e < .8 && near(2.8) && (hurt('gulp', M.x, M.z, M.brk.head ? .7 : 1) || (P.s === 'dodge' && P.inv > 0))) M.tc = 1; }
      else { M.y = Math.max(0, M.y - 13 * dt); q.pitch = M.y > 0 ? -.3 : 0; if (M.y <= 0 && M.did === 1) { M.did = 2; SFX.slam(); shake = .4; shock(M.x, M.z, 3); } q.h = M.did > 1 ? -.35 : 0; q.neck = .3; q.jaw = .25; if (t > D + (M.brk.tail ? 2.9 : 2)) end(.6); } break; }
    case 'spit': if (t < .85) { const w = ease(t / .85); q.pitch = -.35 * w; q.neck = -.7 * w; q.jaw = .8 * w; q.z = -.4 * w; q.h = .15; turn = clamp(df * 4, -2.5, 2.5); glow = 1.4; } else { k = 26; q.pitch = .15; q.neck = .3; q.jaw = .6; q.z = .3; if (!M.did) { M.did = 1; spitOut(); } if (t > 2.4) end(.6); } break;
    case 'spin': if (t < .8) { const w = ease(t / .8); q.z = -.8 * w; q.h = -.3 * w; q.jaw = .85 * w; q.roll = -.5 * w; q.neck = -.2; turn = clamp(df * 4, -2.6, 2.6); glow = 1.3; } else if (t < 1.5) { const e = (t - .8) / .7; k = 20; M.rl = e * 12.566; act = 1; sp = 13; q.jaw = .1; q.h = .25; q.z = .4; turn = clamp(df, -.4, .4); if (!M.did) { M.did = 1; hiss(300, 1200, .6, .8); } touch('spin', [0, 1], .4); if (Math.random() < dt * 50) burst(V(M.x, .3, M.z), 0x7a5a3c, 2, 5); } else { M.rl = 0; q.h = -.35; q.jaw = .3; q.ny = Math.sin(t * 6) * .3; if (t > 2.9) end(.7); } break;
    case 'wave': if (t < .95) { const w = ease(t / .95); q.pitch = -.5 * w; q.h = .45 * w; q.neck = -.3 * w; q.tu = .1; turn = clamp(df * 4, -2.6, 2.6); glow = 1.4; } else { k = 26; q.pitch = .2; q.h = -.45; q.neck = .3; if (!M.did) { M.did = 1; SFX.slam(); shake = .4; shock(M.x, M.z, 3.4); if (M.rage > 0) { mudWave(-.35); mudWave(.35); } else mudWave(); } if (t > 2.5) end(.6); } break;
    // --- コハクヅノと、共通の動き ---
    case 'idle':
      if (tut) { q.ny = clamp(df, -.7, .7); if (tut.s === 6) { turn = clamp(ang(to + Math.PI - M.yaw) * 5, -5, 5); sp = 8; break; } if (!tut.s) { q.neck = .75; break; } if (Math.abs(df) > .2) turn = Math.sign(df) * 2.4; if (!near(3.6)) sp = 3.4; else if (near(2.7)) sp = -3; M.cd -= dt; if (tut.s === 2 && !tut.ok && M.cd <= 0 && near(4) && Math.abs(df) < .35 && !['down', 'dodge'].includes(P.s)) start('bite'); break; }
      if (M.calm) { q.neck = mode === 'hunt' ? .75 + Math.sin(T * 2) * .06 : Math.sin(T * .9) * .12; q.ny = mode === 'hunt' ? 0 : Math.sin(T * .5) * .3; if (mode === 'hunt' && near(8.5)) wake(); break; }
      M.cd -= dt; if (M.hp < M.mhp * M.rageAt && !M.weak && M.rage <= 0) { M.rageAt -= .28; M.rage = 24; M.s = 'roar'; M.t = 0; SFX.roar(M.sp); shake = .5; say('獣が怒った！', 1.6); break; }
      q.ny = clamp(df, -.7, .7); if (Math.abs(df) > .25) { turn = Math.sign(df) * 1.7; sp = 1.1; } if (!near(5) && Math.abs(df) < .9) sp = 3.1; if (M.cd <= 0 && !['faint', 'down'].includes(P.s) && !won) { const c = choose(); if (c) start(c); } break;
    case 'roar': k = 9; q.neck = t < .3 ? .5 : -.75; q.pitch = -.12; q.jaw = t > .3 ? .75 : 0; q.ny = Math.sin(t * 30) * .05; glow = 1; if (t > 1.5) { M.s = 'idle'; M.cd = .3; } break;
    case 'bite': if (t < .7) { const w = ease(Math.min(1, t / .55)); q.neck = -.75 * w; q.pitch = -.14 * w; q.jaw = .75 * w; q.z = -.6 * w; q.h = -.12 * w; turn = clamp(df * 3, -1.4, 1.4); glow = 1.1; } else if (t < .98) { k = 26; k = 34; q.neck = .8; q.jaw = t < .84 ? .8 : -.05; q.pitch = .2; q.z = .45; sp = 5; act = 1; } else { q.neck = .6; q.z = .2; q.roll = Math.sin(t * 11) * .05; if (t > 1.9) end(.6); } if (act) touch('bite', [0], .75); break;
    case 'charge': { const w = M.ph ? .5 : 1.05; if (t < w) { q.neck = .55 + Math.sin(t * 9) * .16; q.pitch = .1 + Math.sin(t * 9) * .04; q.h = -.24; q.z = -.55 * Math.min(1, t * 2); turn = clamp(df * 4, -2.4, 2.4); glow = 1.4; M.walk += dt * 6; if (Math.random() < dt * 8) burst(M.zones[3].p.clone().setY(.1), 0xa99a70, 3, 3); } else if (t < w + 1.35) { if (!M.did) { M.did = 1; SFX.step(); } act = 1; q.neck = .7; sp = 14; k = 12; glow = 1.4; turn = clamp(df, -.35, .35); touch('charge', [0, 1], M.brk.head ? .1 : .45, M.brk.head ? .7 : 1);
      const hx = M.x + Math.sin(M.yaw) * 3, hz = M.z + Math.cos(M.yaw) * 3, i = rocks.findIndex(r => Math.hypot(r.x - hx, r.z - hz) < r.r + .9); if (i >= 0) { const r = rocks[i]; burst(V(r.x, 1.2, r.z), 0x8d9994, 40, 8, .3); sc.remove(r.o); rocks.splice(i, 1); M.s = 'stuck'; M.t = 0; SFX.slam(); SFX.crack(); shake = .6; say('岩にぶつかって目を回した！', 1.8); } else if (Math.hypot(hx, hz) > AR + 1) M.t = w + 1.35; }
      else { q.neck = .1; sp = Math.max(0, 6 - (t - w - 1.35) * 12); if (t > w + 1.7 && M.rage > 0 && !M.ph) { M.ph = 1; M.t = 0; M.did = 0; M.tc = 0; SFX.warn(); } else if (t > w + 2.3) end(.7); } break; }
    case 'tail': if (t < .9) { const w = ease(Math.min(1, t / .75)); M.yaw = M.y0 - w * .45; q.tail = -.5 * w; q.tu = .16 * w; q.roll = .16 * w; q.ny = .7 * w; q.h = -.25 * w; glow = 1.2; } else if (t < 1.45) { k = 30; const u = (t - .9) / .55, e = 1 - (1 - u) ** 1.35; M.yaw = M.y0 - .45 + e * 6.733; q.roll = -.18; q.h = -.1; q.tail = .28; q.tu = -.06; act = 1; if (!M.did) { M.did = 1; hiss(300, 900, .5, .6); } touch('tail', M.brk.tail ? [7] : [7, 8, 9], .3); } else { M.yaw = M.y0; q.tail = .1; if (t > 2.4) end(.7); } break;
    case 'slam': if (t < .85) { q.h = -.7; q.pitch = -.15; q.neck = -.2; turn = clamp(df * 4, -2.5, 2.5); glow = 1.2; const d = Math.min(Math.hypot(P.x - M.x, P.z - M.z), 15); M.tx = M.x + Math.sin(to) * d; M.tz = M.z + Math.cos(to) * d; M.sx = M.x; M.sz = M.z; ring.visible = true; ring.position.set(M.tx, .06, M.tz); ring.scale.setScalar(4.3 * Math.min(1, t * 2)); } else if (t < 1.6) { const e = (t - .85) / .75; M.x = lerp(M.sx, M.tx, e); M.z = lerp(M.sz, M.tz, e); M.y = Math.sin(e * 3.1416) * 3.6; q.pitch = e < .5 ? -.35 : .25; q.neck = -.3; k = 12; } else { if (!M.did) { M.did = 1; M.y = 0; ring.visible = false; SFX.slam(); shake = .6; shock(M.x, M.z, 4.6); for (let i = 0; i < 12; i++) burst(V(M.x + Math.sin(i / 2) * 2.4, .1, M.z + Math.cos(i / 2) * 2.4), 0xa99a70, 2, 4, .2); if (near(4.3)) hurt('slam', M.x, M.z); } M.y = 0; q.h = t < 1.9 ? -.6 : -.1; if (t > 2.8) end(.6); } break;
    case 'stuck': q.neck = .5 + Math.sin(t * 5) * .15; q.ny = Math.sin(t * 3.2) * .4; q.h = -.4; glow = 0; if (t > 3.6) end(.4); break;
    case 'down': k = 8; q.roll = M.side * 1.25; q.h = LIE[M.sp]; q.neck = .3; glow = 0; q.tail = Math.sin(T * 9) * .3; if (t > M.dur) end(.4); break;
    case 'dead': k = 4; q.roll = 1.35; q.h = LIE[M.sp] - .08; q.neck = .4; q.jaw = .4; glow = 0; break;
  }
  M.yaw += turn * dt; if (sp) { M.x += Math.sin(M.yaw) * sp * dt; M.z += Math.cos(M.yaw) * sp * dt; } const rr = Math.hypot(M.x, M.z); if (rr > AR - 2) { M.x *= (AR - 2) / rr; M.z *= (AR - 2) / rr; } if (M.s !== 'charge') rocks.forEach(r => { const dx = M.x - r.x, dz = M.z - r.z, d = Math.hypot(dx, dz); if (d < 3.2 && d > .01 && M.y < 1) { M.x = r.x + dx / d * 3.2; M.z = r.z + dz / d * 3.2; } });
  if (M.weak && sp) q.roll += Math.sin(M.walk) * .09; const o = M.q; for (const n in q) o[n] = damp(o[n], q[n], k, dt); M.glow = damp(M.glow, glow, 8, dt); M.am.emissiveIntensity = M.drain > 0 ? 0 : M.glow; M.flash = (M.flash || 0) - dt0; M.hide.emissive.setHex(M.flash > 0 ? 0x30140a : M.rage > 0 ? 0x1c0502 : 0);
  M.g.position.set(M.x + (M.flash > 0 && !calm ? rnd(-.05, .05) : 0), M.y, M.z); M.g.rotation.y = M.yaw; const pw = M.walk; M.walk += (sp + Math.abs(turn) * .8) * dt * (sp > 6 ? .95 : 1.5); if (sp && M.y === 0 && Math.floor(pw / 3.1416) !== Math.floor(M.walk / 3.1416) && mode === 'hunt') { SFX.step(); if (near(8)) shake = Math.max(shake, .06); }
  if (M.wings) M.wings.forEach(w => { w.w.rotation.set(0, w.s * 1.25 * (1 - o.wing), w.s * (o.flap - .25 * (1 - o.wing))); w.o.rotation.set(0, w.s * .5 * (1 - o.wing), w.s * o.flap * .7); });
  M.b.position.y = M.by + o.h + Math.sin(T * 2) * .03; M.b.position.z = o.z; M.b.rotation.set(o.pitch, 0, o.roll + (M.rl || 0)); M.neck.rotation.set(o.neck * .7, o.ny, 0); M.head.rotation.x = o.neck * .5; M.jaw.rotation.x = o.jaw; M.tail.forEach((s, i) => { if (s !== M.cutO) s.rotation.set(o.tu * (i ? 1 : -2), o.tail + Math.sin(T * 2 - i * .7) * .05, 0); });
  const amp = clamp(sp / 5 + Math.abs(turn) * .2, 0, 1) * .6, fold = Math.max(0, -o.h); M.legs.forEach((l, i) => { const f = M.walk + (i === 0 || i === 3 ? 0 : 3.1416), air = M.y > .2 ? .6 : 0; l.rotation.set(Math.sin(f) * amp - fold * .75 + (i < 2 ? -air : air) - o.pitch, 0, (i % 2 ? 1 : -1) * fold * .3); l.k.rotation.x = Math.max(0, Math.cos(f)) * amp * 1.1 + fold * 1.35 + air * .5; });
  if (M.cutO && M.cv) { M.cv.y -= 18 * dt0; M.cutO.position.addScaledVector(M.cv, dt0); M.cutO.rotation.y += dt0 * 4; if (M.cutO.position.y < .35) { M.cutO.position.y = .35; M.cutO.rotation.x = 0; M.cutO.rotation.z = 0; M.cv = null; SFX.step(); } }
  zoneUp();
}
const end = c => { M.s = 'idle'; M.t = 0; M.cd = rnd(c * 1.2, c * 2.4) * (M.sp === 'bird' ? 1.5 : 1) * (M.rage > 0 ? .6 : 1); };
function touch(kind, ids, ex, mul = 1) { if (M.tc) return; for (const i of ids) { const z = M.zones[i]; if (z.gone) continue; if (Math.hypot(z.p.x - P.x, z.p.z - P.z) < z.r + ex + .3) { if (hurt(kind, M.x, M.z, mul) || (P.s === 'dodge' && P.inv > 0)) M.tc = 1; return; } } }

// ===== 表示 =====
let msgT = 0; function say(t, d = 1.4) { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = d; }
const dms = Array.from({ length: 10 }, () => { const e = document.createElement('div'); e.className = 'dm'; $('hud').appendChild(e); return { e, t: 1, p: V() }; }); let di = 0;
function pop(n, p, c, s) { const d = dms[di++ % 10]; d.t = 0; d.p.copy(p); d.p.x += rnd(-.4, .4); d.e.textContent = n; d.e.style.color = c; d.e.style.fontSize = s + 'px'; }
const slotB = [0, 1, 2].map(i => $('t' + i));
const HINTS = [[1, '左側をなぞって歩く（PCはWASD）'], [7, '「斬る」を続けて押すと3連撃、長押しでため斬り'], [14, '角や尾が光ったら合図。当たる瞬間によけると、技を吸収できる'], [24, '技のボタンを押すと構える。そのまま斬ると、技を乗せた一撃になる'], [33, '構えた技のボタンをもう一度押すと、離れた所から撃てる'], [42, '技のボタンを長押しすると、剣に纏える（攻撃を受けると消える）'], [51, 'ため斬りは、剣が光った瞬間に離すと「ぴったり」で特大'], [60, '突進を大岩に誘うと、目を回して動けなくなる']];
let last = {}; const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function hud(dt) {
  $('hp').children[1].style.transform = `scaleX(${P.hp / 100})`; $('hp').children[0].style.transform = `scaleX(${P.lag / 100})`; $('st').firstChild.style.transform = `scaleX(${clamp(P.st / 100, 0, 1)})`;
  if (last.info !== faint) { last.info = faint; $('info').innerHTML = '残り' + Array.from({ length: CFG.faints }, (_, i) => `<i class="${i < CFG.faints - faint ? '' : 'no'}"></i>`).join(''); }
  put('fN', `${BS().name} ★${M.star}`); put('fA', BS().part[0]); put('fB', BS().part[1]); $('fA').className = M.brk.head ? 'off' : ''; $('fB').className = M.brk.tail ? 'off' : ''; const md = M.weak ? '弱っている' : M.rage > 0 ? '怒り' : ''; $('fS').hidden = !md; $('fS').className = M.weak ? 'w' : ''; if (md) put('fS', md); const s = Math.max(0, Math.ceil(left)); put('clock', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); put('potN', P.pot); $('pot').style.opacity = P.pot ? 1 : .4; $('dod').style.opacity = P.st < 12 ? .4 : 1;
  const c = P.s === 'chg' ? clamp(P.t / WP().chargeT / (WP().charge.length - 1), 0, 1) : 0; $('chg').style.background = c > .08 ? `conic-gradient(${['#fff', '#ffe08a', '#ffc04d', '#ff7a59'][P.chg]} ${c * 360}deg,#0004 0)` : 'none';
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0; $('red').style.opacity = Math.max(P.hp < 30 && P.hp > 0 ? .35 + Math.sin(T * 5) * .12 : 0, $('red').style.opacity - dt * 1.6);
  tutHud(); const el = CFG.time - left, sh = S.tut === 1 ? 42 : 0, h = tut ? (TUT[tut.s] ? [0, tut.ok ? 'いいぞ！' : TUT[tut.s].say()] : null) : S.hv !== 4 ? HINTS.filter(x => el > x[0] - sh && el < x[0] - sh + 6 && x[0] > sh)[0] : null; // 練習を終えた人には、まだ教えていないことだけ出す
  $('hint').hidden = !h; if (h) put('hint', h[1]);
  slotB.forEach((b, i) => { const k = P.slots[i] || '', own = i === 0 && P.own, key = k + own + (own && !k ? P.oc : ''); if (b.key !== key) { b.key = key; b.firstChild.textContent = k ? SN[k] : own ? `${SN[own]}\nあと${CFG.tech.back - P.oc}` : ''; b.classList.toggle('own', !!own); b.classList.toggle('has', !!k); b.classList.remove('rdy'); b.style.setProperty('--c', k || own ? css(k || own) : '#fff'); b.setAttribute('aria-label', k ? AN[k] : own ? `${AN[own]} あと${CFG.tech.back - P.oc}回吸収で戻る` : `技の空き${i + 1}`); } });
  slotB.forEach((b, i) => b.classList.toggle('rdy', P.ready === i)); const rk = P.slots[P.ready] || ''; if (last.rk !== rk) { last.rk = rk; $('atkN').textContent = rk ? `${SN[rk]}斬り` : '斬る'; $('atk').classList.toggle('arm', !!rk); rk ? $('atk').style.setProperty('--fill', css(rk)) : $('atk').style.removeProperty('--fill'); }
  $('wear').hidden = !P.wear; if (P.wear) { $('wear').style.color = css(P.wear.k); put('wearN', `剣に${AN[P.wear.k]}`); $('wearB').style.transform = `scaleX(${P.wear.t / CFG.tech.wearT})`; }
  dms.forEach(d => { if (d.t > .9) { d.e.style.opacity = 0; return; } d.t += dt; const v = d.p.clone(); v.y += .4 + d.t * 1.4; v.project(cam); d.e.style.opacity = v.z < 1 ? clamp((.9 - d.t) * 4, 0, 1) : 0; d.e.style.transform = `translate(${(v.x + 1) * W / 2}px,${(1 - v.y) * H / 2}px) translate(-50%,-50%) scale(${d.t < .08 ? 1.5 : 1})`; });
}
function camera(dt) {
  if (mode === 'title' || mode === 'camp' || mode === 'res') { const a = Math.sin(T * .12) * .5 + M.yaw + .75, r = M.sp === 'bird' ? 9.5 : 9; cam.position.set(M.x + Math.sin(a) * r, 2.3, M.z + Math.cos(a) * r); cam.lookAt(M.x, M.sp === 'fin' ? 1.5 : 2, M.z); cam.setViewOffset(W, H, -W * .2, 0, W, H); camera.off = 1; return; } // 選ぶ画面では、獣を右に寄せて見せる
  if (camera.off) { camera.off = 0; cam.clearViewOffset(); }
  camT -= dt; const dx = M.x - P.x, dz = M.z - P.z, d = Math.hypot(dx, dz); if (camT < 0 && d > 1.5) { const a = ang(Math.atan2(dx, dz) - camYaw); if (Math.abs(a) > .12) camYaw += clamp(a * 2.6, -2.3, 2.3) * dt * (tut ? 1.4 : clamp((d - 1.5) / 4, .15, 1)); }
  const r = 7.4 + clamp(d - 6, 0, 8) * .12, f = clamp(d * .28, 0, 2.6); const p = V(P.x - Math.sin(camYaw) * r, 3.9, P.z - Math.cos(camYaw) * r), l = V(P.x + Math.sin(camYaw) * f, 1.5, P.z + Math.cos(camYaw) * f);
  const mx = M.x - P.x, mz = M.z - P.z, back = -(mx * Math.sin(camYaw) + mz * Math.cos(camYaw)), side = Math.abs(mx * Math.cos(camYaw) - mz * Math.sin(camYaw)); camera.up = damp(camera.up || 0, back > .4 && side < 3.4 ? 5.5 : d < 3 ? 1.6 : 0, 5, dt); p.y += .4 + camera.up; camera.air = damp(camera.air || 0, Math.max(0, M.y), 6, dt); l.y += camera.air * .55; p.x -= Math.sin(camYaw) * camera.air * .7; p.z -= Math.cos(camYaw) * camera.air * .7; // 獣が飛んだら、引いて見上げる
  camera.kick = damp(camera.kick || 0, 0, 9, dt); const fv = 50 - (calm ? 0 : camera.kick * 4.5); if (Math.abs(cam.fov - fv) > .02) { cam.fov = fv; cam.updateProjectionMatrix(); } // 強く当たると、一瞬だけ寄る
  if (camera.cut) { cam.position.copy(p); camera.l = l; camera.cut = 0; } const e = 1 - Math.exp(-9 * dt); cam.position.lerp(p, e); camera.l.lerp(l, e); cam.lookAt(camera.l); shake = Math.max(0, shake - dt * 1.3); if (shake && !calm) { cam.position.x += rnd(-1, 1) * shake * .3; cam.position.y += rnd(-1, 1) * shake * .3; }
}

// ===== 練習：子どもの獣を相手に、歩く→斬る→よけて吸収→合わせ技→撃つ→纏う を1つずつ（約1分） =====
let tut = null; // s=何番目か、hold=時間を止めて「よける」を待っている、ok=できたあとの一呼吸
const slotAt = () => P.slots.findIndex(k => k), TUT = [
  { say: () => '左側をなぞって、獣に近づこう', at: () => 'stick', ok: () => near(5) },
  { say: () => `「斬る」を続けて押そう（${Math.min(3, P.hits)}/3）`, at: () => 'atk', ok: () => P.hits > 2 },
  { say: () => tut.hold ? '今だ！「よける」を押そう' : P.took ? 'もう一度。かみつかれる瞬間に「よける」' : '獣が頭を引いたら、かみつく合図。よく見て…', at: () => tut.hold || (P.took === 1 && M.s === 'bite' && M.t > .5) ? 'dod' : '', ok: () => P.took > 1 },
  { say: () => P.ready < 0 ? '吸収した技のボタンを押して、構えよう' : '獣に向かって、そのまま斬ろう', at: () => P.ready < 0 ? 't' + slotAt() : 'atk', ok: () => P.log.syncN > 0 },
  { say: () => P.ready < 0 ? '次は撃つ。技のボタンを押して構えよう' : '同じボタンをもう一度押すと、撃てる', at: () => 't' + slotAt(), ok: () => shots.some(s => !s.fx) },
  { say: () => P.wear ? '纏っている間は、斬るたびに技の力が乗る。斬ろう' : '最後は纏う。技のボタンを長押ししよう', at: () => P.wear ? 'atk' : 't' + slotAt(), ok: () => P.log.wear > 0 },
];
function practice() { startHunt(1); while (rocks.length) sc.remove(rocks.pop().o); tut = { s: 0, hold: 0, ok: 0, t: 0 }; M.z = 0; P.z = 10; say('練習', 1.4); $('hud').dataset.s = 0; }
function tutUp(rd) { // 返り値＝時間の進む速さ
  if (!tut) return 1; left = CFG.time; tut.t += rd; P.st = Math.max(P.st, 60); if (tut.s === 6) { if ((tut.ok -= rd) <= 0) tutEnd(); return 1; }
  if (tut.ok) { if ((tut.ok -= rd) <= 0) { tut.ok = 0; tut.s++; P.ready = -1; P.slot = null; P.q = 0; M.cd = 1; $('hud').dataset.s = tut.s; if (tut.s === 5) P.wear = null; if (tut.s === 6) { S.tut = 1; save(); tut.ok = 2.6; say('見事！ これで狩りに出られる', 2.6); SFX.just(); } } return 1; }
  if (tut.s > 2 && !P.wear && !shots.length && slotAt() < 0) { P.slots.push('bite'); SFX.ready(); } // 技を使い切ったら補う
  if (TUT[tut.s].ok()) { tut.ok = tut.s ? 1.1 : .3; SFX.up(tut.s ? 3 : 1); return 1; }
  if (tut.s === 2 && P.s === 'down') tut.miss = 1; const bite = tut.s === 2 && M.s === 'bite' && !M.tc && M.t < .98;
  if (tut.hold) { if (P.s !== 'dodge') return 0; tut.hold = 0; } else if (bite && (!P.took || tut.miss) && M.t > .66 && near(4.6) && !['down', 'dodge'].includes(P.s)) { tut.hold = 1; return 0; } // 1回目と、失敗した次は、時間を止めて待つ
  if (bite && M.t > .5 && P.s === 'dodge' && P.jd && P.inv > 0 && near(6)) { hurt('bite', M.x, M.z); M.tc = 1; } // 練習では少し早めでも吸収できる
  return bite && P.took === 1 && M.t > .4 ? .35 : 1; // 2回目はゆっくり
}
function tutEnd() { tut = null; mode = 'res'; resT = 0; dropStick(); $('msg').style.opacity = 0; $('resT').textContent = '練習おわり'; $('resP').textContent = '技は3つまで持てる。大きな獣は、突進や尾も使ってくる。どの技も、当たる瞬間によければ自分のものになる。'; $('loot').innerHTML = $('pick').innerHTML = $('pickT').textContent = ''; $('resHunt').hidden = false; show('res'); }
const TIPS = ['stick', 'atk', 'dod', 't0', 't1', 't2'];
function tutHud() { const at = tut && !tut.ok && TUT[tut.s] ? TUT[tut.s].at() : ''; TIPS.forEach(i => $(i).classList.toggle('tip', i === at)); $('hud').classList.toggle('tut', !!tut); $('tSkip').hidden = !tut; }

// ===== 進行 =====
const SCR = ['title', 'camp', 'res', 'pz', 'hud']; const show = (...a) => SCR.forEach(i => $(i).hidden = !a.includes(i));
function startHunt(baby) { tut = null; clearTech(); if (!baby && S.tech.includes(S.bring)) { P.own = S.bring; P.slots = [P.own]; } equip(); buildBeast(baby ? 1 : S.star, baby); setRocks(); M.calm = 1; Object.assign(P, { hits: 0, x: 0, z: 13, yaw: Math.PI, s: 'move', t: 0, hp: 100, lag: 100, st: 100, pot: CFG.potions, inv: 0, q: 0, chg: 0, took: 0, got: [], log: { cast: 0, sync: 0, wear: 0, just: 0, syncN: 0 }, combo: 0 }); M.z = -3; M.yaw = 2.2; left = CFG.time; faint = 0; won = 0; endT = 0; slow = stop = shake = 0; ring.visible = false; camYaw = Math.PI; camera.cut = 1; last = {}; dropStick(); I.atk = 0; mode = 'hunt'; $('hud').style.setProperty('--ac', BS().col); $('ban').classList.remove('go2'); show('hud'); if (!baby) say(`${BS().name}を狩れ`, 2); }
function finish(w, why) { endT = w ? 4.6 : 2.6; finish.r = { w, why }; }
function result() {
  mode = 'res'; dropStick(); $('resHunt').hidden = true; resT = finish.r.w ? 2.4 : 5; if (!finish.r.w) SFX.lose(); ring.visible = false; $('red').style.opacity = 0; $('msg').style.opacity = 0; let fresh = 0; const { w, why } = finish.r, got = [], add = (k, n, r) => { S.m[k] += n; got.push([MAT[k], n, r]); };
  $('hud').style.setProperty('--ac', BS().col); S.hv = 4; if (w) { S.n++; const [m0, m1, m2] = BS().mats, op = BS().open; add(m0, 3 + M.star, '狩猟の報酬'); if (M.brk.head) add(m1, M.star > 2 ? 2 : 1, BS().got[0]); if (M.brk.tail) add(m2, M.star > 2 ? 2 : 1, BS().got[1]); if (M.star > 1) add('core', M.star - 1, '★2以上の主から'); if (S[op] === M.star && S[op] < 5) { S[op]++; fresh = S[op]; } } else if (M.mhp - M.hp > M.mhp * .3) add(BS().mats[0], 2, '落ちていたもの');
  save(); const s = Math.round(CFG.time - left); $('resT').textContent = w ? '狩猟成功' : '狩猟失敗'; $('resP').textContent = w ? `かかった時間 ${Math.floor(s / 60)}分${s % 60}秒${fresh ? `。★${fresh}の${BS().name}に挑めるようになった` : ''}` : `${why}。獣の体力は残り${Math.ceil(M.hp / M.mhp * 100)}%だった`;
  $('loot').innerHTML = got.map(g => `<li><span>${g[0]}<small>${g[2]}</small></span><b>+${g[1]}</b></li>`).join('');
  const can = w ? P.got.filter(k => !S.tech.includes(k)) : []; $('pickT').textContent = can.length ? '持ち帰る技を1つ選ぶ' : w ? (P.got.length ? '吸収した技は、もう全部持っている' : '技を吸収して勝つと、1つ持ち帰れる') : ''; $('pick').innerHTML = can.map(k => `<button class="gem" id="p-${k}" data-t="${k}" style="--c:${css(k)}">${AN[k]}</button>`).join(''); show('res');
}
$('pick').onclick = e => { const k = e.target.dataset.t; if (!k || S.tech.includes(k)) return; audio(); S.tech.push(k); S.bring = k; save(); SFX.just(); $('pickT').textContent = `${AN[k]}を持ち帰った。次の狩りに持ち込む`; $('pick').innerHTML = ''; };
// ===== 野営地 =====
const TD = { bite: '前へ飛んで、かみつく', tail: 'まわりをなぎ払う', charge: '遠くまで一直線。当たると転ばせる', slam: '獣の真上に落ちる', peck: '前へ飛んで、つつく', dart: '速い矢がまっすぐ飛ぶ', gust: '獣を追いかけて、何度も当たる', dive: '真上から落ちて転ばせる', gulp: '獣の真下から食い上げ、転ばせる', spit: '弾がまっすぐ飛ぶ', spin: '回りながら突き進む', wave: '泥の波が地面を走る' },
  TW = { part: '部位が壊れやすい', reach: '遠くまで届く', step: '踏み込みが伸びる', trip: '転ばせやすい' };
let tab = 'prey', see = 'bite';
const TABS = { prey: 'tabPrey', forge: 'tabForge', tech: 'tabTech', misc: 'tabMisc' };
function campDraw() {
  const B = BEAST[S.bs], has = k => S.tech.includes(k); $('camp').dataset.tab = tab; $('camp').style.setProperty('--ac', B.col); for (const k in TABS) { $(TABS[k]).hidden = k !== tab; $('k-' + k).className = k === tab ? 'on' : ''; }
  $('gear').textContent = `${WP().name}${S.bring ? `・${AN[S.bring]}` : ''} で ${B.name} ★${Math.min(S.star, S[B.open])} へ`;
  // 獲物
  $('prey').innerHTML = Object.keys(BEAST).map(b => `<button id="b-${b}" data-b="${b}" class="${S.bs === b ? 'on' : ''}" aria-pressed="${S.bs === b}"><i style="--c:${BEAST[b].col}"></i>${BEAST[b].name}</button>`).join('');
  $('pName').textContent = B.name; $('pNote').textContent = B.note; $('pPart').innerHTML = `<b>壊せる所</b>${B.part.map(p => `<span>${p}</span>`).join('')}`; $('pTech').innerHTML = `<b>奪える技</b>${B.tech.map(k => `<span class="${has(k) ? 'has' : ''}" style="--c:${css(k)}">${AN[k]}</span>`).join('')}`;
  const op = S[B.open]; if (S.star > op) S.star = op; $('star').innerHTML = Array.from({ length: op }, (_, i) => `<button id="s-${i + 1}" data-s="${i + 1}" class="${S.star === i + 1 ? 'on' : ''}">★${i + 1}</button>`).join('');
  // 鍛冶
  const card = (k, n, ic, c, note, f, wp) => { const l = S[k], nd = need[k](l), max = l >= 6, ok = !max && Object.keys(nd).every(m => S.m[m] >= nd[m]), on = wp && S.wp === wp; return `<div class="${on ? 'on' : ''}" style="--c:${c}"><h3><svg aria-hidden="true"><use href="#${ic}"/></svg>${n}</h3><div class="pips" role="img" aria-label="${l}段">${Array.from({ length: 6 }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div><small>${note}</small><span class="up">${f(l)}${max ? '（最大）' : ` → ${f(l + 1).replace(/^\D+/, '')}`}</span><ul>${max ? '' : Object.keys(nd).filter(m => nd[m]).map(m => `<li class="${S.m[m] >= nd[m] ? 'ok' : ''}">${MAT[m]}<b>${S.m[m]}/${nd[m]}</b></li>`).join('')}</ul><span class="bt">${wp ? `<button class="sub" id="e-${wp}" data-e="${wp}" ${on ? 'disabled' : ''}>${on ? '装備中' : '持つ'}</button>` : ''}<button class="go" id="f-${k}" data-k="${k}" ${ok ? '' : 'disabled'}>鍛える</button></span></div>`; };
  const pw = l => `威力 ${Math.round(100 * CFG.wUp ** (l - 1))}`, W2 = CFG.weapon; $('forge').innerHTML = card('w', W2.gs.name, 'i-sword', '#ffb02e', W2.gs.note, pw, 'gs') + card('w2', W2.ds.name, 'i-twin', '#7fb1ff', W2.ds.note, pw, 'ds') + card('a', '獣鱗のよろい', 'i-armor', '#ff9d7d', '受ける傷を減らす', l => `被害 ${Math.round(100 * CFG.aUp ** (l - 1))}%`) + card('c', '翡翠の護符', 'i-charm', '#35d9a0', '吸収した技を強くする', l => `技の威力 ${Math.round(100 * CFG.cUp ** (l - 1))}`);
  // 技
  $('techs').innerHTML = Object.values(BEAST).flatMap(b => b.tech).map(k => `<button id="q-${k}" data-t="${k}" style="--c:${css(k)}" class="gem ${has(k) ? 'has' : ''} ${S.bring === k ? 'on' : ''} ${see === k ? 'see' : ''}">${AN[k]}</button>`).join('');
  const ow = Object.values(BEAST).find(b => b.tech.includes(see)); $('techD').innerHTML = `<h2 style="color:${css(see)}">${AN[see]}</h2><dl><dt>撃つ</dt><dd>${TD[see]}</dd><dt>纏う</dt><dd>${TW[TR[see]]}</dd><dt>持ち主</dt><dd>${ow.name}</dd></dl>${has(see) ? `<button class="${S.bring === see ? 'sub' : 'go'}" id="bring">${S.bring === see ? '置いていく' : '狩りに持ち込む'}</button><p style="font-size:13px;margin-top:6px">使うと、${CFG.tech.back}回吸収するまで戻らない</p>` : '<p style="margin-top:10px">吸収して勝つと、持ち帰れる</p>'}`;
}
const stage = () => { buildBeast(S.star); M.calm = 1; M.z = 0; }; // 選んだ獣を後ろに立たせる
function camp() { if (tut && !S.tut) { S.tut = 2; save(); } tut = null; clearTech(); mode = 'camp'; if (S.bring) see = S.bring; stage(); campDraw(); show('camp'); }
$('tabs').onclick = e => { const t = e.target.dataset.t; if (t) { audio(); tab = t; SFX.ready(); campDraw(); } };
$('techs').onclick = e => { const k = e.target.dataset.t; if (k) { see = k; SFX.ready(); campDraw(); } };
$('techD').onclick = e => { if (e.target.id !== 'bring') return; S.bring = S.bring === see ? '' : see; save(); SFX.up(S.bring ? 3 : 0); campDraw(); };
$('prey').onclick = e => { const b = e.target.closest('button'); if (b && S.bs !== b.dataset.b) { audio(); S.bs = b.dataset.b; S.star = Math.min(S.star, S[BEAST[S.bs].open]); save(); stage(); campDraw(); SFX.roar(S.bs); } };
$('forge').onclick = e => { const w = e.target.dataset.e; if (w) { audio(); S.wp = w; save(); SFX.up(2); return campDraw(); } const k = e.target.dataset.k; if (!k) return; audio(); const c = need[k](S[k]); if (Object.keys(c).some(m => S.m[m] < c[m])) return; for (const m in c) S.m[m] -= c[m]; S[k]++; save(); SFX.forge(); campDraw(); };
$('star').onclick = e => { const s = +e.target.dataset.s; if (s) { S.star = s; save(); campDraw(); } };
const sndDraw = () => { SND.set({ bgm: S.bgm, se: S.se }); document.querySelectorAll('[data-snd]').forEach(b => { const k = b.dataset.snd; b.textContent = `${k === 'bgm' ? '曲' : '効果音'}：${S[k] ? 'オン' : 'オフ'}`; b.setAttribute('aria-pressed', S[k]); }); };
document.querySelectorAll('[data-snd]').forEach(b => b.onclick = () => { S[b.dataset.snd] = !S[b.dataset.snd]; save(); sndDraw(); SFX.ready(); });
function pause() { mode = 'pause'; dropStick(); I.atk = 0; if (P.s === 'chg') P.s = 'move'; show('hud', 'pz'); } function resume() { mode = 'hunt'; show('hud'); }
$('pause').onclick = () => { if (mode === 'hunt' && !endT) pause(); }; $('resume').onclick = resume; $('quit').onclick = () => { ring.visible = false; $('red').style.opacity = 0; camp(); }; $('hunt').onclick = $('resHunt').onclick = () => { audio(); startHunt(); }; $('start').onclick = () => { audio(); S.n || S.tut ? startHunt() : practice(); }; $('prac').onclick = () => { audio(); practice(); }; $('tSkip').onclick = () => { if (mode === 'hunt') { S.tut = S.tut || 2; save(); startHunt(); } }; $('toCamp').onclick = $('resGo').onclick = () => { audio(); camp(); };

let resT = 0;
const SONG = () => mode === 'title' || mode === 'camp' ? ['camp', 0] : mode === 'res' ? ((resT > 0) ? [null, 0] : ['camp', 0]) : won || endT ? [null, 0] : tut ? ['horn', tut.s < 2 ? 0 : 1] : [M.sp, M.calm ? 0 : M.weak ? 3 : M.rage > 0 ? 2 : 1]; // 場面に合う曲と強さ
function step(rd) {
  resT -= rd; if (mode !== 'pause') SND.music(...SONG()); SND.soft(mode === 'pause' ? .4 : 1); if (mode === 'title' || mode === 'camp') SND.prep(S.bs);
  T += rd; let dt = rd; if (stop > 0) { stop -= rd; dt = rd * .04; } else if (slow > 0) { slow -= rd; dt = rd * .35; }
  if (mode === 'hunt') { dt *= tutUp(rd); if (mode !== 'hunt') return; if (!won) left -= dt; if (left <= 0 && !endT) finish(0, '時間切れ'); playerUp(dt); limbs(); beastUp(dt); foeUp(dt); techUp(dt, rd); trailUp(); if (endT && (endT -= rd) <= 0) return result(); hud(rd); }
  else if (mode !== 'pause') { beastUp(rd); P.g.visible = false; trail.visible = false; }
  if (mode === 'pause') return; partUp(dt); cutUp(rd); waveT += dt * 2.2; wave.visible = waveT < 1; if (wave.visible) { wave.scale.setScalar(waveR * (.3 + waveT * .8)); wave.material.opacity = 1 - waveT; }
}
let lt = 0; function loop(n) { requestAnimationFrame(loop); const rd = Math.min(.05, (n - lt) / 1000 || .016); lt = n; if (!loop.off) step(rd); camera(rd); const cx = mode === 'hunt' || mode === 'pause' ? (P.x + M.x) / 2 : M.x, cz = mode === 'hunt' || mode === 'pause' ? (P.z + M.z) / 2 : M.z; sun.target.position.set(cx, 0, cz); sun.position.set(cx - 15, 15, cz - 21); air.px.value = H * R.getPixelRatio() / 390; air.up(T); feetP.visible = P.g.visible && mode !== 'title' && mode !== 'camp' && mode !== 'res'; feetP.position.set(P.x, .025, P.z); feetP.material.opacity = .62 * clamp(1 - pose.hop * .5, .2, 1); feetM.position.set(M.x, .024, M.z); feetM.scale.set((M.sp === 'bird' ? 1.9 : 2.7) * M.k, 1, (M.sp === 'bird' ? 2.1 : 3.4) * M.k); feetM.rotation.y = M.yaw; feetM.material.opacity = .7 * clamp(1 - Math.abs(M.y) * .3, 0, 1); LOOK.watch(n); LOOK.draw(sc, cam, T); }
sndDraw(); if (!Array.isArray(S.tech)) S.tech = []; S.tech = S.tech.filter(k => AN[k]); if (!BEAST[S.bs]) S.bs = 'horn'; if (!CFG.weapon[S.wp]) S.wp = 'gs'; buildBeast(1); equip(); M.calm = 1; M.z = 0; setRocks(); LOOK.warm(sc, cam); $('start').disabled = false; $('start').textContent = S.n || S.tut ? 'すぐに狩る' : 'はじめる'; 
requestAnimationFrame(loop);
SND.bytes('camp'); SONGS[S.bs].f.forEach(SND.bytes);
window.HUNT = { look: LOOK, limbs, sc,  get tut() { return tut; }, practice, P, get M() { return M; }, I, S, CFG, step, loop, atkDown, atkUp, dodge, drink, damage, start, shots, foes, absorb, slotDown, slotUp, get mode() { return mode; }, get left() { return left; }, get faint() { return faint; }, cam: a => { camYaw = a; } }; // 動作確認用
}
