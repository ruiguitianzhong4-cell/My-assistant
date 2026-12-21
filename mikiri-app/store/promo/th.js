const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date('2026-12-21T10:00:00') }); await p.clock.pauseAt(new Date('2026-12-21T10:00:00'));
  await p.addInitScript(() => { let s = 777; Math.random = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    localStorage.setItem('mikiri.name', '見切り'); localStorage.setItem('mikiri.helpSeen', '1');
    localStorage.setItem('mikiri.equip', JSON.stringify({ color: 'sumi', kabuto: 'kabuto', yoroi: 'akazonae', back: 'hata', buki: 'katana', effect: 'kin' })); });
  await p.goto('http://localhost:8765/index.html?auto&stage=4');
  await p.evaluate(() => { drawHUD = () => {}; for (let i = fx.length - 1; i >= 0; i--) if (fx[i].type === 'pop') fx.splice(i, 1);
    const op = pop; pop = () => {}; G.stage = 6; spawn(); const od = diffNow; diffNow = () => ({ ...od(), guide: 0 });
    window.__hits = 0; const oc = counter; counter = (a, d) => { __hits++; return oc(a, d); };
    const st = document.createElement('style'); st.textContent = 'button{display:none!important}'; document.head.appendChild(st); });
  for (let i = 0; i < 2000; i++) { if (await p.evaluate(() => __hits > 0)) break; await p.clock.runFor(1000 / 60); }
  for (const [k, ms] of [['a', 30], ['b', 60], ['c', 100]]) { await p.clock.runFor(ms - (k === 'a' ? 0 : 0)); await p.screenshot({ path: `clean_${k}.png` }); }
  await b.close();
})();
