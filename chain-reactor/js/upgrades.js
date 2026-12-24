// CHAIN REACTOR — 強化の一覧と抽選（効果量はここで調整する）
// apply(m) はゲームの補正値 mods を書き換える。unique: true は重複不可（特殊系）
window.CR = window.CR || {};
(function () {
  const ATTR = CR.CONFIG.attributes;

  // ---- 型：最初の強化で 1 つだけ選ぶ。得と損がセットで、向いた打ち方がそれぞれ違う ----
  const S = CR.CONFIG.styles;
  const pct = v => Math.round(v * 100) + '%';
  const styles = ATTR.map((a, i) => ({
    id: 'st_mono_' + a.key, style: 'mono', attr: i, color: a.color, name: '単色特化・' + a.name,
    desc: a.name + 'の得点 ×' + S.mono.fav + '、出やすさ ×' + S.mono.spawn + '\n他の色の得点 ×' + S.mono.other,
    tip: a.name + 'の群れをつないで狙う',
    apply: m => { m.style = 'mono'; m.favAttr = i; m.favMul = S.mono.fav; m.otherMul = S.mono.other; m.attrMul[i] *= S.mono.spawn; },
  })).concat([
    { id: 'st_rapid', style: 'rapid', color: '#7ff0ff', name: '連打型',
      desc: '消費 ×' + S.rapid.cost + '、連鎖中のタップごとに得点 +' + pct(S.rapid.joinStep) + '\n衝撃波の範囲 ×' + S.rapid.wave,
      tip: '連鎖の途中でもどんどん撃つ',
      apply: m => { m.style = 'rapid'; m.tapCostMul *= S.rapid.cost; m.waveMul *= S.rapid.wave; m.joinStep = S.rapid.joinStep; } },
    { id: 'st_sniper', style: 'sniper', color: '#ff8f4d', name: '一撃型',
      desc: 'エネルギー満タンで撃つと得点 ×' + S.sniper.full + '\n消費 ×' + S.sniper.cost,
      tip: '満タンまで待ち、最高の場所へ 1 発',
      apply: m => { m.style = 'sniper'; m.fullShot = S.sniper.full; m.tapCostMul *= S.sniper.cost; } },
    { id: 'st_link', style: 'link', color: '#ffd23f', name: 'リンク型',
      desc: 'LINK の得点の伸び ×' + S.link.step + '、受付 ×' + S.link.window + '\nLINK していない間の得点 ×' + S.link.unlinked,
      tip: 'TAP! に合わせてつなぎ続ける',
      apply: m => { m.style = 'link'; m.linkStepMul = S.link.step; m.linkWindowMul = S.link.window; m.unlinkedMul = S.link.unlinked; } },
    { id: 'st_prism', style: 'prism', color: '#ff5cf0', name: '混色型',
      desc: '違う色を誘爆させた得点 ×' + S.prism.cross + '\n同じ色どうしの得点 ×' + S.prism.same,
      tip: '色の群れが重なった場所を狙う',
      apply: m => { m.style = 'prism'; m.crossMul = S.prism.cross; m.sameMul = S.prism.same; } },
  ]);
  styles.forEach(u => { u.cat = '型'; u.rarity = 'STYLE'; u.unique = true; });

  const list = [
    // 型を伸ばす強化（その型のときだけ出る。max 回まで）
    { id: 'mono2', style: 'mono', name: '純度上昇', desc: '得意な色の得点 +35%\n他の色の得点 -15%', apply: m => { m.favMul *= 1.35; m.otherMul *= 0.85; } },
    { id: 'rapid2', style: 'rapid', name: '早撃ち', desc: 'タップごとの得点の伸び +50%\n衝撃波の範囲 -8%', apply: m => { m.joinStep *= 1.5; m.waveMul *= 0.92; } },
    { id: 'sniper2', style: 'sniper', name: '収束砲', desc: '満タン時の得点 +35%\n消費 +10%', apply: m => { m.fullShot *= 1.35; m.tapCostMul *= 1.1; } },
    { id: 'link2', style: 'link', name: '長い絆', desc: 'LINK の得点の伸び +40%\n受付時間 -8%', apply: m => { m.linkStepMul *= 1.4; m.linkWindowMul *= 0.92; } },
    { id: 'prism2', style: 'prism', name: '乱反射', desc: '違う色の誘爆の得点 +35%\n同じ色どうしの得点 -10%', apply: m => { m.crossMul *= 1.35; m.sameMul *= 0.9; } },
  ].map(u => Object.assign(u, { cat: '型の強化', rarity: 'RARE', max: 3 })).concat([
    // 爆発系
    { id: 'blast', cat: '爆発', rarity: 'COMMON', name: '爆発範囲拡大', desc: '爆発範囲 +20%', apply: m => { m.blastMul *= 1.2; } },
    { id: 'wave', cat: '爆発', rarity: 'COMMON', name: '衝撃波範囲拡大', desc: 'タップの衝撃波 +20%', apply: m => { m.waveMul *= 1.2; } },
    { id: 'power', cat: '爆発', rarity: 'RARE', name: '高出力', desc: '得点 +25%\nタップの消費 +15%', apply: m => { m.scoreMul *= 1.25; m.tapCostMul *= 1.15; } },

    // 連鎖系
    { id: 'branch', cat: '連鎖', rarity: 'RARE', name: '電撃分岐', desc: '電撃の本数 +1\n届く距離 +10%', apply: m => { m.arcsAdd += 1; m.arcRangeMul *= 1.1; } },
    { id: 'reach', cat: '連鎖', rarity: 'COMMON', name: '電撃到達距離', desc: '電撃の届く距離 +20%', apply: m => { m.arcRangeMul *= 1.2; } },
    { id: 'mult', cat: '連鎖', rarity: 'RARE', name: '大連鎖志向', desc: '連鎖による得点の伸び +35%\n基本の得点 -10%', apply: m => { m.multStepMul *= 1.35; m.scoreMul *= 0.9; } },

    // エネルギー系
    { id: 'cost', cat: 'エネルギー', rarity: 'COMMON', name: '省エネ', desc: 'タップの消費 -18%', apply: m => { m.tapCostMul *= 0.82; } },
    { id: 'regen', cat: 'エネルギー', rarity: 'COMMON', name: '充電', desc: '自然回復 +30%\n連鎖での回復 +30%', apply: m => { m.regenMul *= 1.3; m.recoverMul *= 1.3; } },

    // 粒子系
    { id: 'large', cat: '粒子', rarity: 'RARE', name: '大型粒子', desc: '大型粒子の出現率 +60%', apply: m => { m.largeMul *= 1.6; } },
    { id: 'swarm', cat: '粒子', rarity: 'COMMON', name: '増殖', desc: '粒子の出現 +20%\nあふれやすくなる', apply: m => { m.spawnMul *= 1.2; } },
  ]).concat(ATTR.map((a, i) => ({
    id: 'attr_' + a.key, cat: '粒子', rarity: 'COMMON', attr: i,
    name: a.name + '属性（' + a.label + '）',
    desc: a.name + 'の粒子が出やすくなる +60%',
    apply: m => { m.attrMul[i] *= 1.6; },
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
      largeMul: 1, speedMul: 1, spawnMul: 1, attrMul: ATTR.map(() => 1),
      freeShot: false, aftershock: 0, nova: false, net: false,
      // 型
      style: null, favAttr: -1, favMul: 1, otherMul: 1, joinStep: 0, fullShot: 1,
      linkStepMul: 1, linkWindowMul: 1, unlinkedMul: 1, crossMul: 1, sameMul: 1,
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

  // 最初の強化：型を n 種類（単色特化は色違いで 1 つまで）
  function rollStyles(n) {
    const kinds = [];
    styles.forEach(u => { if (kinds.indexOf(u.style) < 0) kinds.push(u.style); });
    const out = [];
    while (out.length < n && kinds.length) {
      const k = kinds.splice((Math.random() * kinds.length) | 0, 1)[0];
      const pool = styles.filter(u => u.style === k);
      out.push(pool[(Math.random() * pool.length) | 0]);
    }
    return out;
  }

  // owned: { id: 回数 }、style: 選んだ型。型がまだなら型の候補を、あれば通常の候補を返す
  function roll(owned, n, style) {
    if (!style) return rollStyles(n);
    const out = [];
    const ok = u => !(u.unique && owned[u.id]) && !(u.max && (owned[u.id] || 0) >= u.max) && out.indexOf(u) < 0;
    // 型を伸ばす強化は一定の確率で 1 枚だけ混ざる
    const own = list.find(u => u.style === style);
    if (own && ok(own) && Math.random() < CR.CONFIG.upgrade.styleChance) out.push(own);
    while (out.length < n) {
      const rarity = pickRarity();
      let pool = list.filter(u => !u.style && u.rarity === rarity && ok(u));
      if (!pool.length) pool = list.filter(u => !u.style && ok(u));
      if (!pool.length) break;
      out.push(pool[(Math.random() * pool.length) | 0]);
    }
    return out;
  }

  CR.Upgrades = { list, styles, defaultMods, roll };
})();
