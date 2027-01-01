'use strict';
// 結末16種・ドアップ・土下座診断。game.js の中身（scene, P, clG など）は、呼ばれたときに使う
const ENDS = (() => {
  const LIST = [ // id, 名前, 印, 図鑑のヒント, 一言
    ['kutsu', '靴、光る', '文化財', '靴に、ぴったりふれて止まる', '相手、金の像として保存'],
    ['taiyo', '太陽系、総土下座', '銀河級', '80億人を連れて、靴の直前で止まる', '惑星も、心当たりがあった'],
    ['earth', '地球も、土下座', '許す', '10億人を連れて、靴の直前で止まる', '地球も頭を下げた'],
    ['fujib', '富士山も、土下座', '許す', '靴の直前で止まる', '富士山の標高、1000m下がる'],
    ['kashi', '菓子折りに、埋まる', '満腹', '菓子折りを8個以上もって、近くで止まる', '賞味期限は、あさって'],
    ['dino', '恐竜で、お帰り', '送迎', '恐竜を仲間にして、近くで止まる', '恐竜、そのまま就職'],
    ['hori', '土下座、地球をつらぬく', '貫通', '靴から、1〜10mで止まる', 'おたがい、引かなかった'],
    ['douage', '許されて、胴上げ', '優勝', '靴から、1〜10mで止まる', 'なにかに優勝した'],
    ['denwa', '目の前から、電話', '圏外', '靴から、10〜22mで止まる', '「直接言ってください」'],
    ['dengon', '伝言、柴犬になる', '柴', '靴から、22〜45mで止まる', '相手は、とても喜んだ'],
    ['kitaku', '気づかれず、帰られる', '定時', '靴から、45mより遠くで止まる', '「今日は、静かだったな」'],
    ['domino', 'コツンから、ぜんぶ倒れる', '全倒', 'ほんの少しだけ、ぶつかる', '見晴らしが、よくなった'],
    ['fuji', '富士山に、刺さる', '噴火', '止まりきれずに、ぶつかる', '相手、富士山と一体化'],
    ['orbit', '人工衛星に、転職', '周回', 'けっこうな速さで、ぶつかる', '天気予報を担当'],
    ['moon', '月に、着任', '着月', 'けっこうな速さで、ぶつかる', '月支社、社員2名に'],
    ['kako', '速すぎて、化石', '一億年', 'まったく止まらずに、ぶつかる', '化石は、いまも謝っている'],
  ].map(([id, name, mark, hint, note]) => ({ id, name, mark, hint, note })), BY = Object.fromEntries(LIST.map(e => [e.id, e]));
  const YES = { bu: '「こちらこそ申し訳ない！」', sha: '「会社ごと、すまん！」', inu: '「ワン！（ゆるす）」', uchu: '「ユルス。ユルス。」', kyo: '「わしが、悪かった！」' };
  const SIGH = { bu: '……', sha: '……ほう', inu: '……クゥン', uchu: '……ピピ', kyo: '……ふむ' };

  // 条件に合う結末のうち、まだ見ていない物を先に出す
  function choose(r) {
    const c = [], n = r.n, box = P.bx >= 8, di = !!P.dino; if (r.crash) { if (r.v < 17) c.push('domino'); else if (r.v < 34) c.push('fuji'); else if (r.v > 64) c.push('kako', 'kako', 'moon', 'orbit'); else c.push('orbit', 'moon'); }
    else if (n >= 8e9 && r.pct >= 95) return 'taiyo'; else if (r.gap < CFG.near) c.push('kutsu'); else if (r.pct >= 95) { c.push('fujib'); if (n >= 1e9) c.push('earth', 'earth'); if (box) c.push('kashi'); if (di) c.push('dino'); } else if (r.pct >= 65) { c.push('hori', 'douage'); if (box) c.push('kashi'); if (di) c.push('dino'); } else c.push(r.pct >= 40 ? 'denwa' : r.pct >= 15 ? 'dengon' : 'kitaku');
    const nw = c.filter(i => !S.ends[i]); return pick(nw.length ? nw : c);
  }

  // ===== ドアップ（別の画面を重ねて描く） =====
  let s2, c2, face, faceM, bg, cu = { t: 9, d: 1 }, heroG;
  function setup2() {
    s2 = new W3.Scene(); c2 = new W3.PerspectiveCamera(34, 1, .1, 30); s2.add(new W3.HemisphereLight('#fff', '#a89a86', .7)); const l = new W3.DirectionalLight('#fff3d6', .6); l.position.set(-1, 1.4, 2); s2.add(l);
    bg = new W3.Mesh(new W3.PlaneGeometry(16, 16), new W3.MeshBasicMaterial({ map: canvasTex(512, 512, (c, w) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); c.translate(256, 256); for (let i = 0; i < 24; i++) { c.fillStyle = '#00000030'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 400, i / 24 * 6.283, (i + .5) / 24 * 6.283); c.fill(); } }) })); bg.position.z = -3; s2.add(bg);
    faceM = new W3.MeshLambertMaterial({ vertexColors: true }); face = new W3.Mesh(new W3.BufferGeometry(), faceM); s2.add(face); heroG = MODEL.shout();
  }
  function cut(who, text, d = 1, col = null) { if (!s2) setup2(); duo = null; face.geometry = heroG; face.clear(); cu = { t: 0, d, who, col }; if (text) say(text, col ? '' : 'fev', d); }
  // 上下2画面の電話
  let duo = null; function call(a, b) { if (!s2) setup2(); duo = { a, b }; face.geometry = new W3.BufferGeometry(); face.clear(); face.scale.setScalar(1); face.position.y = 0; face.rotation.set(0, 0, 0); face.add(a, b); } const hang = () => { duo = null; };
  function duoDraw() { const v = R.getSize(new W3.Vector2()), B = Math.round($('bar2').offsetHeight), H = (v.y - B - $('bar1').offsetHeight) / 2; R.setScissorTest(true); [[duo.a, B + H, '#f0c24a'], [duo.b, B, '#7cc6ea']].forEach(([g, y, c]) => { duo.a.visible = duo.b.visible = false; g.visible = true; bg.material.color.set(c); bg.rotation.z = T * .12; R.setViewport(0, y, v.x, H - 2); R.setScissor(0, y, v.x, H - 2); c2.aspect = v.x / H; c2.updateProjectionMatrix(); c2.position.set(0, 1.62, 2.1); c2.lookAt(0, 1.56, 0); R.render(s2, c2); }); R.setScissorTest(false); R.setViewport(0, 0, v.x, v.y); return true; }
  function cutDraw(rd) { if (duo) return duoDraw(); if (cu.t >= cu.d) return false; cu.t += rd; const u = cu.t / cu.d, inn = Math.min(1, cu.t / .12); c2.aspect = cam.aspect; c2.updateProjectionMatrix(); c2.position.set(0, 1.64, lerp(2.5, 1.95, u) / Math.min(1, c2.aspect * 1.5)); c2.lookAt(0, 1.64, 0); if (cu.col) bg.material.color.set(cu.col); else bg.material.color.setHSL(T * .55 % 1, .95, .62); bg.rotation.z = T * .5; face.rotation.set(cu.who === 'hero' ? .08 : 0, Math.sin(T * 1.7) * .1, cu.who === 'hero' ? Math.sin(T * 38) * .035 : 0); face.scale.setScalar(lerp(1.5, 1, inn)); face.position.y = -(face.scale.x - 1) * 1.64; R.render(s2, c2); return true; }

  function reset() { cu.t = 9; duo = null; }
  // ===== 土下座診断：遊び方のクセを「○○な、○○」にする =====
  const AVG = { ie: 28, mise: 12, gakko: 3, biru: 36, dome: 2.1, denpa: 5, kanran: 1.9, chou: 4.4, yama: 24, ken: 17, neko: 1.9, purin: 1.5 }; // ふつうに遊んだときに削る数
  const JOB = { ie: '住宅街の主', mise: '商店街あらし', gakko: '校長先生', biru: 'ビルの天敵', dome: 'ドーム収集家', denpa: '電波塔おり', kanran: '観覧車ころがし', chou: '超高層ハンター', yama: '山けずり職人', ken: '県まるごと担当', neko: '猫に好かれた人', purin: 'プリン泥棒' };
  function type(r) {
    const w = P.mvx / Math.max(1, P.t), c = [[r.crash && r.v > 60, 9, '止まる気のない'], [r.crash && r.v < 17, 8, 'あと一歩だった'], [!r.crash && r.gap < .35, 8, '紙一重の'], [!r.crash && r.gap > 45, 8, '遠くから謝る'], [P.bx >= 11, 7, '菓子折りだらけの'], [P.bx === 0, 7, '手ぶらの'], [P.bad >= 4, 7, 'こたつに弱い'], [P.fv >= 3, 6.5, '虹色の'], [P.bad === 0, 5, '誘惑に負けない'], [w > 10.5, 6, '落ち着きのない'], [w < 2.5, 6, '一直線すぎる'], [P.hardT > 1.6, 4, 'おでこの熱い'], [P.spun > 1, 4, 'よく飛ぶ'], [P.short > 2, 6, '無理をしがちな'], [1, 1, 'そつのない']].filter(q => q[0]).sort((a, b) => b[1] - a[1]);
    let best = 0, k = 'ie'; for (const t in AVG) { const q = ((P.ct[t] || 0) - AVG[t]) / Math.sqrt(AVG[t]); if (q > best) { best = q; k = t; } } return [c[0][2], best ? JOB[k] : P.dino ? '恐竜つかい' : 'ふつうの会社員'];
  }
  return { LIST, BY, YES, SIGH, choose, cut, cutDraw, call, hang, reset, type, get cutting() { return cu.t < cu.d; } };
})();
