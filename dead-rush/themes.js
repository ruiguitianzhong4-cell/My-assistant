'use strict';
// 着せかえの絵（服・ゾンビ・武器）。art.js の体の上に、帽子や服を重ねて作る。使うときに1回だけ作って使い回す。
// ゾンビは「種類の見分け」が大事なので、体の形・前かがみ・ヘッドホン・ふくれた腹・大きな口は必ず残す。
const THEMES = (() => {
  const santaHat = (p, b, x = 0, c = '#e23b32') => { p(c, 5 + x, -3 + b, 8, 4); p(c, 7 + x, -4 + b, 4, 1); p(c, 2 + x, -2 + b, 4, 2); p('#ffffff', 1 + x, -1 + b, 3, 3); p('#f2f5f6', 4 + x, 1 + b, 11, 2); };
  const straw = (p, b) => { p('#e8c86a', 2, 1 + b, 15, 2); p('#e8c86a', 5, -3 + b, 9, 4); p('#fff0a8', 6, -3 + b, 6, 1); p('#e2506a', 5, 0 + b, 9, 1); };
  const witch = (p, b, c = '#4a3a78') => { p(c, 2, 1 + b, 15, 2); p(c, 5, -1 + b, 8, 2); p(c, 6, -3 + b, 5, 2); p(c, 5, -5 + b, 3, 2); p('#ff9a3a', 5, 0 + b, 8, 1); };
  const pumpkin = (p, b) => { p('#f08a2c', 4, 0 + b, 11, 9); p('#b3561c', 4, 1 + b, 2, 8); p('#ffb45c', 9, 0 + b, 2, 2); p('#4b8a4a', 8, -3 + b, 2, 3); p('#2a1020', 7, 3 + b, 2, 2); p('#2a1020', 11, 3 + b, 3, 2); p('#ffe66b', 8, 4 + b); p('#ffe66b', 12, 4 + b); p('#2a1020', 7, 6 + b, 7, 2); p('#ffe66b', 9, 6 + b); p('#ffe66b', 12, 7 + b); };
  // on の名前はゾンビの種類。col は服の色の差しかえ
  const zombie = {
    xmas: { pad: 6,
      col: { normal: k => k % 2 ? { c: '#a33a3a', cd: '#702834' } : { c: '#3f8a52', cd: '#2a6040' }, fast: () => ({ s: '#c49a68', d: '#94683f', h: '#7a4a28', c: '#a86a34', cd: '#7a4824' }), giant: () => ({ c: '#c4302b', cd: '#8c1f2a' }), deaf: () => ({ c: '#e8ecf4', cd: '#a9b4c6' }) },
      on: { normal: (p, b, k) => { santaHat(p, b, 0, k % 2 ? '#4aa860' : '#e23b32'); p('#f2f5f6', 5, 15 + b, 9, 1); },
        fast: (p, b) => { for (const x of [5, 11]) { p('#e8c89a', x, -4 + b, 1, 6); p('#e8c89a', x - 2, -3 + b, 2, 1); p('#e8c89a', x + 1, -2 + b, 2, 1); } p('#ff3a3a', 13, 5 + b, 3, 3); p('#ffb0a0', 14, 5 + b, 1, 1); },
        giant: (p, b) => { p('#e23b32', 13, -3 + b, 11, 5); p('#e23b32', 8, -2 + b, 6, 3); p('#fff', 6, 0 + b, 4, 4); p('#f2f5f6', 12, 2 + b, 14, 2); p('#f2f5f6', 16, 11 + b, 9, 5); p('#d0d8e4', 16, 15 + b, 7, 1); p('#ffc93c', 17, 28 + b, 5, 2); },
        puff: (p, b) => { santaHat(p, b); p('#ff4a5a', 9, 9 + b, 2, 9); p('#ff4a5a', 3, 13 + b, 14, 2); p('#ffd24a', 8, 12 + b, 4, 4); }, scream: (p, b) => santaHat(p, b, 0, '#6ab8ff'), deaf: (p, b) => { p('#4aa860', 4, 0 + b, 10, 1); } } },
    halloween: { pad: 6,
      col: { normal: k => ({ c: ['#5a4a7a', '#3f4460', '#6a3f5a', '#4a4a56', '#574068'][k], cd: '#30284a' }), fast: () => ({ s: '#e2606a', d: '#a83a50', h: '#7c1f2c', c: '#c4302b', cd: '#8c1f2a' }), giant: () => ({ s: '#e0d6b8', d: '#a89c80', h: '#d0c4a0', c: '#d8ccaa', cd: '#a09474' }), puff: () => ({ c: '#f08a2c', cd: '#b3561c' }) },
      on: { normal: (p, b, k) => k % 2 ? witch(p, b) : pumpkin(p, b), fast: (p, b) => { p('#ffd24a', 5, -2 + b, 2, 3); p('#ffd24a', 5, -3 + b, 1, 1); p('#ffd24a', 11, -2 + b, 2, 3); p('#ffd24a', 12, -3 + b, 1, 1); },
        giant: (p, b) => { for (let i = 0; i < 5; i++) p('#8a7f66', 6 + i % 2 * 5, 13 + b + i * 3, 15, 1); p('#8a7f66', 13, 4 + b, 10, 1); p('#8a7f66', 15, 9 + b, 10, 1); }, puff: (p, b) => { p('#f08a2c', 3, 9 + b, 14, 9); p('#b3561c', 3, 9 + b, 3, 9); p('#2a1020', 8, 11 + b, 2, 2); p('#2a1020', 13, 11 + b, 2, 2); p('#2a1020', 8, 14 + b, 7, 2); p('#ffe66b', 10, 14 + b); p('#ffe66b', 13, 15 + b); witch(p, b, '#3a2c50'); },
        scream: (p, b) => witch(p, b, '#7a2a6a'), deaf: () => 0 } },
    summer: { pad: 5,
      col: { normal: k => ({ c: ['#38b0c8', '#ffb03a', '#f2f5f6', '#6ac06a', '#c878d8'][k], cd: ['#2480a0', '#c47a1c', '#b8c0cc', '#458a4a', '#8e50a0'][k], p: '#d8b070' }), fast: () => ({ c: '#ff5a4a', cd: '#c4302b', p: '#ff5a4a' }), giant: () => ({ c: '#2f9ab0', cd: '#1f6a88', p: '#e8c86a' }), deaf: () => ({ c: '#ffd0e0', cd: '#d890a8' }) },
      on: { normal: (p, b, k) => { if (k % 2) straw(p, b); if (k % 3 === 0) { p('#ff6a8a', 3, 13 + b, 13, 3); for (const x of [4, 9, 14]) p('#fff', x, 13 + b, 2, 3); } }, fast: (p, b) => { p('#1c5a88', 5, 3 + b, 10, 1); p('#7ae0ff', 8, 3 + b, 3, 3); p('#7ae0ff', 12, 3 + b, 3, 3); p('#f2f5f6', 5, 0 + b, 9, 2); },
        giant: (p, b) => { p('#ffe066', 14, 14 + b, 3, 3); p('#ff8ab0', 23, 15 + b, 3, 3); p('#fff', 9, 20 + b, 3, 3); p('#ffe066', 24, 26 + b, 3, 3); p('#0b0a14', 16, 5 + b, 10, 4); p('#5a6a9c', 17, 6 + b, 2, 1); p('#e8c86a', 9, 1 + b, 19, 2); p('#e8c86a', 13, -3 + b, 11, 4); p('#e2506a', 13, 0 + b, 11, 1); },
        puff: (p, b) => { p('#f2f5f6', 3, 9 + b, 14, 9); p('#ff5a4a', 3, 9 + b, 4, 9); p('#3aa0e8', 10, 9 + b, 4, 9); p('#ffd24a', 14, 10 + b, 3, 7); }, scream: (p, b) => { p('#ff8ab0', 4, 0 + b, 4, 4); p('#ffe066', 5, 1 + b, 2, 2); }, deaf: () => 0 } },
  };
  // 服。a＝キャラの色（だれか分かるように、必ずどこかに使う）
  const ACC = { soldier: ['#ff9a3a', '#c95a1c'], engineer: ['#5ab4f0', '#2a639c'], medic: ['#ff8ab0', '#c4506e'], bomber: ['#f0485a', '#97202f'] };
  const wear = {
    santa: { col: ['#e23b32', '#a3202c', '#ff8a72', '#f2f5f6'], deco(p, b, a) { p('#e8dcc8', 0, 7 + b, 6, 9); p('#c4b496', 0, 14 + b, 6, 2); p(a[1], 2, 8 + b, 3, 1); p('#f2f5f6', 5, 15 + b, 9, 1); santaHat(p, b); p('#f2f5f6', 9, 8 + b, 5, 2); p(a[0], 5, 10 + b, 9, 1); } },
    neko: { col: a => [a[0], a[1], '#fff3da', a[0]], deco(p, b, a) { p(a[0], 4, 0 + b, 11, 4); p(a[0], 4, 3 + b, 2, 6); p(a[0], 4, -3 + b, 4, 3); p(a[0], 11, -3 + b, 4, 3); p('#ffd0dc', 5, -2 + b, 2, 2); p('#ffd0dc', 12, -2 + b, 2, 2); p(a[1], 8, 0 + b, 1, 2); p(a[1], 10, 0 + b, 1, 2); p('#fff3da', 8, 10 + b, 5, 5); p('#ffd24a', 9, 9 + b, 2, 2); p(a[1], 1, 13 + b, 4, 2); p(a[1], 1, 10 + b, 2, 3); } },
    space: { col: ['#eef2f8', '#a9b4c6', '#ffffff', '#ffffff'], deco(p, b, a) { p('#c4ccda', 1, 8 + b, 4, 8); p(a[0], 1, 8 + b, 4, 2); p('#eef2f8', 4, 0 + b, 12, 9); p('#ffffff', 5, -1 + b, 9, 1); p('#a9b4c6', 4, 2 + b, 1, 7); p('#1c3a5c', 7, 2 + b, 9, 6); p('#5ac8f0', 8, 3 + b, 7, 4); p('#e8fbff', 9, 3 + b, 3, 1); p(a[0], 5, 12 + b, 9, 1); p('#e23b32', 8, 13 + b, 1, 1); p('#6ae08a', 10, 13 + b, 1, 1); } },
    ninja: { col: ['#4a5cb8', '#30407e', '#7488e0', '#e8ecf4'], deco(p, b, a, f) { p('#4a5cb8', 5, 0 + b, 9, 5); p('#7488e0', 7, 0 + b, 5, 1); p('#4a5cb8', 5, 7 + b, 9, 2); p('#30407e', 5, 4 + b, 2, 5); p('#dfe6f0', 5, 3 + b, 10, 2); p('#8e9ab0', 10, 3 + b, 3, 1); p(a[0], 4, 9 + b, 10, 2); p(a[0], 0, 8 + (f > 1 ? 1 : 0), 5, 2); p(a[1], 0, 10 + (f & 1), 3, 1); p('#c4ccda', 2, 5 + b, 1, 6); } },
  };
  // 武器。ramp＝暗い→明るいの5色で塗りかえ。ほかは弾・稲妻・炎・氷の色。mark は弾といっしょに飛ぶ小さな絵
  const gun = {
    snow: { ramp: ['#3a5a80', '#6a94bc', '#a8cce4', '#dff2fc', '#ffffff'], tracer: '#ffffff', bolt: ['#8fdcff', '#ffffff'], puff: [['#ffffff', '#eefaff', '#c4e8fa', '#8fbede', '#5a7a9c', '#34405c'], ['#ffffff', '#ffffff', '#e4f6ff', '#b4d8f0', '#7494b4', '#46546e']], ice: ['#ffffff', '#dff2fc', '#a8cce4'], ring: '#dff2fc', light: 'blue', mark: ['flake', '#ffffff', '#c4e8fa'] },
    neon: { ramp: ['#3a1060', '#8a1fa8', '#ff3ac0', '#3af0ff', '#ffffff'], tracer: '#ff5ad0', bolt: ['#ff3ac0', '#c8ffff'], puff: [['#ffffff', '#8affff', '#ff5ad0', '#a83ae0', '#4a2a88', '#2a1a50'], ['#ffffff', '#d0ffff', '#ff9ae4', '#c86af0', '#6a40a8', '#3a2868']], ice: ['#ffffff', '#3af0ff', '#ff5ad0'], ring: '#ff5ad0', light: 'blue', mark: ['bit', '#3af0ff', '#ff5ad0'] },
    gold: { ramp: ['#6a4210', '#b87a1c', '#f0b83a', '#ffe680', '#ffffff'], tracer: '#ffe680', bolt: ['#ffb82a', '#fffbe0'], puff: [['#ffffff', '#fff6b8', '#ffd84a', '#e09a1c', '#7a5020', '#3a2c30'], ['#ffffff', '#ffffff', '#fff0a0', '#f8c040', '#a07030', '#54404a']], ice: ['#ffffff', '#fff0a0', '#ffd24a'], ring: '#ffd24a', light: 'warm', mark: ['bit', '#fff6b8', '#ffd24a'] },
    heart: { ramp: ['#8a2050', '#d0407c', '#ff80ac', '#ffc0d8', '#ffffff'], tracer: '#ffb0d0', bolt: ['#ff5a94', '#fff0f6'], puff: [['#fff5f8', '#ffd3e2', '#ff8fb6', '#e2507e', '#7a3458', '#3a2440'], ['#ffffff', '#fff0f5', '#ffb8d0', '#f47aa0', '#94507a', '#4a3450']], ice: ['#ffffff', '#ffc0d8', '#ff80ac'], ring: '#ff80ac', light: 'red', mark: ['heart', '#ff5a8a', '#ffb0cc'] },
  };
  Object.assign(zombie, THEMES2.zombie); Object.assign(wear, THEMES2.wear); Object.assign(gun, THEMES2.gun);
  const cache = {}, once = (k, fn) => cache[k] = cache[k] || fn();
  function recolor(c, ramp) { const o = ART.mk(c.width, c.height), g = o.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3] || d[i] === 11 && d[i + 1] === 10 && d[i + 2] === 20) continue; const l = (d[i] * .35 + d[i + 1] * .5 + d[i + 2] * .15) / 255, v = parseInt(ramp[min(4, floor(l * 5.4))].slice(1), 16); d[i] = v >> 16; d[i + 1] = v >> 8 & 255; d[i + 2] = v & 255; } g.putImageData(im, 0, 0); return o; }
  return {
    zombie: k => zombie[k] ? once('z' + k, () => { const z = { ...ART.zombie, ...ART.zombies(zombie[k]) }; return { z, dead: ART.deadOf(z) }; }) : { z: ART.zombie, dead: ART.dead },
    trap: k => THEMES2.trap[k] ? once('t' + k, () => { const [n, t] = [ART, THEMES2.trap[k]()]; return { ...n, ...t }; }) : ART,
    boss: k => THEMES2.boss[k] ? once('b' + k, () => ART.bosses(THEMES2.boss[k])) : null,
    wear: k => wear[k] ? once('w' + k, () => ART.players(wear[k], ACC)) : ART.player,
    gun: k => gun[k] ? once('g' + k, () => { const o = { ...gun[k], gun: {}, missile: recolor(ART.missile, gun[k].ramp), pal: ART.puffOf(...gun[k].puff) }; for (const w in ART.gun) o.gun[w] = recolor(ART.gun[w], gun[k].ramp); return o; }) : { gun: ART.gun, missile: ART.missile },
  };
})();
