'use strict';
// DEAD RUSH の数値表。武器・罠・敵を増やすときは、まずここに1行足す。
// 動き（ロジック）が必要なものは game.js の PLACE_LOGIC / GIMMICK_LOGIC に同じ名前で足す。
// 長さの単位はドット、時間は秒。
const DATA = {
  world: { w: 832, h: 512, pad: 28 },
  runTime: 180,

  player: { hp: 100, speed: 66, r: 5, iframe: 0.35, weapon: 'shotgun', scrap: 24, scrapMax: 99 },

  weapons: {
    shotgun: { name: 'ショットガン', range: 74, arc: 0.40, dmg: 15, maxHit: 4, cd: 0.85, knock: 90 },
  },

  zombies: {
    normal: { hp: 30, speed: [23, 34], r: 4.5, dmg: 6, atkCd: 0.8, scrap: 1 },
  },

  // プレイヤーが足もとに置くもの。loadout の順に右側のボタンになる（key は PC 用）
  loadout: ['siren', 'mine'],
  places: {
    siren: { name: 'サイレン', key: '1', cost: 0, cd: 10, max: 1, life: 6, radius: 240, haste: 1.45 },
    mine:  { name: '地雷',     key: '2', cost: 8, cd: 0.8, max: 6, arm: 0.6, touch: 9, fuse: 0.45, blast: 'mine' },
  },

  // ステージに最初からあるもの
  gimmicks: {
    barrel: { name: 'ドラム缶', r: 6, shootRange: 130, respawn: 15, blast: 'barrel' },
  },

  blasts: {
    barrel: { r: 50, dmg: 110, self: 15, push: 170, puffs: 26, shake: 7 },
    mine:   { r: 36, dmg: 90,  self: 8, push: 140, puffs: 15, shake: 4 },
  },
  chain: { delay: 0.14, reach: 1.15 },   // 誘爆までの間と、爆風の届く倍率

  // 出現。rate は1秒あたりの数（間はなめらかにつなぐ）。rush は一方向から来る大群
  maxZombies: 240,
  rate: [[0, 1.4], [30, 2.0], [60, 3.0], [120, 4.8], [165, 6.5], [180, 6.5]],
  rushes: [{ t: 35, n: 30 }, { t: 75, n: 45 }, { t: 115, n: 60 }, { t: 150, n: 80 }],

  stage: {
    start: [416, 300],
    barrels: [
      [196, 250], [232, 262], [268, 250],            // 西の道路
      [560, 250], [596, 262], [632, 250], [668, 262],// 東の道路
      [398, 108], [434, 122], [404, 148],            // 北
      [396, 408], [434, 420],                        // 南
      [120, 110], [156, 122], [700, 400], [736, 412],// 角
    ],
    lamps: [[330, 186], [502, 186], [330, 338], [502, 338], [120, 186], [712, 186], [120, 338], [712, 338]],
  },
};
