'use strict';
// 曲と効果音。曲は music/ の録音音源オーケストラ（作り方は music/make.py）、効果音はその場で作る。
// 戦いの曲は、同じ長さの3枚の演奏（calm=静か main=戦い rage=怒りの重ね）を同時に鳴らし、大きさだけを変える
//   強さ（level）0=獣が気づく前 1=戦い 2=怒り 3=瀕死
const SONGS = { camp: { len: 54.85714, f: ['camp'] }, horn: { len: 60.95238, f: ['horn-calm', 'horn-main', 'horn-rage'] }, bird: { len: 57.31343, f: ['bird-calm', 'bird-main', 'bird-rage'] }, fin: { len: 64, f: ['fin-calm', 'fin-main', 'fin-rage'] } };
const LOOP_AT = .4, MIX = [[1.3, 0, 0], [0, 1, 0], [0, 1, 1], [.9, .7, 0]]; // LOOP_AT は make.py の LEAD と同じ
const SND = (() => {
  let C, noise, str, comp, mus, sfx, rev, on = { bgm: true, se: true }, muf = 1;
  const semi = n => 2 ** (n / 12);
  function build(ctx) { // 音の通り道：曲 → mus、効果音 → sfx、どちらも響き（rev）を少し足して comp へ
    C = ctx; const sr = C.sampleRate, buf = (sec, f) => { const b = C.createBuffer(1, Math.floor(sr * sec), sr); f(b.getChannelData(0)); return b; };
    noise = buf(1, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const ks = (dec, tone) => buf(1.6, d => { const N = Math.round(sr / 220); let p = 0; for (let i = 0; i < d.length; i++) { if (i < N) { p = p * tone + (Math.random() * 2 - 1) * (1 - tone); d[i] = p * 1.6; } else d[i] = dec * .5 * (d[i - N] + d[i - N + 1 < i ? i - N + 1 : i - N]); } }); // 弦をはじく音
    str = ks(.998, .55);
    comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; const out = C.createGain(); out.gain.value = .8; comp.connect(out).connect(C.destination);
    mus = C.createGain(); sfx = C.createGain(); mus.gain.value = on.bgm ? .62 : 0; sfx.gain.value = on.se ? .95 : 0; mus.connect(comp); sfx.connect(comp);
    const cv = C.createConvolver(), g = C.createGain(); cv.buffer = buf(1.7, d => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }); g.gain.value = .5; rev = C.createGain(); rev.connect(cv).connect(g); g.connect(comp);
  }
  function audio() { try { if (!C) build(new (window.AudioContext || window.webkitAudioContext)()); if (C.state !== 'running' && !document.hidden) C.resume(); } catch (e) {} }
  const env = (t, a, v, d) => { const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; };
  function wet(node, amt) { const g = C.createGain(); g.gain.value = amt; node.connect(g).connect(rev); }
  // --- 楽器（t=時刻） ---
  function osc(type, f0, f1, t, d, v, to, w = 0, a = .003) { const o = C.createOscillator(), g = env(t, a, v, d); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(g).connect(to); if (w) wet(g, w, to); o.start(t); o.stop(t + a + d + .02); return o; }
  function nz(f0, f1, t, d, v, to, q = 1, w = 0, a = .004, type = 'bandpass') { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = env(t, a, v, d); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(f).connect(g).connect(to); if (w) wet(g, w, to); s.start(t, Math.random() * .5); s.stop(t + a + d + .02); }
  const don = (t, v, to, p = 1) => { osc('sine', 150 * p, 52 * p, t, .42, v, to, .18); osc('triangle', 260 * p, 90 * p, t, .09, v * .5, to); nz(900, 200, t, .06, v * .5, to, .7); };
  const ka = (t, v, to) => { nz(2600, 1700, t, .05, v, to, 2.5); osc('triangle', 620, 430, t, .05, v * .5, to); };
  const kane = (t, v, to) => [2093, 2794, 4186].forEach((f, i) => osc('sine', f * 1.003, f, t, .5 - i * .12, v / (i + 1), to, .3));
  function pluck(t, f, v, to) { const s = C.createBufferSource(), g = C.createGain(); s.buffer = str; s.playbackRate.value = f / 220; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.3); s.connect(g).connect(to); wet(g, .3); s.start(t); s.stop(t + 1.35); }

  // --- 曲 ---
  const raw = {}, dec = {}; let cur = null, level = 0, ready = '';
  const bytes = f => raw[f] || (raw[f] = fetch(`music/${f}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null).then(b => { if (!b) setTimeout(() => delete raw[f], 8000); return b; }));
  const decode = f => dec[f] || (dec[f] = bytes(f).then(b => b && new Promise((ok, ng) => C.decodeAudioData(b.slice(0), ok, ng))).catch(() => null).then(b => { if (!b) setTimeout(() => delete dec[f], 8000); return b; }));
  function prep(name) { if (!C || ready === name) return; ready = name; for (const n in SONGS) if (n !== name && n !== 'camp' && !(cur && cur.name === n)) SONGS[n].f.forEach(f => delete dec[f]); [...SONGS[name].f, 'win', 'lose'].forEach(decode); } // 次に使う曲を先に用意し、使わない獣の曲は手放す（メモリの節約）
  const mixTo = (o, sec) => o.g && o.g.forEach((g, i) => g.gain.setTargetAtTime(o.name === 'camp' ? 1 : MIX[level][i], C.currentTime, sec));
  function music(name, lv = 0) { // 毎コマ呼んでよい。変わったときだけ切り替える
    if (!C) return; if ((cur ? cur.name : null) === name) { if (level !== lv) { const up = lv === 2; level = lv; mixTo(cur || {}, up ? .12 : .7); } return; }
    if (cur && cur.g) { const o = cur; o.all.gain.setTargetAtTime(0, C.currentTime, .22); setTimeout(() => { o.src.forEach(s => s.stop()); o.all.disconnect(); }, 1500); }
    level = lv; if (!name) { cur = null; return; } const me = cur = { name }, S = SONGS[name]; if (name !== 'camp') prep(name);
    Promise.all(S.f.map(decode)).then(bs => {
      if (cur !== me) return; if (bs.some(b => !b)) { setTimeout(() => { if (cur === me) cur = null; }, 9000); return; } // 読み込めなかったら、あとでやり直す
      me.all = C.createGain(); me.all.connect(mus); const t = C.currentTime + .06; me.g = []; me.src = bs.map((b, i) => { const s = C.createBufferSource(), g = C.createGain(); s.buffer = b; s.loop = true; s.loopStart = LOOP_AT; s.loopEnd = LOOP_AT + S.len; g.gain.value = name === 'camp' ? 1 : MIX[level][i]; s.connect(g).connect(me.all); s.start(t, LOOP_AT - .03); me.g.push(g); return s; });
    }); }
  function jingle(f) { if (!C || !on.bgm) return; decode(f).then(b => { if (!b) return; const s = C.createBufferSource(); s.buffer = b; s.connect(mus); s.start(); }); }
  const vol = () => { if (!C) return; mus.gain.setTargetAtTime(on.bgm ? .62 * muf : 0, C.currentTime, .08); sfx.gain.setTargetAtTime(on.se ? .95 : 0, C.currentTime, .02); };
  function duck(d = .5) { if (!C || !on.bgm) return; const t = C.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(.2 * muf, t, .015); mus.gain.setTargetAtTime(.62 * muf, t + d, .18); } // 大事な音のとき、曲を少し下げる

  // --- 効果音 ---
  let off = 0; const T = () => C.currentTime + off, S = f => (...a) => { if (!C || C.state !== 'running' || !on.se) return; f(T(), ...a); }, D5 = 587.3, sc = [0, 3, 5, 7, 10]; // 技の音は、どの曲にも合いやすい5音から選ぶ
  const SFX = {
    swing: S((t, w) => w === 'ds' ? nz(1500, 4200, t, .1, .8, sfx, 1.4, 0, .02) : nz(320, 1500, t, .2, 1.3, sfx, 1.1, 0, .05)),
    hit: S((t, p, w) => { if (w === 'ds') { nz(3000, 900, t, .07, .5, sfx, .8); osc('triangle', 300, 90, t, .08, .4, sfx); } else { nz(1500, 220, t, .13, .8, sfx, .6); osc('triangle', 190, 48, t, .2, .6 * p, sfx); if (p > 1.2) don(t, .4, sfx, .9); } }),
    clang: S(t => { nz(2600, 1300, t, .07, .3, sfx, 2); osc('square', 880, 690, t, .07, .07, sfx); }),
    crack: S(t => { nz(4200, 500, t, .45, .8, sfx, .6, .3); [1318, 1760, 2349, 3136].forEach((f, i) => osc('sine', f, f * .72, t + i * .045, .5, .13, sfx, .5)); don(t, .7, sfx, .8); duck(.5); }),
    hurt: S(t => { osc('sawtooth', 210, 55, t, .22, .3, sfx); nz(500, 90, t, .28, .8, sfx, .7); duck(.35); }),
    step: S(t => { osc('sine', 78, 34, t, .16, .3, sfx); nz(260, 110, t, .08, .12, sfx); }),
    slam: S(t => { osc('sine', 100, 26, t, .6, .85, sfx, .15); nz(420, 60, t, .5, .8, sfx, .7, .15); }),
    roar: S((t, sp) => { duck(1.2); if (sp === 'fin') { osc('sawtooth', 74, 38, t, 1.5, .3, sfx, .3, .15); osc('square', 62, 110, t + .1, .9, .1, sfx, .3, .2); for (let i = 0; i < 7; i++) osc('sine', 160 + i * 22, 300 + i * 40, t + .1 + i * .13, .1, .24, sfx, .3); nz(420, 130, t, 1.4, .8, sfx, 1.2, .3, .1); } else if (sp === 'bird') [0, .32].forEach((d, i) => { const o = osc('sawtooth', 1250 + i * 180, 620, t + d, .55 + i * .35, .22, sfx, .5, .03); osc('triangle', 2500, 1500, t + d, .5, .24, sfx, .5, .03); nz(3400, 1500, t + d, .5, .35, sfx, 3, .4, .03); }); else { osc('sawtooth', 128, 46, t, 1.35, .3, sfx, .3, .12); osc('sawtooth', 191, 66, t, 1.2, .18, sfx, .3, .12); nz(760, 160, t, 1.3, .8, sfx, .8, .3, .1); } }),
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
    win: () => jingle('win'),
    lose: () => jingle('lose'),
  };
  return { audio, SFX, music, prep, bytes, duck, hiss: S((t, f0, f1, d, v, q = 1) => nz(f0, f1, t, d, v, sfx, q, .1, d * .2)),
    set(o) { on = { ...on, ...o }; vol(); }, soft(v) { if (muf !== v) { muf = v; vol(); } }, sleep(h) { if (C) h ? C.suspend() : C.resume(); },
    // 動作確認用：聞かずに調べられるよう、曲や効果音を波形にして返す
    async render(fx, args = [], sec = 4) { const keep = C; build(new OfflineAudioContext(1, 44100 * sec, 44100)); Object.defineProperty(C, 'state', { value: 'running' }); off = 1; SFX[fx](...args); off = 0; const r = (await C.startRendering()).getChannelData(0); C = null; if (keep) build(keep); return r; },
    get info() { return { name: cur && cur.name, level, playing: !!(cur && cur.g), vol: cur && cur.g ? cur.g.map(g => +g.gain.value.toFixed(2)) : [], kept: Object.keys(dec) }; } };
})();
