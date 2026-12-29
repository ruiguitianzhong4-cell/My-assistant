'use strict';
// 出撃準備。①ステージ → ②キャラ → ③武器 → ④罠 の順に、1画面で1つだけ選ぶ。「すぐ出撃」なら、前と同じ装備のまま出られる。
const STEPS_P = ['ステージ', 'キャラ', '武器', '罠']; let pstep = 0;
const thumbAt = { cross: [174, 208], factory: [150, 118], subway: [200, 158], final: [321, 108] };
const gimPic = t => t === 'barrel' ? ART.barrel : t === 'gas' ? ART.gas : t === 'ice' ? ART.ice : t === 'jet' ? ART.jet[0] : t === 'magnet' ? ART.magnet[0] : t === 'wreck' ? ART.wreck : t === 'bell' ? ART.bell[0] : t === 'merry' ? ART.merry[0] : t === 'slide' ? ART.cornice : t === 'maw' ? EX.maw[2] : t === 'ladle' ? EX.ladle[0] : t === 'spikes' ? ART.spikes[2] : null;
function thumb(c, st, h = 104) {
  c.width = 190; c.height = h; const g = c.getContext('2d'), [ox, oy0] = thumbAt[st.id] || st.thumb, oy = max(0, oy0 - (h - 78 >> 1)); g.drawImage(groundOf(st.id), -ox, -oy); if (st.id === 'subway') for (const x of [20, 153, -113]) g.drawImage(ART.car, x, 146 - oy);
  for (const [t, x, y] of layGims(st)) { const im = gimPic(t); if (im) g.drawImage(im, x - ox - (im.width >> 1), y - oy - im.height + 4); }
}
const bestText = i => {
  const s = DATA.stages[i], b = SV.best[runKey(i, sel.diff)]; if (!stageOpen(i)) return `「${DATA.stages[needOf(i)].name}」をクリアすると開く（最後まで生き残るか、ボスを倒す）`; if (daily) return s.desc; if (DATA.difficulties[sel.diff].endless) return '倒れるまで続く。時間がたつほど敵が強くなり、ボスも何度も来る';
  return s.desc + (b && s.explore ? `（最高 荷物${b.load}・評価${b.rank}）` : b ? `（最高 ${b.kills}体・評価${b.rank}${b.boss ? '・ボス撃破' : ''}）` : '') + (s.explore ? '\n荷物（資材など）を拾って出口へ運ぶと脱出。時間がたつと大群が来る' : '');
};
const charText = k => { const c = DATA.chars[k], l = DATA.places[c.lure]; return `${c.name}：${c.desc}。\n専用の道具「${l.name}」：${l.desc}` + (charOpen(k) ? '' : `\n仲間にするには：拠点の「宿舎」Lv${c.need} と ${RES[c.cost[0]]}${c.cost[1]}`); };
const wepText = k => { const w = DATA.weapons[k], n = SV.up['w_' + k] || 0; return `${w.name}：${w.desc}。${w.good}\n` + ['1体', '群れ', '射程'].map((t, i) => `${t} ${'■'.repeat(w.power[i])}${'□'.repeat(5 - w.power[i])}`).join('　') + (n ? `\n強化 ${n}段：威力 +${n * 6}%` : '') + (wepOpen(k) ? '' : `\n使うには：拠点の「武器工房」Lv${w.need}`); };
const trapText = k => { const d = DATA.places[k]; return `${d.name}：${d.desc}。\n1つ 鉄${d.cost}・同時に${d.max}つまで` + (unlocked(k) ? '' : `\n使うには：拠点の「防衛施設」Lv${d.need}`); };

function prep(step = 0) {
  lessonOff(); reset(true); show('prep'); pstep = step; $('prep').classList.toggle('day', !!daily); paintPrep(); say();
  const S = $('stages'), b = S.querySelector('.on'); if (b) S.scrollLeft = b.offsetLeft - S.clientWidth / 2 + b.offsetWidth / 2;
}
const say = t => { $('desc').textContent = t || [() => bestText(sel.stage), () => charText(sel.char), () => wepText(sel.weapon), () => `罠を2つ選ぶ。戦闘中に「鉄」を使って置ける。鉄は敵を倒すとたまる\n今は「${sel.traps.map(k => DATA.places[k].name).join('」と「')}」`][pstep](); };
let swapT = null; // 今の選びなおしで外れた罠
function goStep(i) { swapT = null; pstep = clamp(i, 0, 3); SND.init(); SND.put(); paintPrep(); say(); }
function picks(box, items, on, pick) { // items＝[名前の鍵, 名前, 絵を描く, 説明, 選べるか]
  box.textContent = ''; for (const [k, name, art, text, open] of items) {
    const b = el('button', 'pick' + (on(k) ? ' on' : '') + (open ? '' : ' lock')); b.setAttribute('aria-pressed', on(k)); b.dataset.id = k; b.append(el('canvas'), el('b')); wrapText(b.lastChild, name); art(b);
    b.onclick = () => { SND.init(); swapT = null; if (open) { pick(k); SND.put(); } else SND.no(); const x = box.scrollLeft; paintPrep(); box.scrollLeft = x; const q = box.querySelector(`[data-id="${k}"]`); if (q) q.classList.add('look'); say(text()); }; box.append(b);
  }
}
const wearPic = k => THEMES.wear(trySkin.wear || skinOn('wear'))[k][0].r;
function paintPrep() {
  $('prep').dataset.step = pstep; const T = $('steps'), st = DATA.stages[sel.stage]; T.textContent = '';
  STEPS_P.forEach((n, i) => { const b = el('button', 'stp' + (i === pstep ? ' on' : i < pstep ? ' done' : ''), null, () => goStep(i)); b.dataset.i = i; b.append(el('i', '', i + 1), n); b.setAttribute('aria-current', i === pstep ? 'step' : 'false'); T.append(b); });
  if (pstep === 0) {
    const order = daily ? [sel.stage] : DATA.stageOrder.map(stageAt).filter(i => stageOpen(i) || stageOpen(needOf(i))), more = DATA.stages.length - order.length; // 開いている物と、次に開く物だけを見せる
    picks($('stages'), order.map(i => { const s = DATA.stages[i]; return [i, daily || !stageOpen(i) ? s.name : `${s.name}| ${starText(i, sel.diff)}`, b => { thumb(b.firstChild, s); const t = el('span', 'tag' + (s.explore ? ' ex' : s.final ? ' fi' : ''), s.explore ? '探索' : s.final ? '最終' : '危険度' + s.level); b.append(t); if (!stageOpen(i)) b.append(el('span', 'tag key', `「${DATA.stages[needOf(i)].name}」を\nクリアで開く`)); else if (!daily && i === goalStage()) b.append(el('span', 'tag nxt', '次の目標')); }, () => bestText(i), stageOpen(i)]; }), k => k === sel.stage, k => { if (daily) return; sel.stage = k; if (!diffOpen(k, sel.diff)) sel.diff = maxDiff(k); });
    if (!daily && more) $('stages').append(el('span', 'more', stageOpen(FINAL) ? `この先に\nあと${more}ステージ` : `「${DATA.stages[FINAL].name}」まで\nあと${ROUTE.filter(i => i !== FINAL && !won(i)).length}ステージ`));
    if (daily) $('stages').append(dailyInfo(dailyDone(daily.day)));
    $('diffs').textContent = ''; DATA.difficulties.forEach((d, i) => {
      if (daily && d.endless) return; const open = diffOpen(sel.stage, i), b = el('button', 'dif' + (i === sel.diff ? ' on' : '') + (open ? '' : ' lock'), d.name); b.dataset.id = i; b.setAttribute('aria-pressed', i === sel.diff);
      b.onclick = () => { SND.init(); if (!open) { SND.no(); return say(d.endless && st.explore ? '探索にエンドレスはない' : d.endless ? '最終ステージをクリアすると、全ステージで開く' : `「${DATA.difficulties[i - 1].name}」で${st.explore ? '荷物10以上を持って脱出する' : 'このステージのボスを倒す'}と開く`); } sel.diff = i; SND.put(); const x = $('stages').scrollLeft; paintPrep(); $('stages').scrollLeft = x; say(i && !d.endless ? `敵が強くなり、報酬は${d.reward}倍` : ''); }; $('diffs').append(b);
    }); if (daily) $('mis').textContent = '達成の条件：' + dailyGoal(sel.stage); else missionList($('mis'), sel.stage, sel.diff);
  }
  if (pstep === 1) picks($('who'), Object.entries(DATA.chars).map(([k, c]) => [k, c.name, b => { icon(b, wearPic(k)); b.children[1].append(el('small', 'tg2', c.tag), el('small', '', DATA.places[c.lure].name)); const l = el('canvas'), q = iconOf(c.lure); l.className = 'mini'; l.width = q.width; l.height = q.height; l.getContext('2d').drawImage(q, 0, 0); b.append(l); }, () => charText(k), charOpen(k)]), k => k === sel.char, k => { sel.char = k; });
  if (pstep === 2) picks($('weps'), Object.entries(DATA.weapons).map(([k, w]) => [k, w.name, b => { icon(b, gunPic(THEMES.gun(trySkin.gun || skinOn('gun')).gun[k] || ART.gun[k], k)); b.append(el('small', 'tg2', w.tag)); }, () => wepText(k), wepOpen(k)]), k => k === sel.weapon, k => { sel.weapon = k; });
  if (pstep === 3) picks($('traps'), Object.entries(DATA.places).filter(([, d]) => d.trap).map(([k, d]) => [k, d.name, b => { icon(b, iconOf(k)); b.append(el('small', 'tg2', d.tag)); }, () => trapText(k) + (swapT ? `\n「${DATA.places[swapT].name}」と入れかえた` : ''), unlocked(k)]), k => sel.traps.includes(k), k => { if (!sel.traps.includes(k)) { swapT = sel.traps[0]; sel.traps = [...sel.traps, k].slice(-DATA.trapSlots); } }); // 選ぶと古い方と入れかわる
  $('toLay').hidden = SV.runs < 2; // 初めての人には、まだ見せない
  const N = $('now'); N.textContent = ''; const chip = (im, name, i) => { const b = el('button', 'chip' + (i === pstep ? ' on' : ''), null, () => goStep(i)), c = el('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); b.append(c); b.setAttribute('aria-label', name); N.append(b); }; // 今の装備。押すと、その画面へ
  chip(wearPic(sel.char), DATA.chars[sel.char].name, 1); chip(gunPic(THEMES.gun(trySkin.gun || skinOn('gun')).gun[sel.weapon] || ART.gun[sel.weapon], sel.weapon), DATA.weapons[sel.weapon].name, 2); for (const t of sel.traps) chip(iconOf(t), DATA.places[t].name, 3);
  $('sortie').textContent = pstep < 3 ? 'すぐ出撃' : '出撃'; $('sortie').classList.toggle('s', pstep < 3); $('next').textContent = pstep < 3 ? STEPS_P[pstep + 1] + 'へ' : '';
}
$('next').onclick = () => goStep(pstep + 1);
