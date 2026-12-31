'use strict';
// 遊び方の案内。1分ほどの短い練習。STEPS を上から順に進める。文や順番を変えるときは STEPS だけ直す。
// text＝出す文、at＝光る目印の場所、btn＝光らせるボタン、can＝押せるボタン、done＝次へ進む条件（t はその段に入ってからの秒）
let lesson = null; // 練習中だけ { i, t }
const LESSON_STAGE = { id: 'cross', name: '練習', missions: [], mix: [], rate: 0, reward: 0, boss: 'brute', start: [330, 264], night: 'rgba(10,8,38,.5)', lamps: [[330, 186], [502, 186], [330, 338], [502, 338]],
  gims: [['barrel', 520, 252], ['barrel', 556, 264], ['barrel', 592, 252], ['barrel', 628, 264]] };
const crowd = (n, fn) => { for (let i = 0; i < n; i++) { const [x, y] = fn(); spawn('normal', clamp(x, 8, W - 8), clamp(y, 8, H - 8)); } };
const LESSON_GOAL = 10; // 1人でためすときの合格
const STEPS = [
  { text: '画面の左側を指でなぞって、光る場所まで歩こう', at: [410, 264], done: () => reached() },
  { text: 'ドラム缶のそばまで行こう', at: [506, 276], done: () => reached() },
  { text: '「サイレン」を押して、ここに置こう', at: [506, 276], btn: 'siren', can: 'siren', done: () => G.put.length > 0 },
  { text: '音でゾンビが集まる。爆発は自分にも当たるので、光る所まではなれよう', at: [410, 264], start() { for (const o of G.put) o.life = 1e9; crowd(20, () => [rnd(730, 800), rnd(180, 340)]); crowd(18, () => [rnd(480, 640), rnd(0, 1) < .5 ? rnd(20, 60) : rnd(470, 510)]); }, done: () => reached() && gathered() >= 14 },
  { text: '集まった！ 「起爆」でドラム缶を撃とう', at: [410, 264], btn: 'det', can: 'det', done: () => G.st.chain > 0 },
  { text: () => `爆発がとなりの缶にうつった。これが「連鎖」！ ${G.st.best}体をまとめて倒した`, start() { for (const o of G.put) o.dead = true; }, done: t => t > 5 },
  { text: () => lesson.t > 25 ? `①缶のそばでサイレン ②はなれて5秒待つ ③起爆（最高 ${G.st.best}体）` : `今度は自分で。缶のそばにサイレンを置いて、一度に${LESSON_GOAL}体（最高 ${G.st.best}体）`, can: 'all', start() { G.st.best = 0; G.pl.hp = G.s.hpMax; for (const o of G.gim) Object.assign(o, { alive: true, fuse: -1, chain: null, wait: 0 }); for (const k in G.cds) G.cds[k] = 0; }, tick(dt) { for (const o of G.gim) if (!o.alive && o.wait > 4) o.wait = 4; if (G.zs.length < 38 && (lesson.sp = (lesson.sp || 0) - dt) <= 0) { lesson.sp = .28; spawnFar('normal'); } }, done: t => G.st.best >= LESSON_GOAL || t > 100 },
  { text: () => G.st.best >= LESSON_GOAL ? `みごと！ ${G.st.best}体をまとめて倒した` : 'ここまででも大丈夫。たくさん集めてから起爆するほど、多く倒せる', done: t => t > 3 },
];
const reached = () => { const [x, y] = STEPS[lesson.i].at; return hypot(G.pl.x - x, G.pl.y - y) < 24; };
const gathered = () => G.zs.reduce((n, z) => n + (abs(z.x - 540) < 80 && abs(z.y - 264) < 52), 0);
const lessonCan = k => { const c = STEPS[lesson.i].can; return c === 'all' || c === k; };
function lessonShow() { const s = STEPS[lesson.i]; txt($('tutT'), typeof s.text === 'function' ? s.text() : s.text); $('det').classList.toggle('glow', s.btn === 'det'); for (const k in btns) btns[k].classList.toggle('glow', s.btn === k); $('det').style.visibility = lesson.i < 4 ? 'hidden' : ''; $('acts').style.visibility = lesson.i < 2 ? 'hidden' : ''; }
function lessonStep(dt) { // game.js の step から、毎コマ呼ぶ
  const s = STEPS[lesson.i]; lesson.t += dt; if (s.tick) s.tick(dt); if (typeof s.text === 'function') txt($('tutT'), s.text()); if (!s.done(lesson.t)) return;
  if (++lesson.i >= STEPS.length) return lessonEnd(); lesson.t = 0; SND.level(); if (STEPS[lesson.i].start) STEPS[lesson.i].start(); lessonShow();
}
function lessonMark(cx, cy) { // 光る目印と、画面の外にあるときの矢印
  const at = STEPS[lesson.i] && STEPS[lesson.i].at; if (!at) return; const x = round(at[0] - cx), y = round(at[1] - cy), k = G.t * 1.2 % 1; ctx.lineWidth = 2;
  for (const [r, a] of [[20, .9], [20 + k * 14, .8 * (1 - k)]]) { ctx.strokeStyle = `rgba(255,226,107,${a})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * .8, 0, 0, TAU); ctx.stroke(); }
  if (reached()) return; const b = y - 26 - (floor(G.t * 4) & 1) * 3; for (const [c, o] of [['#0b0a14', 1], ['#ffe26b', 0]]) { ctx.fillStyle = c; for (let i = 0; i < 6; i++) ctx.fillRect(x - 5 + i - o, b + i - o, 11 - i * 2 + o * 2, 1 + o * 2); }
}
function lessonOff() { if (!lesson) return; lesson = null; $('app').classList.remove('tut'); $('det').style.visibility = $('acts').style.visibility = ''; $('det').classList.remove('glow'); }
function lessonStart() { dailyOff(); lesson = { i: 0, t: 0 }; $('app').classList.add('tut'); start(); }
function lessonEnd() { G.over = true; stickEnd(); SV.tut = 1; save(); lessonOff(); BGM.jingle(true); show('less'); }
$('how').onclick = () => { SND.init(); SND.put(); lessonStart(); };
$('tutX').onclick = () => { SV.tut = 1; save(); comeBase(); };
$('lesB').onclick = () => { SND.init(); comeBase(); }; $('lesG').onclick = () => { SND.init(); sel.stage = 0; sel.diff = 0; prep(); };
