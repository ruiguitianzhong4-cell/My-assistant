const { chromium } = require('playwright');
const fs = require('fs');
const FPS = 30, DT = 1000 / FPS;
const CSS = `
#cap{position:fixed;left:0;right:0;top:452px;text-align:center;z-index:99;pointer-events:none;font-family:"IPAMincho",serif;color:#fff;
  font-size:30px;line-height:1.4;font-weight:700;letter-spacing:.05em;text-shadow:0 0 12px #000,0 2px 4px #000}
#cap:not(:empty){background:linear-gradient(#0d0f1a00,#0d0f1aee 18%,#0d0f1aee 82%,#0d0f1a00);padding:16px 0}
#cap small{display:block;font-size:17px;color:#ffd86b;letter-spacing:.15em;margin-top:6px}
#cap.low{top:auto;bottom:40px}
#hook{position:fixed;inset:0;z-index:98;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;background:#000a;font-family:"IPAMincho",serif;color:#fff}
#hook b{font-size:44px;letter-spacing:.06em;text-shadow:0 0 24px #ffd86b88}
#hook span{font-size:18px;letter-spacing:.3em;margin-top:14px;opacity:.85}
#end{position:fixed;inset:0;z-index:100;background:#0d0f1a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:"IPAMincho",serif;color:#f1ead8}
#end img{width:150px;height:150px;border-radius:34px;box-shadow:0 0 40px #ffd86b44}
#end b{font-size:60px;letter-spacing:.15em;margin-top:8px}
#end .s{font-size:18px;letter-spacing:.2em;opacity:.8}
#end .q{font-size:26px;color:#ffd86b;margin-top:26px;letter-spacing:.1em}
#end .f{font-size:16px;opacity:.75;margin-top:4px;letter-spacing:.1em}
#end .a{font-family:-apple-system,"IPAGothic",sans-serif;font-size:17px;background:#fff;color:#000;border-radius:12px;padding:10px 18px;margin-top:16px;font-weight:700}`;
const UNLOCK = ['color.beni','color.ai','color.sumi','color.kin','color.sakura','kabuto.kasa','kabuto.kabuto','kabuto.kitsune','kabuto.tsuno','kabuto.hachimaki','yoroi.dou','yoroi.akazonae','yoroi.munaate','back.hata','back.honoo','back.mant','buki.katana','buki.naginata','buki.kanabo','effect.kin'];
let n = 0; const ev = [];
async function seg(b, { stage = 0, equip = {}, seed = 12345, noGuide = true }, script) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.clock.install({ time: new Date('2026-12-21T10:00:00') });
  await p.clock.pauseAt(new Date('2026-12-21T10:00:00'));
  await p.addInitScript(([seed, equip, un]) => { let s = seed; Math.random = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    localStorage.setItem('mikiri.name', '見切り'); localStorage.setItem('mikiri.helpSeen', '1');
    localStorage.setItem('mikiri.equip', JSON.stringify(equip)); localStorage.setItem('mikiri.unlocked', JSON.stringify(un)); }, [seed, equip, UNLOCK]);
  await p.goto(`http://localhost:8765/index.html?auto&stage=${stage}`);
  await p.evaluate(css => {
    window.__ev = [];
    const oc = counter; counter = (pf, d) => { __ev.push(['hit', performance.now(), pf]); return oc(pf, d); };
    const of = fail; fail = (r, t) => { __ev.push(['miss', performance.now()]); return of(r, t); };
    const ph = playerHit; playerHit = () => { __ev.push(['hurt', performance.now()]); return ph(); };
    for (const k of Object.keys(SFX)) { const o = SFX[k]; SFX[k] = (...x) => { __ev.push(['sfx', performance.now(), k, x]); return o(...x); }; }
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'cap'; document.body.appendChild(c);
    window.__cap = (h, low) => { c.innerHTML = h || ''; c.className = low ? 'low' : ''; };
    window.__noGuide = () => { const od = diffNow; diffNow = () => ({ ...od(), guide: 0 }); };
    window.__forceHold = false; const ow = startWind;
    startWind = kind => { ow(kind); if (window.__forceHold && kind === 'normal') { __forceHold = false; E.feint = 'hold'; E.tI += 750; E.glintAt += 750; E.fakeAt = Infinity; E.feintAt = Infinity; E.chainLeft = 0; } };
  }, CSS);
  if (noGuide) await p.evaluate(() => __noGuide());
  const t0 = await p.evaluate(() => performance.now()), v0 = n;
  let tbase = t0, vbase = n;   // 実時間と動画の対応（skip すると切れる）
  const marks = [];
  const api = {
    p,
    shot: async () => { await p.screenshot({ path: `f2/${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 }); await p.clock.runFor(DT); },
    rec: async (sec, cap, low) => { if (cap !== undefined) await p.evaluate(([h, l]) => __cap(h, l), [cap, low]); for (let i = 0, k = Math.round(sec * FPS); i < k; i++) await api.shot(); },
    skip: async ms => { await flushEv(); await p.clock.runFor(ms); tbase = await p.evaluate(() => performance.now()); vbase = n; },
    until: async (cond, max = 15000, step = 16) => { await flushEv(); for (let t = 0; t < max; t += step) { if (await p.evaluate(cond)) break; await p.clock.runFor(step); } tbase = await p.evaluate(() => performance.now()); vbase = n; },
  };
  async function flushEv() { const e = await p.evaluate(() => __ev.splice(0)); for (const x of e) { const tv = vbase / FPS + (x[1] - tbase) / 1000; if (x[1] >= tbase) ev.push([x[0], tv, x[2], x[3]]); } }
  await script(api);
  await flushEv();
  await ctx.close();
}
(async () => {
  const b = await chromium.launch();
  const segs = [];
  // 1. 基本：月夜の野原（はじめの白装束）
  segs.push(['basic', n]);
  await seg(b, { stage: 0, noGuide: false }, async a => {
    await a.skip(200);
    await a.p.evaluate(() => { const e = document.createElement('div'); e.id = 'hook'; e.innerHTML = '<b>一瞬を、斬れ。</b><span>ワンタップ居合ゲーム</span>'; document.body.appendChild(e); });
    await a.rec(2.2, '');
    await a.p.evaluate(() => document.getElementById('hook').remove());
    await a.rec(3.6, '敵が刀を構え<br>刃がキラッと光る');
    await a.rec(3.6, '一拍おいて斬りかかる<br>その瞬間にタップ');
    await a.rec(3.4, '最初は<br>白い輪が目安');
    await a.p.evaluate(() => __noGuide());
    await a.rec(3.6, 'ぴったりなら<br>「見事」');
    await a.rec(3.6, '「見事」を続けるほど<br>得点が増える');
    // だまし討ち：釣られる
    await a.p.evaluate(() => __cap(''));
    await a.until(() => E && E.state === 'idle');
    await a.p.evaluate(() => { window.__forceHold = true; __cap('でも、敵は<br>だまし討ちもしてくる'); });
    let tapped = -1;
    for (let i = 0; i < 400; i++) {
      if (tapped < 0 && await a.p.evaluate(() => { if (E && E.state === 'wind' && E.feint === 'hold' && gt - E.t0 >= E.raiseDur + 250) { tap(); __cap('溜めに釣られて<br>早く斬ると…やられる'); return true; } return false; })) tapped = i;
      if (tapped >= 0 && i - tapped > 75) break;
      await a.shot();
    }
    // だまし討ち：見切る
    await a.p.evaluate(() => __cap(''));
    await a.until(() => E && E.state === 'idle');
    await a.p.evaluate(() => { window.__forceHold = true; __cap('光るまで、待つ'); });
    let hit = -1;
    for (let i = 0; i < 400; i++) {
      if (hit < 0 && await a.p.evaluate(() => E && E.state === 'recoil')) { hit = i; await a.p.evaluate(() => __cap('見切れば<br>返り討ち')); }
      if (hit >= 0 && i - hit > 60) break;
      await a.shot();
    }
  });
  // 2. ボス：鬼ヶ島（装いを変えて）
  segs.push(['boss', n]);
  await seg(b, { stage: 4, seed: 777, equip: { color: 'sumi', kabuto: 'kabuto', yoroi: 'akazonae', back: 'hata', buki: 'katana', effect: 'kin' } }, async a => {
    await a.p.evaluate(() => { for (let i = fx.length - 1; i >= 0; i--) if (fx[i].type === 'pop') fx.splice(i, 1); G.stage = 6; spawn(); });
    await a.skip(100);
    await a.rec(3.5, '7戦ごとに<br>ボスが待ちかまえる');
    await a.rec(3.5, '鬼ヶ島の大鬼');
    await a.rec(3.0, '倒せば<br>命が1つ回復');
  });
  // 3. いろいろな戦場
  const montage = [[0, '月夜の野原', 'ステージ1', { color: 'sakura', kabuto: 'hachimaki', yoroi: 'munaate' }],
                   [1, '竹林', 'ステージ2', { color: 'ai', kabuto: 'kitsune', buki: 'naginata' }],
                   [2, '城門', 'ステージ3', { color: 'beni', kabuto: 'kasa', yoroi: 'dou', back: 'mant' }],
                   [3, '雪原', 'ステージ4', { color: 'kin', kabuto: 'tsuno', back: 'honoo', buki: 'kanabo' }],
                   [4, '鬼ヶ島', 'ステージ5', { color: 'shiro', kabuto: 'kabuto', yoroi: 'oosode', back: 'mant' }]];
  segs.push(['stages', n]);
  for (const [st, nm, sub, eq] of montage) {
    await seg(b, { stage: st, seed: 100 + st, equip: eq }, async a => {
      await a.until(() => E && E.state === 'idle');
      await a.rec(2.9, `${nm}<small>${sub}</small>`);
    });
  }
  // 4. 装い
  segs.push(['shop', n]);
  await seg(b, { stage: 0, equip: { color: 'kin', kabuto: 'kabuto', yoroi: 'akazonae', back: 'honoo', buki: 'katana', effect: 'kin' } }, async a => {
    await a.p.evaluate(() => { G.mode = 'title'; document.getElementById('bShop').click(); });
    await a.skip(400);
    await a.rec(4.5, '銭を集めて<br>装いを手に入れよう', true);
  });
  // 5. 締め
  segs.push(['end', n]);
  await seg(b, { stage: 0 }, async a => {
    await a.p.evaluate(() => { const e = document.createElement('div'); e.id = 'end'; e.innerHTML = '<img src="icon-512.png"><b>見切り</b><div class="s">一瞬を斬れ。ワンタップ居合</div><div class="q">あなたは、見切れるか。</div><div class="f">基本無料・全国ランキング</div><div class="a">App Storeで「見切り」と検索</div>'; document.body.appendChild(e); });
    await a.skip(300);
    await a.rec(5.0);
  });
  fs.writeFileSync('meta2.json', JSON.stringify({ n, ev, segs }));
  console.log('frames', n, (n / FPS).toFixed(1) + 's', segs, 'events', ev.length);
  await b.close();
})();
