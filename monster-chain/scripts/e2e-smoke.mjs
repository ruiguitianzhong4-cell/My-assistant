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
  const shot = (n) => page.screenshot({ path: `${SHOTS}/${n}.png` });

  await page.goto(URL);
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
  check(await screen() === 'battle', '出撃 → バトル（仮）');
  await shot('05-battle');
  await page.tap('#debug-lose');
  check(await screen() === 'result', 'バトル → リザルト');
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

  check(errors.length === 0, `ブラウザのエラーなし ${errors.join(' / ')}`);
  console.log(`\n全 ${ok} 項目 OK`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
}
