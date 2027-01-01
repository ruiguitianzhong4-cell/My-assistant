'use strict';
// 派手な演出：描き文字・集中線・速報・つぶやき・進化・結末の舞台
const EX = (() => {
  const W3 = THREE, $ = i => document.getElementById(i), F = '900 120px "Hiragino Mincho ProN","Noto Serif CJK JP",serif';
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new W3.CanvasTexture(c); t.encoding = W3.sRGBEncoding; return t; };
  // 描き文字（ズザァァ、ドゴォ）
  const cache = {}, pool = []; let pi = 0;
  const word = (w, c) => cache[w + c] || (cache[w + c] = tex(150 * w.length + 60, 200, (x, W, H) => { x.font = F.replace('120', '138'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.translate(W / 2, H / 2); x.transform(1, -.12, -.18, 1, 0, 0); x.lineWidth = 34; x.strokeStyle = '#15120f'; x.strokeText(w, 0, 0); x.lineWidth = 16; x.strokeStyle = '#fff'; x.strokeText(w, 0, 0); x.fillStyle = c; x.fillText(w, 0, 0); }));
  function boom(w, x, y, z, s = 3, c = '#d7261e') { const o = pool[pi = (pi + 1) % pool.length]; o.material.map = word(w, c); o.material.needsUpdate = true; o.position.set(x, y, z); s *= EX.k; o.k = { t: 0, s, r: w.length * .75 + .3 }; o.visible = true; }
  // 集中線と光
  function lines(on) { $('focus').className = on ? 'on' : ''; } function flash(c = '#fff') { const e = $('flash'); e.style.background = c; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  // 速報とつぶやき
  let nt = 0, bt = 0, nq = ''; function news(t) { PAPER.log(t); if (nt > 3.4) { nq = t; return; } const e = $('news'); e.lastChild.textContent = t; e.hidden = true; void e.offsetWidth; e.hidden = false; nt = 5.2; SND.flash(); } function mur(who, t) { $('bub').textContent = `${who}「${t}」`; $('bub').hidden = false; bt = 1.9; }
  // 読み上げ（使える機種だけ）
  function speak(t, rate = 1.5, pitch = .7) { try { if (!window.speechSynthesis || EX.mute) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = rate; u.pitch = pitch; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
  // 後光と衝撃の輪
  let halo, rings = [], scene;
  function init(sc, hero) {
    scene = sc; for (let i = 0; i < 12; i++) { const o = new W3.Sprite(new W3.SpriteMaterial({ fog: false, depthTest: false, transparent: true })); o.visible = false; o.renderOrder = 5; sc.add(o); pool.push(o); }
    halo = new W3.Mesh(new W3.PlaneGeometry(1, 1), new W3.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, side: W3.DoubleSide, blending: W3.AdditiveBlending, map: tex(256, 256, c => { c.translate(128, 128); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, g = c.createRadialGradient(0, 0, 10, 0, 0, 126); g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 126, a, a + .2); c.fill(); } }) })); halo.position.set(0, .75, .35); halo.visible = false; hero.add(halo);
    for (let i = 0; i < 5; i++) { const o = new W3.Mesh(new W3.RingGeometry(.86, 1, 40), new W3.MeshBasicMaterial({ color: '#fff', transparent: true, fog: false, depthWrite: false, side: W3.DoubleSide })); o.visible = false; sc.add(o); rings.push(o); }
  }
  function ring(x, y, z, R = 10, up = false, c = '#fff') { const o = rings.shift(); rings.push(o); o.position.set(x, y, z); o.rotation.x = up ? 0 : -Math.PI / 2; o.material.color.set(c); o.k = { t: 0, R: R * EX.k }; o.visible = true; }
  const star = () => { const o = new W3.Mesh(halo.geometry, halo.material.clone()); o.material.color.set('#ffdf7a'); o.visible = false; return o; };
  function aura(t) { halo.visible = t > 0; halo.k = t; halo.material.color.set(['#fff', '#ffd24a', '#ff6a1f', '#ffe98a'][t]); }
  function tick(dt, T) {
    for (const o of pool) if (o.visible) { const k = o.k; k.t += dt; const p = k.t < .1 ? k.t / .1 * 1.25 : k.t < .18 ? 1.25 - (k.t - .1) * 3.1 : 1 + k.t * .15; o.scale.set(k.s * p * k.r, k.s * p, 1); o.material.opacity = k.t > .5 ? Math.max(0, 1 - (k.t - .5) * 3.5) : 1; o.position.y += dt * 1.2 * EX.k; if (k.t > .8 || o.position.z > EX.z) o.visible = false; }
    for (const o of rings) if (o.visible) { o.k.t += dt * 1.9; const q = o.k.t; o.scale.setScalar(.3 + o.k.R * (1 - (1 - Math.min(1, q)) ** 2)); o.material.opacity = Math.max(0, 1 - q) * .9; if (q > 1) o.visible = false; }
    if (halo.visible) { halo.rotation.z = T * 1.4; halo.scale.setScalar((2.4 + halo.k * 1.3) * (1 + Math.sin(T * 11) * .06)); }
    if (nt > 0 && (nt -= dt) <= 0) $('news').hidden = true; if (nq && nt <= 3.4) { const q = nq; nq = ''; news(q); } if (bt > 0 && (bt -= dt) <= 0) $('bub').hidden = true;
  }
  function quiet() { EX.z = 1e9; lines(0); $('news').hidden = $('bub').hidden = true; nt = bt = 0; nq = ''; for (const o of pool) o.visible = false; for (const o of rings) o.visible = false; }

  // 新しい形：新幹線・恐竜・地球
  const B = (c, w, h, d, x, y, z, rx = 0, rz = 0) => { const g = new W3.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); g.c = c; return g; }, S = (c, r, x, y, z, a = 1, b = 1, e = 1) => { const g = new W3.SphereGeometry(r, 16, 11); g.scale(a, b, e); g.translate(x, y, z); g.c = c; return g; };
  const N = '#3f8f4a', E = '#e9d9a0';
  const shin = [B('#f7f7f2', 2.8, 2.5, 22, 0, 1.75, 2), S('#f7f7f2', 1.4, 0, 1.45, -9, 1, .9, 3.2), B('#1f4fa3', 2.86, .45, 21, 0, 1.45, 2.4), B('#1f4fa3', 2.86, .14, 21, 0, 1.02, 2.4), B('#15120f', 1.7, .55, 1.4, 0, 2.3, -10.4, .42), ...Array.from({ length: 9 }, (_, i) => B('#26313f', 2.88, .6, 1.1, 0, 2.25, -5.4 + i * 2))];
  const dino = [S(N, 1.5, 0, 3.6, .3, .8, .95, 1.25), S(E, 1.25, 0, 3.4, .75, .75, .9, 1.1), S(N, .95, 0, 5.3, 1.3, .8, 1.3, .8), B(N, 1.5, 1.1, 2.1, 0, 6.5, 2.2), B('#b8433a', 1.3, .3, 1.7, 0, 5.95, 2.35), B(N, 1.3, .4, 1.8, 0, 5.65, 2.2), ...[-.5, -.17, .17, .5].map(x => B('#fff', .16, .26, .16, x, 5.95, 3.2)), ...[-1, 1].flatMap(s => [S('#fff', .24, s * .7, 6.85, 2.3), S('#111', .12, s * .88, 6.85, 2.42), B('#111', .1, .1, .6, s * .8, 7.15, 2.3, .4), S(N, .8, s * .85, 2.2, -.1, .7, 1.4, .9), B(N, .65, 1.7, .7, s * .85, .95, 0), B(N, .85, .35, 1.5, s * .85, .18, .4), B(N, .22, .7, .22, s * .75, 4.3, 1.7, .9)]), S(N, 1, 0, 3.1, -1.7, .7, .7, 1.6), S(N, .65, 0, 2.9, -3.4, .6, .6, 2), S(N, .35, 0, 2.9, -5.1, .6, .6, 2.4), ...[0, 1, 2, 3, 4].map(i => B('#e8a21d', .18, .55, .55, 0, 6.1 - i * .75, .5 - i * .55, .78))];
  const land = [[.2, .5, .84, .5], [.5, .1, .85, .45], [-.55, .35, .75, .5], [-.3, -.35, .88, .4], [-.85, .1, -.5, .6], [.9, .2, -.3, .5], [.1, .7, -.7, .6], [.4, -.6, -.6, .5], [-.2, .9, .3, .35]];
  const globe = (r, x, y, z) => [S('#2f86cf', r, x, y, z), ...land.map(([a, b, c, k]) => { const v = new W3.Vector3(a, b, c).normalize().multiplyScalar(r * .74); return S('#4fa653', r * k * .62, x + v.x, y + v.y, z + v.z); })];
  let space, orbit; function stages(M, mat, sg) { // 地球の土下座・人工衛星
    const pts = () => new W3.Points(sg, new W3.PointsMaterial({ color: '#fff', size: 3, sizeAttenuation: false, fog: false })), m = mat.clone(); m.fog = false;
    const q = M.dog({ head: globe(.34, 0, .3, -.56) }); q.suit.forEach(g => { if (g.c === '#ffffff') g.c = '#23283a'; }); space = new W3.Group(); space.body = new W3.Mesh(M.merge([...q.suit, ...q.rest]), m); space.body.scale.setScalar(20); space.add(space.body, pts()); space.position.set(0, 3200, 0);
    orbit = new W3.Group(); orbit.globe = new W3.Mesh(M.merge(globe(13, 0, 0, 0)), m); orbit.add(orbit.globe, pts()); orbit.position.set(0, 4700, 0); for (const g of [space, orbit]) { g.visible = false; scene.add(g); } return { space, orbit };
  }
  return { star, hue(c) { halo.material.color.copy(c); }, boom, lines, flash, news, mur, speak, init, ring, aura, tick, quiet, stages, shin, dino, mute: 0, k: 1, z: 1e9 };
})();
