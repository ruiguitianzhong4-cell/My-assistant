// CHAIN REACTOR — 強化の一覧と抽選（効果量はここで調整する）
// apply(m) はゲームの補正値 mods を書き換える。unique: true は重複不可（特殊系）
window.CR = window.CR || {};
(function () {
  const ATTR = CR.CONFIG.attributes;

  const list = [
    // 爆発系
    { id: 'blast', cat: '爆発', rarity: 'COMMON', name: '爆発範囲拡大', desc: '爆発範囲 +12%', apply: m => { m.blastMul *= 1.12; } },
    { id: 'wave', cat: '爆発', rarity: 'COMMON', name: '衝撃波範囲拡大', desc: 'タップの衝撃波 +15%', apply: m => { m.waveMul *= 1.15; } },
    { id: 'power', cat: '爆発', rarity: 'RARE', name: '爆発力強化', desc: '粒子1個のスコア +20%\n吹き飛ばし +30%', apply: m => { m.scoreMul *= 1.2; m.knockMul *= 1.3; } },

    // 連鎖系
    { id: 'branch', cat: '連鎖', rarity: 'RARE', name: '電撃分岐', desc: '電撃の本数 +1', apply: m => { m.arcsAdd += 1; } },
    { id: 'reach', cat: '連鎖', rarity: 'COMMON', name: '電撃到達距離', desc: '電撃の届く距離 +10%', apply: m => { m.arcRangeMul *= 1.10; } },
    { id: 'mult', cat: '連鎖', rarity: 'RARE', name: '連鎖倍率強化', desc: '連鎖によるスコア倍率の伸び +30%', apply: m => { m.multStepMul *= 1.3; } },

    // エネルギー系
    { id: 'cost', cat: 'エネルギー', rarity: 'COMMON', name: '省エネ', desc: 'タップの消費 -12%', apply: m => { m.tapCostMul *= 0.88; } },
    { id: 'recover', cat: 'エネルギー', rarity: 'COMMON', name: '回収効率', desc: '連鎖でのエネルギー回復 +25%', apply: m => { m.recoverMul *= 1.25; } },
    { id: 'regen', cat: 'エネルギー', rarity: 'COMMON', name: '自然回復', desc: '自然回復の速さ +25%', apply: m => { m.regenMul *= 1.25; } },

    // 粒子系
    { id: 'large', cat: '粒子', rarity: 'RARE', name: '大型粒子', desc: '大型粒子の出現率 +60%', apply: m => { m.largeMul *= 1.6; } },
    { id: 'slow', cat: '粒子', rarity: 'COMMON', name: '減速フィールド', desc: '粒子の速度 -12%', apply: m => { m.speedMul *= 0.88; } },
  ].concat(ATTR.map((a, i) => ({
    id: 'attr_' + a.key, cat: '粒子', rarity: 'COMMON', attr: i,
    name: a.name + '属性（' + a.label + '）',
    desc: a.name + 'の粒子が出やすくなる +50%',
    apply: m => { m.attrMul[i] *= 1.5; },
  }))).concat([
    // 特殊系（重複不可）
    { id: 'free', cat: '特殊', rarity: 'RARE', unique: true, name: 'フリーショット', desc: '4回に1回、タップの\nエネルギー消費が 0', apply: m => { m.freeShot = true; } },
    { id: 'aftershock', cat: '特殊', rarity: 'EPIC', unique: true, name: 'アフターショック', desc: '爆発した粒子の 15% が\n追加の衝撃波を放つ', apply: m => { m.aftershock = 0.15; } },
    { id: 'nova', cat: '特殊', rarity: 'EPIC', unique: true, name: 'ノヴァ', desc: '大型粒子の爆発範囲と\nスコアが 2 倍', apply: m => { m.nova = true; } },
    { id: 'net', cat: '特殊', rarity: 'EPIC', unique: true, name: 'ライトニングネット', desc: 'すべての電撃 +1 本\n届く距離 +35%', apply: m => { m.net = true; } },
  ]);

  function defaultMods() {
    return {
      blastMul: 1, waveMul: 1, knockMul: 1, scoreMul: 1,
      arcsAdd: 0, arcRangeMul: 1, multStepMul: 1,
      tapCostMul: 1, recoverMul: 1, regenMul: 1,
      largeMul: 1, speedMul: 1, attrMul: ATTR.map(() => 1),
      freeShot: false, aftershock: 0, nova: false, net: false,
    };
  }

  function pickRarity() {
    const R = CR.CONFIG.upgrade.rarity;
    let total = 0;
    for (const k in R) total += R[k];
    let r = Math.random() * total;
    for (const k in R) { r -= R[k]; if (r <= 0) return k; }
    return 'COMMON';
  }

  // owned: { id: 回数 }。候補ごとにレアリティを抽選し、その中から重ならないように選ぶ
  function roll(owned, n) {
    const out = [];
    const ok = u => !(u.unique && owned[u.id]) && out.indexOf(u) < 0;
    for (let i = 0; i < n; i++) {
      const rarity = pickRarity();
      let pool = list.filter(u => u.rarity === rarity && ok(u));
      if (!pool.length) pool = list.filter(ok);
      if (!pool.length) break;
      out.push(pool[(Math.random() * pool.length) | 0]);
    }
    return out;
  }

  CR.Upgrades = { list, defaultMods, roll };
})();
