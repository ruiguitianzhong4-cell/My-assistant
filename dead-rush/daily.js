'use strict';
// 今日の任務。日付からルールとステージが決まる（通信なし。同じ日はだれでも同じ。まだ開いていないステージの日だけ、開いている中から選ぶ）。ルールは data.js の daily に足す。
let daily = null; // 任務に出ている間だけ { day, stage, rule, back }
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dailyOf(day) { // day は「年-月-日」
  const [y, m, d] = day.split('-').map(Number), n = Date.UTC(y, m - 1, d) / 864e5, R = DATA.daily.rules, S = DATA.stages.map((s, i) => i).filter(i => !DATA.stages[i].final);
  const rule = R[DATA.daily.holidays[day.slice(5)]] || Object.values(R).filter(r => !r.holiday)[n % DATA.daily.cycle]; const at = n + floor(n / DATA.daily.cycle), st = S[at % S.length], O = S.filter(stageOpen); return { day, rule, stage: stageOpen(st) ? st : O[at % O.length] }; // まだ開いていないステージの日は、開いている中から選ぶ
}
const dailyDone = day => SV.daily.d === day;
const dailyGoal = st => DATA.stages[st].explore ? '生きて脱出する' : `${floor((DATA.stages[st].time || DATA.runTime) / 60)}分生き残るか、ボスを倒す`;
function dailyOn() { const q = dailyOf(today()); daily = { ...q, back: [sel.stage, sel.diff] }; sel.stage = q.stage; sel.diff = min(maxDiff(q.stage), STAR_DIFFS - 1); prep(); }
function dailyOff() { if (!daily) return; [sel.stage, sel.diff] = daily.back; daily = null; }
function applyDaily(s, zd, stage) { // reset から呼ぶ。渡されるのは毎回作りなおす写しなので、書きかえてよい
  const r = daily.rule; for (const k in r.mul) s[k] *= r.mul[k]; for (const k in r.add) s[k] += r.add[k]; if (r.mix) stage.mix = [...stage.mix, ...r.mix]; if (r.rate) stage.rate *= r.rate; if (r.night) { stage.night = r.night; stage.sight = r.sight; } for (const k in r.cap) zd[k].cap = r.cap[k]; stage.missions = [];
}
function dailyReward(got, result) { // その日の初めての達成だけ、報酬2倍＋ごほうび
  if (!result) return 'lose'; if (dailyDone(daily.day)) return 'again'; for (const k in got) got[k] = got[k] * DATA.daily.times + DATA.daily.gift[k]; SV.daily = { d: daily.day, n: SV.daily.n + 1 }; return 'first';
}
const dailyText = { first: '★今日の任務を達成！　報酬2倍＋ごほうび', again: '今日の任務は達成ずみ（報酬はふつう）', lose: '☆達成ならず。今日のうちは何度でもいどめる' };
function dailyInfo(done) { // 出撃準備の上に出す説明
  const r = daily.rule, g = DATA.daily.gift, e = el('div', 'dayin'), [, m, d] = daily.day.split('-'); e.append(el('b', '', `${+m}月${+d}日の任務「${r.name}」`), el('span', '', r.desc), el('span', 'gold', done ? '今日は達成ずみ。また明日、新しい任務が来る' : `はじめての達成で報酬${DATA.daily.times}倍＋資材${g.mat} 部品${g.part} データ${g.data}`)); return e;
}
function paintDaily() { const b = $('toDaily'), done = dailyDone(today()); b.textContent = done ? '今日の任務　済' : '今日の任務'; b.classList.toggle('new', !done); }
$('toDaily').onclick = () => { SND.init(); SND.put(); dailyOn(); };
