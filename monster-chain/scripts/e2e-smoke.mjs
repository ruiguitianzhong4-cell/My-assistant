// ビルドしたゲームを本物のブラウザ（Chromium、スマホの画面サイズ）で開き、一通り操作して確かめる。
// 使い方: npm run e2e   （スクリーンショットは e2e-shots/ に出る）
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const PORT = 4179;
const URL = `http://localhost:${PORT}/`;
const SHOTS = process.env.SHOTS_DIR ?? 'e2e-shots';
mkdirSync(SHOTS, { recursive: true });

// npx を通すと止めたときに vite が残るので、vite を直接起動する
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const fail = (m) => { throw new Error(m); };
let ok = 0;
const check = (cond, msg) => { if (!cond) fail(`NG: ${msg}`); ok++; console.log(`OK: ${msg}`); };

async function waitServer() {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(URL)).ok) return; } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  fail('サーバーが起動しない');
}

const browser = await chromium.launch();
try {
  await waitServer();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const screen = () => page.getAttribute('[data-screen]', 'data-screen');
  // 画面の切りかえの動き（0.2秒）が終わってから撮る
  const shot = async (n) => { await page.waitForTimeout(250); await page.screenshot({ path: `${SHOTS}/${n}.png` }); };

  await page.goto(`${URL}?debug`);
  check(await screen() === 'title', 'タイトル画面が出る');
  await shot('01-title');
  await page.tap('#start');
  check(await screen() === 'home', 'タップでホームへ');
  await shot('02-home');

  for (const id of ['party', 'monsterList', 'training', 'gacha', 'settings', 'stageSelect']) {
    await page.tap(`[data-go="${id}"]`);
    check(await screen() === id, `ホーム → ${id}`);
    await shot(`03-${id}`);
    if (id !== 'stageSelect') { await page.tap('.back'); check(await screen() === 'home', `${id} → 戻る`); }
  }

  await page.tap('[data-stage="a1_s1"]');
  check(await screen() === 'evolutionRoute', 'ステージ → 出撃準備');
  await shot('04-evolutionRoute');
  await page.tap('#sortie');
  check(await screen() === 'battle', '出撃 → バトル');
  await shot('05-battle');
  await page.evaluate(() => { const b = window.__puzzle.battle; b.time = b.timeLimitSec - 0.2; });
  await page.waitForSelector('[data-screen="result"]', { timeout: 5000 });
  check(await screen() === 'result', 'バトル（時間切れ） → リザルト');
  await shot('06-result');
  await page.tap('#to-home');

  await page.tap('[data-go="monsterList"]');
  await page.tap('[data-monster="zelgard"]');
  check(await screen() === 'monsterDetail', '一覧 → 図鑑');
  await shot('07-monsterDetail');
  await page.tap('.back');
  await page.tap('.back');

  // 保存の確認：プリセットを変えて再読み込み
  await page.tap('[data-go="party"]');
  await page.tap('[data-preset="3"]');
  await page.reload();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('monsterChain.save')).selectedPreset);
  check(saved === 3, '再読み込み後もセーブが残る');

  // 壊れたセーブ → バックアップから復元
  await page.evaluate(() => localStorage.setItem('monsterChain.save', '{broken'));
  await page.reload();
  check((await page.textContent('body')).includes('1つ前のセーブから復元'), '壊れたセーブはバックアップから復元');

  await puzzleChecks(browser, check);
  await touchCheck(browser, check);
  await battleChecks(browser, check);
  await evolutionChecks(browser, check);
  await stageChecks(browser, check);
  await growthChecks(browser, check);
  await gachaChecks(browser, check);
  await presentationChecks(browser, check);

  check(errors.length === 0, `ブラウザのエラーなし ${errors.join(' / ')}`);
  console.log(`\n全 ${ok} 項目 OK`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
}

// ---- フェーズ2：パズルを本物のマウス操作（pointer イベント）で確かめる ----
async function puzzleChecks(browser, check) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${URL}?debug&seed=5`);
  await page.click('#start');
  await page.click('[data-go="stageSelect"]');
  await page.click('[data-stage="a1_s1"]');
  await page.click('#sortie');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.ctl.board.settled);
  await page.evaluate(() => window.__puzzle.battle.enemies.forEach(e => { e.hp = e.maxHp = 1e9; e.attack = 0; }));

  /** 同じ種類で隣どうしの n 個（表示位置で判定）。条件 cond を満たすピースを1つ以上含む */
  const findChain = (n, needFalling) => page.evaluate(([n, needFalling]) => {
    const ps = window.__puzzle.ctl.board.all().filter(p => p.y >= 0);
    const adj = (a, b) => a.key === b.key && Math.abs(a.x - b.x) <= 1.05 && Math.abs(a.y - b.y) <= 1.05;
    const dfs = (path) => {
      if (path.length === n) return needFalling && !path.some(p => p.vy > 0) ? null : path;
      const last = path[path.length - 1];
      for (const q of ps) if (!path.includes(q) && adj(last, q)) { const r = dfs([...path, q]); if (r) return r; }
      return null;
    };
    for (const p of ps) { const r = dfs([p]); if (r) return r.map(p => p.id); }
    return null;
  }, [n, needFalling]);
  /** ピースの「いま」の画面位置 */
  const posOf = (id) => page.evaluate(id => {
    const { ctl, view } = window.__puzzle;
    const p = ctl.board.get(id);
    return view.toClient(p.x, p.y);
  }, id);
  const state = () => page.evaluate(() => {
    const { ctl } = window.__puzzle;
    return { chain: ctl.chain.map(p => p.id), ids: ctl.board.all().map(p => p.id), errs: ctl.board.checkInvariants(), settled: ctl.board.settled };
  });
  const dragIds = async (ids, { via } = {}) => {
    const a = await posOf(ids[0]);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    for (const [i, id] of ids.slice(1).entries()) {
      if (via && i === via.at) await page.mouse.move(via.x, via.y, { steps: 4 });
      const p = await posOf(id); // 動いていても今の位置をねらう
      await page.mouse.move(p.x, p.y, { steps: 4 });
    }
  };

  // 1) 止まっている盤面で3個
  let ids = await findChain(3, false);
  check(ids, 'なぞれる3個が見つかる');
  await dragIds(ids);
  let st = await state();
  check(JSON.stringify(st.chain) === JSON.stringify(ids), '本物のなぞり操作で3個つながる');
  await page.screenshot({ path: `${SHOTS}/10-chain.png` });
  check(ids.every(id => st.ids.includes(id)), '指を離すまでは消えない');
  await page.mouse.up();
  st = await state();
  check(ids.every(id => !st.ids.includes(id)) && st.ids.length === 49, '指を離すと消えて49個に補充される');
  check(st.errs.length === 0, '盤面の決まりが守られている');

  // 2) 盤面の外を通ってもチェーンが続く
  await page.waitForFunction(() => window.__puzzle.ctl.board.settled);
  ids = await findChain(3, false);
  const box = await page.locator('canvas.board-canvas').boundingBox();
  await dragIds(ids, { via: { at: 1, x: box.x + box.width / 2, y: box.y - 80 } });
  st = await state();
  check(JSON.stringify(st.chain) === JSON.stringify(ids), '盤面の外に出て戻ってもチェーンが続く');
  await page.mouse.up();

  // 3) 落下中に操作する（スローにして、落ちている最中のピースを含めてなぞる）
  await page.check('#debug-slow');
  let fallingOk = 0, fallingNg = 0, tried = 0;
  for (let round = 0; round < 30 && fallingOk < 4; round++) {
    await page.waitForFunction(() => window.__puzzle.ctl.board.settled);
    const first = await findChain(3, false);
    await dragIds(first);
    await page.mouse.up(); // ここから落下が始まる
    await page.waitForTimeout(80);
    const fid = await findChain(3, true);
    if (!fid) continue; // たまたま落下中のピースを含む組がない
    tried++;
    await dragIds(fid);
    st = await state();
    const sameChain = JSON.stringify(st.chain) === JSON.stringify(fid);
    const wasFalling = !st.settled;
    await page.mouse.up();
    const after = await state();
    if (sameChain && wasFalling && fid.every(id => !after.ids.includes(id)) && after.errs.length === 0) fallingOk++;
    else if (!wasFalling) tried--; // なぞり終わる前に落ちきった（判定に使わない）
    else { fallingNg++; console.log(`  NG詳細: want=${fid} got=${st.chain}`); }
    if (after.errs.length) throw new Error(`盤面が壊れた: ${after.errs.join(',')}`);
  }
  check(fallingOk >= 4 && fallingNg === 0, `落下中のピースをなぞって消せる（成功${fallingOk}・失敗${fallingNg}／${tried}回）`);
  await page.uncheck('#debug-slow');

  // 4) 落下後、何もしなければ勝手に消えない
  await page.waitForFunction(() => window.__puzzle.ctl.board.settled);
  const before = (await state()).ids.sort().join();
  await page.waitForTimeout(1500);
  check((await state()).ids.sort().join() === before, '自動で消える連鎖は起きない');

  const combo = await page.textContent('.combo-count');
  check(errors.length === 0, `パズル中のブラウザのエラーなし ${errors.join(' / ')}`);
  console.log(`  （最後のコンボ表示: "${combo}"）`);
  await page.screenshot({ path: `${SHOTS}/11-puzzle.png` });
  await ctx.close();
}

// ---- スマホの指（タッチ）で、なぞって消せるか ----
async function touchCheck(browser, check) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  await page.goto(`${URL}?debug&seed=9`);
  await page.tap('#start');
  await page.tap('[data-go="stageSelect"]');
  await page.tap('[data-stage="a1_s1"]');
  await page.tap('#sortie');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.ctl.board.settled);
  await page.evaluate(() => window.__puzzle.battle.enemies.forEach(e => { e.hp = e.maxHp = 1e9; e.attack = 0; }));
  const ids = await page.evaluate(() => {
    const ps = window.__puzzle.ctl.board.all();
    const adj = (a, b) => a.key === b.key && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;
    for (const a of ps) for (const b of ps) for (const c of ps)
      if (a !== b && b !== c && a !== c && adj(a, b) && adj(b, c)) return [a.id, b.id, c.id];
    return null;
  });
  const pts = await page.evaluate(ids => ids.map(id => {
    const { ctl, view } = window.__puzzle; const p = ctl.board.get(id); return view.toClient(p.x, p.y);
  }), ids);
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
  await touch('touchStart', pts[0]);
  for (let i = 1; i < pts.length; i++) {
    for (let k = 1; k <= 5; k++) {
      await touch('touchMove', { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k / 5, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k / 5 });
    }
  }
  const len = await page.evaluate(() => window.__puzzle.ctl.chainLength);
  await touch('touchEnd');
  const left = await page.evaluate(ids => ids.filter(id => window.__puzzle.ctl.board.get(id)), ids);
  check(len === 3 && left.length === 0, 'スマホの指（タッチ）でなぞって消せる');
  await ctx.close();
}

// ---- フェーズ3：バトル ----
async function battleChecks(browser, check) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${URL}?debug&seed=7`);
  await page.click('#start');
  await page.click('[data-go="stageSelect"]');
  await page.click('[data-stage="a1_s1"]');
  await page.click('#sortie');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.ctl.board.settled);
  const B = (fn, arg) => page.evaluate(fn, arg);

  // 制限時間が進む
  const t0 = await B(() => window.__puzzle.battle.timeLeftSec);
  await page.waitForTimeout(1200);
  const t1 = await B(() => window.__puzzle.battle.timeLeftSec);
  check(t0 - t1 > 0.9 && t0 - t1 < 1.6, `制限時間が進む（${t0.toFixed(1)}→${t1.toFixed(1)}秒）`);

  // なぞって攻撃する（モンスターのピース3個）
  const chain = await B(() => {
    const ps = window.__puzzle.ctl.board.all().filter(p => p.kind.type === 'monster');
    const adj = (a, b) => a.key === b.key && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;
    for (const a of ps) for (const b of ps) for (const c of ps)
      if (a !== b && b !== c && a !== c && adj(a, b) && adj(b, c)) return [a.id, b.id, c.id];
    return null;
  });
  const hpBefore = await B(() => window.__puzzle.battle.enemies[0].hp);
  for (const [i, id] of chain.entries()) {
    const p = await B(id => { const { ctl, view } = window.__puzzle; const q = ctl.board.get(id); return view.toClient(q.x, q.y); }, id);
    if (i === 0) { await page.mouse.move(p.x, p.y); await page.mouse.down(); } else await page.mouse.move(p.x, p.y, { steps: 4 });
  }
  await page.mouse.up();
  const hpAfter = await B(() => window.__puzzle.battle.enemies[0].hp);
  check(hpAfter < hpBefore, `なぞって消すと敵にダメージ（${hpBefore}→${hpAfter}）`);
  // ダメージの数字は攻撃の弾が敵に届いてから出る
  check(await page.waitForSelector('.pop.dmg', { timeout: 2000 }).then(() => true, () => false), 'ダメージの数字が出る');
  check(await B(() => window.__puzzle.battle.energy) > 0, 'モンスターのピースでエネルギーがたまる');
  await page.screenshot({ path: `${SHOTS}/20-battle.png` });

  // 敵の定期攻撃
  const teamHp = await B(() => window.__puzzle.battle.hp);
  await B(() => { const e = window.__puzzle.battle.enemies[1]; e.timer = e.def.attackIntervalSec - 0.15; });
  await page.waitForTimeout(400);
  check(await B(() => window.__puzzle.battle.hp) < teamHp, '敵が攻撃するとチームHPが減る');

  // スキル：エネルギー満タン → 2体ぶん続けて使う → 順番に発動、その間は時間が止まる
  await page.click('#debug-energy');
  await page.click('[data-skill="0"]');
  await page.click('[data-skill="1"]');
  const s1 = await B(() => ({ paused: window.__puzzle.battle.paused, active: window.__puzzle.battle.activeSkill?.member, queue: [...window.__puzzle.battle.skillQueue], time: window.__puzzle.battle.time, timer: window.__puzzle.battle.enemies[1].timer, ptime: window.__puzzle.ctl.time, energy: window.__puzzle.battle.energy }));
  check(s1.paused && s1.active === 0 && s1.queue.join() === '1', 'スキルは1体ずつ順番に発動する');
  check(s1.energy < 100, 'スキルでエネルギーを消費する');
  await page.screenshot({ path: `${SHOTS}/21-skill.png` });
  await page.waitForTimeout(700);
  const s2 = await B(() => ({ time: window.__puzzle.battle.time, timer: window.__puzzle.battle.enemies[1].timer, ptime: window.__puzzle.ctl.time, active: window.__puzzle.battle.activeSkill?.member }));
  check(s2.time === s1.time && s2.timer === s1.timer && s2.ptime === s1.ptime, 'スキル中はバトル時間・敵の攻撃タイマー・パズルが止まる');
  await page.waitForFunction(() => !window.__puzzle.battle.paused, null, { timeout: 5000 });
  await page.waitForTimeout(300);
  check(await B(() => window.__puzzle.battle.time) > s1.time, 'スキルが終わると時間が再び進む');

  // 勝利：敵を倒しきる
  await B(() => window.__puzzle.battle.enemies.forEach(e => { e.hp = 1; }));
  await B(() => window.__puzzle.battle.applyClear({ key: 'm:volg', kind: { type: 'monster', monsterId: 'volg' }, count: 3, combo: 1, pieces: [], time: 0 }));
  await B(() => window.__puzzle.battle.applyClear({ key: 'm:volg', kind: { type: 'monster', monsterId: 'volg' }, count: 3, combo: 1, pieces: [], time: 0 }));
  await page.waitForSelector('.end-overlay.show');
  await page.screenshot({ path: `${SHOTS}/22-win.png` });
  await page.waitForSelector('[data-screen="result"]', { timeout: 5000 });
  check(await page.textContent('#outcome') === '勝利！', '敵をすべて倒すと勝利');
  check(await page.locator('#heal-info').count() === 1, '第1戦のあとにHPが回復する');

  // 敗北：第2戦でHPが0
  await page.click('#next-battle');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.battle.time > 0);
  check((await page.textContent('#battle-stage')).includes('第2戦'), '次の戦闘（第2戦）へ進む');
  await B(() => { const b = window.__puzzle.battle; b.hp = 1; const e = b.enemies[0]; e.timer = e.def.attackIntervalSec - 0.1; });
  await page.waitForSelector('[data-screen="result"]', { timeout: 5000 });
  check(await page.textContent('#outcome') === '敗北…', 'HPが0になると敗北');
  check(await page.locator('#fail-info').count() === 1, '敗北したバトルの報酬はない（お知らせ）');

  // 時間切れ
  await page.click('#retry');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.battle.time > 0);
  await B(() => { const b = window.__puzzle.battle; b.time = b.timeLimitSec - 0.3; });
  check((await page.textContent('#battle-stage')).includes('第1戦'), '再挑戦は第1戦から');
  await B(() => { const b = window.__puzzle.battle; b.time = b.timeLimitSec - 0.3; });
  await page.waitForSelector('[data-screen="result"]', { timeout: 5000 });
  check(await page.textContent('#outcome') === '時間切れ…', '制限時間が終わると敗北（時間切れ）');
  await page.screenshot({ path: `${SHOTS}/23-result.png` });

  check(errors.length === 0, `バトル中のブラウザのエラーなし ${errors.join(' / ')}`);
  await ctx.close();
}

// ---- フェーズ4：進化 ----
async function evolutionChecks(browser, check) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${URL}?debug&seed=11`);
  // ルートCは熟練度60で解放（フェーズ6）
  await page.evaluate(() => {
    const sv = JSON.parse(localStorage.getItem('monsterChain.save'));
    sv.monsters.volg.mastery = 60;
    localStorage.setItem('monsterChain.save', JSON.stringify(sv));
  });
  await page.reload();
  await page.click('#start');
  await page.click('[data-go="stageSelect"]');
  await page.click('[data-stage="a1_s1"]');
  // 進化ルートを選ぶ（ヴォルグ＝ルートC）
  await page.click('[data-route="volg:2"]');
  check(await page.getAttribute('[data-route="volg:2"]', 'class') === 'route-choice on', '出撃準備で進化ルートを選べる');
  await page.screenshot({ path: `${SHOTS}/30-route.png` });
  await page.click('#sortie');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.ctl.board.settled);
  await page.evaluate(() => window.__puzzle.battle.enemies.forEach(e => { e.hp = e.maxHp = 1e9; e.attack = 0; }));
  const B = (fn, arg) => page.evaluate(fn, arg);
  check(await page.textContent('[data-stage-badge="0"]') === '幼', 'はじめは幼体');

  // 進化ピース相当のゲージ → 全員が成体へ。演出中は時間が止まる
  const evolveClear = (count) => B(c => window.__puzzle.battle.applyClear({ key: 'c:evolve', kind: { type: 'common', common: 'evolve' }, count: c, combo: 1, pieces: [], time: 0 }), count);
  await evolveClear(20);
  await page.waitForSelector('.evo-overlay.show');
  const t0 = await B(() => window.__puzzle.battle.time);
  check(await page.locator('.evo-form').count() === 5, '同時に進化した5体を1回の演出で見せる');
  await page.screenshot({ path: `${SHOTS}/31-evolve.png` });
  await page.waitForTimeout(600);
  check(await B(() => window.__puzzle.battle.time) === t0, '進化演出の間は時間が止まる');
  await page.waitForSelector('.evo-overlay.show', { state: 'hidden', timeout: 4000 });
  check(await page.textContent('[data-stage-badge="0"]') === '成', '演出後、成体になっている');

  // 最終進化：選んだルートC
  await B(() => window.__puzzle.battle.applyClear({ key: 'm:volg', kind: { type: 'monster', monsterId: 'volg' }, count: 25, combo: 1, pieces: [], time: 0 }));
  await page.waitForSelector('.evo-overlay.show');
  check((await page.textContent('.evo-overlay')).includes('竜騎王ヴォルグ'), '選んだルートの最終進化になる（竜騎王ヴォルグ）');
  await page.screenshot({ path: `${SHOTS}/32-final.png` });
  await page.waitForSelector('.evo-overlay.show', { state: 'hidden', timeout: 4000 });
  check((await page.textContent('[data-stage-badge="0"]')).startsWith('終'), '最終進化のしるしが出る');
  check(await B(() => window.__puzzle.battle.members[0].form.id) === 'volg_final2', 'バトル中の能力が最終進化（ルートC）に切りかわる');

  // 必殺技の強化
  await B(() => window.__puzzle.battle.applyClear({ key: 'm:volg', kind: { type: 'monster', monsterId: 'volg' }, count: 40, combo: 1, pieces: [], time: 0 }));
  await page.waitForTimeout(100);
  check((await page.textContent('[data-stage-badge="0"]')).includes('★'), '最終進化後のゲージで必殺技が強化される');

  check(errors.length === 0, `進化のブラウザのエラーなし ${errors.join(' / ')}`);
  await ctx.close();
}

// ---- フェーズ5：ステージ攻略（3連戦・クリア・解放・難易度・大型ボス） ----
async function stageChecks(browser, check) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${URL}?debug&seed=5`);
  await page.click('#start');
  await page.click('[data-go="stageSelect"]');
  await page.click('[data-stage="a1_s1"]');
  check(await page.locator('[data-difficulty="hard"]:disabled').count() === 1, '未クリアのステージはハードを選べない');
  check((await page.textContent('#enemy-info')).includes('大角カブト'), '出撃準備で敵の情報（第3戦のボス）が見える');
  await page.screenshot({ path: `${SHOTS}/40-prepare.png`, fullPage: true });
  await page.click('#sortie');
  const B = (fn, arg) => page.evaluate(fn, arg);
  const win = async () => {
    await page.waitForFunction(() => window.__puzzle && window.__puzzle.battle.running);
    await B(() => {
      const b = window.__puzzle.battle;
      b.enemies.forEach(e => { e.hp = 1; });
      for (let i = 0; i < b.enemies.length; i++) b.applyClear({ key: 'm:arseon', kind: { type: 'monster', monsterId: 'arseon' }, count: 3, combo: 1, pieces: [], time: 0 });
    });
    await page.waitForSelector('[data-screen="result"]', { timeout: 5000 });
  };
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.ctl.board.settled);
  // 第1戦でダメージを受けて進化 → 第2戦に HP と進化を引き継ぐ
  await B(() => {
    const b = window.__puzzle.battle;
    b.applyClear({ key: 'c:evolve', kind: { type: 'common', common: 'evolve' }, count: 20, combo: 1, pieces: [], time: 0 });
    b.hp = Math.round(b.maxHp * 0.4);
  });
  await page.waitForFunction(() => !window.__puzzle.battle.paused);
  const hp1 = await B(() => ({ hp: window.__puzzle.battle.hp, max: window.__puzzle.battle.maxHp }));
  await win();
  await page.screenshot({ path: `${SHOTS}/41-between.png` });
  await page.click('#next-battle');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.battle.running);
  const hp2 = await B(() => window.__puzzle.battle.hp);
  check(hp2 === hp1.hp + Math.round(hp1.max * 0.3), `第2戦はHPを引き継いで30%回復（${hp1.hp}→${hp2}）`);
  check(await page.textContent('[data-stage-badge="0"]') === '成', '第2戦に進化を引き継ぐ');
  check(await B(() => window.__puzzle.battle.enemies.some(e => e.def.rank === 'strong')), '第2戦は強敵');
  await page.screenshot({ path: `${SHOTS}/42-battle2.png` });
  await win();
  await page.click('#next-battle');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.battle.running);
  check(await B(() => window.__puzzle.battle.enemies.map(e => e.def.id).join()) === 'b_beetle', '第3戦は固定のステージボス');
  await win();
  check(await page.textContent('#outcome') === 'ステージクリア！', '3戦勝つとステージクリア');
  check((await page.textContent('#unlocked')).includes('火山のふもと'), '次のステージが解放される');
  await page.screenshot({ path: `${SHOTS}/43-clear.png` });
  const save = await B(() => JSON.parse(localStorage.getItem('monsterChain.save')));
  check(save.stageClears.a1_s1?.normal === true && save.currency.coin > 0 && save.currency.gem > 0, 'クリア記録と報酬がセーブされる');
  await page.click('#to-stages');
  check(await page.locator('[data-stage="a1_s2"]:disabled').count() === 0, 'ステージ選択で解放済みになる');
  await page.click('[data-stage="a1_s1"]');
  check(await page.locator('[data-difficulty="hard"]:disabled').count() === 0, 'クリアするとハードを選べる');
  await page.click('[data-difficulty="hard"]');
  await page.click('#sortie');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.battle.running);
  check((await page.textContent('#battle-stage')).includes('ハード'), 'ハードで出撃できる');

  // 大型ボス：編成に闇がいない状態にして（属性ピースの確認）、解放済みにする
  await B(() => {
    const s = JSON.parse(localStorage.getItem('monsterChain.save'));
    s.unlockedStages.push('a1_s2', 'a1_s3', 'a1_s4', 'a1_s5', 'a1_boss');
    s.unlockedMonsters.push('gladio');
    s.presets[s.selectedPreset].members = ['volg', 'nereis', 'balgros', 'arseon', 'gladio'];
    localStorage.setItem('monsterChain.save', JSON.stringify(s));
  });
  await page.goto(`${URL}?debug&seed=9`);
  await page.click('#start');
  await page.click('[data-go="stageSelect"]');
  await page.click('[data-stage="a1_boss"]');
  check((await page.textContent('#element-pieces')).includes('闇'), '編成にいない属性のピースが出ることを知らせる');
  await page.click('#sortie');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.ctl.board.settled);
  check(await B(() => window.__puzzle.ctl.board.all().some(p => p.kind.type === 'element' && p.kind.element === 'dark')), '編成にいない属性（闇）のピースも盤面に出る');
  check((await page.textContent('#battle-stage')).includes('大型ボス戦'), '大型ボスは専用の1戦');
  // 特殊攻撃の予告 → 条件を満たして阻止
  await B(() => { const b = window.__puzzle.battle; b.enemies[0].hp = b.enemies[0].maxHp = 1e9; b.enemies[0].attack = 1; b.enemies[0].specialTimer = 9.9; });
  await page.waitForSelector('#boss-warning.show', { timeout: 3000 });
  check((await page.textContent('#boss-warning')).includes('古竜の息吹'), '特殊攻撃を予告する（阻止条件つき）');
  await page.screenshot({ path: `${SHOTS}/44-boss-warning.png` });
  const hpB = await B(() => window.__puzzle.battle.hp);
  await B(() => window.__puzzle.battle.applyClear({ key: 'm:volg', kind: { type: 'monster', monsterId: 'volg' }, count: 7, combo: 1, pieces: [], time: 0 }));
  await page.waitForSelector('#boss-warning.show', { state: 'hidden', timeout: 3000 });
  check(await B(() => window.__puzzle.battle.hp) === hpB, '7個チェーンで特殊攻撃を阻止（ダメージなし）');
  // 次の予告（妨害攻撃）は防がない → ピースが封じられる
  await B(() => { window.__puzzle.battle.enemies[0].specialTimer = 13.9; });
  await page.waitForSelector('#boss-warning.show', { timeout: 3000 });
  await B(() => { window.__puzzle.battle.special.remaining = 0.1; });
  await page.waitForFunction(() => window.__puzzle.ctl.lockedCount > 0, null, { timeout: 3000 });
  check(await B(() => window.__puzzle.ctl.lockedCount) === 8, '防げなかった妨害攻撃でピースが封じられる');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${SHOTS}/45-boss-jam.png` });
  check(errors.length === 0, `ステージ攻略のブラウザのエラーなし ${errors.join(' / ')}`);
  await ctx.close();
}

// ---- フェーズ6：編成・育成・モンスター解放 ----
async function growthChecks(browser, check) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${URL}?debug&seed=3`);
  await page.evaluate(() => {
    const sv = JSON.parse(localStorage.getItem('monsterChain.save'));
    Object.assign(sv.shards, { gladio: 10, fenira: 7, volg: 30 });
    sv.currency.coin = 3000;
    sv.monsters.volg.mastery = 130;
    sv.stageClears.a1_s3 = { normal: true };
    sv.unlockedStages.push('a1_s2', 'a1_s3');
    localStorage.setItem('monsterChain.save', JSON.stringify(sv));
  });
  await page.reload();
  await page.tap('#start');
  // 欠片で解放
  await page.tap('[data-go="monsterList"]');
  check((await page.textContent('[data-monster="gladio"]')).includes('仲間にできる'), '欠片がたまったモンスターは一覧で分かる');
  await page.screenshot({ path: `${SHOTS}/50-list.png` });
  await page.tap('[data-monster="gladio"]');
  await page.tap('[data-unlock="gladio"]');
  check((await page.textContent('body')).includes('溶岩獣グラディオ') && !(await page.textContent('body')).includes('まだ仲間になっていません'), '欠片を使って仲間にできる');
  await page.tap('.back');
  await page.tap('.back');
  // 編成：5番目をグラディオに
  await page.tap('[data-go="party"]');
  await page.tap('[data-slot="4"]');
  await page.screenshot({ path: `${SHOTS}/51-party-pick.png` });
  await page.tap('[data-pick="gladio"]');
  check((await page.textContent('[data-slot="4"]')).includes('グラディオ'), '編成のメンバーを入れかえられる');
  await page.tap('.back');
  // 育成：レベルアップ5回で銅の枠
  await page.tap('[data-go="training"]');
  await page.tap('[data-train="volg"]');
  for (let i = 0; i < 4; i++) await page.tap('#level-up');
  check((await page.textContent('#level')) === 'Lv.5', '専用レベルを上げられる');
  check((await page.textContent('#level-msg')).includes('銅の枠'), 'Lv.5で新機能（銅の枠）が解放される');
  check(await page.locator('svg[data-frame="bronze"]').count() > 0, 'アイコンに銅の枠がつく');
  check((await page.textContent('#start-stage')).includes('成体'), '熟練度と進行度で開始進化段階が成体になる');
  await page.screenshot({ path: `${SHOTS}/52-training.png`, fullPage: true });
  // バトルで成体から始まり、終わると熟練度が増える
  await page.tap('.back');
  await page.tap('.back');
  await page.tap('[data-go="stageSelect"]');
  await page.tap('[data-stage="a1_s1"]');
  await page.tap('#sortie');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.battle.running);
  check(await page.textContent('[data-stage-badge="0"]') === '成', '開始進化段階（成体）でバトルが始まる');
  await page.evaluate(() => { const b = window.__puzzle.battle; b.time = b.timeLimitSec - 0.2; });
  await page.waitForSelector('[data-screen="result"]', { timeout: 5000 });
  check((await page.textContent('#mastery-gain')).includes('+10'), '負けても熟練度がもらえる');
  const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('monsterChain.save')));
  check(sv.monsters.volg.mastery === 140 && sv.monsters.gladio.mastery === 10, '熟練度がセーブされる');
  check(errors.length === 0, `育成のブラウザのエラーなし ${errors.join(' / ')}`);
  await ctx.close();
}

// ---- フェーズ7：ガチャ・スキン ----
async function gachaChecks(browser, check) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${URL}?debug&today=2026-12-20`);
  await page.tap('#start');
  await page.tap('[data-go="gacha"]');
  check(await page.locator('[data-banner]').count() === 2, '期間中は通常と期間限定ピックアップの2つ');
  await page.screenshot({ path: `${SHOTS}/60-gacha.png` });
  await page.tap('#pull-free');
  check(await page.locator('#gacha-results [data-result]').count() === 1, '無料で1回引ける');
  check(await page.locator('#pull-free:disabled').count() === 1, '無料は1日1回');
  await page.tap('#debug-gems');
  await page.evaluate(() => document.querySelector('main').scrollTo(0, 0));
  await page.tap('[data-banner="pickup_2026_winter"]');
  await page.tap('#pull-10');
  check(await page.locator('#gacha-results [data-result]').count() === 10, 'ジェムで10回引ける');
  const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('monsterChain.save')));
  check(sv.currency.gem === 500 && sv.freeGachaDate === '2026-12-20', 'ジェムを使い、無料の日付が保存される');
  await page.waitForTimeout(1200); // 結果カードの登場アニメーションが終わるのを待つ
  await page.screenshot({ path: `${SHOTS}/61-gacha-result.png`, fullPage: true });
  await page.tap('#rates summary');
  check((await page.textContent('#rates')).includes('ピックアップ 天界守護者オルディア'), '提供割合にピックアップの確率が出る');
  // 日付が変わるとまた無料、期間が終わるとピックアップは消える
  await page.goto(`${URL}?debug&today=2027-02-01`);
  await page.tap('#start');
  await page.tap('[data-go="gacha"]');
  check(await page.locator('[data-banner]').count() === 1 && await page.locator('#pull-free:enabled').count() === 1, '期間が終わるとピックアップは消え、無料がまた引ける');
  // スキン：持たせて着せかえ
  await page.evaluate(() => {
    const sv = JSON.parse(localStorage.getItem('monsterChain.save'));
    sv.skins.push('volg_alt');
    localStorage.setItem('monsterChain.save', JSON.stringify(sv));
  });
  await page.reload();
  await page.tap('#start');
  await page.tap('[data-go="training"]');
  await page.tap('[data-train="volg"]');
  await page.tap('[data-skin="volg_alt"]');
  check(await page.locator('svg[data-skin="volg_alt"]').count() > 0, 'スキンを着せかえるとアイコンが変わる');
  await page.locator('#skin-card').screenshot({ path: `${SHOTS}/62-skin.png` });
  check(errors.length === 0, `ガチャのブラウザのエラーなし ${errors.join(' / ')}`);
  await ctx.close();
}

async function presentationChecks(browser, check) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const B = (fn, arg) => page.evaluate(fn, arg);
  const stats = () => B(() => JSON.parse(JSON.stringify(window.__sound.stats)));

  await page.goto(`${URL}?debug&seed=11`);
  check((await stats()).bgm === 'menu', 'タイトルではメニューのBGM');
  await page.tap('#start');
  check(await B(() => window.__sound.available), '最初のタップで音が使えるようになる');
  check((await stats()).se.tap >= 1, 'ボタンを押すと音が鳴る');
  await page.tap('[data-go="stageSelect"]');
  await page.tap('[data-stage="a1_s1"]');
  await page.tap('#sortie');
  await page.waitForFunction(() => window.__puzzle && window.__puzzle.ctl.board.settled);
  check((await stats()).bgm === 'battle', 'バトルではバトルのBGM');
  check(await page.locator('#battle-intro.show').count() === 1, '戦闘開始の表示が出る');
  await B(() => window.__puzzle.battle.enemies.forEach(e => { e.hp = e.maxHp = 1e9; e.attack = 0; }));

  // 長いチェーン：上2段の12個を回復ピースにして、ヘビのようになぞる（モンスターのピースだと進化演出が重なるため）
  const ids = await B(() => {
    const { ctl } = window.__puzzle;
    const cells = [];
    for (let x = 0; x < 7; x++) cells.push([x, 0]);
    for (let x = 6; x >= 2; x--) cells.push([x, 1]);
    return cells.map(([x, y]) => {
      const p = ctl.board.all().find(q => q.x === x && q.y === y);
      p.kind = { type: 'common', common: 'heal' };
      p.key = 'c:heal';
      return p.id;
    });
  });
  const before = (await stats()).se.chainStep ?? 0;
  for (const [i, id] of ids.entries()) {
    const p = await B(id => { const { ctl, view } = window.__puzzle; const q = ctl.board.get(id); return view.toClient(q.x, q.y); }, id);
    if (i === 0) { await page.mouse.move(p.x, p.y); await page.mouse.down(); } else await page.mouse.move(p.x, p.y, { steps: 3 });
  }
  check(await B(() => window.__puzzle.ctl.chainLength) === 12, '12個つながる');
  check(((await stats()).se.chainStep ?? 0) - before >= 11, 'なぞるたびに音が鳴る');
  await page.screenshot({ path: `${SHOTS}/70-chain-live.png` });
  await page.mouse.up();
  await page.waitForSelector('#chain-title.show');
  check((await page.textContent('#chain-title')).includes('エクセレントチェーン'), '12チェーンで称号「エクセレントチェーン」');
  check((await stats()).se.title >= 1 && (await stats()).se.clear >= 1, '称号と消去の効果音');
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${SHOTS}/71-chain-title.png` });
  await B(() => window.__puzzle.battle.applyClear({ key: 'm:x', kind: { type: 'monster', monsterId: window.__puzzle.battle.members[0].monsterId }, count: 3, combo: 1, pieces: [], time: 0 }));
  check(await page.locator('.pop.dmg').count() === 0, 'ダメージの数字は弾が届くまで出ない');
  check(await page.waitForSelector('.pop.dmg', { timeout: 2000 }).then(() => true, () => false), '攻撃の弾が届くとダメージの数字');
  { const se = (await stats()).se; check((se.hit ?? 0) + (se.hitStrong ?? 0) + (se.hitWeak ?? 0) >= 1, '命中の効果音'); }

  // 敵の攻撃：ため → 飛びかかり → チームに当たる
  await B(() => { const e = window.__puzzle.battle.enemies[0]; e.attack = 5; e.timer = e.def.attackIntervalSec - 0.8; });
  await page.waitForSelector('.enemy-card.charging', { timeout: 2000 });
  check(true, '敵が攻撃の前に「ため」を見せる');
  await page.waitForSelector('.team-bars.slashed', { timeout: 3000 });
  check((await stats()).se.enemyAttack >= 1, '敵の攻撃の効果音');
  check((await stats()).vibrations >= 1, '敵の攻撃で振動する（設定がオン）');

  // スキルのカットイン
  await page.waitForTimeout(500);
  await page.tap('#debug-energy');
  await page.tap('[data-skill="0"]');
  await page.waitForSelector('.skill-banner.show .cutin-portrait');
  await page.waitForTimeout(350);
  check((await stats()).se.skill >= 1, 'スキルのカットインと効果音');
  await page.screenshot({ path: `${SHOTS}/72-skill-cutin.png` });
  await page.waitForFunction(() => !window.__puzzle.battle.paused, null, { timeout: 5000 });

  // 進化演出：光と鳴き声
  await B(() => window.__puzzle.battle.applyClear({ key: 'c:evolve', kind: { type: 'common', common: 'evolve' }, count: 25, combo: 1, pieces: [], time: 0 }));
  await page.waitForSelector('.evo-overlay.show .evo-rays');
  await page.waitForTimeout(700);
  check((await stats()).se.evolve >= 1 && (await stats()).cries.length >= 1, `進化の効果音と鳴き声（${(await stats()).cries.join(',')}）`);
  await page.screenshot({ path: `${SHOTS}/73-evolution.png` });
  await page.waitForSelector('.evo-overlay.show', { state: 'hidden', timeout: 5000 });

  // HPが少ないと画面のふちが赤くなる
  await B(() => { window.__puzzle.battle.hp = 1; });
  await page.waitForSelector('.battle-screen.low-hp');
  check(true, 'HPが少ないと画面のふちが赤く点滅する');

  // 勝ち：BGM が止まり、勝ちの音
  await B(() => { const b = window.__puzzle.battle; b.enemies.forEach(e => { e.hp = 1; }); });
  await B(() => window.__puzzle.battle.applyClear({ key: 'm:x', kind: { type: 'monster', monsterId: window.__puzzle.battle.members[0].monsterId }, count: 3, combo: 1, pieces: [], time: 0 }));
  await B(() => window.__puzzle.battle.applyClear({ key: 'm:x', kind: { type: 'monster', monsterId: window.__puzzle.battle.members[0].monsterId }, count: 3, combo: 1, pieces: [], time: 0 }));
  await page.waitForSelector('.end-overlay.show.win');
  await page.waitForTimeout(500);
  check((await stats()).se.win >= 1 && (await stats()).bgm === null, '勝つと勝ちの音（BGMは止まる）');
  await page.screenshot({ path: `${SHOTS}/74-win.png` });
  await page.waitForSelector('[data-screen="result"]', { timeout: 5000 });

  // 設定：音のテスト
  await page.tap('#to-stages');
  check((await stats()).bgm === 'menu', 'バトルを出るとメニューのBGMにもどる');
  await page.tap('.back');
  await page.tap('[data-go="settings"]');
  check(await page.locator('#no-audio').count() === 0, '音を出せる環境では「音を出せません」を出さない');
  const w = (await stats()).se.win;
  await page.tap('#test-se');
  await page.tap('#test-cry');
  check((await stats()).se.win === w + 1 && (await stats()).cries.includes('volg:final'), '設定画面で効果音・鳴き声をためせる');
  await page.waitForFunction(() => window.__sound.loadedFiles >= 28 + 45 + 2, null, { timeout: 15000 }).catch(() => undefined);
  const files = await B(() => window.__sound.loadedFiles);
  check(files >= 28 + 45 + 2, `音声ファイル（効果音28・鳴き声45・BGM）を読みこんで鳴らす（${files}個）`);
  check(errors.length === 0, `演出のブラウザのエラーなし ${errors.join(' / ')}`);
  await ctx.close();
}
