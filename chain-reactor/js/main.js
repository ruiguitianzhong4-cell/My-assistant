// CHAIN REACTOR — 起動・ループ・入力・画面（UI）
window.CR = window.CR || {};
(function () {
  const C = CR.CONFIG;
  const $ = id => document.getElementById(id);

  const canvas = $('cv');
  const game = new CR.Game();
  const fx = new CR.Fx(game);
  const renderer = new CR.Renderer(canvas);
  const debug = /[?&]debug/.test(location.search);
  const AU = CR.Audio;
  const S0 = CR.Save.get().settings;
  AU.setVolume('bgm', S0.bgm);
  AU.setVolume('se', S0.se);

  let paused = false;
  let choosing = false;   // 強化選択中（ゲームは止まる）
  let lockUntil = 0;      // 強化カードの誤タップ防止
  let resultTimer = 0;

  // ---- 画面サイズ ----
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const H = renderer.resize(w, h);
    game.setHeight(H);
    const hud = $('hud'), wasHidden = hud.hidden;
    hud.hidden = false;
    renderer.setHudBottom(hud.getBoundingClientRect().bottom);
    hud.hidden = wasHidden;
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  resize();

  // ---- 入力 ----
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (paused || choosing || game.state !== 'playing') return;
    const p = renderer.toWorld(e.clientX, e.clientY, canvas.getBoundingClientRect());
    if (p.x < 0 || p.y < 0 || p.x > renderer.view.W || p.y > renderer.view.H) return;
    game.tap(p.x, p.y);
  }, { passive: false });
  // スクロール・ズーム・長押しメニューなどの誤操作を防ぐ
  ['touchstart', 'touchmove', 'gesturestart', 'dblclick', 'contextmenu'].forEach(ev =>
    document.addEventListener(ev, e => { if (!e.target.closest || !e.target.closest('button, input, label, .list, #result, #upgrade')) e.preventDefault(); }, { passive: false }));

  // ---- 画面切り替え ----
  function show(id) {
    ['start', 'pauseOv', 'result', 'upgrade', 'collection', 'achieve', 'settings'].forEach(k => { $(k).hidden = k !== id; });
    $('hud').hidden = MENU.indexOf(id) >= 0 || id === 'result';
    $('energy').hidden = $('hud').hidden;
  }

  const MENU = ['start', 'collection', 'achieve', 'settings'];

  // メニュー（タイトル）に戻る
  function toMenu() {
    AU.stopBgm();
    game.reset();
    fx.reset();
    paused = false;
    choosing = false;
    $('banner').hidden = true;
    refreshMenu();
    show('start');
  }
  function refreshMenu() {
    const s = CR.Save.get();
    $('bestStart').textContent = s.bestScore.toLocaleString();
    $('titleStart').textContent = s.title ? '称号：' + s.title : '';
    const leg = $('legend');
    leg.textContent = '';
    const AC = CR.Skin.attrColors();
    ['青 拡散(全色)', '赤 爆発', '紫 分岐', '緑 回復'].forEach((t, i) => {
      const sp = document.createElement('span');
      sp.style.color = AC[i];
      sp.textContent = t;
      leg.appendChild(sp);
    });
    CR.Screens.refreshCurrency();
  }
  CR.Skin.onChange(() => { renderer.rebuildSkin(); refreshMenu(); });

  function startGame() {
    AU.init();          // 音はユーザー操作の後で初めて鳴らす
    AU.se.click();
    AU.startBgm();
    shownScore = 0;
    game.reset();
    fx.reset();
    resize();
    game.start();
    paused = false;
    choosing = false;
    resultTimer = 0;
    $('banner').hidden = true;
    show(null);
    updateHud(true);
  }

  function pause() {
    if (game.state !== 'playing' && game.state !== 'ending') return;
    if (paused || choosing) return;
    paused = true;
    AU.suspend();
    show('pauseOv');
  }
  function resume() {
    paused = false;
    AU.resume();
    AU.resync();
    show(null);
    last = performance.now();
  }

  $('startBtn').addEventListener('click', startGame);
  $('retryBtn').addEventListener('click', startGame);
  $('menuBtn').addEventListener('click', () => { AU.se.click(); toMenu(); });
  CR.Screens.init(show, () => { refreshMenu(); show('start'); });
  $('pauseBtn').addEventListener('click', pause);
  $('resumeBtn').addEventListener('click', resume);
  $('quitBtn').addEventListener('click', () => { paused = false; AU.resume(); game.finish('quit'); });
  // 音量（第4段階で SETTINGS 画面にも置く）
  [['bgm', 'volBgm'], ['se', 'volSe']].forEach(([k, id]) => {
    const el = $(id);
    el.value = Math.round(S0[k] * 100);
    el.addEventListener('input', () => { AU.setVolume(k, el.value / 100); CR.Save.setSetting(k, el.value / 100); });
    el.addEventListener('change', () => { AU.resume(); AU.se.combo(); AU.suspend(); });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);

  game.on('over', reason => {
    // 少しだけ演出を見せてから結果を出す
    resultTimer = reason === 'overflow' ? 1.2 : 0.6;
    AU.stopBgm();
    if (reason === 'overflow') AU.se.over();
    if (reason === 'overflow') banner('OVERLOAD', 99, 'bad');
    else if (reason === 'time') banner('TIME UP', 99);
    else { $('banner').hidden = true; resultTimer = 0.01; }
  });
  game.on('timeup', () => banner('TIME UP', 99));

  // 段階の切り替わりなどを画面中央に少しだけ出す
  let bannerTimer = 0;
  function banner(text, sec, cls) {
    const b = $('banner');
    b.textContent = text;
    b.className = cls || '';
    b.hidden = false;
    void b.offsetWidth; b.classList.add('in');
    bannerTimer = sec;
  }
  game.on('phase', (i, name) => { banner(name, 1.6, 'phase' + i); AU.setLevel(i + 1); AU.se.phase(i); });

  // ---- 音 ----
  game.on('tap', (x, y, free) => AU.se.tap(free));
  game.on('explode', (x, y, tier, chain) => { AU.se.explode(tier, chain); if (chain > 1) AU.se.zap(); });
  game.on('combo', () => AU.se.combo());
  game.on('link', (x, y, n) => AU.se.link(n));
  game.on('rank', (rank) => AU.se.rank(rank));
  game.on('chainEnd', (count) => {
    if (count >= 50) AU.se.bigBoom(count);
    if (count >= 10) { const e = $('score'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  });
  game.on('tapFail', () => {
    AU.se.tapFail();
    const e = $('energy');
    e.classList.remove('fail'); void e.offsetWidth; e.classList.add('fail');
    clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('fail'), 350);
  });

  // ---- 強化選択 ----
  let styleCard = null;   // 選んだ型（HUD に出す）
  const RCOL = { COMMON: 'common', RARE: 'rare', EPIC: 'epic', STYLE: 'style' };
  game.on('upgradeReady', () => {
    if (choosing) return;
    choosing = true;
    const list = game.rollUpgrades();
    const box = $('cards');
    box.textContent = '';
    list.forEach(u => {
      const b = document.createElement('button');
      b.className = 'card ' + RCOL[u.rarity];
      const owned = game.owned[u.id] || 0;
      const parts = [['rar', u.rarity === 'STYLE' ? '型' : u.rarity], ['cat', u.rarity === 'STYLE' ? '' : u.cat], ['nm', u.name], ['ds', u.desc]];
      if (u.tip) parts.push(['tip', '▶ ' + u.tip]);
      if (u.color) b.style.setProperty('--sc', u.color);
      if (owned) parts.push(['own', '所持 ×' + owned]);
      parts.forEach(([c, t]) => { const d = document.createElement('div'); d.className = c; d.textContent = t; b.appendChild(d); });
      b.addEventListener('click', () => {
        if (performance.now() < lockUntil || !choosing) return;
        game.applyUpgrade(u);
        AU.se.upgradeSelect(u.rarity === 'EPIC' || u.rarity === 'STYLE');
        if (u.rarity === 'STYLE') { styleCard = u; banner(u.name, 1.4); }
        choosing = false;
        show(null);
        last = performance.now();
      });
      box.appendChild(b);
    });
    const pickStyle = !game.mods.style;
    $('upLevel').textContent = pickStyle ? 'STYLE' : 'UPGRADE ' + (game.upgradeCount + 1);
    $('upTitle').textContent = pickStyle ? '戦い方の型を選ぶ' : '強化を1つ選ぶ';
    $('upNote').hidden = !pickStyle;
    lockUntil = performance.now() + C.upgrade.inputLock * 1000;
    $('cards').classList.add('locked');
    setTimeout(() => $('cards').classList.remove('locked'), C.upgrade.inputLock * 1000);
    show('upgrade');
    AU.se.upgradeOpen();
  });

  function showResult() {
    $('banner').hidden = true;
    fx.texts.length = 0;
    // スコアランク
    let ri = 0;
    C.scoreRanks.forEach((r, k) => { if (game.score >= r.min) ri = k; });
    const R = C.scoreRanks[ri];
    // 通貨・記録・実績
    const E = C.economy;
    const earned = Math.floor(game.score / E.perScore) + (E.rankBonus[ri] || 0);
    const r = {
      score: game.score, maxChain: game.maxChain, earned: earned,
      totalExploded: game.totalExploded, largeExploded: game.explodedByTier[2], epicTaken: game.epicTaken,
      maxRank: game.maxRank, maxChainFinal: game.maxChainFinal, overReason: game.overReason, comboCount: game.comboCount,
    };
    const rec = CR.Save.recordResult(r);
    Object.assign(r, rec);
    const newAch = CR.Achievements.evaluate(r);
    const best = CR.Save.get();
    const bonus = newAch.reduce((a, x) => a + x.reward, 0);
    $('rEarn').textContent = '◆ +' + earned.toLocaleString() + (bonus ? '　実績 +' + bonus.toLocaleString() : '');
    $('rHave').textContent = '所持 ◆ ' + best.currency.toLocaleString();
    // 新しい実績（多いときは 2 つまで名前を出して残りは件数で）
    const ra = $('rAch');
    ra.hidden = newAch.length === 0;
    ra.textContent = newAch.length ? '★ 実績解除：' + newAch.slice(0, 2).map(a => '「' + a.name + '」').join('') + (newAch.length > 2 ? ' ほか' + (newAch.length - 2) + '件' : '') : '';
    const fw = rec.newBestScore && rec.prevBest > 0;
    if (fw) fx.fireworks(renderer.view.W, renderer.view.H);
    $('result').classList.toggle('fwbg', fw);
    $('rReason').textContent = game.overReason === 'overflow' ? '粒子があふれた！' : game.overReason === 'quit' ? '途中終了' : 'TIME UP';
    $('rRank').textContent = R.name;
    $('rRank').style.color = R.color;
    $('rRank').style.textShadow = '0 0 24px ' + R.color;
    countUp($('rScore'), game.score, 900);
    AU.se.result(ri);
    $('rNew').hidden = !rec.newBestScore;
    $('rChain').textContent = game.maxChain;
    $('rTotal').textContent = game.totalExploded;
    $('rTiers').textContent = game.explodedByTier.join(' / ');
    const ab = $('rAttrs');
    ab.textContent = '';
    C.attributes.forEach((a, i) => {
      const s = document.createElement('span');
      s.style.color = a.color;
      s.textContent = a.name + ' ' + game.explodedByAttr[i];
      ab.appendChild(s);
    });
    $('rCombo').textContent = game.comboCount;
    $('rLink').textContent = game.linkCount + ' 回（最大 ' + game.maxLinks + ' 連続）';
    $('rUp').textContent = game.ownedList.length ? game.ownedList.map(u => u.name).join('・') : 'なし';
    $('rBest').textContent = best.bestScore.toLocaleString();
    show('result');
    $('rRank').classList.remove('in'); void $('rRank').offsetWidth; $('rRank').classList.add('in');
  }

  function countUp(el, to, ms) {
    const t0 = performance.now();
    (function step() {
      const p = Math.min(1, (performance.now() - t0) / ms);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    })();
  }

  // ---- HUD（変化したときだけ書き換える） ----
  const hudCache = {};
  let shownScore = 0;
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function updateHud(force) {
    if (force) for (const k in hudCache) delete hudCache[k];
    // スコアは数字が駆け上がるように表示する
    shownScore += (game.score - shownScore) * 0.2;
    if (game.score - shownScore < 1) shownScore = game.score;
    setText('score', Math.round(shownScore).toLocaleString());
    const t = Math.ceil(game.time);
    setText('time', Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'));
    setText('chain', String(game.currentChain));
    setText('count', game.count + ' / ' + C.particles.limit);
    const f = Math.min(1, game.fillRatio);
    const lvl = f >= C.particles.warnRed ? 'red' : f >= C.particles.warnYellow ? 'yellow' : '';
    if (hudCache.fill !== Math.round(f * 200)) { hudCache.fill = Math.round(f * 200); $('meterFill').style.transform = 'scaleX(' + f + ')'; }
    if (hudCache.lvl !== lvl) { hudCache.lvl = lvl; $('meter').className = lvl; $('warn').hidden = lvl !== 'red'; }
    if (lvl === 'red' && game.state === 'playing') AU.se.warn();
    $('time').classList.toggle('low', t <= C.time.lastSpurt && game.state === 'playing');
    const en = Math.floor(game.energy);
    if (hudCache.en !== en) {
      hudCache.en = en;
      $('energyFill').style.transform = 'scaleX(' + (game.energy / C.energy.max) + ')';
      $('energyNum').textContent = en;
    }
    const ready = game.canTap;
    if (hudCache.ready !== ready) { hudCache.ready = ready; $('energy').classList.toggle('empty', !ready); }
    const free = game.nextTapFree;
    if (hudCache.free !== free) { hudCache.free = free; $('energy').classList.toggle('free', free); }
    const st = game.mods.style && styleCard ? styleCard : null;
    if (hudCache.style !== st) { hudCache.style = st; $('styleTag').textContent = st ? st.name : ''; $('styleTag').style.color = st ? st.color : ''; }
    const full = game.mods.fullShot > 1 && game.fullReady && game.state === 'playing';
    if (hudCache.full !== full) { hudCache.full = full; $('energy').classList.toggle('full', full); }
    setText('next', game.phase.softCap ? '' : '次の強化 ' + Math.max(0, game.nextUpgradeAt - game.score).toLocaleString());
  }

  // ---- 重い端末向け：fps が低い状態が続いたら描画の解像度を 1 段下げる ----
  const AQ = C.render.autoQuality;
  let aqT = 0, aqN = 0;
  function autoQuality(dt) {
    aqT += dt; aqN++;
    if (aqT < AQ.checkSec) return;
    const fps = aqN / aqT;
    aqT = 0; aqN = 0;
    if (fps >= AQ.lowFps) return;
    const cur = Math.min(window.devicePixelRatio || 1, C.render.maxDpr, renderer.dprCap || 99);
    const next = AQ.dprSteps.find(d => d < cur - 0.01);
    if (!next) return;
    renderer.dprCap = next;
    resize();
    if (debug) console.log('quality: dpr', next, 'fps', fps.toFixed(0));
  }

  // ---- ループ ----
  let last = performance.now();
  let fpsAcc = 0, fpsN = 0;
  const STEP = 1 / 60;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (paused) return;
    if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) $('banner').hidden = true; }
    if (choosing) return;

    if (game.state === 'ready') {
      game.moveParticles(dt); // タイトル画面では粒子を漂わせるだけ
    } else {
      // 速い端末でも遅い端末でも同じ動きになるように、細かく刻んで進める
      const steps = Math.max(1, Math.ceil(dt / STEP));
      for (let i = 0; i < steps && !choosing; i++) game.update(dt / steps);
    }
    fx.update(dt);

    if (game.state === 'over' && resultTimer > 0) {
      resultTimer -= dt;
      if (resultTimer <= 0) showResult();
    }
    // 結果画面の裏では描画を止める
    if (!$('result').hidden && fx.sparks.length === 0 && fx.rings.length === 0 && !fx.fw) return;
    renderer.draw(game, fx, now / 1000, AU.beat());
    if (game.state === 'playing' || game.state === 'ending') updateHud(false);

    if (game.state === 'playing') autoQuality(dt);

    if (debug) {
      fpsAcc += dt; fpsN++;
      if (fpsAcc >= 0.5) {
        $('dbg').textContent = Math.round(fpsN / fpsAcc) + 'fps  p:' + game.count + ' arcs:' + game.arcs.length + ' sparks:' + fx.sparks.length;
        fpsAcc = 0; fpsN = 0;
      }
    }
  }
  $('dbg').hidden = !debug;
  refreshMenu();
  show('start');
  requestAnimationFrame(frame);

  // 動作確認用
  CR.app = { game, fx, renderer, startGame, pause, resume, toMenu, isChoosing: () => choosing };
})();
