'use strict';
// ゾンドカン の数値表。武器・罠・敵・ステージ・強化を増やすときは、まずここに足す。
// 動き（ロジック）が必要なものは things.js の同じ名前の所に足す。長さはドット、時間は秒。
const DATA = {
  world: { w: 832, h: 512, pad: 28 },
  runTime: 180,

  player: { hp: 100, speed: 66, r: 5, iframe: 0.35, scrap: 24, scrapMax: 99 },

  // ---- 武器（自動攻撃）
  // tag＝カードに出す一言、good＝使いどころ、power＝[1体への強さ, 群れへの強さ, 射程]（5段。画面の目安）
  weapons: {
    shotgun: { name: 'ショットガン', wrap: 'ショット|ガン', tag: '押し返す', good: '最初の1本に。囲まれにくい', power: [2, 2, 2], desc: '近くの敵をまとめて撃ち、押し返す', range: 74, arc: 0.40, dmg: 15, maxHit: 4, cd: 0.85, knock: 90 },
    flame:   { name: '火炎放射器', wrap: '火炎|放射器', tag: '燃やす', good: '群れをまとめて削る', power: [3, 5, 2], desc: '焼き続ける。火は敵から敵へ燃え移り、地面も燃える', range: 76, arc: 0.36, dmg: 2.2, maxHit: 8, cd: 0.1, burn: 2.5, burnDps: 9, spread: 12, trail: .45 },
    rocket:  { name: 'ロケット砲', wrap: 'ロケット|砲', tag: '爆発', good: '遠くから撃つ。かたい敵やボスにも', power: [4, 4, 5], desc: '遅いが強力な範囲爆発。ドラム缶は誘爆しない', range: 150, cd: 1.95, speed: 210, minRange: 34, blast: 'rocket' },
    tesla:   { name: '電撃銃', tag: 'しびれ', good: '敵の足を止めるので、逃げやすい', power: [2, 3, 3], desc: '敵から敵へ電撃が飛び移り、しびれさせる', range: 92, dmg: 17, cd: 1.0, jumps: 5, jump: 38, stun: 0.45 },
    // need は使うのに必要な武器工房のLv
    magnet:  { name: '磁力銃', need: 2, tag: '集める', good: '固めてから、罠や爆発で倒す', power: [1, 2, 4], desc: '当たった場所に、まわりの敵を引き寄せてかためる', range: 105, dmg: 11, cd: 1.15, pull: 62 },
    freeze:  { name: '冷凍銃', need: 3, tag: '凍らせる', good: '止めてから、爆発で大ダメージ', power: [2, 3, 2], desc: '当て続けると凍って止まる。凍った敵は受けるダメージ1.5倍', range: 76, arc: 0.36, dmg: 2.1, maxHit: 8, cd: 0.12, cold: .17, hold: 1.8, weak: 1.5 },
  },

  // ---- キャラ。add は基本ステータスに足す。lure は「おびき寄せる道具」（places の lure:true のもの）。need は宿舎のLv、cost は仲間にする資源
  chars: {
    soldier:  { name: '兵士', tag: '武器が強い', lure: 'siren', desc: '武器の威力 +10%', add: { dmg: .1 } },
    engineer: { name: 'エンジニア', tag: '罠が強い', lure: 'rcar', desc: '罠の威力 +15%、置ける数 +1', add: { trap: .15, slots: 1 }, need: 1, cost: ['data', 60] },
    medic:    { name: '医療兵', tag: 'HPが多い', lure: 'beacon', desc: '最大HP +20、レベルアップのたびに4回復', add: { hpMax: 20, lvHeal: 4 }, need: 2, cost: ['mat', 200] },
    bomber:   { name: '爆破専門家', tag: '爆発が広い', lure: 'abomb', desc: '爆発の範囲 +15%、武器の威力 −10%', add: { blast: .15, dmg: -.1 }, need: 3, cost: ['part', 120] },
  },

  // ---- ゾンビ。xp は経験値、mass は吹き飛びにくさ
  zombies: {
    normal: { hp: 30,  speed: [23, 34], r: 4.5, dmg: 6,  atkCd: 0.8, scrap: 1, xp: 1, mass: 1 },
    fast:   { hp: 17,  speed: [52, 62], r: 4,   dmg: 5,  atkCd: 0.7, scrap: 1, xp: 1, mass: 0.8 },
    giant:  { hp: 260, speed: [17, 21], r: 9,   dmg: 16, atkCd: 1.1, scrap: 6, xp: 8, mass: 5 },
    // deaf：音の道具にだまされず、主人公だけを追う　burst：倒れると爆発（銃で倒すと pop の小爆発だけ）　scream：ためて叫び、眠りを起こして仲間を呼ぶ。cap は同時に出る数
    deaf:   { name: '耳なし', tip: '耳なしは「{lure}」にだまされない。引き離そう', hp: 70, speed: [16, 20], r: 4.8, dmg: 10, atkCd: .9, scrap: 2, xp: 2, mass: 1.6, deaf: true },
    shield: { name: '盾持ち', tip: '盾持ちは前からの弾をはじく。「{lure}」で背中を向けさせよう', hp: 60, speed: [19, 24], r: 5.2, dmg: 9, atkCd: .9, scrap: 2, xp: 2, mass: 1.8, shield: .12 }, // 前から来た銃の弾は shield 倍。罠・炎・背中・縛られている間はそのまま効く
    puff:   { name: 'ふくれ', tip: 'ふくれは罠で倒すと大爆発する', hp: 40, speed: [20, 24], r: 6, dmg: 7, atkCd: .9, scrap: 2, xp: 2, mass: 1.3, burst: ['puff', 'pop'], cap: 6 },
    scream: { name: '叫び屋', tip: '叫び屋は仲間を呼ぶ。叫ぶ前に倒そう', hp: 22, speed: [26, 30], r: 4.4, dmg: 5, atkCd: .8, scrap: 2, xp: 2, mass: 1, cap: 4, scream: { see: 140, wind: 1.2, wake: 240, call: 5 } },
  },

  // ---- ボス。gunMul は銃の効きにくさ、hold は縛られる時間の倍率、stunWeak は気絶中に受けるダメージの倍率、crash は突進で缶にぶつかったときのダメージ
  bossAt: 125, bossWarn: 4, bossRate: 0.7, // 出る時間と、出ている間のゾンビの湧く量
  bosses: {
    brute: { name: '暴走巨人', art: 'bossBrute', hint: '{crash}', hp: 2400, speed: [27, 27], r: 14, dmg: 14, atkCd: 1, mass: 40, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1, gap: [1.8, 3],
      moves: { charge: { wind: 1, time: 1, speed: 250, dmg: 24, stun: 3 }, slam: { wind: .85, r: 66, dmg: 20 } } },
    toxic: { name: '毒ぶくれ', art: 'bossToxic', hint: '吐いた毒ガスに引火させて焼き返そう', hp: 2100, weakTo: 'acid', speed: [22, 22], r: 15, dmg: 14, atkCd: 1, mass: 45, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1.1, gap: [1.6, 2.6],
      moves: { spit: { wind: .9, n: 3 }, slam: { wind: .85, r: 70, dmg: 20 }, charge: { wind: 1.15, time: .8, speed: 210, dmg: 22, stun: 3 } } },
    master: { name: '終電の車掌', art: 'bossMaster', hint: '「{lure}」で線路におびき出し、列車にひかせよう', hp: 3100, speed: [30, 30], r: 13, dmg: 14, atkCd: 1, mass: 40, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1, gap: [1.5, 2.6], train: 3, home: 'subway',
      moves: { charge: { wind: .85, time: .8, speed: 270, dmg: 22, stun: 2.6, times: 2 }, slam: { wind: .8, r: 62, dmg: 20 }, roar: { wind: .9, n: 14 } } },
    clown: { name: 'ピエロ団長', art: 'bossClown', hint: 'メリーゴーランドのそばに来たら、起爆で回そう', hp: 2700, speed: [34, 34], r: 14, dmg: 14, atkCd: 1, mass: 40, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1, gap: [1.5, 2.5], merry: 2.2, home: 'park',
      moves: { toss: { wind: 1.05, n: 4, r: 30, dmg: 18, c: ['#ff5a8a', '#ffd24a', '#ffffff'] }, charge: { wind: .95, time: .8, speed: 260, dmg: 22, stun: 2.8 }, roar: { wind: .9, n: 10 } } },
    yeti: { name: '雪男', art: 'bossYeti', hint: '「なだれ」の通り道におびき出そう', hp: 3300, speed: [25, 25], r: 15, dmg: 16, atkCd: 1, mass: 48, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1.1, gap: [1.6, 2.6], slide: 2.6, home: 'snow',
      moves: { toss: { wind: 1.1, n: 3, r: 36, dmg: 20, c: ['#a8c8ec', '#dcecff', '#ffffff'] }, slam: { wind: .9, r: 74, dmg: 22 }, charge: { wind: 1.1, time: .8, speed: 230, dmg: 24, stun: 3 } } },
    captain: { name: '幽霊船長', art: 'bossCaptain', hint: '大ダコの足が落ちる所へ、おびき出そう', hp: 2600, speed: [31, 31], r: 14, dmg: 15, atkCd: 1, mass: 42, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1, gap: [1.5, 2.5], tilt: 2.6, kraken: 1.6, home: 'ship',
      moves: { toss: { wind: 1.1, n: 4, r: 34, dmg: 20, c: ['#2a2e3b', '#5a6478', '#c4ccda'] }, charge: { wind: .9, time: .8, speed: 265, dmg: 22, stun: 2.8 }, roar: { wind: .9, n: 12 } } },
    smith: { name: '炉の番人', art: 'bossSmith', hint: '大なべの下に来たら、起爆で溶けた鉄をかけよう', hp: 2600, weakTo: 'molten', speed: [23, 23], r: 15, dmg: 17, atkCd: 1, mass: 50, scrap: 20, xp: 0, gunMul: .5, hold: .4, stunWeak: 1.7, crash: 170, rest: 1.1, gap: [1.6, 2.6], home: 'forge',
      moves: { slam: { wind: .9, r: 76, dmg: 22 }, toss: { wind: 1.05, n: 4, r: 32, dmg: 19, c: ['#e2481a', '#ffb03a', '#fff6c0'] }, charge: { wind: 1.05, time: .8, speed: 235, dmg: 24, stun: 3 } } },
    // 大ボス。phases は残りHPの割合（at）で使う攻撃が変わる。変わるときに主人公は heal 回復する。moves の数値は共通
    mother: { name: '感染の母', art: 'bossMother', tall: 82, hint: '{crash}', hp: 4000, weakTo: 'acid', speed: [20, 20], r: 20, dmg: 16, atkCd: 1, mass: 80, scrap: 20, xp: 0, gunMul: .5, hold: .35, stunWeak: 1.7, crash: 260, rest: 1, gap: [1.4, 2.4], maw: 3, heal: 25,
      phases: [{ at: 1, moves: ['charge', 'roots', 'slam'] }, { at: .66, moves: ['spit', 'roots', 'slam'], n: 10, hint: '毒ガスに引火させて焼き返そう' }, { at: .33, moves: ['charge', 'roots', 'spit', 'roar'], n: 14, hint: 'あと少し！ 開いた大口のそばへ、おびき出そう' }],
      moves: { charge: { wind: 1.1, time: .9, speed: 230, dmg: 24, stun: 3 }, slam: { wind: .9, r: 84, dmg: 22 }, spit: { wind: .9, n: 4 }, roar: { wind: .9, n: 10 }, roots: { wind: .95, time: .7, n: 7, r: 17, dmg: 14 } } },
  },

  // ---- 自分で置くもの。サイレンは必ず持ち、罠は出撃前に2つ選ぶ
  // 踏む罠は、踏まれてから crowd 体集まるか wait 秒たつと、fuse 秒後に発動する（先頭の1体で使い切らないため）
  trapSlots: 2,
  places: {
    siren:  { name: 'サイレン', lure: true, use: 'に置こう', desc: '広い範囲の敵を集める', cost: 0, cd: 10, max: 1, life: 6, radius: 240, haste: 1.45 },
    rcar:   { name: 'ラジコン', lure: true, use: 'へ走らせよう', desc: '進んでいる方向へ走り、敵を引き連れる。3秒走るか、ドラム缶などに近づくと止まる', cost: 0, cd: 10, max: 1, life: 7, radius: 230, haste: 1.6, speed: 38, run: 3 },
    beacon: { name: '救護灯', lure: true, use: 'に置こう', desc: '敵を集める。そばにいるとHPが回復する', cost: 0, cd: 11, max: 1, life: 6, radius: 225, haste: 1.45, heal: 3, healR: 46 },
    abomb:  { name: '音響爆弾', wrap: '音響|爆弾', lure: true, use: 'へ投げよう', desc: '前に投げる。敵を集めたあと爆発する', cost: 0, cd: 9, max: 1, life: 5.4, radius: 225, haste: 1.6, toss: 62, blast: 'abomb' },
    mine:   { name: '地雷', tag: '爆発', desc: '踏んだ敵を爆破。ドラム缶とも誘爆する。自分にも当たる', trap: true, cost: 8, cd: 0.8, max: 5, arm: 0.5, touch: 10, crowd: 14, wait: 1.6, fuse: 0.3, blast: 'mine' },
    snare:  { name: '捕獲罠', tag: '縛る', desc: 'まわりの敵を4.5秒まとめて縛る。縛った敵は受けるダメージ1.6倍なので、そこを爆破しよう', trap: true, cost: 9, cd: 1.2, max: 4, arm: 0.5, touch: 10, crowd: 14, wait: 1.6, fuse: 0.2, r: 68, hold: 4.5, weak: 1.6 },
    turret: { name: '自動砲台', tag: '撃つ', wrap: '自動|砲台', desc: '15秒間、近くの敵を撃ち続ける', trap: true, cost: 21, cd: 4, max: 2, life: 15, range: 100, dmg: 15, rate: 0.24 },
    // need は使うのに必要な防衛施設のLv
    decoy:  { name: 'おとり装置', tag: 'おとり', wrap: 'おとり|装置', desc: '13秒間、敵を引きつけ、壊れるときに大爆発する', trap: true, need: 1, cost: 12, cd: 7, max: 1, life: 13, radius: 150, haste: 1.3, bite: .05, blast: 'decoy' },
    pfence: { name: '携帯電気柵', tag: 'しびれ', wrap: '携帯|電気柵', desc: '電気の柵を18秒張る。さわった敵は遅くなり、放電でしびれる', trap: true, need: 2, cost: 16, cd: 4, max: 2, life: 18, len: 84, dps: 34, slow: .25, self: 0, arcEvery: 1.6, arcR: 46, arcN: 5, arcDmg: 30, stun: .5 },
  },

  // ---- 拠点。施設の建設・強化は資材、中の強化は res で払う。強化は施設Lv×linesPerLv 段階まで
  camp: [ // 拠点の段階。集めた★がこの数になると育つ（絵は camp.js）
    { star: 0, name: '荒れ地の野営地' }, { star: 3, name: '小さな集落' }, { star: 8, name: '石だたみの広場' }, { star: 15, name: '花の広場' },
    { star: 25, name: '灯りの街' }, { star: 40, name: 'お祭りの街' }, { star: 60, name: '黄金の街' },
  ],
  plot: { x: 284, y: 214, c: 11, r: 5, s: 24 }, baseLamps: [[262, 222], [572, 222], [262, 356], [572, 356]],
  firstMat: 30, firstRuns: 3, startRes: { mat: 40, part: 6, data: 0 }, facMax: 5, linesPerLv: 2, facCost: [30, 80, 170, 300, 480],
  facilities: { // cost は [最初の値段, 1段階ごとに増える値段]、fmt の # に合計の効果が入る
    shop: { name: '武器工房', use: '武器を強く', desc: '武器の威力を上げる', res: 'part', lines: [
      { id: 'w_shotgun', name: 'ショットガン', weapon: 'shotgun', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] }, { id: 'w_flame', name: '火炎放射器', weapon: 'flame', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] },
      { id: 'w_rocket', name: 'ロケット砲', weapon: 'rocket', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] }, { id: 'w_tesla', name: '電撃銃', weapon: 'tesla', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] },
      { id: 'w_magnet', name: '磁力銃', weapon: 'magnet', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] }, { id: 'w_freeze', name: '冷凍銃', weapon: 'freeze', stat: 'dmg', per: .06, pct: 1, fmt: '威力 +#%', max: 10, cost: [6, 5] }] },
    barracks: { name: '宿舎', use: '仲間をふやす', desc: '仲間をふやす。出撃できるのは1人', res: 'mat', chars: true, lines: [
      { id: 'foot', name: '移動の速さ', stat: 'speed', per: .01, pct: 1, fmt: '+#%', max: 10, cost: [20, 14] }, { id: 'study', name: 'もらえる経験値', stat: 'xp', per: .02, pct: 1, fmt: '+#%', max: 10, cost: [20, 14] }] },
    medic: { name: '医療施設', use: 'HPをふやす', desc: 'HPと回復をふやす', res: 'mat', lines: [
      { id: 'hp', name: '最大HP', stat: 'hpMax', per: 6, fmt: '+#', max: 10, cost: [20, 16] }, { id: 'heal', name: 'レベルアップ時の回復', stat: 'lvHeal', per: 1.5, fmt: '+#', max: 10, cost: [20, 16] }] },
    lab: { name: '研究所', use: '罠を強く', desc: '罠と、おびき寄せる道具を強くする', res: 'data', lines: [
      { id: 'trap', name: '罠と仕掛けの威力', stat: 'trap', per: .05, pct: 1, fmt: '+#%', max: 10, cost: [8, 7] }, { id: 'siren', name: 'おびき寄せる範囲と時間', stat: 'siren', per: .04, pct: 1, fmt: '+#%', max: 10, cost: [8, 7] }, { id: 'iron', name: '出撃時の鉄', stat: 'iron', per: 4, fmt: '+#', max: 10, cost: [6, 5] }] },
    defense: { name: '防衛施設', use: '新しい罠', desc: '新しい装置の解放と、固定の罠の強化', res: 'data', unlocks: ['decoy', 'pfence'], lines: [
      { id: 'refill', name: '缶の補充の速さ', stat: 'refill', per: .06, pct: 1, fmt: '+#%', max: 10, cost: [8, 7] },
      // 固定の罠の強化。gim＝罠の名前、view＝画面に出す伸び（fixTraps の up に合わせる）、tip＝Lv5の特別な効果。1段ごとの伸びは fixTraps の up
      ...[['barrel', 'ドラム缶', 'mat', '威力', 10, 'Lv5で2回爆発する'], ['gas', 'ガスタンク', 'part', '威力', 10, 'Lv5でガスが猛毒になる'], ['fence', '電気柵', 'part', '威力', 15, 'Lv5で敵がしびれて止まる'], ['spikes', 'トゲ床', 'mat', '威力', 20, 'Lv5で飛び出す回数が2倍'], ['ice', '冷凍タンク', 'mat', '範囲', 5, 'Lv5で凍った敵がさらにもろくなる'], ['jet', '火炎噴射機', 'part', '威力', 12, 'Lv5で休む時間が半分'], ['magnet', '大磁石', 'part', '範囲', 6, 'Lv5で最後に爆発する']].map(([gim, name, res, what, view, tip]) => ({ id: 'g_' + gim, gim, name, res, tip, stat: 'g_' + gim, per: 1, view, fmt: what + ' +#%', max: 5, cost: res === 'mat' ? [30, 35] : [12, 14] }))] },
  },
  // 戦闘の報酬。評価（rank）とステージの倍率（stages の reward）がかかる
  rewards: { matPerKill: .15, partPerGiant: 1, partPerLv: 1, dataPerTrapKill: .03, dataPerBest: .2, boss: { mat: 40, part: 15, data: 15 }, rank: { S: 1.5, A: 1.25, B: 1, C: .8 } },

  // ---- ステージに最初からあるもの。shoot:true は「起爆」で撃てる、solid は体がぶつかる
  gimmicks: {
    barrel: { name: 'ドラム缶', r: 6, solid: true, shoot: true, respawn: 15, blast: 'barrel' },
    gas:    { name: 'ガスタンク', r: 7, solid: true, shoot: true, respawn: 20, cloud: 'gas' },
    fence:  { name: '電気柵', dps: 30, slow: 0.3, self: 3, arcEvery: 2.4, arcR: 40, arcN: 4, arcDmg: 26, stun: .4 },
    spikes: { name: 'トゲ床', w: 44, h: 30, cycle: 2.6, up: 0.7, dmg: 24, hold: 0.7, self: 9, flat: true },
    train:  { name: '列車', first: 12, warn: 3.2, speed: 640, len: 400, half: 20, dmg: 240, self: 35, flat: true },
    tanker: { name: 'タンクローリー', r: 14, shoot: true, blast: 'tanker', speed: 210, stay: 9, radius: 200, haste: 1.4, dmg: 120, self: 14 },
    goldcan: { name: '金のドラム缶', r: 6, solid: true, shoot: true, respawn: 1e9, blast: 'gold' },
    bell:   { name: '非常ベル', shoot: true, respawn: 20, ring: 8, radius: 300, haste: 1.45 }, // 起爆ボタンで撃つと鳴り、群れを集める
    wreck:  { name: '壊れた車', r: 9, solid: true, shoot: true, respawn: 1e9, blast: 'wreck' },
    merry:  { name: 'メリーゴーランド', shoot: true, respawn: 16, run: 6, body: 34, hit: 56, radius: 230, haste: 1.4, dmg: 62 },
    slide:  { name: 'なだれ', r: 10, shoot: true, respawn: 18, warn: .7, speed: 330, len: 70, half: 50, dmg: 240, self: 28, flat: true },
    maw:    { name: '大口', warn: 2.6, open: 3.4, chew: .55, r: 122, bite: 27, pull: 108, dmg: 240, self: 24, me: 30, stun: 2.4, flat: true }, // 開くと吸いこんで食べ、食べた数だけ大きく爆発する
    ladle:  { name: '大なべ', shoot: true, respawn: 11, warn: .45, speed: 40, span: 120, flat: true }, // span＝左右に動く幅。起爆で真下に溶けた鉄を流す
    belt:   { name: 'コンベア', v: 26, half: 20, flat: true },
    ice:    { name: '冷凍タンク', r: 7, solid: true, shoot: true, respawn: 18, blast: 'ice', hold: 3, weak: 1.5 },
    jet:    { name: '火炎噴射機', cycle: 4.6, on: 1.7, range: 88, arc: .42, dps: 48, burn: 2, burnDps: 12, spread: 9, self: 4 },
    magnet: { name: '大磁石', cycle: 9, on: 2.6, r: 8, radius: 105, pull: 62 },
  },
  // ---- 固定の罠の入れ替え（fixtrap.js）。w＝1つの重さ、gap＝となりとの間、need＝防衛施設のLv、up＝強化1段ごとの伸び
  fixRoom: [2, 2], // 重さの上限＝はじめの配置の重さ＋[0]＋[1]×防衛施設のLv
  fixTraps: {
    barrel: { w: 2, gap: 0, up: { dmg: .1, r: .04, wait: .05 }, desc: '起爆で爆発し、近くの缶へ連鎖する' },
    gas:    { w: 3, gap: 0, up: { dmg: .1, r: .04, wait: .05 }, desc: 'ガスを広げ、爆発や炎で大爆発する' },
    ice:    { w: 3, gap: 0, need: 1, up: { r: .05, hold: .3, wait: .05 }, desc: '起爆でまわりを凍らせ、もろくする' },
    spikes: { w: 3, gap: 48, up: { dmg: .2 }, desc: '決まった間隔でトゲが出て、足を止める' },
    fence:  { w: 4, gap: 70, up: { dps: .15 }, desc: '触れている敵を、しびれさせて削る' },
    jet:    { w: 5, gap: 70, need: 2, up: { dps: .12, r: .05 }, desc: '近くの敵へ、決まった間隔で炎を吹く' },
    magnet: { w: 6, gap: 90, need: 3, up: { r: .06, pull: .08 }, desc: 'まわりの敵を引き寄せて固める' },
  },
  shootRange: 130,
  clouds: { gas: { r: 58, life: 8, dps: 7, slow: 0.55, arm: 0.35, blast: 'gas' }, ember: { r: 26, life: 3, dps: 15, slow: 1, arm: 9 }, flame: { r: 14, life: 2.2, dps: 10, slow: .9, arm: 9, src: 'gun' }, molten: { r: 52, life: 6.5, dps: 60, slow: .5, arm: 9, self: 5 }, acid: { r: 34, life: 7, dps: 4, slow: 0.8, arm: 0.35, blast: 'acid', self: 5 } },

  // ---- 爆発。src は撃破の数え方、chain:false は誘爆させない
  blasts: {
    barrel: { r: 50, dmg: 110, self: 15, push: 170, puffs: 26, shake: 7 },
    mine:   { r: 60, dmg: 125, self: 8,  push: 160, puffs: 22, shake: 6 },
    gas:    { r: 66, dmg: 130, self: 18, push: 150, puffs: 34, shake: 9 },
    acid:   { r: 46, dmg: 120, self: 12, push: 130, puffs: 18, shake: 5 },
    abomb:  { r: 58, dmg: 115, self: 6, push: 160, puffs: 24, shake: 7 },
    puff:   { r: 44, dmg: 90, self: 10, push: 140, puffs: 18, shake: 5 },
    pop:    { r: 28, dmg: 40, self: 6, push: 90, puffs: 9, shake: 2, src: 'gun', chain: false },
    echo:   { r: 56, dmg: 115, self: 0, push: 160, puffs: 24, shake: 7 },
    decoy:  { r: 64, dmg: 130, self: 0,  push: 170, puffs: 24, shake: 6 }, // おとり装置が壊れるとき
    belch:  { r: 78, dmg: 150, self: 14, push: 210, puffs: 30, shake: 9 }, // 大口のげっぷ
    molten: { r: 58, dmg: 170, self: 18, push: 60, puffs: 16, shake: 7 },
    spark:  { r: 30, dmg: 60, self: 0, push: 90, puffs: 9, shake: 2 },
    tanker: { r: 92, dmg: 230, self: 20, push: 240, puffs: 36, shake: 11 },
    gold:   { r: 84, dmg: 220, self: 15, push: 220, puffs: 32, shake: 10 },
    fire:   { r: 36, dmg: 100, self: 8, push: 120, puffs: 8, shake: 3 },
    ice:    { r: 58, dmg: 24, self: 0, push: 20, puffs: 20, shake: 4 },
    magnet: { r: 46, dmg: 95, self: 0, push: 150, puffs: 18, shake: 6 },
    wreck:  { r: 62, dmg: 130, self: 18, push: 180, puffs: 30, shake: 9 },
    gate:   { r: 60, dmg: 160, self: 0, push: 200, puffs: 26, shake: 9 },
    boss:   { r: 78, dmg: 400, self: 0,  push: 230, puffs: 26, shake: 9 },
    rocket: { r: 32, dmg: 76,  self: 0,  push: 120, puffs: 11, shake: 3, src: 'gun', chain: false },
  },
  chain: { delay: 0.14, reach: 1.15 },   // 誘爆までの間と、爆風の届く倍率

  // ---- 戦闘中の強化（経験値がたまると3つ出る）。add は足し算、mul は掛け算でステータス G.s に効く
  xp: { base: 10, step: 11 },
  stats: { dmg: 1, rate: 1, range: 1, trap: 1, blast: 1, speed: 1, hpMax: 100, cdr: 1, siren: 1, scrap: 1, slots: 0, armor: 1, lvHeal: 0, iron: 0, refill: 1, xp: 1, echo: 0, twin: 0, spark: 0, pull: 0, vamp: 0, ember: 0, haste: 0, g_barrel: 0, g_gas: 0, g_fence: 0, g_spikes: 0, g_ice: 0, g_jet: 0, g_magnet: 0 },
  upgrades: [
    { id: 'dmg',   name: '火力',     desc: '武器の威力 +25%', icon: 'weapon', max: 5, add: { dmg: .25 } },
    { id: 'rate',  name: '早撃ち',   desc: '武器の連射 +18%', icon: 'weapon', max: 5, add: { rate: .18 } },
    { id: 'range', name: '長射程',   desc: '武器の射程 +15%', icon: 'weapon', max: 3, add: { range: .15 } },
    { id: 'trap',  name: '罠強化',   desc: '罠と、ステージの仕掛けの威力 +25%', icon: 'mine', max: 5, add: { trap: .25 } },
    { id: 'blast', name: '爆風拡大', desc: '爆発の範囲 +12%', icon: 'boom', max: 5, add: { blast: .12 } },
    { id: 'slots', name: '仕掛け上手', desc: 'どの罠も置ける数 +1、待ち時間 −15%', icon: 'snare', max: 3, add: { slots: 1 }, mul: { cdr: .85 } },
    { id: 'siren', name: '呼びよせ上手', desc: '「{lure}」の範囲と時間 +20%', icon: 'siren', max: 3, add: { siren: .2 } },
    { id: 'speed', name: '俊敏',     desc: '移動の速さ +8%', icon: 'boot', max: 4, add: { speed: .08 } },
    { id: 'hp',    name: '体力増強', desc: '最大HP +25、25回復', icon: 'heart', max: 4, add: { hpMax: 25 }, heal: 25 },
    { id: 'armor', name: '防護服',   desc: '受けるダメージ −12%', icon: 'heart', max: 3, mul: { armor: .88 } },
    { id: 'scrap', name: '回収術',   desc: '拾う鉄 +40%', icon: 'scrap', max: 3, add: { scrap: .4 } },
    { id: 'heal',  name: '応急手当', desc: 'HPを45回復', icon: 'heart', max: 99, heal: 45, needHurt: true },
  ],

  // ---- 特別カード。レベルが every の倍数のとき、ふつうの強化の代わりに出る。1回の出撃で各1枚。効果は game.js の explode・killZ・step。trap は、その罠を持っているときだけ出る
  specialEvery: 3,
  specials: [
    { id: 'echo',  name: '置きみやげ', desc: '「{lure}」が消えるとき大爆発する', icon: 'siren', add: { echo: 1 } },
    { id: 'twin',  name: '二段地雷', desc: '地雷が少しあとに、もう一度爆発する', icon: 'mine', add: { twin: 1 }, trap: 'mine' },
    { id: 'spark', name: '火種', desc: '罠で倒した敵が、ときどき爆発する', icon: 'boom', add: { spark: .12 } },
    { id: 'pull',  name: '引力', desc: '爆発が、敵を中心へ引き寄せる', icon: 'gas', add: { pull: 1 } },
    { id: 'vamp',  name: '大物食い', desc: '一度に15体以上倒すと、HPが10回復する', icon: 'heart', add: { vamp: 1 } },
    { id: 'ember', name: '残り火', desc: '爆発のあとが3秒間燃え続ける', icon: 'barrel', add: { ember: 1 } },
    { id: 'haste', name: '早業', desc: '一度に10体以上倒すと、道具の待ち時間が3秒ちぢむ', icon: 'boot', add: { haste: 1 } },
  ],

  // ---- 今日の任務（動きは daily.js）。mul・add＝主人公のステータス、mix＝敵の出方（ステージの mix に足す）、cap＝同時に出る数、rate＝敵の量、every＝特別カードが出る間隔、night・sight＝夜の色と自分の明かりの広さ、look＝その日だけの見た目
  daily: {
    times: 2, gift: { mat: 60, part: 20, data: 20 }, cycle: 10, // cycle＝ふだんのルールの数
    holidays: { '10-31': 'pumpkin', '12-24': 'present', '12-25': 'present' },
    rules: {
      puff:    { name: 'ふくれ大発生', desc: '罠で倒すと爆発する「ふくれ」がたくさん来る', mix: [[0, 'puff', .28]], cap: { puff: 14 } },
      fast:    { name: '全力疾走', desc: '足の速い敵ばかり。自分の足も2割速い', mix: [[0, 'fast', .42]], mul: { speed: 1.2 } },
      boom:    { name: '火薬の日', desc: '爆発が大きく強い。そのかわり敵も多い', mul: { blast: 1.35, trap: 1.35 }, rate: 1.1 },
      giant:   { name: '巨体の行進', desc: '巨体が次々に来る。部品をかせぐチャンス', mix: [[0, 'giant', .05], [60, 'giant', .08]], rate: .8 },
      cards:   { name: 'カード祭り', desc: 'レベルが上がるたびに特別カードが出る', every: 1, rate: 1.15 },
      nogun:   { name: '弾切れ', desc: '銃がほとんど効かない。罠と道具の待ち時間は半分', mul: { dmg: .35, cdr: .5, scrap: 1.5 }, add: { iron: 30 } },
      deaf:    { name: '静かな群れ', desc: 'おびき寄せられない「耳なし」が多い。銃の威力は1.5倍', mix: [[0, 'deaf', .25]], mul: { dmg: 1.5 } },
      dark:    { name: '停電', desc: 'まっ暗な夜。おびき寄せる道具は3割遠くまで届く', night: 'rgba(3,2,12,.88)', sight: .85, mul: { siren: 1.3 } },
      glass:   { name: '一発勝負', desc: '受けるダメージも、与えるダメージも1.6倍', mul: { armor: 1.6, dmg: 1.6, trap: 1.6 } },
      scream:  { name: '叫びの夜', desc: '仲間を呼ぶ「叫び屋」が多い。叫ぶ前に倒そう', mix: [[0, 'scream', .1]], cap: { scream: 7 } },
      present: { name: 'メリークリスマス', desc: 'プレゼント姿の「ふくれ」が大行進。爆発も大きい', holiday: true, mix: [[0, 'puff', .28]], cap: { puff: 14 }, mul: { blast: 1.15 }, look: { zombie: 'xmas', wear: 'santa', blast: 'xmas', boss: 'xmas', trap: 'xmas', chain: 'xmas', finish: 'xmas' } },
      pumpkin: { name: 'ハロウィンの夜', desc: 'かぼちゃの「ふくれ」と、魔女の「叫び屋」が来る', holiday: true, mix: [[0, 'puff', .2], [30, 'scream', .06]], cap: { puff: 12 }, look: { zombie: 'halloween', boss: 'halloween', trap: 'halloween', blast: 'kabocha' } },
    },
  },

  // ---- 着せかえ（見た目と音だけ。強さは変わらない）。何も書かなければ最初から使える。medal＝勲章の合計（銅銀金を1つずつ数える）、gold＝金の勲章の数で手に入る。all＝完全クリアした人だけ（skins.js の allClear）。pack＝お店のセットに入っている（medal もあれば、どちらでも手に入る）。動きは skins.js、絵は themes.js
  // そろい。1回でまとめて着せかえる組み合わせ。書いていない種類は「ふつう」になる
  sets: {
    normal: { name: 'ふつう', desc: '全部もとにもどす', on: {} },
    xmas: { name: 'クリスマス', desc: 'サンタとプレゼントの夜', on: { wear: 'santa', gun: 'snow', zombie: 'xmas', boss: 'xmas', trap: 'xmas', blast: 'xmas', chain: 'xmas', finish: 'xmas', base: 'xmas' } },
    halloween: { name: 'ハロウィン', desc: 'かぼちゃとコウモリの夜', on: { wear: 'mage', gun: 'dark', zombie: 'halloween', boss: 'halloween', trap: 'halloween', blast: 'kabocha', chain: 'neon', finish: 'hanabi', base: 'halloween' } },
    wafuu: { name: '和風', desc: '侍と武者と桜', on: { wear: 'samurai', gun: 'normal', zombie: 'kyonshi', boss: 'musha', trap: 'matsuri', blast: 'sakura', chain: 'fude', finish: 'sakura', base: 'sakura' } },
    natsu: { name: '夏祭り', desc: '浴衣と水でっぽうと花火', on: { wear: 'yukata', gun: 'water', zombie: 'summer', boss: 'summer', trap: 'matsuri', blast: 'hanabi', chain: 'fude', finish: 'hanabi', base: 'natsu' } },
    kawaii: { name: 'どうぶつランド', desc: '着ぐるみとお菓子とおもちゃ', on: { wear: 'panda', gun: 'candy', zombie: 'animal', boss: 'ou', trap: 'toy', blast: 'bubble', chain: 'pop', finish: 'kami', base: 'okashi' } },
    game: { name: 'レトロゲーム', desc: 'ロボットと金貨の世界', on: { wear: 'space', gun: 'retro', zombie: 'robo', boss: 'ou', trap: 'toy', blast: 'coin', chain: 'neon', finish: 'coin', base: 'neon' } },
    umi: { name: '海の冒険', desc: '海賊と海の生き物とおすし', on: { wear: 'pirate', gun: 'water', zombie: 'sushi', boss: 'summer', trap: 'umi', blast: 'bubble', chain: 'pop', finish: 'coin', base: 'umi' } },
  },
  // ---- お店のセット（買い切り・見た目だけ）。中身は下の skins の pack で決まる。同じ物を2つのセットに入れない。名前（zd_…）は App Store の商品IDなので、登録した後は変えない。yen はブラウザ版で見せる目安
  packs: {
    zd_wafu: { name: '和風セット', yen: 480 }, zd_natsu: { name: '夏と海セット', yen: 480 }, zd_animal: { name: 'どうぶつとおかしセット', yen: 480 },
    zd_game: { name: 'ゲームとアイドルセット', yen: 480 }, zd_xmas: { name: 'クリスマスセット', yen: 480, first: [11, 12] /* この月は一番上に出す */ }, zd_all: { name: '全部入り', yen: 1480, all: true },
  },
  skins: {
    wear: {
      normal: { name: 'ふつう', desc: 'いつもの服' }, santa: { name: 'サンタ', desc: '赤い服と白い袋' }, chef: { name: 'コック', desc: '白い帽子とフライパン' }, knight: { name: '騎士', desc: '銀のよろいとマント', medal: 7 },
      space: { name: '宇宙服', desc: '丸いヘルメット', medal: 12 }, pirate: { name: '海賊', desc: '三角帽子としま模様', gold: 2 }, neko: { name: 'ねこ着ぐるみ', pack: 'zd_animal' }, ninja: { name: '忍者', pack: 'zd_wafu' }, yukata: { name: '浴衣', pack: 'zd_natsu' }, dino: { name: '恐竜着ぐるみ', pack: 'zd_animal' }, panda: { name: 'パンダ着ぐるみ', pack: 'zd_animal' }, samurai: { name: '侍', pack: 'zd_wafu' }, mage: { name: '魔法使い', pack: 'zd_game' }, idol: { name: 'アイドル', pack: 'zd_game' },
      legend: { name: '伝説のゾンドカン王', desc: '完全クリアのあかし。黄金の冠と光の翼', all: true },
    },
    gun: {
      normal: { name: 'ふつう', desc: 'いつもの武器' }, snow: { name: '雪あそび', desc: '白い弾と雪の結晶', pack: 'zd_xmas' }, water: { name: '水でっぽう', desc: '水しぶきと泡', medal: 3 }, neon: { name: 'ネオン', desc: 'ピンクと水色に光る', medal: 8 },
      gold: { name: '黄金', desc: '金色にかがやく', gold: 3 }, dark: { name: '闇', desc: '紫の炎とコウモリ', gold: 4 }, heart: { name: 'ハート', pack: 'zd_game' }, candy: { name: 'キャンディ', pack: 'zd_animal' }, retro: { name: 'レトロゲーム', pack: 'zd_game' },
    },
    zombie: {
      normal: { name: 'ふつう', desc: 'いつものゾンビ' }, xmas: { name: 'クリスマス', desc: 'サンタとトナカイ', pack: 'zd_xmas' }, halloween: { name: 'ハロウィン', desc: 'かぼちゃと魔女', medal: 15 }, robo: { name: 'ロボット', desc: 'アンテナと歯車', medal: 20 },
      summer: { name: '夏休み', pack: 'zd_natsu' }, kyonshi: { name: 'キョンシー', pack: 'zd_wafu' }, animal: { name: 'どうぶつ', pack: 'zd_animal' }, sushi: { name: 'おすし', pack: 'zd_natsu' },
    },
    boss: { normal: { name: 'ふつう', desc: 'いつものボス' }, xmas: { name: 'クリスマス', desc: 'サンタ帽とマフラー', pack: 'zd_xmas' }, halloween: { name: 'ハロウィン', desc: 'かぼちゃ頭と吸血鬼', medal: 13 }, summer: { name: '夏休み', pack: 'zd_natsu' }, musha: { name: '武者', pack: 'zd_wafu' }, ou: { name: '王様', pack: 'zd_game' } },
    trap: { normal: { name: 'ふつう', desc: 'いつもの罠' }, xmas: { name: 'クリスマス', desc: 'プレゼントとツリー', pack: 'zd_xmas' }, halloween: { name: 'ハロウィン', desc: 'かぼちゃと大なべ', medal: 10 }, matsuri: { name: '夏祭り', desc: '招き猫と酒だる', medal: 18 }, toy: { name: 'おもちゃ箱', pack: 'zd_animal' }, umi: { name: '海の中', pack: 'zd_natsu' } },
    blast: {
      normal: { name: 'ふつう', desc: 'いつもの爆発' }, xmas: { name: 'クリスマス', desc: '雪とかざりが舞う', pack: 'zd_xmas' }, aoi: { name: '青い炎', desc: '青く燃え上がる', medal: 5 }, kabocha: { name: 'ハロウィン', desc: 'コウモリが飛び出す', medal: 9 }, note: { name: '音符', desc: '音楽がはじける', medal: 16 },
      hanabi: { name: '花火', desc: '色とりどりに開く', gold: 1 }, rainbow: { name: '虹', desc: '七色の輪が広がる', gold: 5 }, sakura: { name: '桜吹雪', pack: 'zd_wafu' }, dokan: { name: 'ドカーン！', pack: 'zd_game' }, coin: { name: '金貨ざくざく', pack: 'zd_game' }, bubble: { name: 'シャボン玉', pack: 'zd_animal' },
    },
    base: { normal: { name: 'ふつう', desc: 'いつもの拠点' }, xmas: { name: '雪のクリスマス', desc: 'ツリーと雪だるま', pack: 'zd_xmas' }, halloween: { name: 'かぼちゃの夜', desc: '墓場とコウモリ', medal: 2 }, sakura: { name: '桜の庭', desc: '花びらと鳥居', medal: 17 }, natsu: { name: '夏祭り', pack: 'zd_natsu' }, okashi: { name: 'おかしの国', pack: 'zd_animal' }, neon: { name: 'ネオン街', pack: 'zd_game' }, umi: { name: '南の島', pack: 'zd_natsu' } },
    chain: { normal: { name: 'ふつう', desc: '金色の決め文字' }, fude: { name: '筆文字', desc: '墨と赤の和風' }, neon: { name: 'ネオン', desc: '光る文字', medal: 4 }, xmas: { name: 'クリスマス', desc: '緑と赤に雪', medal: 6, pack: 'zd_xmas' }, pop: { name: 'ポップ', pack: 'zd_game' } },
    finish: { normal: { name: 'ふつう', desc: '光の輪と火花' }, kami: { name: '紙吹雪', desc: '両わきから飛び出す' }, hanabi: { name: '花火大会', desc: '夜空いっぱいの花火', medal: 11 }, xmas: { name: '聖夜', desc: '雪が降りそそぐ', medal: 14, pack: 'zd_xmas' }, coin: { name: '大当たり', pack: 'zd_game' }, sakura: { name: '桜の嵐', pack: 'zd_wafu' } },
  },

  // ---- 勲章。of は base.js の MEDAL_VALUE の名前、to は [銅, 銀, 金]。gift は1つ取るごとの報酬
  medalGift: [{ mat: 30, part: 10, data: 10 }, { mat: 80, part: 25, data: 25 }, { mat: 150, part: 50, data: 50 }],
  medals: [
    { of: 'kills', name: '掃除屋', desc: '倒した数の合計', to: [500, 3000, 15000] }, { of: 'best', name: '一網打尽', desc: '一度に倒した数の最高', to: [30, 60, 100] },
    { of: 'chain', name: '連鎖名人', desc: '連鎖の最高', to: [5, 10, 20] }, { of: 'boss', name: '大物狩り', desc: '倒したボスの合計', to: [1, 10, 30] },
    { of: 'esc', name: '脱出名人', desc: '「探索」のステージから脱出した回数', to: [3, 15, 50] }, { of: 'load', name: '運び屋', desc: '「探索」で持ち帰った荷物の合計', to: [100, 500, 2000] },
    { of: 'puff', name: '人間爆弾', desc: 'ふくれるゾンビ「ふくれ」の爆発で倒した数', to: [30, 200, 1000] }, { of: 'deaf', name: '音より早く', desc: 'おびき寄せられないゾンビ「耳なし」を倒した数', to: [20, 100, 500] },
    { of: 'train', name: '発車します', desc: '列車で倒した数', to: [100, 500, 2000] }, { of: 'star', name: '星あつめ', desc: '集めた★', to: [10, 30, 60] }, { of: 'daily', name: '日々の備え', desc: '今日の任務を達成した日数', to: [3, 15, 50] },
  ],
  // ---- 図鑑の説明。順番もこのとおりに並ぶ
  book: {
    normal: ['うろつき', '数が多い。おびき寄せて、まとめて倒そう'], fast: ['俊足', '足が速い。先に走ってくるので、罠を早めに'], giant: ['巨体', '体力が高い。爆発を重ねよう。部品を落とす'],
    deaf: ['耳なし', 'おびき寄せる道具が効かない。遅いので、歩いて罠へ誘おう'], shield: ['盾持ち', '前からの銃は効かない。罠か炎で倒そう。おびき寄せれば背中を向ける'], puff: ['ふくれ', '罠で倒すと大爆発する。群れの中や関門のそばで倒そう'], scream: ['叫び屋', 'ためてから叫んで仲間を呼ぶ。叫ぶ前に倒そう'],
    bossBrute: ['暴走巨人', '突進をドラム缶にぶつけると気絶する'], bossToxic: ['毒ぶくれ', '吐いた毒ガスに引火させると大ダメージ'], bossMaster: ['終電の車掌', '線路におびき出して、列車にひかせよう'], bossClown: ['ピエロ団長', 'メリーゴーランドのそばで回すと大ダメージ'], bossCaptain: ['幽霊船長', '大ダコの足が落ちる所へおびき出すと大ダメージ'], bossSmith: ['炉の番人', '大なべの下で、溶けた鉄をかけると大ダメージ'], bossYeti: ['雪男', 'なだれの通り道におびき出すと大ダメージ'], bossMother: ['感染の母', '突進を缶にぶつけて気絶させ、爆発を集めよう'],
  },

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

  // ---- 戦場の出来事（event.js）。notice は何秒前に電光板へ出すか
  events: {
    notice: 6, first: 22, every: 40, // ステージだけの仕掛け：最初の時刻と間隔
    again: 25, // おかわり補充の間隔
    train: { notice: 7.5, gap: [10.5, 13.5], gapOne: [19, 25], from: 45, both: .15, fast: .2, fastSpeed: 820, fastLen: 800 }, // from 秒から、両方同時と特急がまざる
    tanker: { stops: [214, 416, 618] },
    leak: { at: [[87, 108], [745, 108], [87, 408], [745, 408]], spread: [[0, 0], [48, 14], [14, 48], [62, 60]], wait: 4.5 },
    fire: { at: [[180, 330], [416, 380], [652, 330], [270, 150], [560, 150]], r: 78, n: 8, gap: .16 },
    maw: { first: 12, notice: 7, gap: [5, 8], from: 60, two: .25 }, // 大口。from 秒から、2つ同時がまざる
    tilt: { first: 36, notice: 6.5, time: 3.2, gap: [24, 30], push: 58, me: 34, sea: 62, dmg: 240 }, // 大波。sea＝手すりの外の幅
    kraken: { first: 9, notice: 7, gap: [4, 6], ys: [150, 264, 378], apart: 34, n: 8, step: 42, r: 42, from: 60, two: .4, dmg: 300, self: 22, stay: 1.5 }, // 大ダコ。足2本が並んで落ちる。from 秒から、左右両方（足4本）がまざる
    breath: { xs: [150, 416, 682], half: 44, bottom: 330, time: 2.6, dps: 210, self: 12 },
    wind: { time: 8, push: 46, slow: .6, me: 12 },
    twist: { at: [[42, 50], [84, 92], [160, 170]], more: 75, // ひと騒ぎの時刻。ボスがいる間は起きない
      parade: { n: 28, speed: 36, goal: 15, iron: 25 }, can: { iron: 20, show: 12 }, gold: { hp: 90, gunMul: .3, speed: 64, time: 15, rest: 1.1, iron: 25 } },
  },
  hardMix: [[30, 'deaf', .04], [45, 'shield', .04]], // 「むずかしい」以上の戦場にだけ混ざる敵
  // ---- 探索ステージの共通の数値。slow は荷物1つごとに遅くなる割合、alarm は関門が開いたときに起こす範囲と増える数
  // 時間（過ぎると大群が来る）は、ステージごとの time に [ふつう, むずかしい, 地獄] で書く
  town: { slow: .011, slowMax: .42, exitR: 34, exitWait: 3, leave: 8 /* 荷物がこれだけたまると、出口への矢印を出す */, surge: 2.4, ranks: [[34, 'S'], [22, 'A'], [10, 'B']], matPerKill: .05, alarm: [260, 8],
    guard: { n: [1, 2, 3], see: 105, leash: 270, speed: 30, z: { hp: 360, r: 6, dmg: 14, atkCd: 1, mass: 3, gunMul: .35, scrap: 8, xp: 8 } } }, // 関門の警備ゾンビ：関門ごとの数、気づく距離、追う距離（持ち場から）

  // ---- ステージ。gims は [種類, x, y, 追加の設定]、mix は [開始秒, 種類, 出る割合]
  nightDim: { cross: .85, factory: .7, subway: .7, final: .7, bridge: .9, park: .7, snow: .6, ship: .7, forge: .5 }, // 夜の暗さの濃さ（書いていなければ .85。sight のあるステージは 1）
  stageOrder: ['cross', 'factory', 'town', 'park', 'subway', 'mall', 'snow', 'ship', 'bridge', 'forge', 'final'], // 出撃準備に並べる順。やさしい順。stages の順番は保存に使うので、足すときは最後に足す
  route: { factory: 'cross', town: 'cross', park: 'factory', subway: 'park', mall: 'park', snow: 'subway', ship: 'snow', bridge: 'snow', forge: 'ship', final: 'forge' }, // 開く条件。右のステージをクリア（3分生き残るかボスを倒す）すると、左が開く。書いていないステージは最初から遊べる
  stages: [
    {
      id: 'cross', name: '夜の交差点', desc: 'ドラム缶が多い。ときどきタンクローリーが来る', missions: [['boss', 1, 'ボスを倒す'], ['chain', 5, '5連鎖する'], ['hp', 50, 'HP半分以上でクリア']], level: 1, reward: 1, boss: 'brute', start: [416, 300], night: 'rgba(10,8,38,.62)', rate: 1,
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
      id: 'factory', name: '化学工場', desc: 'ガスを広げて引火。配管が破裂することもある', missions: [['boss', 1, 'ボスを倒す'], ['gas', 40, 'ガスで合計40体倒す'], ['hp', 50, 'HP半分以上でクリア']], level: 2, reward: 1.25, boss: 'toxic', start: [416, 270], night: 'rgba(4,20,34,.60)', rate: 0.80,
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
      id: 'subway', name: '地下鉄ホーム', short: '地下鉄', hint: '左上の電光板に、次に列車が来る線路が出る', desc: '電光板を見て、次に列車が来る線路へ集める', missions: [['boss', 1, 'ボスを倒す'], ['train', 100, '列車で合計100体倒す'], ['best', 50, '一度に50体倒す']], level: 3, reward: 1.5, boss: 'master', start: [416, 340], night: 'rgba(16,8,30,.60)', rate: 1.40,
      mix: [[45, 'shield', .05], [20, 'fast', .18], [80, 'fast', .28], [45, 'giant', .025], [110, 'giant', .04]],
      gims: [
        ['train', 0, 176], ['train', 0, 384],
        ['barrel', 236, 262], ['barrel', 272, 274], ['barrel', 308, 262], ['barrel', 524, 262], ['barrel', 560, 274], ['barrel', 596, 262], ['barrel', 160, 84], ['barrel', 196, 96], ['barrel', 640, 468], ['barrel', 676, 456],
        ['gas', 416, 250], ['gas', 100, 290], ['gas', 732, 290], ['gas', 560, 90],
        ['fence', 130, 236, { len: 80 }], ['fence', 622, 236, { len: 80 }], ['fence', 130, 326, { len: 80 }], ['fence', 622, 326, { len: 80 }],
        ['spikes', 350, 320], ['spikes', 482, 320],
      ],
      lamps: [[200, 300], [340, 300], [476, 300], [616, 300], [300, 110], [520, 110], [300, 470], [520, 470]],
    },
    { // 最終ステージ。final：いちばん最後のステージ。time・bossAt はこのステージだけの長さ
      id: 'final', final: true, name: '感染の巣', hint: '左上の電光板に、次に開く「大口」が出る', desc: '最終ステージ。床の「大口」に群れを食べさせよう', missions: [['boss', 1, 'ボスを倒す'], ['best', 40, '一度に40体倒す'], ['hp', 50, 'HP半分以上でクリア']], level: 4, reward: 2, boss: 'mother', bossPos: [416, 196], time: 240, bossAt: 110, start: [416, 300], night: 'rgba(34,4,34,.60)', rate: .85,
      mix: [[20, 'fast', .18], [80, 'fast', .26], [40, 'giant', .025], [110, 'giant', .035], [30, 'shield', .06]],
      gims: [
        ['maw', 206, 440], ['maw', 626, 440], ['maw', 416, 128],
        ['barrel', 216, 220], ['barrel', 252, 232], ['barrel', 288, 220], ['barrel', 544, 220], ['barrel', 580, 232], ['barrel', 616, 220], ['barrel', 398, 336], ['barrel', 434, 346], ['barrel', 104, 300], ['barrel', 728, 300], ['barrel', 236, 372], ['barrel', 596, 372],
        ['gas', 150, 140], ['gas', 682, 140], ['gas', 316, 318], ['gas', 516, 318],
        ['fence', 172, 288, { len: 76 }], ['fence', 584, 288, { len: 76 }], ['fence', 300, 112, { len: 80, v: true }], ['fence', 532, 112, { len: 80, v: true }],
        ['spikes', 340, 276], ['spikes', 492, 276],
      ],
      lamps: [[180, 190], [652, 190], [350, 380], [482, 380], [120, 478], [712, 478], [90, 90], [742, 90]],
    },
    { // 探索ステージ。動きは town.js。map の単位はマス（32ドット）：walls・gates は [x, y, 幅, 高さ]、sleep は眠っている群れ [x, y, 数, 巨体の数]。関門のそばに缶を2個以上置く（警備ゾンビを倒すため）
      id: 'town', explore: true, w: 1664, h: 1024, name: '廃墟の街', look: 'street', time: [180, 160, 140], thumb: [460, 600], hint: '物資を拾って、出口まで持ち帰ろう', desc: '探索。関門は、鍵を持つ警備ゾンビを倒すと開く', missions: [['haul', 8, '荷物8以上で脱出'], ['best', 40, '一度に40体倒す'], ['haul', 25, '荷物25以上で脱出']], level: 2, reward: 1, start: [112, 912], night: 'rgba(10,10,40,.60)', rate: .34,
      mix: [[0, 'fast', .1], [100, 'fast', .18], [70, 'giant', .02], [150, 'giant', .04], [30, 'deaf', .05], [60, 'puff', .04], [90, 'scream', .04]],
      map: {
        walls: [[6, 5, 4, 8], [12, 5, 3, 8], [20, 5, 3, 3], [35, 5, 11, 1], [35, 12, 4, 1], [43, 12, 3, 1], [35, 6, 1, 6], [45, 6, 1, 6], [6, 18, 9, 1], [6, 25, 9, 1], [6, 19, 1, 6], [14, 19, 1, 1], [14, 24, 1, 1], [20, 18, 4, 8], [26, 18, 4, 3], [26, 23, 4, 3], [35, 18, 5, 8], [43, 18, 3, 8], [40, 25, 3, 1], [35, 26, 1, 6]],
        gates: [[14, 20, 1, 4], [39, 12, 4, 1], [46, 21, 6, 1]],
        exits: [[3.5, 28.5], [40, 28.5]], lootN: 17,
        loot: [[4.6, 2.2], [8, 2.5], [11, 8], [17, 6], [21, 10], [27, 7], [28, 11], [32, 3], [32, 10], [40, 2.5], [48, 3], [48.5, 9], [44, 15], [36, 15], [25, 15], [10, 15], [3, 10], [3, 20], [17, 27], [24.5, 20], [28, 21.8], [24, 29], [32, 28], [32, 20], [41, 20], [41.5, 23.5]],
        big: [[8.5, 20.5], [8.5, 23.5], [11, 22], [38, 7.5], [40.5, 7.5], [43, 7.5], [48, 24], [48.5, 29], [44, 29.5], [38, 27.5]],
        sleep: [[17, 9, 11], [25, 9, 14], [32, 15, 12], [10, 15, 9], [28, 28, 11], [48, 9, 13], [41, 15, 11], [32, 22, 9], [10, 3, 8], [38, 3, 8], [40.5, 9.5, 9, 1], [9, 22, 7], [48, 26, 13, 2]],
      },
      gims: [
        ['barrel', 516, 616], ['barrel', 548, 640], ['barrel', 516, 812], ['barrel', 584, 716], ['gas', 604, 660], // 関門1（店）の前
        ['barrel', 1196, 440], ['barrel', 1232, 456], ['barrel', 1400, 440], ['barrel', 1316, 500], ['barrel', 1364, 456], ['gas', 1280, 452], // 関門2（倉庫）の前
        ['barrel', 1492, 600], ['barrel', 1528, 612], ['barrel', 1628, 600], ['barrel', 1592, 612], ['barrel', 1544, 640], ['barrel', 1576, 576], ['gas', 1500, 540], // 関門3（港）の前
        ['barrel', 760, 260], ['barrel', 796, 272], ['barrel', 832, 260], ['gas', 720, 360], ['barrel', 90, 520], ['barrel', 126, 532], ['barrel', 1040, 120], ['barrel', 1076, 108], ['barrel', 860, 900], ['barrel', 896, 912], ['barrel', 1010, 700], ['barrel', 330, 80],
        ['spikes', 560, 480], ['spikes', 1040, 480], ['spikes', 1330, 540], ['fence', 980, 330, { len: 90 }], ['fence', 1500, 250, { len: 90 }], ['fence', 500, 300, { len: 90 }],
      ],
      lamps: [[180, 850], [180, 560], [180, 150], [500, 420], [620, 560], [500, 850], [600, 130], [780, 420], [980, 560], [1100, 420], [1100, 850], [980, 170], [1270, 560], [1450, 420], [1480, 150], [1610, 480], [1480, 900], [1180, 940], [800, 850], [250, 740], [1290, 230]],
    },
    {
      id: 'mall', explore: true, look: 'mall', w: 1408, h: 896, name: '夜のモール', time: [150, 135, 120], thumb: [610, 380], hint: '非常ベルを「起爆」で撃つと、群れが集まる', desc: '探索。狭くて暗い。非常ベルを撃って群れをどかそう', missions: [['haul', 8, '荷物8以上で脱出'], ['best', 30, '一度に30体倒す'], ['haul', 22, '荷物22以上で脱出']], level: 3, reward: 1.15, ranks: [[32, 'S'], [20, 'A'], [10, 'B']], start: [52, 838], night: 'rgba(6,6,30,.70)', rate: .3,
      mix: [[0, 'fast', .1], [80, 'fast', .18], [60, 'giant', .02], [20, 'deaf', .08], [40, 'scream', .06]],
      map: {
        walls: [[3, 3, 10, 1], [3, 10, 10, 1], [3, 4, 1, 6], [12, 4, 1, 1], [12, 9, 1, 1], [16, 3, 5, 3], [23, 3, 5, 3], [31, 3, 4, 8], [37, 3, 4, 8], [3, 14, 10, 4], [3, 21, 4, 4], [9, 21, 4, 4], [16, 22, 5, 3], [23, 22, 5, 3], [31, 17, 3, 1], [38, 17, 3, 1], [31, 24, 10, 1], [31, 18, 1, 6], [40, 18, 1, 6], [17, 10, 2, 2, 'plant'], [25, 10, 2, 2, 'plant'], [17, 16, 2, 2, 'plant'], [25, 16, 2, 2, 'plant']],
        gates: [[12, 5, 1, 4], [34, 17, 4, 1]], exits: [[1.6, 26.2], [42.2, 3.6]], lootN: 18,
        loot: [[4.8, 1.6], [8, 1.5], [14.5, 4], [1.5, 7], [1.5, 13], [8, 12.5], [14.5, 16], [8, 19.5], [1.5, 20], [8, 23.5], [8, 26.5], [14.5, 24], [22, 4.5], [22, 1.5], [29.5, 4], [36, 4.5], [36, 9], [42.5, 8], [42.5, 15], [36, 14], [22, 8], [22, 19.5], [22, 23.5], [29.5, 22], [36, 26.5], [42.5, 21], [22, 26.5]],
        big: [[5, 5.5], [8, 5.5], [5, 8.5], [8, 8.5], [33.5, 20], [36, 22.5], [38.5, 20], [22, 13.5]],
        sleep: [[22, 11, 14], [22, 17, 10], [14.5, 12.5, 8], [29.5, 12, 10], [7, 7, 8], [36, 20.5, 8], [36, 6, 7], [8, 19.5, 7], [22, 1.5, 6], [42.5, 11, 7], [29.5, 25, 8], [1.5, 4, 6], [42.5, 25, 7]],
      },
      gims: [
        ['barrel', 454, 166], ['barrel', 454, 282], ['barrel', 486, 224], // 関門1の前
        ['barrel', 1096, 502], ['barrel', 1206, 502], ['gas', 1152, 482], // 関門2の前
        ['bell', 704, 330], ['bell', 480, 560], ['bell', 960, 340], ['bell', 1330, 560], ['barrel', 664, 402], ['barrel', 744, 402], ['barrel', 664, 470], ['barrel', 744, 470], ['gas', 704, 520], ['barrel', 446, 618], ['barrel', 926, 390], ['barrel', 990, 330], ['barrel', 1360, 520], ['spikes', 250, 624], ['spikes', 1150, 130],
      ],
      lamps: [[460, 60], [60, 700], [960, 60], [1380, 420], [560, 640], [850, 260], [940, 830], [130, 230], [1260, 640]],
    },
    {
      id: 'bridge', explore: true, look: 'bridge', w: 2816, h: 640, name: '海上の橋', time: [240, 220, 200], thumb: [300, 250], hint: '片道の橋。東の端のトラックへ向かおう', desc: '探索。片道の長い橋。爆発する車で道を開く', missions: [['haul', 8, '荷物8以上で脱出'], ['early', 1, '大群が来る前に脱出'], ['haul', 22, '荷物22以上で脱出']], level: 3, reward: 1.15, ranks: [[33, 'S'], [21, 'A'], [10, 'B']], start: [70, 330], night: 'rgba(8,14,44,.58)', rate: .36,
      mix: [[0, 'fast', .12], [100, 'fast', .2], [60, 'giant', .025], [60, 'deaf', .05], [20, 'puff', .09]],
      map: {
        sea: [[0, 0, 88, 2], [0, 18, 88, 2]],
        walls: [[6, 5, 3, 2, 'bus'], [10, 12, 3, 2, 'bus'], [14, 2, 1, 5], [18, 9, 3, 2, 'bus'], [22, 13, 1, 5], [24, 4, 3, 2, 'bus'], [30, 2, 1, 6], [30, 12, 1, 6], [34, 13, 3, 2, 'bus'], [38, 5, 3, 2, 'bus'], [43, 2, 1, 6], [45, 11, 3, 2, 'bus'], [50, 13, 1, 5], [53, 5, 3, 2, 'bus'], [60, 2, 1, 9], [60, 15, 1, 3], [64, 5, 3, 2, 'bus'], [68, 12, 3, 2, 'bus'], [73, 2, 1, 6], [76, 9, 3, 2, 'bus'], [80, 13, 1, 5]],
        gates: [[30, 8, 1, 4], [60, 11, 1, 4]], exits: [[85.6, 10]], lootN: 16,
        loot: [[5, 3], [5, 16], [12, 9], [16, 16], [20, 4], [27, 9], [33, 4], [33, 16.5], [37, 9.5], [41, 16], [46, 8], [49, 4], [52, 10], [57, 4], [57, 16], [63, 9], [66, 16.5], [70, 5], [74, 15.5], [79, 6], [83, 3.5], [84, 15.5]],
        big: [[12.8, 3], [23.8, 16.8], [31.8, 3], [41.8, 3], [51.8, 16.8], [61.8, 3], [71.8, 3], [81.8, 16.8]],
        sleep: [[13, 5, 9], [16, 12, 9], [25, 15, 9], [26, 9, 10], [35, 8, 11], [42, 6, 8], [47, 15, 11], [53, 14, 10], [57, 9, 12], [64, 11, 11, 1], [71, 7, 10], [76, 14, 10], [82, 9, 14, 1]],
      },
      gims: [
        ['wreck', 916, 262], ['barrel', 926, 384], ['barrel', 916, 330], ['barrel', 890, 296], // 関門1の前
        ['wreck', 1876, 358], ['barrel', 1888, 472], ['barrel', 1876, 416], ['barrel', 1850, 390], // 関門2の前
        ['wreck', 420, 280], ['wreck', 520, 440], ['wreck', 700, 220], ['wreck', 1090, 260], ['wreck', 1290, 420], ['wreck', 1500, 300], ['wreck', 1640, 470], ['wreck', 2060, 250], ['wreck', 2240, 330], ['wreck', 2400, 200], ['wreck', 2560, 400],
        ['barrel', 440, 310], ['barrel', 1120, 290], ['barrel', 1530, 330], ['barrel', 2090, 280], ['barrel', 2270, 300], ['gas', 1320, 390], ['gas', 2540, 370], ['fence', 1220, 330, { len: 90 }], ['fence', 2330, 440, { len: 90 }], ['spikes', 790, 330], ['spikes', 1720, 300],
      ],
      lamps: [150, 390, 630, 860, 1110, 1350, 1590, 1830, 2070, 2310, 2550, 2740].flatMap((x, i) => [[x, i % 2 ? 566 : 90]]),
    },
    {
      id: 'park', name: '遊園地', thumb: [321, 236], hint: 'メリーゴーランドを起爆すると、群れを集めて回る', desc: 'メリーゴーランドを起爆すると、群れを呼んではね飛ばす', missions: [['boss', 1, 'ボスを倒す'], ['merry', 80, 'メリーゴーランドで合計80体倒す'], ['best', 45, '一度に45体倒す']], level: 2, reward: 1.3, boss: 'clown', start: [416, 360], night: 'rgba(34,10,46,.56)', rate: .95,
      mix: [[20, 'fast', .15], [80, 'fast', .24], [50, 'giant', .02], [120, 'giant', .035], [70, 'puff', .05]],
      gims: [
        ['merry', 416, 270], ['merry', 150, 176], ['merry', 682, 176],
        ['barrel', 326, 230], ['barrel', 326, 310], ['barrel', 506, 230], ['barrel', 506, 310], ['barrel', 236, 196], ['barrel', 596, 196], ['barrel', 120, 400], ['barrel', 156, 412], ['barrel', 676, 412], ['barrel', 712, 400], ['barrel', 398, 100], ['barrel', 434, 112],
        ['gas', 290, 270], ['gas', 542, 270], ['gas', 192, 400], ['gas', 640, 400], ['spikes', 416, 440],
      ],
      lamps: [[250, 110], [566, 110], [300, 370], [516, 370], [70, 290], [746, 290], [250, 480], [566, 480]],
    },
    {
      id: 'snow', name: '雪山', thumb: [150, 30], hint: '上の「雪のかたまり」を起爆すると、なだれが起きる', desc: '上の雪を起爆すると、下の道をなだれが流れる', missions: [['boss', 1, 'ボスを倒す'], ['slide', 80, 'なだれで合計80体倒す'], ['best', 50, '一度に50体倒す']], level: 3, reward: 1.5, boss: 'yeti', start: [416, 200], night: 'rgba(14,26,66,.54)', rate: 1.2,
      mix: [[20, 'fast', .14], [80, 'fast', .22], [35, 'giant', .03], [110, 'giant', .045], [50, 'deaf', .06]],
      gims: [
        ['slide', 210, 62], ['slide', 416, 62], ['slide', 622, 62],
        ['barrel', 196, 300], ['barrel', 228, 312], ['barrel', 402, 330], ['barrel', 434, 342], ['barrel', 608, 300], ['barrel', 640, 312], ['barrel', 90, 200], ['barrel', 742, 200], ['barrel', 90, 420], ['barrel', 742, 420],
        ['ice', 313, 240], ['ice', 519, 240], ['ice', 313, 430], ['ice', 519, 430], ['spikes', 313, 330], ['spikes', 519, 330],
      ],
      lamps: [[120, 140], [300, 150], [506, 150], [700, 140], [120, 340], [300, 400], [506, 400], [700, 340]],
    },
    { // tilt：大波で船がかたむく（stage2.js の tiltStep）
      id: 'ship', tilt: true, name: '豪華客船', thumb: [40, 150], hint: '電光板に出た場所へ群れを集めて、大ダコにたたかせよう', desc: '大ダコの足が落ちる所へ群れをまとめよう。船もときどきかたむく', missions: [['boss', 1, 'ボスを倒す'], ['kraken', 120, '大ダコで合計120体倒す'], ['best', 45, '一度に45体倒す']], level: 3, reward: 1.5, boss: 'captain', start: [416, 330], night: 'rgba(8,18,56,.54)', rate: 1.15,
      mix: [[20, 'fast', .16], [80, 'fast', .25], [40, 'giant', .025], [110, 'giant', .04], [60, 'puff', .05], [30, 'shield', .07]],
      gims: [
        ['barrel', 150, 130], ['barrel', 182, 142], ['barrel', 650, 142], ['barrel', 682, 130], ['barrel', 150, 390], ['barrel', 182, 378], ['barrel', 650, 378], ['barrel', 682, 390], ['barrel', 290, 250], ['barrel', 290, 282], ['barrel', 542, 250], ['barrel', 542, 282],
        ['gas', 120, 262], ['gas', 712, 262], ['gas', 416, 110], ['gas', 416, 430], ['spikes', 220, 264], ['spikes', 612, 264], ['fence', 378, 170, { len: 76 }], ['fence', 378, 366, { len: 76 }],
      ],
      lamps: [[230, 80], [602, 80], [230, 440], [602, 440], [330, 200], [502, 200], [330, 340], [502, 340]],
    },
    {
      id: 'forge', name: '溶鉱炉', thumb: [250, 60], hint: '大なべが群れの上に来たら「起爆」！', desc: '動く大なべを起爆すると、真下に溶けた鉄が流れる', missions: [['boss', 1, 'ボスを倒す'], ['molten', 80, '溶けた鉄で合計80体倒す'], ['best', 50, '一度に50体倒す']], level: 3, reward: 1.55, boss: 'smith', start: [416, 270], night: 'rgba(38,12,16,.56)', rate: 1.0,
      mix: [[20, 'fast', .14], [80, 'fast', .22], [35, 'giant', .03], [110, 'giant', .045], [60, 'deaf', .05]],
      gims: [
        ['belt', 0, 176, { dir: 1 }], ['belt', 0, 376, { dir: -1 }],
        ['ladle', 230, 176, { dir: 1 }], ['ladle', 602, 176, { dir: -1 }], ['ladle', 230, 376, { dir: -1 }], ['ladle', 602, 376, { dir: 1 }],
        ['barrel', 356, 262], ['barrel', 388, 274], ['barrel', 444, 274], ['barrel', 476, 262], ['barrel', 100, 250], ['barrel', 100, 290], ['barrel', 732, 250], ['barrel', 732, 290], ['barrel', 300, 450], ['barrel', 532, 450],
        ['gas', 210, 270], ['gas', 622, 270], ['gas', 416, 440], ['jet', 416, 110], ['spikes', 290, 270], ['spikes', 542, 270],
      ],
      lamps: [[150, 240], [682, 240], [330, 330], [502, 330], [80, 440], [752, 440]],
    },
  ],
};
