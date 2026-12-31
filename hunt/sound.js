'use strict';
// 曲と効果音。音声ファイルは使わず、その場で演奏する。曲はすべてこのゲームのためのオリジナル。
// 曲を足すときは SONGS に書く。
//   scale=音階（半音の数）。メロディや爪弾きの数字は「音階の何番目か」（5 で1オクターブ上の始まり）
//   lead は8分音符で1小節（- はのばす、. は休み）。roots は小節ごとの低音（半音）
//   taiko・shime・kane は16分音符で1小節（X=強い x=弱い .=休み）。pluck も16分音符
//   強さ（level）0=獣が気づく前 1=戦い 2=怒り 3=瀕死。数字が付いた段だけ、その強さで鳴る
const SONGS = {
  camp: { bpm: 70, root: 146.8, scale: [0, 2, 5, 7, 9], roots: [0, 0, 5, 0, -3, -3, 5, 0], drone: 1, bassAt: [0], leadVol: .15,
    taiko: 'x...............', pluck: ['0..2..3...5...3.', '0...3..5..4.3...', '2..3..5...3.....', '0..2..3.........'],
    lead: ['. . . . 5 - - -', '4 - 3 - - - . .', '3 - - 4 5 - 7 -', '5 - - - - - . .', '. . 7 - 6 - 5 -', '4 - 5 - 3 - - -', '2 - 3 - 4 - 3 -', '0 - - - - - . .'] },
  horn: { bpm: 122, root: 146.8, scale: [0, 1, 5, 7, 8], roots: [0, 0, -4, -4, -7, -7, -5, 0], drone: 1, bassAt: [0, 3, 6, 8, 11, 14], leadVol: .17,
    taiko: 'X..x..X.x.X..xx.', taiko2: 'X..xX.X.X.XxX.XX', shime: 'x.xxx.xxx.xxx.xx', kane: '....x.......x...', pluck: ['0.0.1.0.3.0.1.0.', '0.0.1.0.2.1.0.0.'], pluck2: ['0010301050103010', '0010201040102010'],
    lead: ['5 - - 4 3 - - -', '4 - 3 2 3 - - .', '5 - - 6 5 - 4 3', '4 - 3 - 2 - - .', '3 - - 4 5 - 7 -', '6 - 5 4 5 - - .', '7 - 6 5 4 - 3 -', '5 - - - - - . .', '8 - - 7 5 - 6 5', '7 - - - 5 - . .', '6 - 5 4 3 - 4 5', '6 - - - - - . .', '8 - 7 - 8 9 8 7', '5 - 6 5 4 - 3 .', '4 - 5 - 6 - 7 -', '5 - - - - - . .'] },
  bird: { bpm: 140, root: 164.8, scale: [0, 2, 3, 7, 8], roots: [0, 0, -4, -4, 3, 3, -5, 0], drone: 1, bassAt: [0, 6, 8, 14], leadVol: .16,
    taiko: 'X.....x.X...x...', taiko2: 'X..x..x.X.xxX.x.', shime: 'x..xx..xx..xx.x.', kane: 'x.....x.....x...', pluck: ['0.2.3.5.7.5.3.2.', '0.3.5.7.8.7.5.3.'], pluck2: ['0235752302357523', '0357875303578753'],
    lead: ['5 - 4 3 5 - 7 -', '8 - - 7 5 - . .', '4 - 3 2 3 - 4 5', '3 - - - - - . .', '5 - 6 7 8 - 7 6', '7 - - 8 10 - . .', '9 - 8 7 8 - 6 5', '5 - - - - - . .', '. . 10 - 9 8 7 -', '8 - 7 5 7 - - -', '. . 8 - 7 5 4 -', '5 - 4 3 5 - - -', '7 - 8 - 10 - 12 -', '10 - - 9 8 - 7 -', '6 - 7 - 8 - 6 -', '5 - - - - - . .'] },
};
const SND = (() => {
  let C, noise, str, bright, comp, mus, sfx, rev, bus, on = { bgm: true, se: true }, muf = 1;
  const semi = n => 2 ** (n / 12);
  function build(ctx) { // 音の通り道：曲 → mus、効果音 → sfx、どちらも響き（rev）を少し足して comp へ
    C = ctx; const sr = C.sampleRate, buf = (sec, f) => { const b = C.createBuffer(1, Math.floor(sr * sec), sr); f(b.getChannelData(0)); return b; };
    noise = buf(1, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const ks = (dec, tone) => buf(1.6, d => { const N = Math.round(sr / 220); let p = 0; for (let i = 0; i < d.length; i++) { if (i < N) { p = p * tone + (Math.random() * 2 - 1) * (1 - tone); d[i] = p * 1.6; } else d[i] = dec * .5 * (d[i - N] + d[i - N + 1 < i ? i - N + 1 : i - N]); } }); // 弦をはじく音
    str = ks(.998, .55); bright = ks(.985, .1);
    comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; const out = C.createGain(); out.gain.value = .8; comp.connect(out).connect(C.destination);
    mus = C.createGain(); sfx = C.createGain(); mus.gain.value = on.bgm ? .62 : 0; sfx.gain.value = on.se ? .95 : 0; mus.connect(comp); sfx.connect(comp);
    const cv = C.createConvolver(), g = C.createGain(); cv.buffer = buf(1.7, d => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }); g.gain.value = .5; rev = C.createGain(); rev.connect(cv).connect(g); g.connect(comp);
  }
  function audio() { try { if (!C) build(new (window.AudioContext || window.webkitAudioContext)()); if (C.state !== 'running' && !document.hidden) C.resume(); } catch (e) {} }
  const env = (t, a, v, d) => { const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; };
  function wet(node, amt, to) { const g = C.createGain(); g.gain.value = amt; node.connect(g); g.connect(to === sfx ? (on.se ? rev : sfx) : bus.rev); }
  // --- 楽器（t=時刻） ---
  function osc(type, f0, f1, t, d, v, to, w = 0, a = .003) { const o = C.createOscillator(), g = env(t, a, v, d); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(g).connect(to); if (w) wet(g, w, to); o.start(t); o.stop(t + a + d + .02); return o; }
  function nz(f0, f1, t, d, v, to, q = 1, w = 0, a = .004, type = 'bandpass') { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = env(t, a, v, d); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(f).connect(g).connect(to); if (w) wet(g, w, to); s.start(t, Math.random() * .5); s.stop(t + a + d + .02); }
  const don = (t, v, to, p = 1) => { osc('sine', 150 * p, 52 * p, t, .42, v, to, .18); osc('triangle', 260 * p, 90 * p, t, .09, v * .5, to); nz(900, 200, t, .06, v * .5, to, .7); };
  const ka = (t, v, to) => { nz(2600, 1700, t, .05, v, to, 2.5); osc('triangle', 620, 430, t, .05, v * .5, to); };
  const kane = (t, v, to) => [2093, 2794, 4186].forEach((f, i) => osc('sine', f * 1.003, f, t, .5 - i * .12, v / (i + 1), to, .3));
  function pluck(t, f, v, to, b) { const s = C.createBufferSource(), g = C.createGain(); s.buffer = b ? bright : str; s.playbackRate.value = f / 220; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + (b ? .35 : 1.3)); s.connect(g).connect(to); wet(g, b ? .08 : .3, to); s.start(t); s.stop(t + (b ? .4 : 1.35)); }
  function fue(t, f, d, v, to, soft) { // 笛：下からすくい上げて入り、あとからゆれる。息の音を少し足す
    const o = C.createOscillator(), o2 = C.createOscillator(), l = C.createOscillator(), lg = C.createGain(), g = C.createGain(), g2 = C.createGain(); o.type = 'sine'; o2.type = 'triangle'; o2.frequency.setValueAtTime(f * 2, t); g2.gain.value = soft ? .06 : .16;
    o.frequency.setValueAtTime(f * .955, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); l.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(d > .35 ? f * .011 : 0, t + Math.min(d, .5)); l.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (soft ? .09 : .035)); g.gain.setValueAtTime(v, t + Math.max(.04, d - .08)); g.gain.linearRampToValueAtTime(.0001, t + d + .05); o.connect(g); o2.connect(g2).connect(g); g.connect(to); wet(g, .45, to);
    nz(f * 2, f * 1.8, t, Math.min(.16, d), v * .35, to, 2, .2, .02); [o, o2, l].forEach(x => { x.start(t); x.stop(t + d + .08); });
  }
  function low(t, f, d, v, to) { const o = C.createOscillator(), fl = C.createBiquadFilter(), g = env(t, .008, v, d); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.setValueAtTime(520, t); fl.frequency.exponentialRampToValueAtTime(140, t + d); o.connect(fl).connect(g).connect(to); o.start(t); o.stop(t + d + .05); }
  function pad(t, f, d, v, to) { const fl = C.createBiquadFilter(), g = C.createGain(); fl.type = 'lowpass'; fl.frequency.value = 480; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.linearRampToValueAtTime(.0001, t + d * 1.12); [1, 1.004, 1.498].forEach(m => { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * m; o.connect(fl); o.start(t); o.stop(t + d * 1.15); }); fl.connect(g).connect(to); wet(g, .3, to); }

  // --- 曲 ---
  let cur = null, level = 0;
  function newBus(name) { const g = C.createGain(), r = C.createGain(); g.connect(mus); r.connect(rev); return { name, song: SONGS[name], g, rev: r, step: 0, next: C.currentTime + .08 }; }
  function step(b, lv, t) { // 16分音符1つぶん
    bus = b; const s = b.song, n = b.step % 16, bar = Math.floor(b.step / 16), L = s.lead.length, sec = 60 / s.bpm / 4, to = b.g, root = s.root * semi(s.roots[bar % s.roots.length]), camp = b.name === 'camp';
    const fr = d => s.root * semi(s.scale[d % 5] + 12 * Math.floor(d / 5)), hit = (p, f) => { const c = p && p[n]; if (c === 'X') f(1); else if (c === 'x') f(.5); };
    if (n === 0 && bar % 2 === 0) pad(t, s.root / 2 * semi(s.roots[bar % s.roots.length]), sec * 32, lv === 0 && !camp ? .1 : .055, to);
    if (camp) { hit(s.taiko, v => { if (bar % 2 === 0) don(t, v * .35, to, .8); }); }
    else if (lv === 0) { if (n === 0 && bar % 2 === 0) don(t, .3, to, .75); if (n === 3 && bar % 4 === 2) don(t, .16, to, .75); }
    else {
      hit(lv === 2 ? s.taiko2 : s.taiko, v => don(t, v * .62, to, v > .6 ? 1 : 1.5)); hit(s.shime, v => ka(t, (lv === 2 ? .2 : .11) * (n % 4 ? .7 : 1), to)); if (lv === 2) hit(s.kane, () => kane(t, .045, to));
      if (bar % 8 === 7 && n > 9) don(t, .22 + (n - 9) * .06, to, 1.7); // 8小節ごとの連打
      if (s.bassAt.includes(n)) low(t, root / 2, sec * 2.6, .2, to);
    }
    if (camp || lv > 0) { const p = lv === 2 ? s.pluck2 : s.pluck, c = p[bar % p.length][n]; if (c !== '.') pluck(t, camp ? fr(+c) : root * semi(s.scale[+c % 5] + 12 * Math.floor(+c / 5)), camp ? .3 : lv === 2 ? .2 : .24, to, b.name === 'horn'); }
    // 笛：戦いでは、1回りするごとに8小節休む。怒りの間は1オクターブ上を重ねる
    const cyc = L + (camp ? 4 : 8), lb = bar % cyc; if (n % 2 === 0 && lb < L && (camp || lv > 0)) { const bars = s.lead, seq = bars[lb].split(' '), i = n / 2, c = seq[i]; if (c !== '-' && c !== '.') { let len = 1, j = i + 1; while (j < 8 && seq[j] === '-') { len++; j++; } const f = fr(+c) * 2, d = len * 2 * sec * .96; fue(t, f, d, s.leadVol * (lv === 3 ? .8 : 1), to, camp || lv === 3); if (lv === 2) fue(t, f / 2, d, s.leadVol * .5, to); } }
    b.step++; return sec;
  }
  function tick() { if (!C || C.state !== 'running' || !cur) return; if (cur.next < C.currentTime - .3) cur.next = C.currentTime + .05; while (cur.next < C.currentTime + .18) cur.next += step(cur, level, cur.next); }
  setInterval(tick, 40);
  function music(name, lv = 0) { // 毎コマ呼んでよい。曲が変わるときだけ切り替える
    level = lv; if (!C || (cur ? cur.name : null) === name) return; const t = C.currentTime; if (cur) { const o = cur; for (const g of [o.g, o.rev]) { g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + .7); } setTimeout(() => { o.g.disconnect(); o.rev.disconnect(); }, 2600); } cur = name ? newBus(name) : null; }
  const vol = () => { if (!C) return; mus.gain.setTargetAtTime(on.bgm ? .62 * muf : 0, C.currentTime, .08); sfx.gain.setTargetAtTime(on.se ? .95 : 0, C.currentTime, .02); };
  function duck(d = .5) { if (!C || !on.bgm) return; const t = C.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(.2 * muf, t, .015); mus.gain.setTargetAtTime(.62 * muf, t + d, .18); } // 大事な音のとき、曲を少し下げる

  // --- 効果音 ---
  let off = 0; const T = () => C.currentTime + off, S = f => (...a) => { if (!C || C.state !== 'running' || !on.se) return; bus = { rev }; f(T(), ...a); }, D5 = 587.3, sc = [0, 3, 5, 7, 10]; // 技の音は、どの曲にも合いやすい5音から選ぶ
  const SFX = {
    swing: S((t, w) => w === 'ds' ? nz(1500, 4200, t, .1, .8, sfx, 1.4, 0, .02) : nz(320, 1500, t, .2, 1.3, sfx, 1.1, 0, .05)),
    hit: S((t, p, w) => { if (w === 'ds') { nz(3000, 900, t, .07, .5, sfx, .8); osc('triangle', 300, 90, t, .08, .4, sfx); } else { nz(1500, 220, t, .13, .8, sfx, .6); osc('triangle', 190, 48, t, .2, .6 * p, sfx); if (p > 1.2) don(t, .4, sfx, .9); } }),
    clang: S(t => { nz(2600, 1300, t, .07, .3, sfx, 2); osc('square', 880, 690, t, .07, .07, sfx); }),
    crack: S(t => { nz(4200, 500, t, .45, .8, sfx, .6, .3); [1318, 1760, 2349, 3136].forEach((f, i) => osc('sine', f, f * .72, t + i * .045, .5, .13, sfx, .5)); don(t, .7, sfx, .8); duck(.5); }),
    hurt: S(t => { osc('sawtooth', 210, 55, t, .22, .3, sfx); nz(500, 90, t, .28, .8, sfx, .7); duck(.35); }),
    step: S(t => { osc('sine', 78, 34, t, .16, .3, sfx); nz(260, 110, t, .08, .12, sfx); }),
    slam: S(t => { osc('sine', 100, 26, t, .6, .85, sfx, .15); nz(420, 60, t, .5, .8, sfx, .7, .15); }),
    roar: S((t, sp) => { duck(1.2); if (sp === 'bird') [0, .32].forEach((d, i) => { const o = osc('sawtooth', 1250 + i * 180, 620, t + d, .55 + i * .35, .22, sfx, .5, .03); osc('triangle', 2500, 1500, t + d, .5, .24, sfx, .5, .03); nz(3400, 1500, t + d, .5, .35, sfx, 3, .4, .03); }); else { osc('sawtooth', 128, 46, t, 1.35, .3, sfx, .3, .12); osc('sawtooth', 191, 66, t, 1.2, .18, sfx, .3, .12); nz(760, 160, t, 1.3, .8, sfx, .8, .3, .1); } }),
    warn: S(t => { osc('sine', 1174, 1568, t, .13, .1, sfx, .3); ka(t, .16, sfx); }),
    up: S((t, l) => { const f = D5 * semi(sc[Math.min(4, l)]); osc('triangle', f, f, t, .28, .22, sfx, .4); osc('sine', f * 2, f * 2, t, .2, .1, sfx, .4); }),
    dodge: S(t => nz(900, 2600, t, .13, .9, sfx, .9, 0, .02)),
    // 吸収：吸い込む音のあとに鈴。持っている技の数で音が上がる
    absorb: S((t, n = 0) => { duck(.45); nz(300, 2800, t, .06, .8, sfx, 1.4, .3, .2); [0, 2, 4].forEach((k, i) => { const f = D5 * semi(sc[(k + n) % 5] + (k + n > 4 ? 12 : 0)); pluck(t + .16 + i * .055, f, .42, sfx); osc('sine', f * 2, f * 2, t + .16 + i * .055, .55, .1, sfx, .6); }); }),
    ready: S(t => { osc('triangle', D5, D5 * 1.5, t, .1, .2, sfx, .3); ka(t + .02, .2, sfx); }),
    wear: S(t => { duck(.5); nz(400, 5200, t, .5, .4, sfx, 2.2, .5, .12); [0, 7, 12].forEach((k, i) => osc('triangle', D5 / 2 * semi(k), D5 / 2 * semi(k), t + i * .07, .8, .17, sfx, .5, .02)); kane(t + .2, .07, sfx); }),
    cast: S((t, k) => { don(t, .5, sfx, 1.1); if (k === 'dart' || k === 'peck') [0, .04, .08].forEach(d => nz(2600, 700, t + d, .14, .35, sfx, 2)); else if (k === 'gust') nz(260, 1100, t, 1.1, .5, sfx, 1.5, .2, .2); else nz(260, 1700, t, .35, .6, sfx, .9, .2, .05); }),
    sync: S(t => { duck(.4); don(t, .95, sfx, .8); nz(3800, 400, t, .28, .6, sfx, .7, .4); [0, 7, 12].forEach(k => osc('triangle', D5 * semi(k), D5 * semi(k), t, .45, .12, sfx, .6)); }),
    just: S(t => { duck(.9); don(t, .72, sfx, .65); don(t + .1, .5, sfx, .8); kane(t, .13, sfx); nz(5200, 300, t, .6, .7, sfx, .6, .6); [0, 5, 7, 12, 17].forEach((k, i) => osc('triangle', D5 * semi(k), D5 * semi(k), t + i * .03, 1, .12, sfx, .8)); }),
    drink: S(t => [0, 1, 2].forEach(i => osc('sine', 440 * semi(sc[i + 1]), 440 * semi(sc[i + 1]) * 1.12, t + i * .12, .13, .18, sfx, .2))),
    forge: S(t => [0, .22].forEach(d => { osc('square', 1480, 1230, t + d, .14, .08, sfx, .4); kane(t + d, .09, sfx); nz(4200, 1500, t + d, .12, .4, sfx, 1); })),
    win: S(t => { [0, .18, .36, .45, .54, .63].forEach((d, i) => don(t + d, .5 + i * .06, sfx, i < 2 ? 1 : 1.4)); don(t + .84, 1, sfx, .8); kane(t + .84, .1, sfx); [[5, .84, .22], [6, 1.06, .22], [7, 1.28, .22], [8, 1.5, .34], [7, 1.84, .2], [10, 2.04, 1.5]].forEach(([k, d, l]) => { const f = 293.7 * semi([0, 2, 5, 7, 9][k % 5] + 12 * Math.floor(k / 5)); fue(t + d, f, l, .2, sfx); pluck(t + d, f / 2, .4, sfx); }); }),
    lose: S(t => { [[5, 0, .5], [4, .5, .5], [1, 1, .5], [0, 1.5, 1.6]].forEach(([k, d, l]) => fue(t + d, 293.7 * semi([0, 1, 5, 7, 8][k % 5] + 12 * Math.floor(k / 5)), l, .16, sfx, 1)); don(t + 1.5, .6, sfx, .7); }),
  };
  return { audio, SFX, music, duck, hiss: S((t, f0, f1, d, v, q = 1) => nz(f0, f1, t, d, v, sfx, q, .1, d * .2)),
    set(o) { on = { ...on, ...o }; vol(); }, soft(v) { if (muf !== v) { muf = v; vol(); } }, sleep(h) { if (C) h ? C.suspend() : C.resume(); },
    // 動作確認用：聞かずに調べられるよう、曲や効果音を波形にして返す
    async render(name, lv, sec, fx) { const keep = [C, cur, level]; build(new OfflineAudioContext(1, 44100 * sec, 44100)); if (fx) { Object.defineProperty(C, 'state', { value: 'running' }); off = 1; SFX[fx](...(lv || [])); off = 0; } else { const b = newBus(name); let t = .05; while (t < sec) t += step(b, lv, t); } const ctx = C, r = (await ctx.startRendering()).getChannelData(0); C = null; if (keep[0]) build(keep[0]); return r; } };
})();
