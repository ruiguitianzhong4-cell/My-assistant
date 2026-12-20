// セーブ処理はゲーム本体から分離（アプリ化時はここだけ差し替える）
window.CR = window.CR || {};
CR.Save = (function () {
  const KEY = 'chainReactor.save.v1';
  const defaults = { bestScore: 0, bestChain: 0, settings: { bgm: 0.6, se: 0.8 } };
  let data = null;
  function load() {
    if (data) return data;
    try { data = Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { data = Object.assign({}, defaults); }
    data.settings = Object.assign({}, defaults.settings, data.settings);
    return data;
  }
  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* 保存できない環境でも遊べるようにする */ }
  }
  return {
    get: function () { return load(); },
    setSetting: function (k, v) { load(); data.settings[k] = v; write(); },
    // 結果を記録し、更新があったかを返す
    recordResult: function (score, chain) {
      load();
      const r = { newBestScore: score > data.bestScore, newBestChain: chain > data.bestChain };
      if (r.newBestScore) data.bestScore = score;
      if (r.newBestChain) data.bestChain = chain;
      if (r.newBestScore || r.newBestChain) write();
      return r;
    },
  };
})();
