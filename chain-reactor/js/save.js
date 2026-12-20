// CHAIN REACTOR — セーブ処理（ゲーム本体から分離。アプリ化時は store の中身だけ差し替える）
// 保存先：ブラウザでは localStorage。オンライン・アカウント・クラウドは使わない
window.CR = window.CR || {};
CR.Save = (function () {
  const KEY = 'chainReactor.save.v1';   // 以前の保存（ベストスコア・音量）もそのまま読める

  // 保存先の差し替え口（Capacitor の Preferences などに替えるときはここだけ）
  const store = {
    read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    write(s) { try { localStorage.setItem(KEY, s); } catch (e) { /* 保存できない環境でも遊べるようにする */ } },
    clear() { try { localStorage.removeItem(KEY); } catch (e) { /* 無視 */ } },
  };

  function defaults() {
    return {
      bestScore: 0,
      bestChain: 0,
      currency: 0,
      unlocked: {},        // { カテゴリ: [アイテム id, ...] }（無料のものは自動で使える）
      equipped: {},        // { カテゴリ: アイテム id }
      achievements: {},    // { 実績 id: 獲得日時 }
      title: null,         // 称号（実績の title）。称号システム用の置き場所
      stats: { games: 0, totalExploded: 0, largeExploded: 0, epicTaken: 0, totalCurrency: 0 },
      settings: { bgm: 0.6, se: 0.8, shake: true, flash: 'normal' },
    };
  }

  let data = null;
  function load() {
    if (data) return data;
    const d = defaults();
    let raw = {};
    try { raw = JSON.parse(store.read() || '{}') || {}; } catch (e) { raw = {}; }
    data = Object.assign(d, raw);
    // 入れ子の項目は足りないものを補う（古い保存データから読み込んだとき用）
    data.stats = Object.assign(defaults().stats, raw.stats);
    data.settings = Object.assign(defaults().settings, raw.settings);
    data.unlocked = Object.assign({}, raw.unlocked);
    data.equipped = Object.assign({}, raw.equipped);
    data.achievements = Object.assign({}, raw.achievements);
    return data;
  }
  function write() { store.write(JSON.stringify(data)); }

  return {
    get() { return load(); },
    write() { load(); write(); },
    setSetting(k, v) { load(); data.settings[k] = v; write(); },

    isUnlocked(cat, id, free) {
      load();
      return !!free || (data.unlocked[cat] || []).indexOf(id) >= 0;
    },
    // 購入：足りなければ false
    buy(cat, id, price) {
      load();
      if (data.currency < price) return false;
      data.currency -= price;
      (data.unlocked[cat] = data.unlocked[cat] || []).push(id);
      write();
      return true;
    },
    equip(cat, id) { load(); data.equipped[cat] = id; write(); },

    // 1 プレイの結果を記録する。r は main.js が作る結果のまとめ
    recordResult(r) {
      load();
      const prevBest = data.bestScore;
      const out = {
        newBestScore: r.score > data.bestScore,
        newBestChain: r.maxChain > data.bestChain,
        prevBest: prevBest,
        earned: r.earned,
      };
      if (out.newBestScore) data.bestScore = r.score;
      if (out.newBestChain) data.bestChain = r.maxChain;
      data.currency += r.earned;
      const s = data.stats;
      s.games++;
      s.totalExploded += r.totalExploded;
      s.largeExploded += r.largeExploded;
      s.epicTaken += r.epicTaken;
      s.totalCurrency += r.earned;
      write();
      return out;
    },
    unlockAchievement(id) {
      load();
      if (data.achievements[id]) return false;
      data.achievements[id] = Date.now();
      write();
      return true;
    },
    addCurrency(n) { load(); data.currency += n; data.stats.totalCurrency += n; write(); },
    setTitle(t) { load(); data.title = t; write(); },

    resetAll() { store.clear(); data = null; return load(); },
  };
})();
