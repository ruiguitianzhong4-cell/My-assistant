'use strict';
// 始まりのお話。初めて「はじめる」を押したときだけ出る（練習を終えると、もう出ない）
const STORY = ['街は、ゾンビであふれた。', '元は、どこかにある「感染の巣」。', '武器は少ない。でも、罠ならある。'], STORY_AIM = '集めて、吹き飛ばして、巣をたたけ！';
function openStory() {
  const box = $('storyT'); box.textContent = ''; [...STORY, STORY_AIM].forEach((s, i) => { const p = el('p', s === STORY_AIM ? 'gold' : '', s); p.style.animationDelay = .2 + i * .9 + 's'; box.append(p); }); show('story');
}
$('storyB').onclick = () => { SND.put(); lessonStart(); };

// エンディング。最終ステージの大ボスを（難易度ごとに）はじめて倒したときに流れる
const ENDING = ['長い夜が明けた。', '感染の元は断たれ、ゾンビたちは動きを止めた。', 'でも、街のどこかには まだ残っている。', '守る場所があるかぎり、戦いは続く。'];
let endAt = 0;
function openEnding() {
  const box = $('endT'); box.textContent = ''; const line = (s, c, t) => { const p = el('p', c, s); p.style.animationDelay = t + 's'; box.append(p); };
  ENDING.forEach((s, i) => line(s, '', .8 + i * 1.8)); line('クリアおめでとう！', 'gold', .8 + ENDING.length * 1.8); line(`出撃 ${SV.runs}回　★ ${starTotal()}/${starMax}`, '', 1.4 + ENDING.length * 1.8);
  endAt = performance.now(); show('ending');
}
$('endB').onclick = () => { SND.put(); show('result'); };
let skyline = null;
function drawEnding(now) { // 夜明けの街と、拠点の仲間の建物
  const t = (now - endAt) / 1000, k = calm ? 1 : min(1, t / 9), hz = round(VH * .75);
  const mix = (a, b) => `rgb(${a.map((v, i) => round(v + (b[i] - v) * k))})`, N = 14;
  for (let i = 0; i < N; i++) { const q = i / (N - 1), a = [24 + q * 40, 18 + q * 20, 52 + q * 30], b = [70 + q * 185, 70 + q * 125, 130 - q * 10]; ctx.fillStyle = mix(a, b); ctx.fillRect(0, floor(hz * i / N), VW, Math.ceil(hz / N) + 1); }
  const sx = round(VW * .5), sy = round(hz + 26 - k * 44), r = 24; ctx.globalAlpha = .5 * k; ctx.drawImage(ART.light.lamp, sx - 130, sy - 130, 260, 260); ctx.globalAlpha = 1; ctx.fillStyle = mix([190, 70, 50], [255, 236, 170]); for (let y = -r; y <= r; y++) { const w = floor(sqrt(r * r - y * y)); ctx.fillRect(sx - w, sy + y, w * 2, 1); }
  if (!skyline || skyline.w !== VW) { const R = ART.rng(9); skyline = { w: VW, b: [0, 1].map(l => { const o = []; for (let x = -6; x < VW;) { const w = 16 + R() * 26 | 0; o.push([x, w, (l ? 18 : 34) + R() * (l ? 34 : 48) | 0, R()]); x += w + (R() * 4 | 0); } return o; }) }; }
  skyline.b.forEach((L, l) => { ctx.fillStyle = l ? mix([18, 14, 34], [66, 48, 82]) : mix([26, 20, 48], [132, 88, 110]); for (const [x, w, h, q] of L) { ctx.fillRect(x, hz - h, w, h + 2); if (q > .6) ctx.fillRect(x + (w >> 1), hz - h - 7, 2, 7); if (q < .3) ctx.fillRect(x, hz - h - 4, w >> 1, 4); } });
  ctx.fillStyle = mix([20, 22, 34], [74, 82, 66]); ctx.fillRect(0, hz, VW, VH - hz); ctx.fillStyle = mix([26, 28, 42], [96, 102, 78]); for (let i = 0; i < 60; i++) ctx.fillRect((i * 97) % VW, hz + 4 + (i * 37) % max(1, VH - hz - 6), 5, 1);
  ['shop', 'medic', 'lab', 'defense'].forEach((n, i) => { const x = i < 2 ? sx - 178 + i * 74 : sx + 32 + (i - 2) * 74; ctx.drawImage(ART.build[n], x, hz - 50); });
  ctx.globalAlpha = (1 - k) * .55; ctx.fillStyle = '#0d0b1a'; ctx.fillRect(0, hz - 60, VW, VH); ctx.globalAlpha = 1;
  const a = (G.look ? G.look.p : ART.player)[sel.char][0], px = sx, py = hz + 18; ctx.fillStyle = 'rgba(8,6,20,.35)'; ctx.fillRect(px - 7, py - 1, 14, 3); ctx.drawImage(a.r, px - 10, py - a.r.height + 3);
  ctx.fillStyle = mix([60, 50, 80], [60, 44, 70]); for (let i = 0; i < 5; i++) { const x = (t * 9 + i * 57) % (VW + 40) - 20, y = 26 + i * 9 + sin(t + i) * 3, f = floor(t * 4 + i) % 2; ctx.fillRect(round(x), round(y), 2, 1); ctx.fillRect(round(x) - 2, round(y) - f, 2, 1); ctx.fillRect(round(x) + 2, round(y) - f, 2, 1); } // 鳥
}
