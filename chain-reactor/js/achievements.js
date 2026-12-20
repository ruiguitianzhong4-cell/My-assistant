// CHAIN REACTOR — 実績・称号
// check(r, save) は 1 プレイの結果 r と、記録後のセーブデータから達成したかを返す
// title は称号システム用（獲得した実績の title を称号として選べるようにする想定）
window.CR = window.CR || {};
(function () {
  const list = [
    { id: 'first',     name: 'はじめての連鎖',     desc: '1 回プレイする',                         title: '新人リアクター', reward: 50,  check: (r, s) => s.stats.games >= 1 },
    { id: 'chain50',   name: '連鎖の兆し',         desc: '1 回の連鎖で 50 連鎖',                    title: '連鎖使い',       reward: 100, check: r => r.maxChain >= 50 },
    { id: 'chain100',  name: '100 連鎖',           desc: '1 回の連鎖で初めて 100 連鎖を達成',        title: 'チェインマスター', reward: 300, check: r => r.maxChain >= 100 },
    { id: 'legend',    name: 'LEGENDARY',          desc: 'コンボランク LEGENDARY に到達',            title: '伝説の起爆者',   reward: 300, check: r => r.maxRank >= 3 },
    { id: 'newbest',   name: '自己ベスト更新',     desc: '前回までの最高スコアを更新する（2 回目以降）', title: '挑戦者',     reward: 100, check: r => r.newBestScore && r.prevBest > 0 },
    { id: 'score50k',  name: 'ハイスコアラー',     desc: '1 プレイで 50,000 点',                     title: 'スコアハンター', reward: 200, check: r => r.score >= 50000 },
    { id: 'score100k', name: 'リアクターの頂点',   desc: '1 プレイで 100,000 点',                    title: '臨界点',         reward: 500, check: r => r.score >= 100000 },
    { id: 'large500',  name: '大物狙い',           desc: '大型粒子を累計 500 個爆発させる',           title: '巨星落とし',     reward: 200, check: (r, s) => s.stats.largeExploded >= 500 },
    { id: 'epic',      name: 'EPIC 獲得',          desc: 'EPIC 強化を獲得する',                       title: '選ばれし者',     reward: 100, check: r => r.epicTaken > 0 },
    { id: 'final',     name: 'FINAL BURST',        desc: 'FINAL BURST 中に 50 連鎖を達成',            title: 'ラストバースター', reward: 300, check: r => r.maxChainFinal >= 50 },
    { id: 'survivor',  name: '生還',               desc: '粒子をあふれさせずに 3 分間を終える',       title: '制御者',         reward: 100, check: r => r.overReason === 'time' },
    { id: 'combo30',   name: '属性の調律',         desc: '1 プレイで属性コンボを 30 回',              title: 'ハーモナイザー', reward: 150, check: r => r.comboCount >= 30 },
    { id: 'total10k',  name: '連鎖の歴史',         desc: '累計 10,000 個の粒子を爆発させる',          title: 'ベテラン',       reward: 300, check: (r, s) => s.stats.totalExploded >= 10000 },
  ];

  // 新しく達成した実績を返し、セーブに記録して報酬を渡す
  function evaluate(r) {
    const s = CR.Save.get();
    const got = [];
    list.forEach(a => {
      if (s.achievements[a.id]) return;
      if (a.check(r, s) && CR.Save.unlockAchievement(a.id)) {
        CR.Save.addCurrency(a.reward);
        got.push(a);
      }
    });
    return got;
  }

  CR.Achievements = { list, evaluate };
})();
