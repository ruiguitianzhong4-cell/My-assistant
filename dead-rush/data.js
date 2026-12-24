'use strict';
// DEAD RUSH の数値表。武器・罠・敵・ステージ・強化を増やすときは、まずここに足す。
// 動き（ロジック）が必要なものは things.js の同じ名前の所に足す。長さはドット、時間は秒。
const DATA = {
  world: { w: 832, h: 512, pad: 28 },
  runTime: 180,

  player: { hp: 100, speed: 66, r: 5, iframe: 0.35, scrap: 24, scrapMax: 99 },

  // ---- 武器（自動攻撃）
  weapons: {
    shotgun: { name: 'ショットガン', wrap: 'ショット|ガン', desc: '近くの敵をまとめて撃ち、押し返す', range: 74, arc: 0.40, dmg: 15, maxHit: 4, cd: 0.85, knock: 90 },
    flame:   { name: '火炎放射器', wrap: '火炎|放射器', desc: '焼き続ける。火は近くの敵に燃え移り、ガスにも引火する', range: 62, arc: 0.34, dmg: 1.8, maxHit: 7, cd: 0.1, burn: 2.2, burnDps: 7, spread: 11 },
    rocket:  { name: 'ロケットランチャー', short: 'ロケット砲', wrap: 'ロケット|砲', desc: '遅いが強力な範囲爆発。ドラム缶は誘爆しない', range: 150, cd: 1.95, speed: 210, minRange: 34, blast: 'rocket' },
    tesla:   { name: '電撃銃', desc: '敵から敵へ電撃が飛び移り、しびれさせる', range: 92, dmg: 17, cd: 1.0, jumps: 5, jump: 38, stun: 0.45 },
    // need は使うのに必要な武器工房のLv
    magnet:  { name: '磁力銃', need: 2, desc: '当たった場所に、まわりの敵を引き寄せてかためる', range: 105, dmg: 11, cd: 1.15, pull: 62 },
    freeze:  { name: '冷凍銃', need: 3, desc: '当て続けると凍って止まる。凍った敵は受けるダメージ1.5倍', range: 76, arc: 0.36, dmg: 2.1, maxHit: 8, cd: 0.12, cold: .17, hold: 1.8, weak: 1.5 },
  },

  // ---- キャラ。add は基本ステータスに足す。lure は「おびき寄せる道具」（places の lure:true のもの）。need は宿舎のLv、cost は仲間にする資源
  chars: {
    soldier:  { name: '兵士', lure: 'siren', desc: '武器の威力 +10%', add: { dmg: .1 } },
    engineer: { name: 'エンジニア', lure: 'rcar', desc: '罠の威力 +15%、置ける数 +1', add: { trap: .15, slots: 1 }, need: 1, cost: ['data', 60] },
    medic:    { name: '医療兵', lure: 'beacon', desc: '最大HP +20、レベルアップで4回復', add: { hpMax: 20, lvHeal: 4 }, need: 2, cost: ['mat', 200] },
    bomber:   { name: '爆破専門家', lure: 'abomb', desc: '爆発の範囲 +15%、武器の威力 −10%', add: { blast: .15, dmg: -.1 }, need: 3, cost: ['part', 120] },
  },

  // ---- ゾンビ。xp は経験値、mass は吹き飛びにくさ
  zombies: {
    normal: { hp: 30,  speed: [23, 34], r: 4.5, dmg: 6,  atkCd: 0.8, scrap: 1, xp: 1, mass: 1 },
    fast:   { hp: 17,  speed: [52, 62], r: 4,   dmg: 5,  atkCd: 0.7, scrap: 1, xp: 1, mass: 0.8 },
    giant:  { hp: 260, speed: [17, 21], r: 9,   dmg: 16, atkCd: 1.1, scrap: 6, xp: 8, mass: 5 },
  },

  // ---- ボス。gunMul は銃の効きにくさ、hold は縛られる時間の倍率、stunWeak は気絶中に受けるダメージの倍率、crash は突進で缶にぶつかったときのダメージ
  bossAt: 125, bossWarn: 4, bossRate: 0.7, // 出る時間と、出ている間のゾンビの湧く量
  bosses: {
    brute: { name: '暴走巨人', art: 'bossBrute', hint: '突進をドラム缶にぶつけて気絶させよう', hp: 2400, speed: [27, 27], r: 14, dmg: 14, atkCd: 1, mass: 40, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1, gap: [1.8, 3],
      moves: { charge: { wind: 1, time: 1, speed: 250, dmg: 24, stun: 3 }, slam: { wind: .85, r: 66, dmg: 20 } } },
    toxic: { name: '毒ぶくれ', art: 'bossToxic', hint: '吐いた毒ガスに引火させて焼き返そう', hp: 2100, weakTo: 'acid', speed: [22, 22], r: 15, dmg: 14, atkCd: 1, mass: 45, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1.1, gap: [1.6, 2.6],
      moves: { spit: { wind: .9, n: 3 }, slam: { wind: .85, r: 70, dmg: 20 }, charge: { wind: 1.15, time: .8, speed: 210, dmg: 22, stun: 3 } } },
    master: { name: '終電の車掌', art: 'bossMaster', hint: 'サイレンで線路におびき出し、列車にひかせよう', hp: 3100, speed: [30, 30], r: 13, dmg: 14, atkCd: 1, mass: 40, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1, gap: [1.5, 2.6], train: 3,
      moves: { charge: { wind: .85, time: .8, speed: 270, dmg: 22, stun: 2.6, times: 2 }, slam: { wind: .8, r: 62, dmg: 20 }, roar: { wind: .9, n: 14 } } },
    // 大ボス。phases は残りHPの割合（at）で使う攻撃が変わる。変わるときに主人公は heal 回復する。moves の数値は共通
    mother: { name: '感染の母', art: 'bossMother', tall: 82, hint: '突進をドラム缶にぶつけて気絶させよう', hp: 4000, weakTo: 'acid', speed: [20, 20], r: 20, dmg: 16, atkCd: 1, mass: 80, scrap: 20, xp: 0, gunMul: .5, hold: .35, stunWeak: 1.7, crash: 260, rest: 1, gap: [1.4, 2.4], train: 3, heal: 25,
      phases: [{ at: 1, moves: ['charge', 'roots', 'slam'] }, { at: .66, moves: ['spit', 'roots', 'slam'], n: 10, hint: '毒ガスに引火させて焼き返そう' }, { at: .33, moves: ['charge', 'roots', 'spit', 'roar'], n: 14, hint: 'あと少し！ 線路におびき出して列車にひかせよう' }],
      moves: { charge: { wind: 1.1, time: .9, speed: 230, dmg: 24, stun: 3 }, slam: { wind: .9, r: 84, dmg: 22 }, spit: { wind: .9, n: 4 }, roar: { wind: .9, n: 10 }, roots: { wind: .95, time: .7, n: 7, r: 17, dmg: 14 } } },
  },

  // ---- 自分で置くもの。サイレンは必ず持ち、罠は出撃前に2つ選ぶ
  // 踏む罠は、踏まれてから crowd 体集まるか wait 秒たつと、fuse 秒後に発動する（先頭の1体で使い切らないため）
  trapSlots: 2,
  places: {
    siren:  { name: 'サイレン', lure: true, desc: '広い範囲の敵を集める', cost: 0, cd: 10, max: 1, life: 6, radius: 240, haste: 1.45 },
    rcar:   { name: 'ラジコン', lure: true, desc: '進んでいる方向へ走って敵を引き連れ、缶の前か3秒で止まる', cost: 0, cd: 10, max: 1, life: 7, radius: 230, haste: 1.6, speed: 38, run: 3 },
    beacon: { name: '救護灯', lure: true, desc: '敵を集める。そばにいるとHPが回復する', cost: 0, cd: 11, max: 1, life: 6, radius: 225, haste: 1.45, heal: 3, healR: 46 },
    abomb:  { name: '音響爆弾', wrap: '音響|爆弾', lure: true, desc: '前に投げる。敵を集めたあと爆発する', cost: 0, cd: 9, max: 1, life: 5.4, radius: 225, haste: 1.6, toss: 62, blast: 'abomb' },
    mine:   { name: '地雷', desc: '踏んだ敵を爆破。ドラム缶とも誘爆する', trap: true, cost: 7, cd: 0.7, max: 6, arm: 0.5, touch: 10, crowd: 14, wait: 1.6, fuse: 0.3, blast: 'mine' },
    snare:  { name: '捕獲罠', desc: 'まわりの敵をまとめて縛る。縛った敵は受けるダメージ1.6倍', trap: true, cost: 9, cd: 1.2, max: 4, arm: 0.5, touch: 10, crowd: 14, wait: 1.6, fuse: 0.2, r: 68, hold: 4.5, weak: 1.6 },
    turret: { name: '自動砲台', wrap: '自動|砲台', desc: 'しばらくの間、近くの敵を撃ち続ける', trap: true, cost: 18, cd: 3, max: 2, life: 18, range: 100, dmg: 15, rate: 0.24 },
    // need は使うのに必要な防衛施設のLv
    decoy:  { name: 'おとり装置', wrap: 'おとり|装置', desc: 'せまい範囲の敵を長めに引きつける。かじられると早く壊れる', trap: true, need: 1, cost: 14, cd: 8, max: 1, life: 14, radius: 120, haste: 1.15, bite: .06 },
    pfence: { name: '携帯電気柵', wrap: '携帯|電気柵', desc: '向いている方向をふさぐ電気柵を張る', trap: true, need: 2, cost: 16, cd: 4, max: 2, life: 15, len: 64, dps: 26, slow: .35, self: 0 },
  },

  // ---- 拠点。施設の建設・強化は資材、中の強化は res で払う。強化は施設Lv×linesPerLv 段階まで
  plot: { x: 284, y: 214, c: 11, r: 5, s: 24 }, baseLamps: [[262, 222], [572, 222], [262, 356], [572, 356]],
  startRes: { mat: 40, part: 0, data: 0 }, facMax: 5, linesPerLv: 2, facCost: [30, 80, 170, 300, 480],
  facilities: { // cost は [最初の値段, 1段階ごとに増える値段]、fmt の # に合計の効果が入る
    shop: { name: '武器工房', desc: '武器の威力を上げる', res: 'part', lines: [
      { id: 'w_shotgun', name: 'ショットガン', weapon: 'shotgun', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] }, { id: 'w_flame', name: '火炎放射器', weapon: 'flame', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] },
      { id: 'w_rocket', name: 'ロケットランチャー', weapon: 'rocket', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] }, { id: 'w_tesla', name: '電撃銃', weapon: 'tesla', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] },
      { id: 'w_magnet', name: '磁力銃', weapon: 'magnet', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] }, { id: 'w_freeze', name: '冷凍銃', weapon: 'freeze', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] }] },
    barracks: { name: '宿舎', desc: '仲間をふやす。戦えるのは1人', res: 'mat', chars: true, lines: [
      { id: 'foot', name: '移動の速さ', stat: 'speed', per: .01, pct: 1, fmt: '+#%', max: 10, cost: [20, 14] }, { id: 'study', name: 'もらえる経験値', stat: 'xp', per: .02, pct: 1, fmt: '+#%', max: 10, cost: [20, 14] }] },
    medic: { name: '医療施設', desc: 'HPと回復を強くする', res: 'mat', lines: [
      { id: 'hp', name: '最大HP', stat: 'hpMax', per: 6, fmt: '+#', max: 10, cost: [20, 16] }, { id: 'heal', name: 'レベルアップ時の回復', stat: 'lvHeal', per: 1.5, fmt: '+#', max: 10, cost: [20, 16] }] },
    lab: { name: '研究所', desc: '罠とサイレンを強くする', res: 'data', lines: [
      { id: 'trap', name: '罠とギミックの威力', stat: 'trap', per: .05, pct: 1, fmt: '+#%', max: 10, cost: [8, 7] }, { id: 'siren', name: 'サイレンの範囲と時間', stat: 'siren', per: .04, pct: 1, fmt: '+#%', max: 10, cost: [8, 7] }, { id: 'iron', name: '出撃時の鉄', stat: 'iron', per: 4, fmt: '+#', max: 10, cost: [6, 5] }] },
    defense: { name: '防衛施設', desc: '新しい装置を使えるようにする', res: 'data', unlocks: ['decoy', 'pfence'], lines: [
      { id: 'refill', name: '缶の補充の速さ', stat: 'refill', per: .06, pct: 1, fmt: '+#%', max: 10, cost: [8, 7] }] },
  },
  // 戦闘の報酬。評価（rank）とステージの倍率（stages の reward）がかかる
  rewards: { matPerKill: .15, partPerGiant: 1, partPerLv: 1, dataPerTrapKill: .03, dataPerBest: .2, boss: { mat: 40, part: 15, data: 15 }, rank: { S: 1.5, A: 1.25, B: 1, C: .8 } },

  // ---- ステージに最初からあるもの。shoot:true は「起爆」で撃てる、solid は体がぶつかる
  gimmicks: {
    barrel: { name: 'ドラム缶', r: 6, solid: true, shoot: true, respawn: 15, blast: 'barrel' },
    gas:    { name: 'ガスタンク', r: 7, solid: true, shoot: true, respawn: 20, cloud: 'gas' },
    fence:  { name: '電気柵', dps: 24, slow: 0.4, self: 3 },
    spikes: { name: 'トゲ床', w: 44, h: 30, cycle: 2.6, up: 0.7, dmg: 24, hold: 0.7, self: 9, flat: true },
    train:  { name: '列車', every: 22, first: 12, warn: 3.2, speed: 640, len: 400, half: 20, dmg: 240, self: 35, flat: true },
  },
  shootRange: 130,
  clouds: { gas: { r: 58, life: 8, dps: 7, slow: 0.55, arm: 0.35, blast: 'gas' }, acid: { r: 34, life: 7, dps: 4, slow: 0.8, arm: 0.35, blast: 'acid', self: 5 } },

  // ---- 爆発。src は撃破の数え方、chain:false は誘爆させない
  blasts: {
    barrel: { r: 50, dmg: 110, self: 15, push: 170, puffs: 26, shake: 7 },
    mine:   { r: 60, dmg: 125, self: 8,  push: 160, puffs: 22, shake: 6 },
    gas:    { r: 66, dmg: 130, self: 18, push: 150, puffs: 34, shake: 9 },
    acid:   { r: 46, dmg: 120, self: 12, push: 130, puffs: 18, shake: 5 },
    abomb:  { r: 58, dmg: 115, self: 6, push: 160, puffs: 24, shake: 7 },
    gate:   { r: 60, dmg: 160, self: 0, push: 200, puffs: 26, shake: 9 },
    boss:   { r: 78, dmg: 400, self: 0,  push: 230, puffs: 26, shake: 9 },
    rocket: { r: 32, dmg: 76,  self: 0,  push: 120, puffs: 11, shake: 3, src: 'gun', chain: false },
  },
  chain: { delay: 0.14, reach: 1.15 },   // 誘爆までの間と、爆風の届く倍率

  // ---- 戦闘中の強化（経験値がたまると3つ出る）。add は足し算、mul は掛け算でステータス G.s に効く
  xp: { base: 10, step: 11 },
  stats: { dmg: 1, rate: 1, range: 1, trap: 1, blast: 1, speed: 1, hpMax: 100, cdr: 1, siren: 1, scrap: 1, slots: 0, armor: 1, lvHeal: 0, iron: 0, refill: 1, xp: 1 },
  upgrades: [
    { id: 'dmg',   name: '火力',     desc: '武器の威力 +25%', icon: 'weapon', max: 5, add: { dmg: .25 } },
    { id: 'rate',  name: '早撃ち',   desc: '武器の連射 +18%', icon: 'weapon', max: 5, add: { rate: .18 } },
    { id: 'range', name: '長射程',   desc: '武器の射程 +15%', icon: 'weapon', max: 3, add: { range: .15 } },
    { id: 'trap',  name: '罠強化',   desc: '罠とギミックの威力 +25%', icon: 'mine', max: 5, add: { trap: .25 } },
    { id: 'blast', name: '爆風拡大', desc: '爆発の範囲 +12%', icon: 'boom', max: 5, add: { blast: .12 } },
    { id: 'slots', name: '仕掛け上手', desc: '罠を置ける数 +1、待ち時間 −15%', icon: 'snare', max: 3, add: { slots: 1 }, mul: { cdr: .85 } },
    { id: 'siren', name: '大音量',   desc: 'サイレンの範囲と時間 +20%', icon: 'siren', max: 3, add: { siren: .2 } },
    { id: 'speed', name: '俊敏',     desc: '移動の速さ +8%', icon: 'boot', max: 4, add: { speed: .08 } },
    { id: 'hp',    name: '体力増強', desc: '最大HP +25、25回復', icon: 'heart', max: 4, add: { hpMax: 25 }, heal: 25 },
    { id: 'armor', name: '防護服',   desc: '受けるダメージ −12%', icon: 'heart', max: 3, mul: { armor: .88 } },
    { id: 'scrap', name: '回収術',   desc: '拾う鉄 +40%', icon: 'scrap', max: 3, add: { scrap: .4 } },
    { id: 'heal',  name: '応急手当', desc: 'HPを45回復', icon: 'heart', max: 99, heal: 45, needHurt: true },
  ],

  // ---- 難易度。前の難易度でそのステージのボスを倒すと開く。hp・boss は敵とボスの体力、dmg は受けるダメージ、mix は俊足型と巨体型の割合、gap はボスの攻撃の間
  difficulties: [
    { name: 'ふつう', hp: 1, rate: 1, speed: 1, dmg: 1, boss: 1, mix: 1, gap: 1, reward: 1 },
    { name: 'むずかしい', hp: 1.4, rate: 1.12, speed: 1.1, dmg: 1.6, boss: 1.15, mix: 1.3, gap: .88, reward: 1.5 },
    { name: '地獄', hp: 1.9, rate: 1.25, speed: 1.2, dmg: 2.5, boss: 1.4, mix: 1.7, gap: .75, reward: 2.2, night: 'rgba(58,4,20,.58)' },
    // エンドレス：最終ステージをクリアすると全ステージで開く。敵は grow 秒ごとに最初の強さぶんずつ強くなり、ボスは bossEvery 秒ごとに来る。★はなし
    { name: 'エンドレス', endless: true, hp: 1, rate: 1, speed: 1, dmg: 1, boss: .8, mix: 1.2, gap: 1, reward: 1.2, grow: 200, bossAt: 90, bossEvery: 70, ranks: [[480, 'S'], [300, 'A'], [180, 'B']] },
  ],
  // ---- ★の課題（ステージの missions）。test は things.js の MISSION_TEST の名前。はじめて達成すると starGift×難易度の報酬
  starGift: { mat: 30, part: 10, data: 10 },

  // ---- 出現。rate は1秒あたりの数（間はなめらかにつなぐ）。rush は一方向から来る大群
  maxZombies: 240,
  rate: [[0, 1.4], [30, 2.0], [60, 3.0], [120, 4.8], [165, 6.5], [180, 6.5]],
  rushes: [{ t: 35, n: 30 }, { t: 75, n: 45 }, { t: 115, n: 60 }, { t: 155, n: 45 }],

  // ---- 探索ステージの共通の数値。slow は荷物1つごとに遅くなる割合、time をすぎると大群が来る、gateR は関門に効く距離
  town: { time: 300, slow: .011, slowMax: .42, exitR: 34, exitWait: 3, gateR: 84, surge: 2.4, ranks: [[34, 'S'], [22, 'A'], [10, 'B']], matPerKill: .05 },

  // ---- ステージ。gims は [種類, x, y, 追加の設定]、mix は [開始秒, 種類, 出る割合]
  stages: [
    {
      id: 'cross', name: '夜の交差点', desc: 'ドラム缶が多い。連鎖の基本を覚えるステージ', missions: [['boss', 1, 'ボスを倒す'], ['chain', 5, '5連鎖する'], ['hp', 50, 'HP半分以上でクリア']], level: 1, reward: 1, boss: 'brute', start: [416, 300], night: 'rgba(10,8,38,.62)', rate: 1,
      mix: [[45, 'fast', .12], [100, 'fast', .2], [70, 'giant', .015], [130, 'giant', .025]],
      gims: [
        ['barrel', 196, 250], ['barrel', 232, 262], ['barrel', 268, 250], ['barrel', 560, 250], ['barrel', 596, 262], ['barrel', 632, 250], ['barrel', 668, 262],
        ['barrel', 398, 108], ['barrel', 434, 122], ['barrel', 404, 148], ['barrel', 396, 408], ['barrel', 434, 420],
        ['barrel', 120, 110], ['barrel', 156, 122], ['barrel', 700, 400], ['barrel', 736, 412],
        ['spikes', 310, 232], ['spikes', 522, 296],
      ],
      lamps: [[330, 186], [502, 186], [330, 338], [502, 338], [120, 186], [712, 186], [120, 338], [712, 338]],
    },
    {
      id: 'factory', name: '化学工場', desc: 'ガスを広げて引火。電気柵の裏も安全地帯', missions: [['boss', 1, 'ボスを倒す'], ['gas', 40, 'ガスで合計40体倒す'], ['hp', 50, 'HP半分以上でクリア']], level: 2, reward: 1.25, boss: 'toxic', start: [416, 270], night: 'rgba(4,20,34,.60)', rate: 0.80,
      mix: [[25, 'fast', .15], [90, 'fast', .22], [50, 'giant', .02], [120, 'giant', .035]],
      gims: [
        ['gas', 200, 150], ['gas', 632, 150], ['gas', 200, 380], ['gas', 632, 380], ['gas', 416, 92], ['gas', 416, 440],
        ['barrel', 246, 168], ['barrel', 586, 168], ['barrel', 246, 362], ['barrel', 586, 362], ['barrel', 372, 104], ['barrel', 460, 428], ['barrel', 90, 264], ['barrel', 742, 264],
        ['fence', 316, 196, { len: 72 }], ['fence', 444, 196, { len: 72 }], ['fence', 316, 340, { len: 72 }], ['fence', 444, 340, { len: 72 }], ['fence', 296, 222, { len: 92, v: true }], ['fence', 536, 222, { len: 92, v: true }],
        ['spikes', 416, 196], ['spikes', 416, 340], ['spikes', 140, 264], ['spikes', 692, 264],
      ],
      lamps: [[150, 120], [664, 120], [150, 430], [664, 430], [330, 280], [488, 280]],
    },
    {
      id: 'subway', name: '地下鉄ホーム', desc: '線路に集めて、列車でまとめてひく', missions: [['boss', 1, 'ボスを倒す'], ['train', 100, '列車で合計100体倒す'], ['best', 50, '一度に50体倒す']], level: 3, reward: 1.5, boss: 'master', start: [416, 340], night: 'rgba(16,8,30,.60)', rate: 1.40,
      mix: [[20, 'fast', .18], [80, 'fast', .28], [45, 'giant', .025], [110, 'giant', .04]],
      gims: [
        ['train', 0, 176], ['train', 0, 384, { offset: 11, back: true }],
        ['barrel', 236, 262], ['barrel', 272, 274], ['barrel', 308, 262], ['barrel', 524, 262], ['barrel', 560, 274], ['barrel', 596, 262], ['barrel', 160, 84], ['barrel', 196, 96], ['barrel', 640, 468], ['barrel', 676, 456],
        ['gas', 416, 250], ['gas', 100, 290], ['gas', 732, 290], ['gas', 560, 90],
        ['fence', 130, 236, { len: 80 }], ['fence', 622, 236, { len: 80 }], ['fence', 130, 326, { len: 80 }], ['fence', 622, 326, { len: 80 }],
        ['spikes', 350, 320], ['spikes', 482, 320],
      ],
      lamps: [[200, 300], [340, 300], [476, 300], [616, 300], [300, 110], [520, 110], [300, 470], [520, 470]],
    },
    { // 最終ステージ。final：ほかの全ステージのボスを倒すと開く。time・bossAt はこのステージだけの長さ
      id: 'final', final: true, name: '感染の巣', desc: '最終ステージ。今までの罠がすべてそろう', missions: [['boss', 1, 'ボスを倒す'], ['best', 40, '一度に40体倒す'], ['hp', 50, 'HP半分以上でクリア']], level: 4, reward: 2, boss: 'mother', bossPos: [416, 196], time: 240, bossAt: 110, start: [416, 300], night: 'rgba(34,4,34,.60)', rate: .85,
      mix: [[20, 'fast', .18], [80, 'fast', .26], [40, 'giant', .025], [110, 'giant', .035]],
      gims: [
        ['train', 0, 424],
        ['barrel', 216, 220], ['barrel', 252, 232], ['barrel', 288, 220], ['barrel', 544, 220], ['barrel', 580, 232], ['barrel', 616, 220], ['barrel', 398, 336], ['barrel', 434, 346], ['barrel', 104, 300], ['barrel', 728, 300], ['barrel', 236, 372], ['barrel', 596, 372],
        ['gas', 150, 140], ['gas', 682, 140], ['gas', 316, 318], ['gas', 516, 318],
        ['fence', 172, 288, { len: 76 }], ['fence', 584, 288, { len: 76 }], ['fence', 300, 112, { len: 80, v: true }], ['fence', 532, 112, { len: 80, v: true }],
        ['spikes', 340, 276], ['spikes', 492, 276],
      ],
      lamps: [[180, 190], [652, 190], [350, 380], [482, 380], [120, 478], [712, 478], [90, 90], [742, 90]],
    },
    { // 探索ステージ。動きは town.js。map の単位はマス（32ドット）：walls・gates は [x, y, 幅, 高さ]、gates の最後は壊すのに必要な数、sleep は眠っている群れ [x, y, 数, 巨体の数]
      id: 'town', explore: true, w: 1664, h: 1024, name: '廃墟の街', desc: '探索。物資を集めて脱出する。関門は群れを連れてきて爆破しよう', missions: [['haul', 10, '荷物10以上で脱出'], ['gates', 3, '関門を3つ開ける'], ['haul', 34, '荷物34以上で脱出']], level: 2, reward: 1, start: [112, 912], night: 'rgba(10,10,40,.60)', rate: .34,
      mix: [[0, 'fast', .1], [120, 'fast', .18], [90, 'giant', .02], [240, 'giant', .04]],
      map: {
        walls: [[6, 5, 4, 8], [12, 5, 3, 8], [20, 5, 3, 3], [35, 5, 11, 1], [35, 12, 4, 1], [43, 12, 3, 1], [35, 6, 1, 6], [45, 6, 1, 6], [6, 18, 9, 1], [6, 25, 9, 1], [6, 19, 1, 6], [14, 19, 1, 1], [14, 24, 1, 1], [20, 18, 4, 8], [26, 18, 4, 3], [26, 23, 4, 3], [35, 18, 5, 8], [43, 18, 3, 8], [40, 25, 3, 1], [35, 26, 1, 6]],
        gates: [[14, 20, 1, 4, 16], [39, 12, 4, 1, 22], [46, 21, 6, 1, 28]],
        exits: [[3.5, 28.5], [40, 28.5]], lootN: 17,
        loot: [[2, 2], [8, 2.5], [11, 8], [17, 6], [21, 10], [27, 7], [28, 11], [32, 3], [32, 10], [40, 2.5], [48, 3], [48.5, 9], [44, 15], [36, 15], [25, 15], [10, 15], [3, 10], [3, 20], [17, 27], [24.5, 20], [28, 21.8], [24, 29], [32, 28], [32, 20], [41, 20], [41.5, 23.5]],
        big: [[8.5, 20.5], [8.5, 23.5], [11, 22], [38, 7.5], [40.5, 7.5], [43, 7.5], [48, 24], [48.5, 29], [44, 29.5], [38, 27.5]],
        sleep: [[17, 9, 11], [25, 9, 14], [32, 15, 12], [10, 15, 9], [28, 28, 11], [48, 9, 13], [41, 15, 11], [32, 22, 9], [10, 3, 8], [38, 3, 8], [40.5, 9.5, 9, 1], [9, 22, 7], [48, 26, 13, 2]],
      },
      gims: [
        ['barrel', 516, 616], ['barrel', 548, 640], ['barrel', 516, 812], ['barrel', 584, 716], ['gas', 604, 660], // 関門1（店）の前
        ['barrel', 1196, 440], ['barrel', 1232, 456], ['barrel', 1400, 440], ['barrel', 1316, 500], ['barrel', 1364, 456], ['gas', 1280, 452], // 関門2（倉庫）の前
        ['barrel', 1492, 600], ['barrel', 1528, 612], ['barrel', 1628, 600], ['barrel', 1592, 612], ['barrel', 1560, 560], ['gas', 1500, 540], // 関門3（港）の前
        ['barrel', 760, 260], ['barrel', 796, 272], ['barrel', 832, 260], ['gas', 720, 360], ['barrel', 90, 520], ['barrel', 126, 532], ['barrel', 1040, 120], ['barrel', 1076, 108], ['barrel', 860, 900], ['barrel', 896, 912], ['barrel', 1010, 700], ['barrel', 330, 80],
        ['spikes', 560, 480], ['spikes', 1040, 480], ['spikes', 1330, 540], ['fence', 980, 330, { len: 90 }], ['fence', 1500, 250, { len: 90 }], ['fence', 500, 300, { len: 90 }],
      ],
      lamps: [[180, 850], [180, 560], [180, 150], [500, 420], [620, 560], [500, 850], [600, 130], [780, 420], [980, 560], [1100, 420], [1100, 850], [980, 170], [1270, 560], [1450, 420], [1480, 150], [1610, 480], [1480, 900], [1180, 940], [800, 850], [250, 740], [1290, 230]],
    },
  ],
};
