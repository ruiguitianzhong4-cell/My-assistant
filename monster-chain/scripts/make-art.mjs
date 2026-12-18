// 高品質イラストを PNG（背景透過）に書き出す。
//   node scripts/make-art.mjs [モンスターID,...] [--sheet 確認用一覧.png]
// 出力：public/art/monsters/<id>/<姿>.png と <姿>_<スキンID>.png（SIZE×SIZE）
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');

const SIZE = 640;
const args = process.argv.slice(2);
const sheetAt = args.indexOf('--sheet');
const sheet = sheetAt >= 0 ? args[sheetAt + 1] : undefined;
const only = args[0] && !args[0].startsWith('--') ? args[0].split(',') : undefined;

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { HQ_MONSTERS, HQ_FORMS } = await vite.ssrLoadModule('/src/ui/art/hq/index.ts');
await vite.close();

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
const made = [];
for (const [id, mon] of Object.entries(HQ_MONSTERS)) {
  if (only && !only.includes(id)) continue;
  const dir = `public/art/monsters/${id}`;
  fs.mkdirSync(dir, { recursive: true });
  const variants = [[undefined, ''], ...Object.entries(mon.skins).map(([sk, col]) => [col, `_${sk}`])];
  for (const [col, suffix] of variants) {
    for (const form of HQ_FORMS) {
      await page.setContent(`<style>html,body{margin:0;background:transparent}</style>${mon.draw(form, SIZE, col)}`);
      // 体の部品の範囲に合わせて中央に大きく収める（余白5%、足元をそろえる）
      await page.evaluate(() => {
        const svg = document.querySelector('svg');
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const g of svg.querySelectorAll('g[class^="p-"]:not([class^="p-fx"])')) {
          const b = g.getBBox();
          x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
        }
        const m = 512 * 0.05, s = Math.min((512 - m * 2) / (x1 - x0), (512 - m * 2) / (y1 - y0));
        const tx = 256 - ((x0 + x1) / 2) * s, ty = 512 - m - y1 * s;
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('transform', `translate(${tx} ${ty}) scale(${s})`);
        for (const c of [...svg.childNodes]) if (c.nodeName !== 'defs') g.append(c);
        svg.append(g);
      });
      const file = `${dir}/${form}${suffix}.png`;
      await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: SIZE, height: SIZE } });
      made.push(file);
    }
  }
}
if (sheet) {
  const imgs = made.map(f => `<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" width="320">`).join('');
  await page.setViewportSize({ width: 1600, height: 400 });
  await page.setContent(`<body style="margin:0;background:radial-gradient(#3a2a40,#120a14);display:flex;flex-wrap:wrap">${imgs}</body>`);
  await page.screenshot({ path: sheet, fullPage: true });
}
await browser.close();
// 256 色に減色して軽くする（見た目はほぼ同じ・容量は約 1/6）
if (made.length) execFileSync('python3', ['-I', 'scripts/quantize-png.py', ...made]);
for (const f of made) console.log(f, (fs.statSync(f).size / 1024).toFixed(0) + 'KB');
