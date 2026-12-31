'use strict';
// 拠点・報酬・保存。数値は data.js の facilities / rewards。
// 保存データの形を変えるときは、loadSave() で古い形も読めるようにすること（キーは変えない）。
const PLOT = DATA.plot, BW = 3, BH = 2; // 敷地と、施設1つの大きさ（マス）
const SAVE_KEY = 'deadrush_save_v1';
const RES = { mat: '資材', part: '部品', data: '研究データ' };
const RES_TIP = { mat: ['施設を建てる・強くする', '敵をたくさん倒すともらえる'], part: ['武器を強くする', '巨体やボスを倒すともらえる'], data: ['罠を強くする・仲間をふやす', '罠でまとめて倒すともらえる'] };
let SV = loadSave(), saveOk = true;
function loadSave() {
  const s = { v: 1, res: { ...DATA.startRes }, b: {}, up: {}, best: {}, stars: {}, chars: {}, lay: {}, buy: {}, tot: {}, seen: {}, medal: {}, daily: { d: '', n: 0 }, skins: Object.fromEntries(Object.keys(DATA.skins).map(c => [c, 'normal'])), runs: 0, tut: 0, gift: 0, king: 0, camp: 0, sel: null, opt: { se: 1, bgm: 1 } };
  try {
    const o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (!o || typeof o !== 'object') return s;
    for (const k in RES) if (o.res && Number.isFinite(o.res[k])) s.res[k] = max(0, floor(o.res[k])); s.runs = o.runs | 0; s.king = o.king ? 1 : 0; s.gift = o.gift ? 1 : 0; s.camp = clamp(o.camp | 0, 0, DATA.camp.length); s.tut = o.tut || s.runs ? 1 : 0;
    for (const k in DATA.facilities) { const b = o.b && o.b[k]; if (b && b.lv > 0) s.b[k] = { x: clamp(b.x | 0, 0, PLOT.c - BW), y: clamp(b.y | 0, 0, PLOT.r - BH), lv: clamp(b.lv | 0, 1, DATA.facMax) }; for (const l of DATA.facilities[k].lines) if (o.up && o.up[l.id] > 0) s.up[l.id] = min(l.max, o.up[l.id] | 0); }
    DATA.stages.forEach((st, i) => DATA.difficulties.forEach((D, d) => { const k = runKey(i, d); if (o.best && o.best[k]) s.best[k] = o.best[k]; if (D.endless) return; if (o.stars && o.stars[k] > 0) s.stars[k] = o.stars[k] & 7; if (s.best[k] && s.best[k].boss) s.stars[k] |= 1; })); // ★を入れる前の記録でも、倒したボスは数える
    for (const k in DATA.chars) if (o.chars && o.chars[k]) s.chars[k] = 1;
    for (const m of DATA.medals) { if (o.tot && o.tot[m.of] > 0) s.tot[m.of] = floor(o.tot[m.of]); if (o.medal && o.medal[m.of] > 0) s.medal[m.of] = min(3, o.medal[m.of] | 0); } for (const k in DATA.book) if (o.seen && o.seen[k] > 0) s.seen[k] = floor(o.seen[k]);
    for (const c in DATA.skins) { const k = o.skins ? o.skins[c] : c === 'blast' ? o.skin : ''; if (typeof k === 'string' && Object.keys(DATA.skins[c]).includes(k)) s.skins[c] = k; } // skin は爆発だけだったころの形
    if (o.daily && typeof o.daily.d === 'string' && o.daily.n > 0) s.daily = { d: o.daily.d, n: floor(o.daily.n) };
    for (const k in DATA.packs) if (o.buy && o.buy[k]) s.buy[k] = 1;
    s.lay = loadLay(o.lay);
    if (o.opt) s.opt = { se: o.opt.se === 0 ? 0 : 1, bgm: o.opt.bgm === 0 ? 0 : 1 };
    if (o.sel && DATA.stages[o.sel.stage] && DATA.weapons[o.sel.weapon] && Array.isArray(o.sel.traps) && o.sel.traps.length === DATA.trapSlots && o.sel.traps.every(t => DATA.places[t] && DATA.places[t].trap)) s.sel = o.sel;
  } catch (e) { } return s;
}
function save() { SV.sel = sel; SV.opt = { se: SND.off ? 0 : 1, bgm: BGM.off ? 0 : 1 }; try { localStorage.setItem(SAVE_KEY, JSON.stringify(SV)); saveOk = true; } catch (e) { saveOk = false; } }
if (SV.sel) Object.assign(sel, SV.sel);
// ★と難易度。記録の名前は「ふつう」がステージの id、それ以外は id_難易度
function runKey(st, d) { return DATA.stages[st].id + (d ? '_' + d : ''); }
const starsOf = (st, d) => SV.stars[runKey(st, d)] || 0, bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
const starText = (st, d) => '★'.repeat(bits(starsOf(st, d))) + '☆'.repeat(3 - bits(starsOf(st, d)));
const starTotal = () => Object.values(SV.stars).reduce((a, n) => a + bits(n), 0);
const campLv = () => DATA.camp.filter(c => starTotal() >= c.star).length, campNow = lv => DATA.camp[lv - 1], CAMP_TOP = DATA.camp.length; // 拠点の段階。★の数で決まる
if (!SV.camp) SV.camp = campLv();
const STAR_DIFFS = DATA.difficulties.filter(d => !d.endless).length, starMax = DATA.stages.length * STAR_DIFFS * 3, FINAL = DATA.stages.findIndex(s => s.final);
const stageAt = id => DATA.stages.findIndex(s => s.id === id), playedAt = i => DATA.difficulties.some((D, d) => SV.best[runKey(i, d)]), cleared = () => !!(starsOf(FINAL, 0) & 1);
const won = i => DATA.stages[i].final ? cleared() : DATA.difficulties.some((D, d) => { const b = SV.best[runKey(i, d)]; return b && b.win || !D.endless && starsOf(i, d) & 1; }); // クリアしたか。ボスに逃げられても、生き残ればクリア（強いボスで先へ進めなくならないように）
const needOf = i => stageAt(DATA.route[DATA.stages[i].id]), stageOpen = i => { const n = needOf(i); return n < 0 || playedAt(i) || won(n); }, openList = () => DATA.stages.map((s, i) => i).filter(stageOpen); // 一度でも遊んだステージは閉じない
const ROUTE = DATA.stageOrder.map(stageAt).filter(i => !DATA.stages[i].explore); // 探索をのぞいた一本道
const diffOpen = (st, d) => DATA.difficulties[d].endless ? cleared() && !DATA.stages[st].explore : d <= maxDiff(st);
const maxDiff = st => { let d = 0; while (d < STAR_DIFFS - 1 && starsOf(st, d) & 1) d++; return d; }; // 0ビット目＝ボス撃破
function missionList(el, st, d, fresh = 0) { el.textContent = ''; if (DATA.difficulties[d].endless) { const b = SV.best[runKey(st, d)], s = document.createElement('span'); s.textContent = b ? `最高記録 ${floor(b.time / 60)}分${b.time % 60}秒・${b.kills}体` : 'まだ記録なし'; if (fresh) s.className = 'got new'; el.append(s, ...(fresh ? [' 新記録！'] : [])); return; }
  DATA.stages[st].missions.forEach(([, , text], i) => { const s = document.createElement('span'), got = starsOf(st, d) & 1 << i; s.className = (got ? 'got' : '') + (fresh & 1 << i ? ' new' : ''); s.textContent = (got ? '★' : '☆') + text; el.append(s); }); }
const facLv = k => SV.b[k] ? SV.b[k].lv : 0;
const unlocked = k => !DATA.places[k].need || facLv('defense') >= DATA.places[k].need;
sel.stage = clamp(sel.stage | 0, 0, DATA.stages.length - 1); if (!stageOpen(sel.stage)) sel.stage = 0; if (!DATA.difficulties[sel.diff] || !diffOpen(sel.stage, sel.diff)) sel.diff = maxDiff(sel.stage);
const wepOpen = k => facLv('shop') >= (DATA.weapons[k].need || 0), charOpen = k => !!DATA.chars[k] && (!DATA.chars[k].cost || !!SV.chars[k]);
if (!wepOpen(sel.weapon)) sel.weapon = 'shotgun'; if (!charOpen(sel.char)) sel.char = 'soldier';
sel.traps = sel.traps.every(unlocked) ? sel.traps : ['mine', 'snare'];

// 拠点の強化を戦闘のステータスに足す（game.js の reset から呼ぶ）
function applyBase(s) { for (const k in DATA.facilities) for (const l of DATA.facilities[k].lines) { const n = SV.up[l.id] || 0; if (n && (!l.weapon || l.weapon === sel.weapon)) s[l.stat] += l.per * n; } }

// ---------- 報酬と評価 ----------
function reward(result) {
  const R = DATA.rewards, s = G.st, tr = s.by.trap / max(1, s.kills); let p = 0;
  if (result) p += 2; if (result === 'boss') p += 2; if (s.kills >= 350) p++; if (s.kills >= 650) p++; if (tr >= .6) p++; if (s.best >= 40) p++;
  const E = G.df.endless, T = G.town, time = floor(G.t), rank = T ? result ? ((G.stage.ranks || DATA.town.ranks).find(r => T.load >= r[0]) || [0, 'C'])[1] : 'C' : E ? (G.df.ranks.find(r => time >= r[0]) || [0, 'C'])[1] : p >= 6 ? 'S' : p >= 4 ? 'A' : p >= 2 ? 'B' : 'C', m = R.rank[rank] * G.stage.reward * G.df.reward, key = runKey(sel.stage, sel.diff), was = maxDiff(sel.stage), wasOpen = openList(), wasClear = cleared(), wasCamp = campLv(); let fresh = E || daily ? 0 : G.star & ~starsOf(sel.stage, sel.diff);
  const got = { mat: s.kills * R.matPerKill, part: s.giants * R.partPerGiant + G.lv * R.partPerLv, data: s.by.trap * R.dataPerTrapKill + s.best * R.dataPerBest };
  if (T) for (const k in got) got[k] = (T.bag[k] * (result ? 1 : .5) + (k === 'mat' ? s.kills * DATA.town.matPerKill : 0)) / R.rank[rank]; // 探索は、持ち帰った荷物がそのまま報酬
  for (const k in R.boss) got[k] += R.boss[k] * (E ? G.bossN : result === 'boss' ? 1 : 0);
  for (const k in got) got[k] = round(got[k] * m + DATA.starGift[k] * bits(fresh) * G.df.reward); if (!result && !T && !daily && SV.runs < DATA.firstRuns) got.mat = max(got.mat, DATA.firstMat); const day = daily ? dailyReward(got, result) : ''; for (const k in got) SV.res[k] += got[k];
  const old = SV.best[key], pb = old && !daily ? { kills: s.kills > old.kills, best: s.best > (old.best || 1e9), load: !!T && !!result && T.load > (old.load || 0) } : {};
  if (!E && !daily) SV.stars[key] = starsOf(sel.stage, sel.diff) | G.star; const b = SV.best[key] || { kills: 0, rank: 'C', boss: false }, O = 'CBAS'; if (!daily) SV.best[key] = { kills: max(b.kills, s.kills), rank: O.indexOf(rank) > O.indexOf(b.rank) ? rank : b.rank, boss: b.boss || result === 'boss', win: b.win || !!result && !E, best: max(b.best || 0, s.best), ...(T && { load: max(b.load || 0, result ? T.load : 0) }), ...(E && { time: max(b.time || 0, time) }) }; const ending = G.stage.final && !E && !!(fresh & 1); if (E) fresh = time > (b.time || 0) ? 1 : 0; // エンドレスでは新記録の印
  const t = SV.tot, add = (k, n) => { t[k] = (t[k] || 0) + n; }; add('kills', s.kills); add('boss', E ? G.bossN : result === 'boss' ? 1 : 0); add('esc', result === 'escape' ? 1 : 0); add('load', T && result ? T.load : 0); add('puff', s.puff); add('train', s.train); t.best = max(t.best || 0, s.best); t.chain = max(t.chain || 0, s.chain); for (const k in s.kt) SV.seen[k] = (SV.seen[k] || 0) + s.kt[k];
  const md = giveMedals(), medals = md.text; if (campLv() > wasCamp) medals.push(`拠点が「${campNow(campLv()).name}」になった！`); for (const k in RES) got[k] += md.gift[k]; SV.runs++; save();
  const nw = openList().filter(i => !wasOpen.includes(i)), up = maxDiff(sel.stage) > was, stageName = i => (DATA.stages[i].final ? '最終ステージ' : DATA.stages[i].explore ? '探索' : '') + `「${DATA.stages[i].name}」`; if (nw.some(i => !DATA.stages[i].explore)) nextUp = goalStage();
  const news = [...nw.map(stageName), up ? `難易度「${DATA.difficulties[maxDiff(sel.stage)].name}」` : '', cleared() && !wasClear ? '「エンドレス」' : ''].filter(Boolean), opened = news.length ? news.join('と') + 'が開いた！' : '';
  return { rank, got, fresh, ending, opened, pb, medals, daily: day };
}

// ---------- 記録室（勲章と図鑑） ----------
const MEDAL_VALUE = { deaf: () => SV.seen.deaf || 0, star: starTotal, daily: () => SV.daily.n }, medalVal = m => MEDAL_VALUE[m.of] ? MEDAL_VALUE[m.of]() : SV.tot[m.of] || 0, MEDAL = ['', '銅', '銀', '金'];
function giveMedals() { // 条件をみたした勲章を渡す。報酬もここで足す
  const had = skinList().filter(q => skinOwned(...q)).join('|'), out = [], gift = { mat: 0, part: 0, data: 0 }; for (const m of DATA.medals) { const v = medalVal(m); let n = SV.medal[m.of] || 0; if (!(v >= m.to[n])) continue; while (v >= m.to[n]) { for (const k in RES) { SV.res[k] += DATA.medalGift[n][k]; gift[k] += DATA.medalGift[n][k]; } n++; } SV.medal[m.of] = n; out.push(`勲章「${m.name}」${MEDAL[n]}！`); }
  const text = out.length > 2 ? [out[0].replace('！', ''), `ほか${out.length - 1}個！`] : out.slice(); const nw = skinList().filter(([c, k]) => k !== 'legend' && skinOwned(c, k) && !had.split('|').includes(c + ',' + k)); nw.slice(0, nw.length > 2 ? 1 : 2).forEach(([c, k]) => text.push(`${SKIN_CATS[c]}の着せかえ「${DATA.skins[c][k].name}」！`)); if (nw.length > 2) text.push(`着せかえ ほか${nw.length - 1}個！`);
  if (!SV.king && allClear()) { SV.king = 1; text.unshift(`完全クリア！ 限定の服「${DATA.skins.wear.legend.name}」を手に入れた！`); }
  return { gift, n: out.length, text };
}
let recTab = 0; const giftText = g => Object.keys(RES).map(k => `${RES[k]}+${g[k]}`).join(' ');
function openRec() { const got = giveMedals(); if (got.n) save(); reset(true); show('rec'); paintRec(); if (got.n) { SND.level(); $('recN').textContent = '勲章のごほうび ' + giftText(got.gift); } }
function paintRec() {
  const L = $('recL'), art = (c, k) => { const a = ART.zombie[k][0][0].r; c.width = a.width; c.height = a.height; const g = c.getContext('2d'); g.drawImage(a, 0, 0); if (!SV.seen[k]) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#5a5378'; g.fillRect(0, 0, c.width, c.height); } }; L.textContent = '';
  [$('recA'), $('recB')].forEach((b, i) => { b.classList.toggle('on', i === recTab); b.setAttribute('aria-pressed', i === recTab); });
  if (!recTab) L.append(el('p', 'gift', 'ごほうび　' + DATA.medalGift.map((g, i) => `${MEDAL[i + 1]}：資材${g.mat} 部品${g.part} データ${g.data}`).join('　')));
  if (!recTab) for (const m of DATA.medals) { const n = SV.medal[m.of] || 0, v = medalVal(m), to = m.to[min(n, 2)], row = el('div', 'rec m' + n), t = el('div'), bar = el('i'); bar.append(el('u')); bar.firstChild.style.width = min(100, v / to * 100) + '%'; t.append(el('b', '', m.name + (n ? '　' + MEDAL[n] : '')), el('span', '', n > 2 ? `${m.desc}　${v}` : `${m.desc}　${v} / ${to}`), bar); row.append(el('em', '', '★'), t); L.append(row); }
  else for (const k in DATA.book) { const n = SV.seen[k] || 0, row = el('div', 'rec'), t = el('div'), c = el('canvas'); art(c, k); t.append(el('b', '', n ? `${DATA.book[k][0]}　${n}体` : '？？？'), el('span', '', n ? DATA.book[k][1] : 'まだ倒していない')); row.append(c, t); L.append(row); }
  $('recN').textContent = recTab ? `見つけた敵 ${Object.keys(DATA.book).filter(k => SV.seen[k]).length}/${Object.keys(DATA.book).length}` : `勲章 ${DATA.medals.reduce((a, m) => a + (SV.medal[m.of] || 0), 0)}/${DATA.medals.length * 3}`; L.scrollTop = 0;
}
$('toRec').onclick = () => { SND.init(); SND.put(); openRec(); }; $('recX').onclick = () => { SND.put(); openBase(); }; $('recA').onclick = () => { recTab = 0; SND.put(); paintRec(); }; $('recB').onclick = () => { recTab = 1; SND.put(); paintRec(); };

// ---------- 拠点の画面 ----------
let upNow = {}, picked = null, placing = null, ghost = null, bcam = null, puffs = [];
const lineTip = (l, n) => { const at = l.weapon ? TIER_AT : 0; return (at && n < at ? `　${at}段で見た目変化` : '') + (l.tip && !(at && n < at) ? '　' + l.tip : ''); }; // 強化の次の楽しみ
const cost = (k, lv = facLv(k)) => DATA.facCost[lv], lineCost = l => l.cost[0] + l.cost[1] * (SV.up[l.id] || 0), lineMax = (k, l) => min(l.max, facLv(k) * DATA.linesPerLv);
const free = (k, x, y) => x >= 0 && y >= 0 && x <= PLOT.c - BW && y <= PLOT.r - BH && !Object.entries(SV.b).some(([q, b]) => q !== k && abs(b.x - x) < BW && abs(b.y - y) < BH);
function takeNext() { if (nextUp < 0) return; sel.stage = nextUp; sel.diff = 0; nextUp = -1; save(); }
function openBase() { lessonOff(); trySkin = {}; dailyOff(); takeNext(); reset(true); picked = placing = ghost = null; bcam = null; show('base'); paintBase(); campGrow(); if (!saveOk) note('この端末では記録を保存できません'); }
function campGrow() { // ★がたまって段階が上がっていたら、土けむりとともに知らせる
  const lv = campLv(); if (lv <= SV.camp) return; SV.camp = lv; save(); for (let i = 0; i < 70; i++) puffs.push({ x: rnd(266, 566), y: rnd(190, 366), r: rnd(5, 13), t: -rnd(0, .35) }); SND.level(); note(`拠点が「${campNow(lv).name}」になった！`);
}
const campNext = () => { const c = DATA.camp[campLv()]; return c ? `あと★${c.star - starTotal()}で、拠点が「${c.name}」になる` : `拠点は最高の「${campNow(CAMP_TOP).name}」`; };
const FAC_ORDER = ['shop', 'medic', 'barracks', 'lab', 'defense'], nextFac = () => FAC_ORDER.find(k => !SV.b[k] && SV.res.mat >= cost(k)); // おすすめの順。資材が足りる物だけ
const goalStage = () => { const i = ROUTE.find(i => !won(i)); return i === undefined ? ROUTE.find(i => !(starsOf(i, 0) & 1)) ?? -1 : i; }; // 一本道でまだクリアしていない所。全部すんだら、まだ倒していないボスの所
let nextUp = -1; // 新しく開いたステージ。拠点か出撃準備にもどると、これを選んだ状態にする
function goal() { // 次の目標。拠点の上にいつも出す
  const b = nextFac(); if (b) return `${Object.keys(SV.b).length ? '次は' : 'まず'}「${DATA.facilities[b].name}」を建てよう：${DATA.facilities[b].use}`; const n = goalStage(), s = DATA.stages[n];
  if (s) return won(n) ? `目標：「${s.name}」のボスを倒す` : `目標：${s.final ? '最終ステージ' : ''}「${s.name}」をクリアする`; return starTotal() < starMax ? '目標：★をぜんぶ集める' : !endlessS() ? '目標：エンドレスでS評価をとる（8分生き残る）' : !SV.daily.n ? '目標：今日の任務を1回達成する' : '完全クリア！ 限定の服を着て出撃しよう';
}
const idleNote = () => placing ? '置く場所をタップ' : picked ? '' : goal();
let noteT; const note = s => { clearTimeout(noteT); $('bnote').textContent = s; noteT = setTimeout(() => { $('bnote').textContent = idleNote(); }, 3500); };
function el(tag, cls, text, on) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (on) e.onclick = on; return e; }
function price(b, res, n) { b.classList.toggle('off', SV.res[res] < n); const s = el('small', res, `${RES[res]} ${n}`); b.append(s); }
function pay(res, n) { if (SV.res[res] < n) { SND.no(); note(`${RES[res]}が足りない（あと${n - SV.res[res]}）\n${RES_TIP[res][1]}`); return false; } SV.res[res] -= n; return true; }
function paintBase() {
  upNow = Object.fromEntries(Object.keys(SV.b).map(k => [k, canUp(k)]));  paintDaily();  $('bres').textContent = ''; for (const k in RES) { const d = el('span', k + ' t', null, () => note(`${RES[k]}：${RES_TIP[k].join('。')}`)); const c = el('canvas'); c.width = 16; c.height = 16; c.getContext('2d').drawImage(ART.res[k], 0, 0); d.append(c, `${RES[k]} ${SV.res[k]}`); $('bres').append(d); } $('bres').append(el('span', 't gold', `★ ${starTotal()}/${starMax}`, () => note(campNext()))); clearTimeout(noteT); $('bnote').textContent = idleNote();
  const nx = DATA.stages[goalStage()], go = $('toPrep'); go.textContent = '出撃準備'; if (nx) go.append(el('small', '', won(goalStage()) ? `次は「${nx.name}」のボス` : `次は「${nx.name}」`)); // 施設のお知らせが出ていても、ステージの目標が見えるように
  const bar = $('bbar'), pn = $('bpanel'); if (pn._k && pn._k === picked) pn._top = pn.scrollTop; bar.textContent = ''; pn.textContent = ''; pn.hidden = !picked; if (pn._k !== picked) { pn._k = picked; pn._top = 0; } $('app').classList.toggle('panel', !!picked);
  if (placing) { bar.append(el('button', 'go s', 'やめる', () => { placing = ghost = null; $('bnote').textContent = ''; paintBase(); })); return; }
  if (!picked) { for (const k in DATA.facilities) if (!SV.b[k]) { const b = el('button', 'go s bld', DATA.facilities[k].name, () => { if (SV.res.mat < cost(k)) return pay('mat', cost(k)); beginPlace(k); }); b.append(el('small', '', DATA.facilities[k].use)); price(b, 'mat', cost(k)); b.lastChild.prepend('建てる '); b.classList.toggle('rec1', k === nextFac()); b.dataset.k = k; bar.append(b); } return; }
  const k = picked, f = DATA.facilities[k], lv = facLv(k), h = el('header'); h.append(el('h3', '', `${f.name}　Lv ${lv}`), el('button', 'x', '×', () => { picked = null; paintBase(); })); h.lastChild.setAttribute('aria-label', '閉じる'); pn.append(h, el('p', '', f.desc)); if (lv < DATA.facMax) pn.append(el('p', 'nx', `Lv${lv + 1}にすると：${nextGain(k, lv + 1)}`));
  if (f.chars) for (const q in DATA.chars) { // 仲間。横のボタンで交代する
    const c = DATA.chars[q], l = DATA.places[c.lure], row = el('div', 'line man'), t = el('div'), im = el('canvas'), a = ART.player[q][0].r; im.width = a.width; im.height = a.height; im.getContext('2d').drawImage(a, 0, 0); t.append(el('b', '', c.name), el('span', '', `${c.desc}。${l.name}：${l.desc}`)); row.append(im, t);
    if (sel.char === q) row.append(el('span', 'max', '出撃中')); else if (charOpen(q)) row.append(el('button', 'buy', '交代', () => { sel.char = q; save(); SND.put(); paintBase(); }));
    else if (lv < c.need) row.append(el('span', 'max', `施設Lv ${c.need}で解放`)); else { const b = el('button', 'buy', '仲間にする', () => { if (!pay(...c.cost)) return; SV.chars[q] = 1; sel.char = q; save(); SND.level(); paintBase(); }); price(b, ...c.cost); row.append(b); } row.lastChild.dataset.char = q; pn.append(row);
  }
  for (const l of f.lines) {
    const n = SV.up[l.id] || 0, shut = l.weapon && !wepOpen(l.weapon) ? DATA.weapons[l.weapon].need : l.gim && !fixOpen(l.gim) ? DATA.fixTraps[l.gim].need : 0, m = shut ? 0 : lineMax(k, l), row = el('div', 'line'), t = el('div'); const amt = i => +((l.view || l.per) * i * (l.pct ? 100 : 1)).toFixed(0); t.append(el('b', '', l.name + (l.weapon === sel.weapon ? '　使用中' : '')), el('span', '', `${l.fmt.replace('#', n < m ? `${amt(n)}→${amt(n + 1)}` : amt(n))}　${n}/${l.max}${lineTip(l, n)}`)); if (l.weapon === sel.weapon) t.firstChild.className = 'gold'; row.append(t);
    if (n >= l.max) row.append(el('span', 'max', '最大')); else if (shut) row.append(el('span', 'max', `施設Lv${shut}で使える`)); else if (n >= m) row.append(el('span', 'max more', `続きは施設Lv${lv + 1}から`));
    else { const c = lineCost(l), b = el('button', 'buy', '強化', () => { if (!pay(l.res || f.res, c)) return; SV.up[l.id] = n + 1; save(); SND.level(); paintBase(); }); b.dataset.id = l.id; price(b, l.res || f.res, c); row.append(b); } pn.append(row);
  }
  if (f.unlocks) for (const q of f.unlocks) { const row = el('div', 'line'), t = el('div'), d = DATA.places[q]; t.append(el('b', '', d.name), el('span', '', d.desc)); row.append(t, el('span', 'max', unlocked(q) ? '解放ずみ' : `施設Lv ${d.need}で解放`)); pn.append(row); }
  const foot = el('div', 'row foot'); if (lv < DATA.facMax) { const b = el('button', 'go s up', '施設を強化', () => { if (!pay('mat', cost(k))) return; SV.b[k].lv++; save(); SND.level(); poof(k); paintBase(); }); price(b, 'mat', cost(k)); foot.append(b); } foot.append(el('button', 'go s mv', '移動', () => beginPlace(k))); pn.append(foot); pn.scrollTop = pn._top;
}
// 施設のLvを上げると新しくできること
function nextGain(k, lv) {
  const f = DATA.facilities[k], a = [f.chars && Object.values(DATA.chars), k === 'shop' && Object.values(DATA.weapons), f.unlocks && f.unlocks.map(q => DATA.places[q]), k === 'defense' && Object.keys(DATA.fixTraps).map(q => ({ need: DATA.fixTraps[q].need, name: DATA.gimmicks[q].name }))].filter(Boolean).flat().filter(q => q.need === lv).map(q => q.name);
  return [a.length ? `「${a.join('」「')}」が${f.chars ? '仲間にできる' : '使える'}` : '', `強化を${lv * DATA.linesPerLv}段まで上げられる`].filter(Boolean).join('。');
}
const canUp = k => { const f = DATA.facilities[k], lv = facLv(k); return lv > 0 && (lv < DATA.facMax && SV.res.mat >= cost(k) || f.lines.some(l => !(l.weapon && !wepOpen(l.weapon)) && !(l.gim && !fixOpen(l.gim)) && (SV.up[l.id] || 0) < lineMax(k, l) && SV.res[l.res || f.res] >= lineCost(l)) || !!f.chars && Object.keys(DATA.chars).some(q => !charOpen(q) && lv >= DATA.chars[q].need && SV.res[DATA.chars[q].cost[0]] >= DATA.chars[q].cost[1])); }; // 今できる強化があるか
function beginPlace(k) { placing = k; picked = null; ghost = null; SND.put(); paintBase(); clearTimeout(noteT); $('bnote').textContent = '置く場所をタップ'; }
const poof = k => { const b = SV.b[k]; for (let i = 0; i < 18; i++) puffs.push({ x: PLOT.x + (b.x + rnd(0, BW)) * PLOT.s, y: PLOT.y + (b.y + rnd(.6, BH)) * PLOT.s, r: rnd(4, 9), t: 0 }); };
$('bpad').addEventListener('pointerdown', e => {
  e.preventDefault(); if (!bcam) return; const [lx, ly] = local(e), k = VW / $('app').clientWidth, x = (lx * k + bcam.x - PLOT.x) / PLOT.s, y = (ly * k + bcam.y - PLOT.y) / PLOT.s;
  if (placing) {
    const cx = clamp(round(x - BW / 2), 0, PLOT.c - BW), cy = clamp(round(y - BH / 2), 0, PLOT.r - BH), p = placing;
    if (!free(p, cx, cy)) { ghost = { x: cx, y: cy }; SND.no(); return note('そこには置けない'); }
    if (SV.b[p]) Object.assign(SV.b[p], { x: cx, y: cy }); else { if (!pay('mat', cost(p))) return; SV.b[p] = { x: cx, y: cy, lv: 1 }; }
    placing = ghost = null; picked = p; $('bnote').textContent = ''; save(); poof(p); SND.boom(0); return paintBase();
  }
  const hit = Object.entries(SV.b).filter(([, b]) => x >= b.x && x < b.x + BW && y >= b.y - .9 && y < b.y + BH).sort((a, b) => b[1].y - a[1].y)[0]; picked = hit ? hit[0] : null; if (hit) SND.put(); paintBase();
});
$('bpad').addEventListener('pointermove', e => { if (!placing || !bcam) return; const [lx, ly] = local(e), k = VW / $('app').clientWidth; ghost = { x: clamp(round((lx * k + bcam.x - PLOT.x) / PLOT.s - BW / 2), 0, PLOT.c - BW), y: clamp(round((ly * k + bcam.y - PLOT.y) / PLOT.s - BH / 2), 0, PLOT.r - BH) }; });

const DEMO_B = { shop: { x: 0, y: 0, lv: 5 }, medic: { x: 8, y: 0, lv: 4 }, lab: { x: 0, y: 3, lv: 3 }, defense: { x: 8, y: 3, lv: 3 } }; // 着せかえの見本。施設が少ない人にも、にぎやかな姿を見せる
const baseSkin = () => trySkin.base || skinOn('base');
function drawBase(now, look) { // look＝着せかえ画面の見本
  const own = SV.b; if (look && Object.keys(own).length < 3) SV.b = DEMO_B; try { paintYard(now, look); } finally { SV.b = own; }
}
function paintYard(now, look) {
  const full = look && campLv() < CAMP_TOP && floor(now / 2400) % 2; if (look) txt($('skinC'), campLv() === CAMP_TOP ? '' : full ? `★${DATA.camp[CAMP_TOP - 1].star}でこうなる` : `今の姿（★${starTotal()}）`); CAMP.use(look || baseSkin(), full ? CAMP_TOP : campLv()); const t = now / 1000, q = picked && SV.b[picked], mx = PLOT.x + PLOT.c * PLOT.s / 2, tx = look ? mx - VW * .73 : q ? PLOT.x + (q.x + BW / 2) * PLOT.s - VW * .25 : mx - VW / 2, ty = PLOT.y + PLOT.r * PLOT.s / 2 - VH * .5;
  if (!bcam) bcam = { x: tx, y: ty }; bcam.x += (tx - bcam.x) * .15; bcam.y += (ty - bcam.y) * .15; const cx = clamp(round(bcam.x), 0, W - VW), cy = clamp(round(bcam.y), 0, H - VH), ox = PLOT.x - cx, oy = PLOT.y - cy, s = PLOT.s;
  ctx.drawImage(groundOf('base'), cx, cy, VW, VH, 0, 0, VW, VH); CAMP.floorDraw(cx, cy);
  if (placing) { for (let y = 0; y < PLOT.r; y++) for (let x = 0; x < PLOT.c; x++) { ctx.fillStyle = (x + y) % 2 ? 'rgba(160,220,255,.10)' : 'rgba(160,220,255,.18)'; ctx.fillRect(ox + x * s, oy + y * s, s, s); } if (ghost) { ctx.fillStyle = free(placing, ghost.x, ghost.y) ? 'rgba(110,230,130,.45)' : 'rgba(255,70,60,.45)'; ctx.fillRect(ox + ghost.x * s, oy + ghost.y * s, BW * s, BH * s); } }
  const list = Object.entries(SV.b).map(([k, b]) => [b.y, k, b]); if (placing && ghost && !list.some(l => l[1] === placing)) list.push([ghost.y, placing, { ...ghost, lv: 1, g: 1 }]); for (const l of list) l[0] = PLOT.y + (l[0] + BH) * s; list.push(...CAMP.things(t)); list.sort((a, b) => a[0] - b[0]);
  for (const [, k, b] of list) {
    if (!b) { k(cx, cy); continue; }
    const g = placing === k, at = g && ghost ? ghost : b, x = ox + at.x * s, y = oy + (at.y + BH) * s - 72; ctx.globalAlpha = g ? .65 : 1; ctx.drawImage(CAMP.build(k), x, y); if (!g) CAMP.house(b.lv, x, y, t);
    if (k === picked) { ctx.fillStyle = '#ffd24a'; for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = x + a * (BW * s - 9), Y = y + 22 + c * 47; ctx.fillRect(X, Y, 9, 2); ctx.fillRect(x + a * (BW * s - 2), y + 22 + c * 40, 2, 9); } }
    for (let i = 0; i < b.lv; i++) { ctx.fillStyle = '#0b0a14'; ctx.fillRect(x + 36 - b.lv * 3.5 + i * 7 | 0, y + 65, 6, 6); ctx.fillStyle = '#ffd24a'; ctx.fillRect((x + 36 - b.lv * 3.5 + i * 7 | 0) + 1, y + 66, 4, 4); } ctx.globalAlpha = 1;
    if (!look && !placing && !picked && upNow[k]) { const X = x + 62, Y = y + 34 + round(abs(sin(t * 4)) * 3); for (const [c, o] of [['#0b0a14', 1], ['#7cf0b0', 0]]) { ctx.fillStyle = c; for (let i = 0; i < 6; i++) ctx.fillRect(X - i - o, Y + i - o, i * 2 + 1 + o * 2, 1 + o * 2); ctx.fillRect(X - 2 - o, Y + 6 - o, 5 + o * 2, 5 + o * 2); } } // 強化できる施設の目印
    if (k === 'shop' && !g) for (let i = 0; i < 4; i++) { const a = (t * .5 + i / 4) % 1; ctx.globalAlpha = .5 * (1 - a); ctx.drawImage(ART.puff[5][3 + (a * 5 | 0)], round(x + 55 + a * 9), round(y + 2 - a * 24)); ctx.globalAlpha = 1; }
  }
  const LP = DATA.baseLamps.filter((q, i) => campLv() > 1 || full || i % 3 === 0); for (const [x, y] of LP) ctx.drawImage(ART.lamp, x - cx - 5, y - cy - 49);
  CAMP.top(cx, cy, t); puffs = puffs.filter(o => (o.t += 1 / 60) < .7); for (const o of puffs) if (o.t > 0) ctx.drawImage(ART.puff[5][clamp(round(o.r * (1.3 - o.t)), 1, 16)], round(o.x - cx - o.r), round(o.y - cy - o.r - o.t * 20));
  dctx.globalCompositeOperation = 'source-over'; dctx.globalAlpha = 1; dctx.clearRect(0, 0, VW, VH); dctx.fillStyle = CAMP.night(); dctx.fillRect(0, 0, VW, VH); dctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => { dctx.globalAlpha = a; dctx.drawImage(ART.light.hole, x - r, y - r, r * 2, r * 2); }; hole(mx - cx, oy + 60, 210, .75); CAMP.holes(hole, cx, cy); for (const [x, y] of LP) hole(x - cx + 8, y - cy - 8, 84, .85); for (const k in SV.b) hole(ox + (SV.b[k].x + 1.5) * s, oy + SV.b[k].y * s + 22, 58, .8);
  ctx.drawImage(dark, 0, 0, dark.width * 2, dark.height * 2); ctx.globalCompositeOperation = 'lighter'; CAMP.glow(cx, cy, t);
  for (const [x, y] of LP) { ctx.globalAlpha = min(.6, .42 * CAMP.power()); ctx.drawImage(ART.light.lamp, x - cx - 25, y - cy - 76, 68, 68); } if (SV.b.defense) { ctx.globalAlpha = .3 + .25 * sin(t * 4); const b = SV.b.defense; ctx.drawImage(ART.light.red, ox + b.x * s + 39, oy + (b.y + BH) * s - 86, 40, 40); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; CAMP.sky(t);
}

// ---------- 起動 ----------
{ const l = ART.logo(), c = $('logo'); c.width = l.width; c.height = l.height; c.getContext('2d').drawImage(l, 0, 0); }
SND.off = !SV.opt.se; BGM.off = !SV.opt.bgm; paintSound();
layout(); reset(true); buildButtons(); show('title'); requestAnimationFrame(frame);
