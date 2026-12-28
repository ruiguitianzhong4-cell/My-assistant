'use strict';
// 固定の罠の入れ替えと強化。罠の種類・重さは data.js の fixTraps、動きは things.js の GIMMICK_LOGIC、強化は防衛施設の lines（gim のある行）。
// 場所は stages の gims をそのまま使い、近くの缶は1つの「組」にまとめて入れ替える。SV.lay[ステージid][組の名前] = 罠の名前。
const fixOpen = k => facLv('defense') >= (DATA.fixTraps[k].need || 0), glv = k => G && G.s['g_' + k] || 0;
const CAN = { barrel: 1, gas: 1, ice: 1 };
const groupsMemo = {};
function gimGroups(st) { // 組に分ける。lock は変えられない組（列車・ベル・車・関門のそばの缶）
  if (groupsMemo[st.id]) return groupsMemo[st.id]; const out = [], gates = st.explore ? st.map.gates.map(([x, y, w, h]) => ({ x: x * 32, y: y * 32, w: w * 32, h: h * 32 })) : [];
  const nearGate = (x, y) => gates.some(g => hypot(x - clamp(x, g.x, g.x + g.w), y - clamp(y, g.y, g.y + g.h)) < 150);
  for (const q of st.gims) {
    const [type, x, y] = q, m = q[3] || {}, cx = x + (m.len && !m.v ? m.len / 2 : 0), cy = y + (m.len && m.v ? m.len / 2 : 0), lock = !DATA.fixTraps[type] || nearGate(cx, cy);
    const hits = CAN[type] ? out.filter(g => g.can && g.lock === lock && g.at.some(a => hypot(a[0] - x, a[1] - y) < 62)) : [], g = hits[0] || { can: !!CAN[type], lock, gims: [], at: [] };
    for (const h of hits.slice(1)) { g.gims.push(...h.gims); g.at.push(...h.at); out.splice(out.indexOf(h), 1); } if (!hits.length) out.push(g); g.gims.push(q); g.at.push([cx, cy]);
  }
  for (const g of out) { g.key = g.gims[0].slice(0, 3).join('_'); g.x = g.at.reduce((a, p) => a + p[0], 0) / g.at.length; g.y = g.at.reduce((a, p) => a + p[1], 0) / g.at.length; g.types = [...new Set(g.gims.map(q => q[0]))]; }
  return groupsMemo[st.id] = out;
}
function groupGims(g, type) { // その組を type に変えたときの gims。大きい罠は間をあけるので数が減る
  if (!type || g.types.length === 1 && g.types[0] === type) return g.gims; const f = DATA.fixTraps[type], at = []; if (g.at.length > 1 && f.gap > 60) at.push([round(g.x), round(g.y)]); else for (const p of g.at) if (at.every(a => hypot(a[0] - p[0], a[1] - p[1]) >= f.gap)) at.push(p);
  return at.map(([x, y]) => type === 'fence' ? ['fence', x - 32, y, { len: 64 }] : [type, x, y]);
}
const gimsWeight = list => list.reduce((a, q) => a + (DATA.fixTraps[q[0]] ? DATA.fixTraps[q[0]].w : 0), 0);
const freeGroups = st => gimGroups(st).filter(g => !g.lock);
const layMax = st => freeGroups(st).reduce((a, g) => a + gimsWeight(g.gims), 0) + DATA.fixRoom[0] + DATA.fixRoom[1] * facLv('defense');
const layOf = (st, lay = SV.lay[st.id] || {}) => freeGroups(st).reduce((a, g) => a + gimsWeight(groupGims(g, lay[g.key])), 0);
function layGims(st) { // reset と出撃準備の絵から呼ぶ。おかしな保存（未解放・重すぎ）なら、はじめの形で出す
  const lay = SV.lay[st.id]; if (!lay) return st.gims; if (Object.values(lay).some(k => !fixOpen(k)) || layOf(st) > layMax(st)) return st.gims; return gimGroups(st).flatMap(g => g.lock ? g.gims : groupGims(g, lay[g.key]));
}
function loadLay(o) { // 保存の読み込み。知らない名前は捨てる
  const out = {}; if (o && typeof o === 'object') for (const st of DATA.stages) { const a = o[st.id]; if (!a || typeof a !== 'object') continue; for (const g of freeGroups(st)) if (Object.keys(DATA.fixTraps).includes(a[g.key])) (out[st.id] = out[st.id] || {})[g.key] = a[g.key]; } return out;
}

// ---------- 配置の画面 ----------
let layPick = null; const gimIcon = k => ({ fence: ART.pfence, spikes: ART.spikes[2], magnet: ART.magnet[0], merry: ART.merry[0], slide: ART.cornice, maw: EX.maw[2], ladle: EX.ladle[0], jet: ART.jet[0] })[k] || (Array.isArray(ART[k]) ? ART[k][0] : ART[k]);
let layNew = false; // 開いた直後だけ、使い方を出す
function openLay() { const st = DATA.stages[sel.stage]; layPick = freeGroups(st)[0]; show('lay'); layNew = true; paintLay(); layNew = false; }
function paintLay(msg) {
  const st = DATA.stages[sel.stage], lay = SV.lay[st.id] || {}, w = layOf(st), top = layMax(st), g = layPick, c = $('layM'), W0 = st.w || DATA.world.w, H0 = st.h || DATA.world.h;
  const box = $('layB'), k = min(box.clientWidth / W0, box.clientHeight / H0), z = 1.4; c.width = round(W0 * k / z); c.height = round(H0 * k / z); c.style.width = round(W0 * k) + 'px'; c.style.height = round(H0 * k) + 'px'; const x = c.getContext('2d'), s = k / z;
  x.drawImage(groundOf(st.id), 0, 0, c.width, c.height); x.fillStyle = 'rgba(12,10,40,.5)'; x.fillRect(0, 0, c.width, c.height);
  if (st.explore) { x.fillStyle = '#ff9a3a'; for (const [a, b, m, n] of st.map.gates) x.fillRect(round(a * 32 * s), round(b * 32 * s), max(3, round(m * 32 * s)), max(3, round(n * 32 * s))); }
  for (const q of gimGroups(st)) {
    x.globalAlpha = q.lock ? .4 : 1; for (const [t, X, Y, m] of q.lock ? q.gims : groupGims(q, lay[q.key])) { if (t === 'train') { x.fillStyle = '#ff5a4a'; x.fillRect(0, round(Y * s) - 2, c.width, 4); continue; } if (t === 'belt') { x.fillStyle = '#8a7a4a'; x.fillRect(0, round(Y * s) - 3, c.width, 6); continue; } if (t === 'fence') { x.strokeStyle = '#6fd4ff'; x.lineWidth = 2; x.beginPath(); x.moveTo(X * s, Y * s); x.lineTo((X + (m.v ? 0 : m.len)) * s, (Y + (m.v ? m.len : 0)) * s); x.stroke(); continue; } const im = gimIcon(t), e = min(1, 15 / im.height) * (st.explore ? .8 : 1); x.imageSmoothingEnabled = false; x.drawImage(im, round(X * s - im.width * e / 2), round(Y * s - im.height * e / 2), round(im.width * e), round(im.height * e)); }
    x.globalAlpha = 1; if (!q.lock) { const r = q === g ? 3 : 1, xs = q.at.map(a => a[0] * s), ys = q.at.map(a => a[1] * s), a = round(min(...xs)) - 9, b = round(min(...ys)) - 9; x.strokeStyle = q === g ? '#ffd24a' : 'rgba(255,243,218,.5)'; x.lineWidth = r === 3 ? 2 : 1; x.strokeRect(a + .5, b + .5, round(max(...xs)) - a + 9, round(max(...ys)) - b + 9); }
  }
  const put = (t, say) => { // t が空なら、はじめの罠に戻す
    SND.init(); const next = { ...lay }; if (t) next[g.key] = t; else delete next[g.key]; const nw = layOf(st, next); if (nw > top && nw > w) { SND.no(); return paintLay(`重さが${nw - top}こえる。ほかの場所を軽い罠にしよう`); }
    SV.lay[st.id] = next; if (!Object.keys(next).length) delete SV.lay[st.id]; save(); SND.put(); paintLay(say);
  };
  $('layW').textContent = `重さ ${w}/${top}`; $('layF').style.width = min(100, w / top * 100) + '%'; const L = $('layL'), now = g && (lay[g.key] || (g.types.length === 1 ? g.types[0] : '')); L.textContent = '';
  if (g && g.types.length > 1) { const b = el('button', 'pick' + (now ? '' : ' on')), tx = el('b', '', 'はじめのまま'); tx.append(el('small', '', `重さ${gimsWeight(g.gims)}`)); b.dataset.id = 'orig'; b.setAttribute('aria-pressed', !now); b.append(tx); b.onclick = () => put(''); L.append(b); }
  if (g) for (const t in DATA.fixTraps) {
    const f = DATA.fixTraps[t], d = DATA.gimmicks[t], open = fixOpen(t), list = groupGims(g, t), im = gimIcon(t), b = el('button', 'pick' + (now === t ? ' on' : '') + (open ? '' : ' lock')), cv = el('canvas'), tx = el('b', '', d.name); cv.width = im.width; cv.height = im.height; cv.getContext('2d').drawImage(im, 0, 0);
    b.dataset.id = t; b.setAttribute('aria-pressed', now === t); tx.append(el('small', '', open ? `×${list.length}　重さ${gimsWeight(list)}` : `防衛施設Lv${f.need}`)); b.append(cv, tx);
    b.onclick = () => {
      SND.init(); if (!open) { SND.no(); return paintLay(`「${d.name}」は、防衛施設をLv ${f.need} にすると使える`); }
      put(list === g.gims ? '' : t, `${f.desc}（強化Lv${SV.up['g_' + t] || 0}）`);
    }; L.append(b);
  }
  $('layD').textContent = msg || (layNew ? '左の地図のわくを押してから、下の罠を選ぶと入れかわる。変えなくても遊べる' : now ? `今は「${DATA.gimmicks[now].name}」。${DATA.fixTraps[now].desc}` : '今は「' + g.types.map(t => DATA.gimmicks[t].name).join('と') + '」'); $('layR').classList.toggle('off', !SV.lay[st.id]);
}
$('layM').addEventListener('pointerdown', e => { // いちばん近い組を選ぶ（小さい場所でも押しやすい）
  e.preventDefault(); const st = DATA.stages[sel.stage], c = $('layM'), k = (st.w || DATA.world.w) / c.clientWidth, x = e.offsetX * k, y = e.offsetY * k, d = g => min(...g.at.map(a => hypot(a[0] - x, a[1] - y))); layPick = freeGroups(st).sort((a, b) => d(a) - d(b))[0]; SND.init(); SND.put(); paintLay();
});
$('toLay').onclick = () => { SND.init(); SND.put(); openLay(); }; $('layX').onclick = () => { SND.put(); prep(3); };
$('layR').onclick = () => { SND.init(); const st = DATA.stages[sel.stage]; if (!SV.lay[st.id]) return SND.no(); delete SV.lay[st.id]; save(); SND.put(); paintLay('はじめの形に戻した'); };
