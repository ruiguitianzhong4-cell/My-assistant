'use strict';
// 強化した武器・罠の見た目。強化が一定まで進むと、元の絵（着せかえ中の絵もそのまま）に飾りを重ねて一段階豪華にする。強さは変えない。
// 足すときは ADD に「名前: 飾りを描く関数」を足す。座標は元の絵の左上が (0,0)。まわりに P ドットはみ出してよい。
const TIER_AT = 5, TIER_FIX = 3, TIER_CARD = { dmg: 3, trap: 3, siren: 2 }; // 拠点の強化の段／固定の罠の段／戦闘中のカードの枚数
const TIER = (() => {
  const P = 5, memo = new WeakMap(), Y = '#ffd24a', L = '#fff3b0', O = '#c98a1c', C = '#8be9ff', W = '#ffffff', R = '#ff4a3d';
  const ADD = {
    // 武器（銃口は右）
    shotgun: p => { p('#c4ccda', 6, 3, 13, 2); p('#ffffff', 6, 3, 13, 1); p(Y, 6, 1, 2, 4); p(Y, 13, 1, 2, 4); p(Y, 17, 0, 3, 5); p(L, 17, 0, 3, 1); p(O, 0, 2, 2, 4); p('#3c4252', 8, -2, 6, 2); p(R, 13, -2, 1, 2); },
    flame: p => { p('#e8443a', 4, 4, 9, 5); p('#ff9a7a', 4, 4, 9, 1); p(Y, 6, 4, 1, 5); p(Y, 10, 4, 1, 5); p('#c4ccda', 14, 0, 5, 5); p('#6ae0ff', 18, 1, 2, 3); p(W, 19, 2, 1, 1); p(Y, 0, 2, 2, 3); },
    rocket: p => { p('#8fae7c', 2, -3, 16, 4); p('#c0d8ac', 2, -3, 16, 1); p('#e8443a', 18, -3, 4, 4); p(W, 21, -2, 1, 2); p(Y, 5, -3, 2, 10); p(Y, 13, -3, 2, 10); p(L, 5, -3, 2, 1); p(L, 13, -3, 2, 1); },
    tesla: p => { p(Y, 0, 2, 2, 5); p(Y, 7, 1, 1, 7); for (const x of [9, 12, 15]) { p(C, x, -2, 2, 12); p(W, x, -2, 1, 3); } p('#4ab4ff', 17, 0, 5, 9); p(W, 18, 2, 3, 5); },
    mgun: p => { p(Y, 0, 3, 2, 5); p('#ff5a4a', 9, -2, 8, 3); p('#ff5a4a', 9, 9, 8, 3); p(W, 16, -2, 4, 4); p(W, 16, 8, 4, 4); p('#c79bff', 13, 4, 6, 2); p(W, 15, 5, 2, 1); p(Y, 6, 2, 1, 7); },
    freeze: p => { p(Y, 0, 2, 2, 5); p('#6ad0ff', 5, 4, 8, 6); p(W, 6, 5, 5, 1); p(W, 15, -2, 2, 11); p('#a8ecff', 17, 0, 3, 7); p(W, 19, 2, 3, 3); p(C, 8, -2, 2, 4); p(W, 8, -3, 1, 3); },
    // 置くもの
    mine: p => { p(Y, 1, 6, 12, 2); p(L, 1, 6, 12, 1); for (const x of [0, 4, 9, 13]) p('#e9f0fa', x, -1 + (x % 9 ? 0 : 4), 1, 3); p(R, 3, 3, 2, 2); p(R, 9, 3, 2, 2); p(W, 3, 3, 1, 1); p(W, 9, 3, 1, 1); },
    snare: p => { for (let i = 0; i < 5; i++) { p(Y, 2 + i * 3, -2, 2, 5); p(L, 2 + i * 3, -2, 1, 3); p(Y, 2 + i * 3, 9, 2, 4); } p('#e2506a', 7, 4, 4, 4); p('#ffc0d0', 7, 4, 2, 2); p(Y, 0, 4, 2, 5); p(Y, 16, 4, 2, 5); },
    turret: p => { p(Y, 2, 9, 16, 3); p(L, 2, 9, 16, 1); p('#e8443a', 4, 2, 12, 2); p(Y, 8, -3, 1, 5); p(R, 7, -5, 3, 3); p('#5a6478', 1, 3, 3, 6); p('#5a6478', 16, 3, 3, 6); p('#ffb03a', 1, 3, 3, 1); p('#ffb03a', 16, 3, 3, 1); },
    tgun: p => { p('#c4ccda', 1, -2, 15, 3); p(W, 1, -2, 15, 1); p('#c4ccda', 1, 4, 15, 3); p(Y, 4, -2, 2, 9); p('#ff9426', 15, -2, 2, 3); p('#ff9426', 15, 4, 2, 3); },
    decoy: p => { p('#e8443a', 4, -2, 10, 5); p('#ff9a7a', 5, -2, 6, 1); p(Y, 3, 2, 12, 1); p(Y, 8, -5, 2, 4); p('#d8344a', 4, 13, 3, 8); p('#d8344a', 8, 14, 3, 8); p('#d8344a', 12, 13, 3, 8); p(W, 4, 15, 11, 1); p(L, 5, 10, 1, 3); p(L, 9, 11, 1, 3); p(L, 13, 10, 1, 3); },
    siren: p => { for (const x of [-3, 17]) { p(Y, x, 6, 6, 9); p(L, x, 6, 6, 1); p(O, x + (x < 0 ? 0 : 4), 8, 2, 5); } p(Y, 4, 1, 12, 2); p(R, 8, -4, 4, 5); p('#ffe0c8', 9, -3, 1, 2); p('#ffffff', 5, 16, 10, 1); p(Y, 5, 17, 10, 2); },
    rcar: p => { p(Y, 0, 4, 4, 2); p(Y, 1, 5, 1, 5); p('#ffffff', 4, 10, 14, 1); p(Y, 4, 11, 14, 1); p('#8be9ff', 20, 9, 2, 3); p('#ff9426', -3, 10, 3, 3); p('#fff0a8', -1, 11, 2, 1); },
    beacon: p => { for (const x of [-3, 14]) { p('#ffffff', x, 6, 6, 3); p('#d8f8e8', x + 1, 9, 5, 2); p('#a8ecc8', x + 2, 11, 3, 2); } p(Y, 4, -2, 10, 2); p(L, 5, -2, 6, 1); p(Y, 4, 22, 10, 2); },
    abomb: p => { p(Y, 1, 9, 14, 2); p(L, 1, 9, 14, 1); p('#ff7ad0', 3, -3, 10, 3); p(W, 6, -4, 4, 2); p(Y, 0, 6, 2, 8); p(Y, 14, 6, 2, 8); },
    // 固定の罠
    barrel: p => { p(Y, 1, 2, 14, 2); p(L, 1, 2, 14, 1); p(Y, 1, 16, 14, 2); p(O, 1, 17, 14, 1); p('#ff9426', 5, -4, 6, 5); p('#fff0a8', 7, -3, 3, 4); p('#ffffff', 6, 9, 4, 3); p('#2a1a1e', 6, 10, 1, 1); p('#2a1a1e', 9, 10, 1, 1); },
    gas: p => { p(Y, 1, 5, 16, 2); p(L, 1, 5, 16, 1); p(Y, 1, 17, 16, 2); p('#c8ff8a', 6, -3, 6, 5); p(W, 7, -2, 2, 2); p('#c8ff8a', 4, 9, 10, 7); p('#1c2a2a', 6, 11, 2, 2); p('#1c2a2a', 10, 11, 2, 2); p('#1c2a2a', 7, 14, 4, 1); },
    ice: p => { p(Y, 1, 5, 16, 2); p(L, 1, 5, 16, 1); for (const [x, h] of [[1, 7], [6, 10], [11, 8], [15, 5]]) { p('#a8ecff', x, 21 - h, 3, h); p(W, x, 21 - h, 1, h - 2); } p(W, 7, -3, 4, 4); },
    spikes: p => { for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) { p(Y, 1 + x * 8, 7 + y * 9, 2, 2); } p(Y, 0, 4, 44, 1); p(Y, 0, 33, 44, 1); for (const x of [0, 40]) for (const y of [4, 30]) { p(Y, x, y, 4, 4); p(L, x, y, 4, 1); } },
    jet: p => { p(Y, 2, 13, 18, 2); p('#e8443a', 1, 4, 5, 10); p('#ff9a7a', 2, 4, 1, 9); p('#e8443a', 15, 5, 5, 9); p('#6ae0ff', 13, -3, 4, 5); p(W, 14, -2, 2, 3); p(Y, 11, 1, 8, 2); },
    magnet: p => { for (const y of [6, 9, 12]) { p(Y, 2, y, 8, 1); p(Y, 14, y, 8, 1); } p(W, 2, -2, 8, 4); p(W, 14, -2, 8, 4); p('#c79bff', 10, -1, 4, 2); p('#c79bff', 9, 18, 6, 3); p(W, 11, 18, 2, 2); },
    post: p => { p(Y, 0, 5, 8, 2); p(Y, 0, 13, 8, 2); p('#ff8af0', 1, -4, 6, 6); p(W, 2, -3, 2, 2); },
    pfence: p => { for (const x of [1, 18]) { p(Y, x, 12, 5, 2); p('#ff8af0', x, -2, 5, 5); p(W, x + 1, -1, 2, 2); } p('#ffb0f8', 6, 8, 5, 1); p(W, 10, 7, 4, 1); p('#ffb0f8', 13, 8, 5, 1); },
  };
  const over = {}; // 飾りは大きさごとに1回だけ描く
  const img = (im, kind) => { if (!im || !ADD[kind]) return im; let c = memo.get(im); if (c) return c; const w = im.width + P * 2, h = im.height + P * 2, k = kind + w + '_' + h; over[k] = over[k] || ART.sprite(w, h, q => ADD[kind]((c, x, y, a, b) => q(c, x + P, y + P, a, b))); c = ART.mk(w, h); const g = c.getContext('2d'); g.drawImage(im, P, P); g.drawImage(over[k], 0, 0); memo.set(im, c); return c; };
  return { P, img, has: k => !!ADD[k] };
})();
// 今その見た目になっているか
const cardOf = k => G && !G.demo && G.got && G.got[k] || 0, isLure = k => !!(DATA.places[k] || {}).lure;
const tierGun = w => (SV.up['w_' + w] || 0) >= TIER_AT || cardOf('dmg') >= TIER_CARD.dmg;
const tierPut = k => isLure(k) ? (SV.up.siren || 0) >= TIER_AT || cardOf('siren') >= TIER_CARD.siren : (SV.up.trap || 0) >= TIER_AT || cardOf('trap') >= TIER_CARD.trap;
const tierFix = k => !(G && G.demo && G.peek) && (SV.up['g_' + k] || 0) >= TIER_FIX;
const gunKind = w => w === 'magnet' ? 'mgun' : w, gunPic = (im, w) => tierGun(w) ? TIER.img(im, gunKind(w)) : im, putPic = (im, k) => tierPut(k) ? TIER.img(im, k) : im, fixPic = (im, k) => tierFix(k) ? TIER.img(im, k) : im;
function drawTier(im, x, y, kind, on) { if (on) ctx.drawImage(TIER.img(im, kind), x - TIER.P, y - TIER.P); else ctx.drawImage(im, x, y); }
const twinkle = (x, y, w, h, s = 0) => { const q = floor(G.t * 7 + s * 3); if (q % 5 > 2) return; ctx.fillStyle = '#fffbe0'; ctx.fillRect(round(x + (q * 7 + s * 5) % w), round(y + (q * 5 + s * 3) % h), 2, 1); ctx.fillRect(round(x + (q * 7 + s * 5) % w), round(y + (q * 5 + s * 3) % h) - 1, 1, 3); }; // きらめき
function tierUp(before) { // 戦闘中に見た目が変わったら知らせて、ボタンの絵も変える
  const now = tierState(); for (const k in btns) icon(btns[k], iconOf(k)); if (now === before) return; hint('強化で見た目が変わった！'); for (let i = 0; i < 2; i++) G.rings.push({ x: G.pl.x, y: G.pl.y - 6, r: 6, to: 40 + i * 14, t: -i * .1, life: .5, c: '#ffd24a' });
}
const tierState = () => [tierGun(sel.weapon), ...loadout.map(tierPut)].join();
