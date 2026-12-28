'use strict';
// 強化した武器の見た目（罠は変えない）。強化が一定まで進むと、元の絵（着せかえ中の絵もそのまま）に飾りを重ねて一段階豪華にする。強さは変えない。
// 足すときは ADD に「名前: 飾りを描く関数」を足す。座標は元の絵の左上が (0,0)。まわりに P ドットはみ出してよい。
const TIER_AT = 5, TIER_CARD = { dmg: 3 }; // 拠点の強化の段／戦闘中のカードの枚数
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
  };
  const over = {}; // 飾りは大きさごとに1回だけ描く
  const img = (im, kind) => { if (!im || !ADD[kind]) return im; let c = memo.get(im); if (c) return c; const w = im.width + P * 2, h = im.height + P * 2, k = kind + w + '_' + h; over[k] = over[k] || ART.sprite(w, h, q => ADD[kind]((c, x, y, a, b) => q(c, x + P, y + P, a, b))); c = ART.mk(w, h); const g = c.getContext('2d'); g.drawImage(im, P, P); g.drawImage(over[k], 0, 0); memo.set(im, c); return c; };
  return { P, img, has: k => !!ADD[k] };
})();
// 今その見た目になっているか
const cardOf = k => G && !G.demo && G.got && G.got[k] || 0;
const tierGun = w => (SV.up['w_' + w] || 0) >= TIER_AT || cardOf('dmg') >= TIER_CARD.dmg;
const gunKind = w => w === 'magnet' ? 'mgun' : w, gunPic = (im, w) => tierGun(w) ? TIER.img(im, gunKind(w)) : im;
function drawTier(im, x, y, kind, on) { if (on) ctx.drawImage(TIER.img(im, kind), x - TIER.P, y - TIER.P); else ctx.drawImage(im, x, y); }
const twinkle = (x, y, w, h, s = 0) => { const q = floor(G.t * 7 + s * 3); if (q % 5 > 2) return; ctx.fillStyle = '#fffbe0'; ctx.fillRect(round(x + (q * 7 + s * 5) % w), round(y + (q * 5 + s * 3) % h), 2, 1); ctx.fillRect(round(x + (q * 7 + s * 5) % w), round(y + (q * 5 + s * 3) % h) - 1, 1, 3); }; // きらめき
function tierUp(before) { // 戦闘中に見た目が変わったら知らせて、ボタンの絵も変える
  const now = tierState(); for (const k in btns) icon(btns[k], iconOf(k)); if (now === before) return; hint('強化で武器の見た目が変わった！'); for (let i = 0; i < 2; i++) G.rings.push({ x: G.pl.x, y: G.pl.y - 6, r: 6, to: 40 + i * 14, t: -i * .1, life: .5, c: '#ffd24a' });
}
const tierState = () => tierGun(sel.weapon);
