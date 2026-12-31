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
sc.fog = new THREE.Fog(0xcf8266, 22, 112);
sc.add(new THREE.HemisphereLight(0x9fb4d8, 0x2a3a2c, .75));
const sun = new THREE.DirectionalLight(0xffb070, 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 70 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 3; sc.add(sun, sun.target);
LOOK.setup(R, sc); const mat = LOOK.mat; // 素材の決まりは look.js
const G = { ico: new THREE.IcosahedronGeometry(1, 2), ico0: new THREE.IcosahedronGeometry(1, 0), box: (() => { const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), r = .16; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const k of 'xyz') v[k] = Math.abs(v[k]) < .3 ? Math.sign(v[k]) * (.5 - r) : v[k]; c.copy(v).clampScalar(-.5 + r, .5 - r); v.sub(c); if (v.lengthSq()) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); } return g; })(), /* 角を丸めた箱 */ cone4: new THREE.ConeGeometry(1, 1, 4).translate(0, .5, 0), cyl4: new THREE.CylinderGeometry(1, 1, 1, 4), cone: new THREE.ConeGeometry(1, 1, 6).translate(0, .5, 0), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), oct: new THREE.OctahedronGeometry(1) };
function me(g, m, par, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) { const o = new THREE.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = true; par.add(o); return o; }
const gr = (par, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); par.add(o); return o; };
// 横向き専用。端末が縦のままなら、画面全体を90度回して横長に見せる（at() は指の位置をその向きに直す）
let W = 1, H = 1, rot = false; const at = e => rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
function size() { const w = innerWidth, h = innerHeight; rot = h > w; W = rot ? h : w; H = rot ? w : h; const a = $('app'); a.className = rot ? 'rot' : ''; a.style.width = W + 'px'; a.style.height = H + 'px'; LOOK.size(W, H); cam.aspect = W / H; cam.fov = 50; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

// ===== 舞台：夕暮れの湿原 =====
const AR = 25, rocks = [];
{
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), LOOK.sky()));
  const pg = new THREE.PlaneGeometry(200, 200, 100, 100); pg.rotateX(-Math.PI / 2);
  const p = pg.attributes.position, col = [], c = new THREE.Color(), hill = (x, z) => { const r = Math.hypot(x, z), n = Math.sin(x * .31 + Math.sin(z * .2)) * Math.cos(z * .27 + 1); return r > AR + 2 ? Math.min(r - AR - 2, 26) * .13 * (1 + n * .6) : 0; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = Math.sin(x * .31 + Math.sin(z * .2)) * Math.cos(z * .27 + 1); p.setY(i, hill(x, z)); c.setHex(n > .2 ? 0x56743f : 0x4a6a48).lerp(new THREE.Color(0x7d6a3c), Math.max(0, -n) * .5); col.push(c.r, c.g, c.b); }
  pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); pg.computeVertexNormals();
  const gd = new THREE.Mesh(pg, LOOK.ground()); gd.receiveShadow = true; sc.add(gd);
  const d = new THREE.Object3D(), inst = (g, m, a, sh) => { const o = new THREE.InstancedMesh(g, m, a.length); a.forEach((q, i) => { d.position.set(...q[0]); d.scale.set(...q[1]); d.rotation.set(...q[2]); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.castShadow = !!sh; o.frustumCulled = false; sc.add(o); }; // 同じ形はまとめて描く
  const far = [0x9a5f5c, 0xc07a62]; for (let k = 0; k < 2; k++) inst(G.cone, new THREE.MeshBasicMaterial({ color: far[k], fog: false }), Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283 + k * .2, e = 92 + k * 30; return [[Math.sin(a) * e, -4, Math.cos(a) * e], [rnd(18, 30), rnd(13, 26) + k * 9, rnd(16, 26)], [0, a, 0]]; }));
  const tk = [], lf = [[], [], []]; for (let i = 0; i < 58; i++) { const a = i / 58 * 6.283 + rnd(-.05, .05), e = AR + rnd(4, 24), h = rnd(4, 8), x = Math.sin(a) * e, z = Math.cos(a) * e, y = hill(x, z) - .1; tk.push([[x, y + h / 2, z], [.24, h, .24], [rnd(-.05, .05), a, rnd(-.05, .05)]]); const L = lf[i % 7 ? i % 2 : 2]; for (let j = 0; j < 5; j++) { const s = 2.1 - j * .3; L.push([[x + rnd(-1.2, 1.2), y + h + j * .55 - .9, z + rnd(-1.2, 1.2)], [s, s * .55, s], [rnd(-.2, .2), j * 1.3, rnd(-.2, .2)]]); } }
  inst(G.cyl, mat(0x5a4438, { k: 'bark' }), tk); [0x2f6b4c, 0x4b7a44, 0xc4633a].forEach((q, i) => inst(new THREE.IcosahedronGeometry(1, 1), mat(q, { k: 'leaf' }), lf[i]));
  sc.add(LOOK.grass(6500, i => { let x, z, n = 0; do { const a = rnd(0, 6.283), r = 2 + Math.sqrt(Math.random()) * 38; x = Math.sin(a) * r; z = Math.cos(a) * r; } while (LOOK.wetAt(x, z) > .55 && n++ < 6); const reed = i % 9 === 0 && Math.hypot(x, z) > 18, w = Math.random(); return [x, hill(x, z) - .02, z, reed ? rnd(1.1, 1.9) : rnd(.28, .62), reed ? 0xb98d4a : w < .5 ? 0x5f8a45 : w < .85 ? 0x7a9548 : 0xb39a52]; }));
}
const air = LOOK.air(sc), feetP = LOOK.shade(sc, .62), feetM = LOOK.shade(sc, 2.6);
const rockM = mat(0x8a8a80, { k: 'stone' });
function setRocks() { rocks.forEach(r => sc.remove(r.o)); rocks.length = 0; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .6, d = 16.5, o = gr(sc, Math.sin(a) * d, 0, Math.cos(a) * d); me(G.ico0, rockM, o, [0, 1, 0], [1.6, 2, 1.5], [0, i, .2]); me(G.ico0, rockM, o, [1, .4, .6], [.9, .9, .9], [i, 0, 0]); rocks.push({ o, x: o.position.x, z: o.position.z, r: 1.7 }); } }

// ===== 破片と、剣の軌跡 =====
const PN = 140, parts = [], pm = new THREE.InstancedMesh(G.oct, new THREE.MeshBasicMaterial(), PN), pd = new THREE.Object3D(); pm.frustumCulled = false; sc.add(pm);
for (let i = 0; i < PN; i++) { parts.push({ l: 0, p: V(), v: V(), s: 0 }); pm.setColorAt(i, new THREE.Color(1, 1, 1)); }
let pi = 0; function burst(p, c, n, v = 5, s = .13) { const k = new THREE.Color(c); while (n--) { const q = parts[pi]; q.p.copy(p); q.v.set(rnd(-v, v), rnd(v * .2, v * 1.2), rnd(-v, v)); q.l = q.L = rnd(.35, .8); q.s = s * rnd(.5, 1.5); pm.setColorAt(pi, k); pi = (pi + 1) % PN; } pm.instanceColor.needsUpdate = true; }
function partUp(dt) { for (let i = 0; i < PN; i++) { const q = parts[i]; if (q.l > 0) { q.l -= dt; q.v.y -= 14 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .05) { q.p.y = .05; q.v.multiplyScalar(.5); q.v.y *= -.5; } } pd.position.copy(q.p); pd.scale.setScalar(q.l > 0 ? q.s * q.l / q.L : 0); pd.rotation.set(q.l * 9, q.l * 7, 0); pd.updateMatrix(); pm.setMatrixAt(i, pd.matrix); } pm.instanceMatrix.needsUpdate = true; }
const TN = 40, SUB = 5, tg = new THREE.BufferGeometry(), tp = new Float32Array(TN * 6), tc = new Float32Array(TN * 6); { const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix); for (let i = 0; i < TN; i++) for (let j = 0; j < 6; j++) tc[i * 6 + j] = (1 - i / (TN - 1)) ** 1.5 * (j < 3 ? .06 : .95); }
tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
const trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, side: 2, depthWrite: false, transparent: true, fog: false })); trail.frustumCulled = false; trail.visible = false; sc.add(trail);
const ring = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, depthWrite: false })); ring.position.y = .06; ring.visible = false; sc.add(ring);
const wave = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2b8, transparent: true, depthWrite: false })); wave.position.y = .1; wave.visible = false; sc.add(wave);
// 当たった所に走る、斬り傷の光
const cutG = new THREE.BufferGeometry(); cutG.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, .055, 0, 1, 0, 0, 0, -.055, 0], 3)); cutG.setIndex([0, 2, 1, 0, 3, 2]);
const cuts = Array.from({ length: 6 }, () => { const o = new THREE.Mesh(cutG, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, side: 2, fog: false })); o.visible = false; o.t = 1; sc.add(o); return o; }); let cui = 0;
function cutFx(p, a, c, s) { const o = cuts[cui++ % 6]; o.t = 0; o.s = s; o.a = a + rnd(-.15, .15); o.position.copy(p); o.material.color.setHex(c); }
function cutUp(dt) { for (const o of cuts) { o.visible = o.t < 1; if (!o.visible) continue; o.t += dt * 5; o.quaternion.copy(cam.quaternion); o.rotateZ(o.a); const e = Math.min(1, o.t * 3.5); o.scale.set(o.s * e, o.s * (1.6 - o.t), 1); o.material.opacity = Math.max(0, 1 - o.t); } }
const CUTA = { ke: -.7, ya: .35, ou: 1.5, ag: .9, ma: 0, to: 1.57, d1: -.7, d2: .7, d3: .8, d4: 0, d5: .75, dr: 0, dz: 0 };
let waveT = 1, waveR = 1; const shock = (x, z, r) => { wave.position.set(x, .1, z); waveT = 0; waveR = r; };

// ===== 狩人 =====
const P = { slots: [], took: 0, log: {}, x: 0, z: 12, yaw: Math.PI, s: 'move', t: 0, hp: 100, lag: 100, st: 100, pot: 3, inv: 0, combo: 0, q: 0, chg: 0, walk: 0 };
{
  const g = P.g = gr(sc), skin = mat(0xe0a883, { k: 'skin' }), cloth = mat(0xb8322a, { k: 'cloth' }), lea = mat(0x6b4630, { k: 'leather' }), met = mat(0xc9c4b8, { k: 'iron' }), hair = mat(0x35262c, { k: 'feather' });
  const b = P.b = gr(g, 0, .92, 0); const t = P.torso = gr(b);
  me(G.box, lea, t, [0, .08, 0], [.42, .22, .28]); me(G.box, cloth, t, [0, .38, 0], [.5, .46, .32]); me(G.box, met, t, [0, .45, .1], [.36, .28, .2]);
  me(G.ico0, met, t, [.33, .55, 0], [.19, .16, .2]); me(G.ico0, met, t, [-.33, .55, 0], [.19, .16, .2]);
  const h = P.head = gr(t, 0, .78, 0); me(G.ico, skin, h, [0, 0, .02], [.17, .2, .17]); me(G.ico, hair, h, [0, .07, -.05], [.2, .19, .19]); me(G.cone, hair, h, [0, .05, -.18], [.09, .4, .09], [-2.3, 0, 0]);
  P.cape = gr(t, 0, .6, -.17); me(G.box, cloth, P.cape, [0, -.42, -.02], [.5, .85, .04]);
  P.legs = [-1, 1].map(s => { const l = gr(b, s * .14, 0, 0); me(G.box, lea, l, [0, -.24, 0], [.18, .5, .2]); const k = gr(l, 0, -.46, 0); me(G.box, met, k, [0, -.2, .01], [.17, .44, .2]); me(G.box, lea, k, [0, -.41, .06], [.18, .1, .32]); l.k = k; return l; });
  P.bl = mat(0xe6e8e4, { k: 'steel', emissive: 0 }); const bl2 = P.bl2 = mat(0xb4ccf2, { k: 'steel', emissive: 0 }), lap = mat(0x2f6dff, { k: 'gem', emissive: 0x0a2a90 });
  const wp = P.wp = gr(t, 0, .46, .1), w = P.w = gr(wp), wl = P.wl = gr(t, -.3, .46, .05); w.rotation.order = wl.rotation.order = 'YXZ'; P.au = [];
  const au = (par, y, h, x) => { const o = me(G.box, P.bl, par, [0, y, 0], [x, h, .2]); o.castShadow = false; o.visible = false; o.w = x; P.au.push(o); };
  const a = P.gs = gr(w); [-1, 1].forEach(s => me(G.box, skin, a, [s * .15, .22, 0], [.12, .48, .13], [0, 0, s * .55]));
  me(G.cyl, lea, a, [0, .55, 0], [.035, .5, .035]); me(G.box, mat(0xffa51e, { k: 'gem', emissive: 0x9a4c00 }), a, [0, .82, 0], [.46, .1, .14]);
  me(G.cyl4, P.bl, a, [0, 1.6, 0], [.2, 1.5, .045]); me(G.cone4, P.bl, a, [0, 2.35, 0], [.2, .5, .045]); me(G.box, lea, a, [0, 1.02, 0], [.3, .28, .13]); au(a, 1.7, 1.9, .46);
  P.dsR = gr(w, .3, 0, -.05); P.dsL = gr(wl); [P.dsR, P.dsL].forEach(d => { me(G.box, skin, d, [0, .25, 0], [.13, .52, .13]); me(G.box, lap, d, [0, .56, 0], [.24, .08, .12]); me(G.cyl4, bl2, d, [0, 1, 0], [.105, .85, .032]); me(G.cone4, bl2, d, [0, 1.42, 0], [.105, .42, .032]); au(d, 1.1, 1.15, .26); });
  P.tips = [[gr(a, 0, .95, 0), gr(a, 0, 2.7, 0)], [gr(P.dsR, 0, .65, 0), gr(P.dsR, 0, 1.8, 0)], [gr(P.dsL, 0, .65, 0), gr(P.dsL, 0, 1.8, 0)]];
}
const tips = () => P.tips[S.wp !== 'ds' ? 0 : P.s === 'atk' && MOVES[P.mv.p].lh ? 2 : 1], tipAt = () => tips()[1].getWorldPosition(V());
const equip = () => { const d = S.wp === 'ds'; P.gs.visible = !d; P.dsR.visible = P.dsL.visible = d; $('atkI').setAttribute('href', d ? '#i-twin' : '#i-sword'); };
const poseL = { rx: -.5, ry: -.4 }, pose = { rx: -.75, ry: .5, rz: 0, tx: 0, ty: 0, tz: 0, hop: 0, flip: 0, ll: 0, lr: 0, by: 0 };

// ===== 獣：コハクヅノ =====
let M;
function buildBeast(star, baby) {
  if (M) { sc.remove(M.g); if (M.cutO) sc.remove(M.cutO); }
  const sp = !baby && BEAST[S.bs] ? S.bs : 'horn', hp = Math.round({ horn: 1, bird: .85, fin: .8 }[sp] * CFG.mhp * CFG.mhpUp ** (star - 1));
  clearFoes(); M = { sp, by: { horn: 2.15, bird: 1.95, fin: 1.3 }[sp], x: 0, z: -4, yaw: 0, y: 0, s: 'idle', t: 0, star, hp, mhp: hp, atk: CFG.matk + CFG.matkUp * (star - 1), pt: { head: CFG.part.head * 1.25 ** (star - 1), tail: CFG.part.tail * 1.25 ** (star - 1), leg: CFG.part.leg * 1.25 ** (star - 1) }, brk: {}, rage: 0, rageAt: .72, weak: 0, cd: 1.2, walk: 0, last: '', q: { neck: 0, ny: 0, pitch: 0, roll: 0, h: 0, tail: 0, tu: 0, jaw: 0, wing: 0, flap: 0, z: 0 }, glow: 0, dig: 0 };
  ({ horn: buildHorn, bird: buildBird, fin: buildFin })[sp]();
  M.k = baby ? .6 : 1; M.g.scale.setScalar(M.k); M.zones.forEach(z => { z.p = V(); if (baby) z.r *= .72; });
}
function buildHorn() {
  const hide = mat(0x627a84), dark = mat(0x46525c, { k: 'plate' }), belly = mat(0xc2a088, { k: 'belly' }), claw = mat(0xeadbbb, { k: 'bone' });
  const am = M.am = mat(0xff9a14, { k: 'gem', emissive: 0xff6a00, emissiveIntensity: .25 }); M.hide = hide;
  const g = M.g = gr(sc), b = M.b = gr(g, 0, 2.15, 0);
  me(G.ico, hide, b, [0, .1, .9], [1.35, 1.3, 1.5]); me(G.ico, hide, b, [0, 0, -.8], [1.15, 1.05, 1.45]); me(G.ico, belly, b, [0, -.35, .1], [1, .9, 1.9]);
  for (let i = 0; i < 7; i++) { const z = 1.7 - i * .62, k = 1 - Math.abs(i - 2) * .11; me(G.ico0, dark, b, [0, 1.2 * k + .05, z], [.8 * k, .3, .5], [.25, 0, 0]); me(G.cone, i % 2 ? dark : am, b, [0, 1.3 * k, z], [.2 * k, .95 * k, .24 * k], [-.5, .5, 0]); [-1, 1].forEach(s => me(G.ico0, dark, b, [s * .95 * k, .7 * k, z], [.4, .24, .42], [0, 0, -s * .8])); }
  const n = M.neck = gr(b, 0, .3, 2); me(G.ico, hide, n, [0, .05, .45], [.72, .72, .95]); [-1, 1].forEach(s => me(G.cone, dark, n, [s * .55, .1, .1], [.22, .7, .14], [-1.9, 0, -s * .4]));
  const h = M.head = gr(n, 0, .1, 1.25); me(G.ico, hide, h, [0, .1, .15], [.62, .55, .72]); me(G.box, dark, h, [0, .1, .85], [.62, .42, .8], [.12, 0, 0]); me(G.box, dark, h, [0, .42, .35], [.8, .18, .7], [.2, 0, 0]);
  const j = M.jaw = gr(h, 0, -.2, .3); me(G.box, belly, j, [0, -.08, .45], [.52, .16, .9]); for (let i = 0; i < 3; i++) [-1, 1].forEach(s => { me(G.cone, claw, j, [s * .21, 0, .35 + i * .22], [.05, .17, .05]); me(G.cone, claw, h, [s * .25, -.08, .7 + i * .22], [.05, .17, .05], [3.14, 0, 0]); });
  [-1, 1].forEach(s => me(G.ico0, M.eye = M.eye || new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.1, .5) }), h, [s * .45, .25, .55], [.08, .07, .13]));
  M.horns = [-1, 1].map(s => { const o = gr(h, s * .42, .45, .1); me(G.cone, am, o, [0, 0, 0], [.24, 1, .24], [.35, 0, -s * .75]); me(G.cone, am, o, [s * .6, .66, .3], [.18, 1.15, .18], [1, 0, s * .25]); return o; });
  M.legs = [[-1, 1.15], [1, 1.15], [-1, -1.35], [1, -1.35]].map(([s, z], i) => { const l = gr(b, s * .95, -.1, z); me(G.ico, hide, l, [s * .1, -.35, 0], [.46, .85, .58]); const k = gr(l, s * .12, -1, 0); me(G.cyl, dark, k, [0, -.4, 0], [.27, .95, .3]); me(G.ico0, dark, k, [0, -.86, .12], [.42, .24, .52]); for (let c = -1; c < 2; c++) me(G.cone, claw, k, [c * .22, -.95, .45], [.08, .34, .08], [1.5, 0, 0]); l.k = k; l.f = gr(k, 0, -.6, 0); return l; });
  M.tail = []; let par = b; for (let i = 0; i < 5; i++) { const o = gr(par, 0, i ? 0 : .15, i ? -.92 : -1.9), w = .62 - i * .09; me(G.ico, hide, o, [0, 0, -.42], [w, w, .72]); me(G.cone, i % 2 ? am : dark, o, [0, w * .7, -.4], [.12, .5, .16], [-.6, 0, 0]); M.tail.push(o); par = o; }
  const cl = M.club = gr(par, 0, 0, -1.05); me(G.oct, am, cl, [0, 0, -.2], [.55, .55, .85]); for (let i = 0; i < 5; i++) me(G.cone, am, cl, [0, 0, -.1], [.17, .95, .17], [0, 0, i * 1.257]);
  // 当たる場所
  M.zones = [{ k: 'head', o: gr(h, 0, .1, .5), r: 1 }, { k: 'body', o: gr(b, 0, 0, .8), r: 1.3 }, { k: 'body', o: gr(b, 0, 0, -.9), r: 1.15 }, ...M.legs.map(l => ({ k: 'leg', o: l.f, r: .6 })), { k: 'tail', o: gr(M.tail[1], 0, 0, -.4), r: .65 }, { k: 'tail', o: gr(M.tail[3], 0, 0, -.4), r: .65, far: 1 }, { k: 'tail', o: cl, r: .8, far: 1 }];
}
// 瑠璃の結晶をまとう大きな鳥。尾の代わりに、両方の翼が壊れる場所になる
function buildBird() {
  const hide = M.hide = mat(0xece4e0, { k: 'feather' }), dark = mat(0x2f5bd0, { k: 'feather' }), leg = mat(0xe07a4f, { k: 'bone' }), am = M.am = mat(0x2f78ff, { k: 'gem', emissive: 0x1f66ff, emissiveIntensity: .25 });
  const g = M.g = gr(sc), b = M.b = gr(g, 0, M.by, 0);
  me(G.ico, hide, b, [0, 0, .25], [.95, 1, 1.25], [-.25, 0, 0]); me(G.ico, dark, b, [0, .35, -.35], [.85, .7, 1.25]); me(G.ico, hide, b, [0, .35, 1], [.62, .7, .6]);
  for (let i = -2; i < 3; i++) me(G.cone, i % 2 ? am : dark, b, [i * .16, .3, -1.3], [.26, 2.3 - Math.abs(i) * .25, .07], [-1.75, 0, -i * .2]);
  for (let i = 0; i < 4; i++) me(G.cone, am, b, [0, .95 - i * .06, .5 - i * .5], [.14, .6, .18], [-.7, .5, 0]);
  const n = M.neck = gr(b, 0, .6, 1.15); me(G.ico, hide, n, [0, .35, .15], [.38, .75, .4], [.35, 0, 0]); for (let i = 0; i < 5; i++) me(G.cone, dark, n, [Math.sin(i * 1.257) * .3, .1, Math.cos(i * 1.257) * .3], [.16, .6, .08], [Math.cos(i * 1.257) * 2.4, 0, -Math.sin(i * 1.257) * 2.4]);
  const h = M.head = gr(n, 0, 1, .35); me(G.ico, hide, h, [0, .1, .05], [.42, .4, .5]); me(G.cone, leg, h, [0, .08, .4], [.2, .95, .16], [1.65, 0, 0]);
  const j = M.jaw = gr(h, 0, -.08, .3); me(G.cone, leg, j, [0, 0, .08], [.15, .7, .08], [1.6, 0, 0]);
  [-1, 1].forEach(s => me(G.ico0, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.1, .5) }), h, [s * .34, .18, .25], [.07, .08, .1]));
  M.horns = [-1, 0, 1].map(i => me(G.cone, am, h, [i * .16, .35, -.08], [.12, i ? .85 : 1.25, .16], [-.65, 0, -i * .4]));
  M.legs = [-1, 1].map(s => { const l = gr(b, s * .42, -.45, 0); me(G.ico, hide, l, [0, -.25, 0], [.32, .55, .4]); const k = gr(l, 0, -.65, 0); me(G.cyl, leg, k, [0, -.35, 0], [.1, .85, .1]); for (let c = -1; c < 2; c++) me(G.cone, leg, k, [c * .14, -.78, .1], [.07, .5, .07], [1.6, c * .4, 0]); me(G.cone, leg, k, [0, -.78, -.05], [.06, .35, .06], [-1.6, 0, 0]); l.k = k; l.f = gr(k, 0, -.4, 0); return l; });
  M.tail = []; M.wings = [-1, 1].map(s => { const w = gr(b, s * .7, .5, .45); me(G.ico, dark, w, [s * .85, 0, 0], [1.1, .2, .36]); const o = gr(w, s * 1.75, 0, 0); me(G.ico, dark, o, [s * .75, 0, -.05], [.95, .15, .28]); const cr = [];
    for (let i = 0; i < 5; i++) { me(G.cone, i % 2 ? dark : hide, w, [s * (.25 + i * .36), -.03, -.1], [.24, 1.5 + i * .12, .05], [-1.6, 0, 0]); cr.push(me(G.cone, i % 2 ? am : dark, o, [s * (.15 + i * .34), 0, -.05], [.22, 1.75 - i * .1, .06], [-1.6, 0, s * i * .16])); } cr.push(me(G.oct, am, w, [s * 1.7, .15, .15], [.26, .3, .3])); return { w, o, s, cr, c: gr(w, s * 1.5, 0, -.3) }; });
  M.zones = [{ k: 'head', o: gr(h, 0, .1, .3), r: .85 }, { k: 'body', o: gr(b, 0, 0, .6), r: 1.05 }, { k: 'body', o: gr(b, 0, 0, -.6), r: .95 }, ...M.legs.map(l => ({ k: 'leg', o: l.f, r: .5 })), ...M.wings.map(w => ({ k: 'tail', o: w.c, r: .85 }))]; g.scale.setScalar(1.25); M.zones.forEach(z => z.r *= 1.18);
}
// 泥に潜る、平たく大きな獣。背びれの翡翠だけを出して近づき、真下から食い上げる
function buildFin() {
  const hide = M.hide = mat(0x9a705c), dark = mat(0x5b4450, { k: 'plate' }), belly = mat(0xe6d2a8, { k: 'belly' }), claw = mat(0xf1e6cc, { k: 'bone' }), am = M.am = mat(0x22cf92, { k: 'gem', emissive: 0x08b070, emissiveIntensity: .25 });
  const g = M.g = gr(sc), b = M.b = gr(g, 0, M.by, 0);
  me(G.ico, hide, b, [0, 0, .8], [1.35, .82, 1.4]); me(G.ico, hide, b, [0, -.02, -.7], [1.15, .72, 1.5]); me(G.ico, belly, b, [0, -.3, .1], [1.15, .55, 1.9]);
  for (let i = 0; i < 6; i++) [-1, 1].forEach(s => me(G.ico0, dark, b, [s * (.95 - Math.abs(i - 2) * .06), .35, 1.6 - i * .62], [.42, .22, .36], [0, 0, -s * .7]));
  const f = M.fin = gr(b, 0, .55, 0); M.fins = [.95, 1.45, 1.8, 1.6, 1.15, .75].map((h, i) => me(G.cone, i % 2 ? dark : am, f, [0, 0, 1.25 - i * .55], [.13, h, .52], [-.45, 0, 0])); M.fins.forEach((o, i) => { if (i % 2) me(G.oct, am, o, [0, .72, 0], [.9, .16, .6]); });
  const n = M.neck = gr(b, 0, .05, 1.85); me(G.ico, hide, n, [0, 0, .3], [1, .68, .8]);
  const h = M.head = gr(n, 0, .06, .75); me(G.ico, hide, h, [0, .1, .3], [.95, .46, .85]); me(G.box, dark, h, [0, .1, 1.05], [1.35, .3, 1.1], [.08, 0, 0]); me(G.ico0, hide, h, [0, .16, 1.55], [.72, .24, .4]);
  [-1, 1].forEach(s => { me(G.ico0, hide, h, [s * .6, .48, .35], [.26, .24, .28]); me(G.ico0, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.1, .5) }), h, [s * .7, .54, .5], [.1, .1, .12]); me(G.cone, dark, h, [s * .78, 0, 1.1], [.05, 1.5, .05], [1.9, 0, -s * 1.1]); });
  const j = M.jaw = gr(h, 0, -.1, .25); me(G.box, belly, j, [0, -.12, .75], [1.25, .2, 1.5]); for (let i = 0; i < 4; i++) [-1, 1].forEach(s => { me(G.cone, claw, j, [s * .54, 0, .45 + i * .3], [.07, .24, .07]); me(G.cone, claw, h, [s * .58, -.02, .75 + i * .28], [.07, .24, .07], [3.14, 0, 0]); });
  M.horns = [-1, 1].map(s => me(G.cone, am, j, [s * .62, .02, 1.35], [.15, 1.15, .15], [.25, 0, -s * .22]));
  M.legs = [[-1, 1.05], [1, 1.05], [-1, -1.15], [1, -1.15]].map(([s, z]) => { const l = gr(b, s * 1.1, -.12, z); me(G.ico, hide, l, [s * .16, -.2, 0], [.46, .4, .42]); const k = gr(l, s * .32, -.42, 0); me(G.cyl, dark, k, [0, -.25, 0], [.2, .6, .22]); me(G.ico0, dark, k, [0, -.62, .12], [.4, .13, .46]); for (let c = -1; c < 2; c++) me(G.cone, claw, k, [c * .22, -.66, .45], [.07, .3, .07], [1.5, 0, 0]); l.k = k; l.f = gr(k, 0, -.3, 0); return l; });
  M.tail = []; let par = b; for (let i = 0; i < 5; i++) { const o = gr(par, 0, 0, i ? -.85 : -1.95), w = .62 - i * .1; me(G.ico, hide, o, [0, 0, -.4], [w, w * .85, .7]); me(G.cone, i > 2 ? am : dark, o, [0, w * .4, -.4], [.07, .55 + i * .16, .42], [-.5, 0, 0]); if (i > 2) me(G.cone, dark, o, [0, -w * .3, -.4], [.06, .5, .36], [3.6, 0, 0]); M.tail.push(o); par = o; }
  M.zones = [{ k: 'head', o: gr(h, 0, .05, .75), r: 1 }, { k: 'body', o: gr(b, 0, 0, .8), r: 1.25 }, { k: 'body', o: gr(b, 0, 0, -.8), r: 1.1 }, ...M.legs.map(l => ({ k: 'leg', o: l.f, r: .5 })), { k: 'tail', o: gr(f, 0, .6, -.1), r: 1 }, { k: 'body', o: gr(M.tail[2], 0, 0, -.4), r: .6 }];
}
// 獣が飛ばすもの（羽の矢・旋風・泥弾・泥波）
const foes = [], clearFoes = () => { while (foes.length) sc.remove(foes.pop().o); };
const enemyM = { dart: new THREE.MeshBasicMaterial({ color: new THREE.Color(.6, 1.6, 3) }), gust: new THREE.MeshBasicMaterial({ color: 0xe9ffd0, transparent: true, opacity: .55, depthWrite: false, side: 2 }), mud: mat(0x7a5a3c, { k: 'stone' }), ball: new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.4, 1.5) }) };
function spitOut() { const id = {}, n = M.rage > 0 ? 5 : 3; for (let i = 0; i < n; i++) { const a = i ? rnd(0, 6.283) : 0, d = i ? rnd(2.2, 4) : 0, o = gr(sc, P.x + Math.sin(a) * d, 0, P.z + Math.cos(a) * d); const b = me(G.ico0, enemyM.ball, o, [0, 0, 0], [.42, .42, .42]), rg = new THREE.Mesh(ring.geometry, ring.material); rg.position.y = .07; rg.scale.setScalar(1.7); o.add(rg); foes.push({ k: 'spit', id, o, b, sx: M.zones[0].p.x - o.position.x, sz: M.zones[0].p.z - o.position.z, t: -i * .16, end: 1, r: 1.7 }); } hiss(300, 1400, .3, .6, 1.5); }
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
    else if (!M.brk[k]) { M.brk[k] = 1; SFX.crack(); stop = .16; shake = .5; if (k === 'head') { if (M.sp !== 'horn') { M.horns.forEach((o, i) => { o.scale.y = i === 1 ? .3 : .2; }); burst(M.zones[0].p, M.am.color.getHex(), 36, 8, .22); say(BS().head, 1.9); } else { M.horns[0].visible = false; me(G.cone, M.am, M.horns[1], [0, 0, 0], [.2, .3, .2]); M.horns[1].children[1].visible = false; burst(M.zones[0].p, 0xffb020, 36, 8, .22); say(BS().head, 1.9); } } else cutTail(); if (grounded()) topple(2.6); } } }
  if (!M.weak && M.hp < M.mhp * .22) { M.weak = 1; M.rage = 0; say('獣が弱ってきた。あと少し！', 2); }
}
const grounded = () => M.y < .3 && !['slam', 'dive', 'gulp', 'dead'].includes(M.s), live = z => !z.gone && !(M.under && z.k !== 'tail'); // 潜っている間は、背びれにしか当たらない
function cutTail() { if (M.sp === 'fin') { say(BS().tail, 1.9); M.fins.forEach((o, i) => { o.scale.y *= i % 2 ? .3 : .55; }); burst(M.zones[7].p, 0x35d9a0, 36, 8, .2); return; } if (M.sp === 'bird') { say(BS().tail, 1.9); M.wings.forEach(w => { w.cr.forEach((c, i) => { if (i % 2 || i > 4) c.visible = false; }); burst(w.c.getWorldPosition(V()), 0x62a8ff, 18, 7, .2); }); return; } const o = M.tail[3]; say(BS().tail, 1.9); burst(o.getWorldPosition(V()), 0xffb020, 34, 7, .2); sc.attach(o); M.cutO = o; M.cv = V(rnd(-3, 3), 6, rnd(-3, 3)); M.zones.forEach(z => { if (z.far) z.gone = 1; }); }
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
    case 'down': k = 8; q.roll = M.side * 1.25; q.h = -1.05; q.neck = .3; glow = 0; q.tail = Math.sin(T * 9) * .3; if (t > M.dur) end(.4); break;
    case 'dead': k = 4; q.roll = 1.35; q.h = -1.2; q.neck = .4; q.jaw = .4; glow = 0; break;
  }
  M.yaw += turn * dt; if (sp) { M.x += Math.sin(M.yaw) * sp * dt; M.z += Math.cos(M.yaw) * sp * dt; } const rr = Math.hypot(M.x, M.z); if (rr > AR - 2) { M.x *= (AR - 2) / rr; M.z *= (AR - 2) / rr; } if (M.s !== 'charge') rocks.forEach(r => { const dx = M.x - r.x, dz = M.z - r.z, d = Math.hypot(dx, dz); if (d < 3.2 && d > .01 && M.y < 1) { M.x = r.x + dx / d * 3.2; M.z = r.z + dz / d * 3.2; } });
  if (M.weak && sp) q.roll += Math.sin(M.walk) * .09; const o = M.q; for (const n in q) o[n] = damp(o[n], q[n], k, dt); M.glow = damp(M.glow, glow, 8, dt); M.am.emissiveIntensity = M.drain > 0 ? 0 : M.glow; M.flash = (M.flash || 0) - dt0; M.hide.emissive.setHex(M.flash > 0 ? 0x4a2414 : M.rage > 0 ? 0x4a1208 : 0);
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
  if (mode === 'hunt') { dt *= tutUp(rd); if (mode !== 'hunt') return; if (!won) left -= dt; if (left <= 0 && !endT) finish(0, '時間切れ'); playerUp(dt); beastUp(dt); foeUp(dt); techUp(dt, rd); trailUp(); if (endT && (endT -= rd) <= 0) return result(); hud(rd); }
  else if (mode !== 'pause') { beastUp(rd); P.g.visible = false; trail.visible = false; }
  if (mode === 'pause') return; partUp(dt); cutUp(rd); waveT += dt * 2.2; wave.visible = waveT < 1; if (wave.visible) { wave.scale.setScalar(waveR * (.3 + waveT * .8)); wave.material.opacity = 1 - waveT; }
}
let lt = 0; function loop(n) { requestAnimationFrame(loop); const rd = Math.min(.05, (n - lt) / 1000 || .016); lt = n; if (!loop.off) step(rd); camera(rd); const cx = mode === 'hunt' || mode === 'pause' ? (P.x + M.x) / 2 : M.x, cz = mode === 'hunt' || mode === 'pause' ? (P.z + M.z) / 2 : M.z; sun.target.position.set(cx, 0, cz); sun.position.set(cx - 17, 15, cz - 20); air.px.value = H * R.getPixelRatio() / 390; air.up(T); feetP.visible = P.g.visible && mode !== 'title' && mode !== 'camp' && mode !== 'res'; feetP.position.set(P.x, .025, P.z); feetP.material.opacity = .62 * clamp(1 - pose.hop * .5, .2, 1); feetM.position.set(M.x, .024, M.z); feetM.scale.set((M.sp === 'bird' ? 1.9 : 2.7) * M.k, 1, (M.sp === 'bird' ? 2.1 : 3.4) * M.k); feetM.rotation.y = M.yaw; feetM.material.opacity = .7 * clamp(1 - Math.abs(M.y) * .3, 0, 1); LOOK.watch(n); LOOK.draw(sc, cam, T); }
sndDraw(); if (!Array.isArray(S.tech)) S.tech = []; S.tech = S.tech.filter(k => AN[k]); if (!BEAST[S.bs]) S.bs = 'horn'; if (!CFG.weapon[S.wp]) S.wp = 'gs'; buildBeast(1); equip(); M.calm = 1; M.z = 0; setRocks(); $('start').disabled = false; $('start').textContent = S.n || S.tut ? 'すぐに狩る' : 'はじめる'; 
requestAnimationFrame(loop);
SND.bytes('camp'); SONGS[S.bs].f.forEach(SND.bytes);
window.HUNT = { look: LOOK,  get tut() { return tut; }, practice, P, get M() { return M; }, I, S, CFG, step, loop, atkDown, atkUp, dodge, drink, damage, start, shots, foes, absorb, slotDown, slotUp, get mode() { return mode; }, get left() { return left; }, get faint() { return faint; }, cam: a => { camYaw = a; } }; // 動作確認用
}
