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
    document.addEventListener(ev, e => { if (!e.target.closest || !e.target.closest('button')) e.preventDefault(); }, { passive: false }));

  // ---- 画面切り替え ----
  function show(id) {
    ['start', 'pauseOv', 'result', 'upgrade'].forEach(k => { $(k).hidden = k !== id; });
    $('hud').hidden = id === 'start' || id === 'result';
    $('energy').hidden = $('hud').hidden;
  }

  function startGame() {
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
    show('pauseOv');
  }
  function resume() {
    paused = false;
    show(null);
    last = performance.now();
  }

  $('startBtn').addEventListener('click', startGame);
  $('retryBtn').addEventListener('click', startGame);
  $('pauseBtn').addEventListener('click', pause);
  $('resumeBtn').addEventListener('click', resume);
  $('quitBtn').addEventListener('click', () => { paused = false; game.finish('quit'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);

  game.on('over', reason => {
    // 少しだけ演出を見せてから結果を出す
    resultTimer = reason === 'overflow' ? 1.2 : 0.6;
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
  game.on('phase', (i, name) => banner(name, 1.6, 'phase' + i));
  game.on('tapFail', () => {
    const e = $('energy');
    e.classList.remove('fail'); void e.offsetWidth; e.classList.add('fail');
    clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('fail'), 350);
  });

  // ---- 強化選択 ----
  const RCOL = { COMMON: 'common', RARE: 'rare', EPIC: 'epic' };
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
      const parts = [['rar', u.rarity], ['cat', u.cat + (u.unique ? '・特殊' : '')], ['nm', u.name], ['ds', u.desc]];
      if (owned) parts.push(['own', '所持 ×' + owned]);
      parts.forEach(([c, t]) => { const d = document.createElement('div'); d.className = c; d.textContent = t; b.appendChild(d); });
      b.addEventListener('click', () => {
        if (performance.now() < lockUntil || !choosing) return;
        game.applyUpgrade(u);
        choosing = false;
        show(null);
        last = performance.now();
      });
      box.appendChild(b);
    });
    $('upLevel').textContent = 'UPGRADE ' + (game.upgradeCount + 1);
    lockUntil = performance.now() + C.upgrade.inputLock * 1000;
    $('cards').classList.add('locked');
    setTimeout(() => $('cards').classList.remove('locked'), C.upgrade.inputLock * 1000);
    show('upgrade');
  });

  function showResult() {
    $('banner').hidden = true;
    fx.texts.length = 0;
    const rec = CR.Save.recordResult(game.score, game.maxChain);
    const best = CR.Save.get();
    $('rReason').textContent = game.overReason === 'overflow' ? '粒子があふれた！' : game.overReason === 'quit' ? '途中終了' : 'TIME UP';
    $('rScore').textContent = game.score.toLocaleString();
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
    $('rUp').textContent = game.ownedList.length ? game.ownedList.map(u => u.name).join('・') : 'なし';
    $('rBest').textContent = best.bestScore.toLocaleString();
    show('result');
  }

  // ---- HUD（変化したときだけ書き換える） ----
  const hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function updateHud(force) {
    if (force) for (const k in hudCache) delete hudCache[k];
    setText('score', game.score.toLocaleString());
    const t = Math.ceil(game.time);
    setText('time', Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'));
    setText('chain', String(game.currentChain));
    setText('count', game.count + ' / ' + C.particles.limit);
    const f = Math.min(1, game.fillRatio);
    const lvl = f >= C.particles.warnRed ? 'red' : f >= C.particles.warnYellow ? 'yellow' : '';
    if (hudCache.fill !== Math.round(f * 200)) { hudCache.fill = Math.round(f * 200); $('meterFill').style.transform = 'scaleX(' + f + ')'; }
    if (hudCache.lvl !== lvl) { hudCache.lvl = lvl; $('meter').className = lvl; $('warn').hidden = lvl !== 'red'; }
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
    setText('next', game.phase.softCap ? '' : '次の強化 ' + Math.max(0, game.nextUpgradeAt - game.score).toLocaleString());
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
    if (!$('result').hidden && fx.sparks.length === 0 && fx.rings.length === 0) return;
    renderer.draw(game, fx, now / 1000);
    if (game.state === 'playing' || game.state === 'ending') updateHud(false);

    if (debug) {
      fpsAcc += dt; fpsN++;
      if (fpsAcc >= 0.5) {
        $('dbg').textContent = Math.round(fpsN / fpsAcc) + 'fps  p:' + game.count + ' arcs:' + game.arcs.length + ' sparks:' + fx.sparks.length;
        fpsAcc = 0; fpsN = 0;
      }
    }
  }
  $('dbg').hidden = !debug;
  $('bestStart').textContent = CR.Save.get().bestScore.toLocaleString();
  show('start');
  requestAnimationFrame(frame);

  // 動作確認用
  CR.app = { game, fx, renderer, startGame, pause, resume, isChoosing: () => choosing };
})();
