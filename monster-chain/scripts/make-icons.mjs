// アプリのアイコン（ホーム画面用）を、ゲームの絵（ヴォルグの最終形態）から PNG で書き出す。
// 使い方: node scripts/make-icons.mjs   → public/icons/*.png
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';

const { chromium } = createRequire(import.meta.url)('playwright');

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { creatureSvg } = await vite.ssrLoadModule('/src/ui/art/creatures.ts');
const { MONSTER_ART } = await vite.ssrLoadModule('/src/ui/art/creatureDefs.ts');
await vite.close();

const creature = creatureSvg(MONSTER_ART.volg, { stage: 'final', route: 0 });
// 全面を塗る（角丸は端末がつける）。maskable のため絵は中央 80% に収める
const svg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">
<defs><radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#ff9a5a"/><stop offset=".55" stop-color="#d9452b"/><stop offset="1" stop-color="#2a1236"/></radialGradient></defs>
<rect width="100" height="100" fill="url(#bg)"/>
<circle cx="50" cy="52" r="34" fill="#fff" opacity=".12"/>
<g transform="translate(12 13) scale(.76)">${creature}</g></svg>`;

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}</style>${svg(size)}`);
  await writeFile(`public/icons/${name}.png`, await page.locator('svg').screenshot({ omitBackground: false }));
}
await writeFile('public/icons/icon.svg', svg(512));
await browser.close();
console.log('wrote public/icons');
