const { chromium } = require('playwright');
const FPS = 30, DT = 1000 / FPS;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.clock.install({ time: new Date('2026-12-21T10:00:00') });
  await p.addInitScript(() => { let s = 12345; Math.random = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    localStorage.setItem('mikiri.name', '見切り'); localStorage.setItem('mikiri.helpSeen', '1'); });
  await p.goto('http://localhost:8765/index.html?auto');
  await p.evaluate(() => {
    window.__ev = [];
    const oc = counter; counter = (pf, d) => { __ev.push(['hit', performance.now(), pf]); return oc(pf, d); };
    const of = fail; fail = (r, t) => { __ev.push(['miss', performance.now()]); return of(r, t); };
    const ph = playerHit; playerHit = () => { __ev.push(['hurt', performance.now()]); return ph(); };
    const st = document.createElement('style'); st.textContent = `
      #cap{position:fixed;left:0;right:0;top:470px;text-align:center;z-index:99;pointer-events:none;font-family:"IPAMincho",serif;color:#fff;
        font-size:34px;line-height:1.35;font-weight:700;letter-spacing:.06em;text-shadow:0 0 12px #000,0 2px 4px #000;transition:none}
      #cap small{display:block;font-size:18px;color:#ffd86b;letter-spacing:.2em;margin-top:6px}
      #hook{position:fixed;inset:0;z-index:98;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;background:#000a;font-family:"IPAMincho",serif;color:#fff}
      #hook b{font-size:44px;letter-spacing:.06em;text-shadow:0 0 24px #ffd86b88}
      #hook span{font-size:18px;letter-spacing:.3em;margin-top:14px;opacity:.85}
      #end{position:fixed;inset:0;z-index:100;background:#0d0f1a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:"IPAMincho",serif;color:#f1ead8}
      #end img{width:150px;height:150px;border-radius:34px;box-shadow:0 0 40px #ffd86b44}
      #end b{font-size:60px;letter-spacing:.15em;margin-top:8px}
      #end .s{font-size:18px;letter-spacing:.2em;opacity:.8}
      #end .q{font-size:26px;color:#ffd86b;margin-top:26px;letter-spacing:.1em}
      #end .a{font-family:-apple-system,"IPAGothic",sans-serif;font-size:17px;background:#fff;color:#000;border-radius:12px;padding:10px 18px;margin-top:18px;font-weight:700}`;
    document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'cap'; document.body.appendChild(c);
    window.__cap = (h) => { c.innerHTML = h || ''; };
    window.__hook = on => { let e = document.getElementById('hook'); if (on && !e) { e = document.createElement('div'); e.id = 'hook'; e.innerHTML = '<b>一瞬を、斬れ。</b><span>ワンタップ居合ゲーム</span>'; document.body.appendChild(e); } if (!on && e) e.remove(); };
    window.__end = () => { const e = document.createElement('div'); e.id = 'end'; e.innerHTML = '<img src="icon-512.png"><b>見切り</b><div class="s">一瞬を斬れ。ワンタップ居合</div><div class="q">あなたは、見切れるか。</div><div class="a">App Storeで「見切り」と検索</div>'; document.body.appendChild(e); };
  });
  let n = 0; const frames = [];
  const shot = async () => { const now = await p.evaluate(() => performance.now()); frames.push(now);
    await p.screenshot({ path: `f/${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 }); await p.clock.runFor(DT); };
  const rec = async (sec, cap) => { if (cap !== undefined) await p.evaluate(h => __cap(h), cap); const k = Math.round(sec * FPS); for (let i = 0; i < k; i++) await shot(); };
  const skip = ms => p.clock.runFor(ms);
  const segs = [];
  const mark = label => segs.push([label, n]);
  // 1. つかみ：タイトルを重ねて
  await skip(1000);
  mark('hook'); await p.evaluate(() => __hook(true)); await rec(1.6, '');
  await p.evaluate(() => __hook(false));
  mark('play'); await rec(3.0, '刃が光る<br>その一瞬に');
  await rec(3.2, 'タップで斬り返せ');
  await rec(1.6, '「見事」を重ねて<small>高得点</small>');
  // 2. フェイント（槍兵の引き）
  await p.evaluate(() => { __cap(''); window.__forceHold = false; const ow = startWind;
    startWind = kind => { ow(kind); if (window.__forceHold && kind === 'normal') { __forceHold = false; E.feint = 'hold'; E.tI += 750; E.glintAt += 750; E.fakeAt = Infinity; E.feintAt = Infinity; E.chainLeft = 0; } }; });
  await skip(1500);
  for (let i = 0; i < 3000; i++) { if (await p.evaluate(() => E && E.state === 'idle')) break; await skip(16); }
  await p.evaluate(() => { window.__forceHold = true; });
  console.log('hold at', await p.evaluate(() => [G.stage, E.def.name, gt - E.t0, E.raiseDur, E.tI - E.t0]));
  mark('feint'); await p.evaluate(() => __cap('溜めは<br>だまし討ち'));
  let tapped = -1;
  for (let i = 0; i < 400; i++) {
    if (tapped < 0 && await p.evaluate(() => { if (E && E.state === 'wind' && E.feint === 'hold' && gt - E.t0 >= E.raiseDur + 250) { tap(); __cap('釣られると<br>斬られる'); return true; } return false; })) tapped = i;
    if (tapped >= 0 && i - tapped > 32) break;
    await shot();
  }
  console.log('tapped at frame', tapped);
  // 3. ボス：鬼ヶ島のボスへ
  await p.evaluate(() => { G.stageIx = 4; G.mode = 'title'; start(); G.stage = 6; spawn(); });
  await skip(1500);
  mark('boss'); await rec(3.0, '待ち受けるボス');
  await rec(3.0, '5つの戦場で<br>全国ランキング');
  // 4. 締め
  mark('end'); await p.evaluate(() => { __cap(''); __end(); }); await skip(200); await rec(3.6);
  const ev = await p.evaluate(() => __ev);
  require('fs').writeFileSync('meta.json', JSON.stringify({ frames, ev, segs }));
  console.log('frames', n, segs);
  await b.close();
})();
