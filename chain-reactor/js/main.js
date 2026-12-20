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
    if (paused || game.state !== 'playing') return;
    const p = renderer.toWorld(e.clientX, e.clientY, canvas.getBoundingClientRect());
    if (p.x < 0 || p.y < 0 || p.x > renderer.view.W || p.y > renderer.view.H) return;
    game.tap(p.x, p.y);
  }, { passive: false });
  // スクロール・ズーム・長押しメニューなどの誤操作を防ぐ
  ['touchstart', 'touchmove', 'gesturestart', 'dblclick', 'contextmenu'].forEach(ev =>
    document.addEventListener(ev, e => { if (!e.target.closest || !e.target.closest('button')) e.preventDefault(); }, { passive: false }));

  // ---- 画面切り替え ----
  function show(id) {
    ['start', 'pauseOv', 'result'].forEach(k => { $(k).hidden = k !== id; });
    $('hud').hidden = id === 'start' || id === 'result';
  }

  function startGame() {
    game.reset();
    fx.reset();
    resize();
    game.start();
    paused = false;
    resultTimer = 0;
    show(null);
    updateHud(true);
  }

  function pause() {
    if (game.state !== 'playing' && game.state !== 'ending') return;
    if (paused) return;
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
    $('banner').textContent = reason === 'overflow' ? 'OVERLOAD' : reason === 'time' ? 'TIME UP' : '';
    $('banner').hidden = reason === 'quit';
    if (reason === 'quit') resultTimer = 0.01;
  });
  game.on('timeup', () => { $('banner').textContent = 'TIME UP'; $('banner').hidden = false; });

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

    if (game.state === 'ready') {
      game.moveParticles(dt); // タイトル画面では粒子を漂わせるだけ
    } else {
      // 速い端末でも遅い端末でも同じ動きになるように、細かく刻んで進める
      const steps = Math.max(1, Math.ceil(dt / STEP));
      for (let i = 0; i < steps; i++) game.update(dt / steps);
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
  CR.app = { game, fx, renderer, startGame, pause, resume };
})();
