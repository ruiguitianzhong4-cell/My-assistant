const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const m = JSON.parse(fs.readFileSync('meta2.json'));
  const keys = [...new Set(m.ev.filter(e => e[0] === 'sfx' && e[2] !== 'ui').map(e => JSON.stringify([e[2], e[3]])))];
  const b = await chromium.launch(); const p = await b.newPage();
  await p.addInitScript(() => { localStorage.setItem('mikiri.helpSeen', '1'); });
  await p.goto('http://localhost:8765/index.html');
  const out = {};
  for (const k of keys) {
    out[k] = await p.evaluate(async k => { const [name, args] = JSON.parse(k);
      ac = new OfflineAudioContext(1, 44100 * 1.0, 44100); seBus = null; noiseBuf = null; muted = false;
      SFX[name](...args); const buf = await ac.startRendering(); return Array.from(buf.getChannelData(0)).map(v => Math.round(v * 1e4) / 1e4); }, k);
  }
  fs.writeFileSync('sfxbank.json', JSON.stringify(out)); console.log(Object.keys(out), Object.values(out).map(a => Math.max(...a.map(Math.abs)).toFixed(2)));
  await b.close();
})();
