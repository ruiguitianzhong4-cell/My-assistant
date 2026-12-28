'use strict';
// BGM。音楽ファイルは使わず、下の楽譜（SONGS）をその場で演奏する。曲はすべてこのゲームのためのオリジナル。
// 曲を足すときは SONGS に書く。ステージの id と同じ名前の曲が、そのステージで流れる。
// chords：1小節ごとの和音／bass・kick など：16分音符で1小節（x=鳴らす o=1オクターブ上 .=休み）
// lead・lead2：メロディ2つ。8小節ずつ lead → lead2 → 休み → lead2 の順に流れる。8分音符で1小節（- はのばす、. は休み）
const SONGS = {
  cross: { // 夜の交差点：夜道を走るような曲
    bpm: 126, chords: ['e2 m', 'e2 m', 'c2 M', 'd2 M', 'e2 m', 'g2 M', 'c2 M', 'b1 M'], bass: 'x.xxx.xox.xxx.xo', bassType: 'sawtooth', cut: 620,
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', hat2: 'x.xxx.xxx.xxx.xx', arp: '0.1.2.1.3.2.1.2.', leadType: 'square', leadVol: .075,
    lead: ['e5 - - d5 b4 - g4 -', 'b4 - - a4 b4 - d5 -', 'e5 - - d5 c5 - g4 -', 'a4 - - f#4 a4 - d5 -', 'g5 - - f#5 e5 - b4 -', 'd5 - - b4 d5 - g5 -', 'e5 - g5 - e5 - c5 -', 'd#5 - - f#5 b4 - - -'],
    lead2: ['b5 - - a5 g5 - e5 -', 'g5 - f#5 - e5 - - -', 'g5 - - e5 c5 - e5 -', 'f#5 - - e5 d5 - a4 -', 'b4 - e5 - g5 - b5 -', 'b5 - - a5 g5 - d5 -', 'c5 - e5 - g5 - - -', 'f#5 - - d#5 b4 - - -'],
  },
  factory: { // 化学工場：重い機械の曲。金属の音が入る
    bpm: 108, chords: ['d2 m', 'eb2 M', 'd2 m', 'c2 m', 'd2 m', 'eb2 M', 'g1 m', 'a1 M'], bass: 'x..x..x...x.x...', bassType: 'square', cut: 420,
    kick: 'x.....x.x.......', snare: '....x.......x..x', hat: 'x...x...x...x...', hat2: 'x.x.x.xxx.x.x.x.', clang: '...x......x...x.', arp: '0...2...1...3...', leadType: 'sawtooth', leadVol: .07,
    lead: ['d4 - - - . . f4 -', 'eb4 - - - - - g4 -', 'a4 - - f4 d4 - - -', 'c4 - - eb4 g4 - - -', 'd5 - - c5 a4 - f4 -', 'bb4 - - g4 eb4 - - -', 'g4 - bb4 - d5 - - -', 'c#5 - - a4 e4 - - -'],
    lead2: ['d4 - f4 - a4 - - -', 'bb4 - - - g4 - - -', 'f4 - - e4 d4 - - -', 'eb4 - - - c4 - - -', 'a4 - d5 - f5 - - -', 'eb5 - - d5 bb4 - - -', 'd5 - - bb4 g4 - - -', 'a4 - - - c#5 - - -'],
  },
  subway: { // 地下鉄ホーム：列車のように刻み続ける速い曲
    bpm: 140, chords: ['a1 m', 'a1 m', 'f1 M', 'f1 M', 'd2 m', 'd2 m', 'e2 M', 'e2 M'], bass: 'x.x.o.x.x.x.o.xx', bassType: 'sawtooth', cut: 540,
    kick: 'x.....x.x.....x.', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', hat2: 'x.xxx.xxx.xxx.xx', arp: '0213021302130213', leadType: 'square', leadVol: .07,
    lead: ['a4 c5 e5 - - c5 d5 -', 'e5 - c5 - a4 - - -', 'f4 a4 c5 - - a4 g4 -', 'a4 - c5 - f5 - - -', 'd5 f5 a5 - - f5 e5 -', 'f5 - d5 - a4 - - -', 'b4 - e5 - g#5 - - -', 'e5 - d5 - b4 - g#4 -'],
    lead2: ['e5 - - - a5 - g5 -', 'e5 - - d5 c5 - - -', 'c5 - f5 - a5 - - -', 'f5 - - e5 c5 - - -', 'a5 - - - f5 - d5 -', 'a4 - d5 - f5 - - -', 'g#5 - - - e5 - b4 -', 'b4 - - d5 e5 - - -'],
  },
  park: { // 遊園地：こわれたオルゴールのような、はずむ曲
    bpm: 132, chords: ['d2 m', 'a1 M', 'd2 m', 'g1 m', 'd2 m', 'bb1 M', 'a1 M', 'd2 m'], bass: 'x...o...x...o...', bassType: 'triangle', cut: 900,
    kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.', hat2: 'x.x.x.x.x.x.x.xx', arp: '..1.2.1...1.3.1.', leadType: 'square', leadVol: .07,
    lead: ['d5 c#5 d5 - f5 - d5 -', 'c#5 b4 c#5 - e5 - a4 -', 'd5 c#5 d5 e5 f5 - a5 -', 'g5 - f5 e5 d5 - - -', 'a5 g#5 a5 - f5 - d5 -', 'bb5 a5 bb5 - f5 - d5 -', 'a5 - g5 f5 e5 - c#5 -', 'd5 - a4 - d5 - - -'],
    lead2: ['a5 - f5 - d5 - f5 -', 'g5 - e5 - c#5 - e5 -', 'f5 e5 f5 g5 a5 - d6 -', 'bb5 - a5 - g5 - - -', 'd6 - a5 - f5 - a5 -', 'd6 c6 bb5 - f5 - bb5 -', 'c#6 - a5 - g5 - e5 -', 'f5 e5 d5 - a5 - d5 -'],
  },
  snow: { // 雪山：吹雪の中を進むような、冷たく広い曲
    bpm: 122, chords: ['b1 m', 'g1 M', 'd2 M', 'a1 M', 'b1 m', 'g1 M', 'e2 m', 'f#1 M'], bass: 'x..x..x.x..x..x.', bassType: 'sawtooth', cut: 460,
    kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', hat2: 'x.xxx.xxx.xxx.xx', arp: '0123012301230123', leadType: 'triangle', leadVol: .13,
    lead: ['f#5 - - - d5 - b4 -', 'd5 - - - g5 - f#5 -', 'a5 - - f#5 d5 - - -', 'e5 - - - c#5 - a4 -', 'b4 - d5 - f#5 - b5 -', 'b5 - - a5 g5 - d5 -', 'g5 - f#5 - e5 - - -', 'c#5 - - - f#5 - - -'],
    lead2: ['b5 - - a5 f#5 - d5 -', 'g5 - - - b5 - d6 -', 'd6 - a5 - f#5 - a5 -', 'c#6 - - b5 a5 - e5 -', 'f#5 - b5 - d6 - - -', 'd6 - b5 - g5 - b5 -', 'e5 - g5 - b5 - - -', 'a#5 - - - c#6 - f#5 -'],
  },
  ship: { // 豪華客船：波にゆれる、少しさびしいワルツ風の速い曲
    bpm: 130, chords: ['g2 m', 'eb2 M', 'bb1 M', 'f2 M', 'g2 m', 'c2 m', 'd2 M', 'd2 M'], bass: 'x..x..o.x..x..o.', bassType: 'sawtooth', cut: 520,
    kick: 'x.....x.x.....x.', snare: '....x.......x...', hat: 'x..x..x.x..x..x.', hat2: 'x.xxx.xxx.xxx.xx', arp: '0.1.2.3.2.1.2.1.', leadType: 'square', leadVol: .07,
    lead: ['g5 - - bb5 - - d5 -', 'eb5 - - g5 - - bb5 -', 'd6 - - bb5 - - f5 -', 'c6 - - a5 - - f5 -', 'bb5 - - a5 - - g5 -', 'eb5 - - g5 - - c6 -', 'a5 - - f#5 - - d5 -', 'a5 - - - d5 - - -'],
    lead2: ['d5 - g5 - bb5 - a5 -', 'g5 - eb5 - bb4 - - -', 'f5 - bb5 - d6 - c6 -', 'a5 - f5 - c5 - - -', 'g5 - bb5 - d6 - - -', 'eb6 - c6 - g5 - - -', 'f#5 - a5 - d6 - - -', 'c6 - a5 - f#5 - - -'],
  },
  forge: { // 溶鉱炉：ハンマーの音が入る、熱く重い曲
    bpm: 118, chords: ['c2 m', 'c2 m', 'db2 M', 'c2 m', 'f1 m', 'ab1 M', 'bb1 M', 'g1 M'], bass: 'x.xx..x.x.xx..x.', bassType: 'sawtooth', cut: 480,
    kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x...x...x...x...', hat2: 'x.x.x.x.x.x.x.xx', clang: 'x...x.x.x...x...', arp: '0.3.0.2.0.3.0.1.', leadType: 'sawtooth', leadVol: .07,
    lead: ['c5 - - g4 c5 - eb5 -', 'f5 - eb5 - c5 - - -', 'db5 - - ab4 db5 - f5 -', 'eb5 - c5 - g4 - - -', 'ab5 - - g5 f5 - c5 -', 'eb5 - - c5 ab4 - - -', 'd5 - f5 - bb5 - - -', 'b4 - d5 - g5 - - -'],
    lead2: ['g5 - eb5 - c5 - eb5 -', 'g5 - - f5 eb5 - - -', 'ab5 - f5 - db5 - f5 -', 'g5 - - eb5 c5 - - -', 'c6 - ab5 - f5 - - -', 'eb6 - c6 - ab5 - - -', 'd6 - bb5 - f5 - bb5 -', 'b5 - g5 - d5 - - -'],
  },
  bossCaptain: { // 幽霊船長：荒れた海の、追い立てる船乗りの曲
    bpm: 166, chords: ['d2 m', 'c2 M', 'bb1 M', 'a1 M', 'd2 m', 'f2 M', 'g2 m', 'a1 M'], bass: 'x.xo.xx.xo.xx.xo', bassType: 'sawtooth', cut: 660,
    kick: 'x..x..x..x..x.x.', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.', hat2: 'xxxxxxxxxxxxxxxx', arp: '0121012103230323', leadType: 'square', leadVol: .08,
    lead: ['d5 - f5 - a5 - f5 -', 'g5 - e5 - c5 - e5 -', 'f5 - d5 - bb4 - d5 -', 'e5 - c#5 - a4 - - -', 'd5 e5 f5 - a5 - d6 -', 'c6 - a5 - f5 - a5 -', 'bb5 a5 g5 - d5 - g5 -', 'a5 - e5 - c#5 - - -'],
    lead2: ['a5 - a5 g5 f5 - d5 -', 'g5 - g5 f5 e5 - c5 -', 'f5 - f5 e5 d5 - bb4 -', 'c#5 - e5 - a5 - - -', 'd6 - a5 - f5 - a5 -', 'c6 - f5 - a5 - c6 -', 'd6 - bb5 - g5 - bb5 -', 'c#6 - a5 - e5 - a5 -'],
  },
  bossSmith: { // 炉の番人：鉄を打つ重い曲
    bpm: 142, chords: ['f1 m', 'f1 m', 'gb1 M', 'f1 m', 'db2 M', 'eb2 M', 'c2 M', 'c2 M'], bass: 'x.x.x.xxx.x.x.xx', bassType: 'square', cut: 540,
    kick: 'x...x...x.x.x...', snare: '....x.......x.x.', hat: 'x.x.x.x.x.x.x.x.', hat2: 'x.xxx.xxx.xxx.xx', clang: 'x..x..x.x..x..x.', arp: '0302030103020301', leadType: 'sawtooth', leadVol: .075,
    lead: ['f5 - - c5 f5 - ab5 -', 'g5 - f5 - c5 - - -', 'gb5 - - db5 gb5 - bb5 -', 'ab5 - f5 - c5 - - -', 'f5 - ab5 - db6 - - -', 'eb5 - g5 - bb5 - - -', 'e5 - g5 - c6 - - -', 'bb5 - g5 - e5 - c5 -'],
    lead2: ['c6 - ab5 - f5 - ab5 -', 'c6 - - bb5 ab5 - f5 -', 'db6 - bb5 - gb5 - bb5 -', 'c6 - - - ab5 - f5 -', 'db6 - ab5 - f5 - ab5 -', 'eb6 - bb5 - g5 - bb5 -', 'c6 - g5 - e5 - g5 -', 'c6 - bb5 - g5 - e5 -'],
  },
  bossClown: { // ピエロ団長：くるったサーカスの行進曲
    bpm: 160, chords: ['c2 m', 'g1 M', 'c2 m', 'g1 M', 'ab1 M', 'eb2 M', 'd2 M', 'g1 M'], bass: 'x.o.x.o.x.o.x.o.', bassType: 'square', cut: 620,
    kick: 'x...x...x...x...', snare: '..x...x...x...xx', hat: 'x.x.x.x.x.x.x.x.', hat2: 'xxxxxxxxxxxxxxxx', arp: '0121012103210321', leadType: 'square', leadVol: .08,
    lead: ['c5 b4 c5 c#5 d5 - eb5 -', 'd5 c#5 d5 eb5 f5 - g5 -', 'g5 f#5 g5 - eb5 - c5 -', 'b4 c5 d5 - g4 - - -', 'ab5 g5 ab5 - eb5 - c5 -', 'bb5 a5 bb5 - g5 - eb5 -', 'a5 - f#5 - d5 - f#5 -', 'g5 f5 d5 b4 g4 - - -'],
    lead2: ['g5 f#5 g5 - c6 - g5 -', 'f5 e5 f5 - b5 - d5 -', 'eb5 d5 eb5 g5 c6 - - -', 'd5 - b4 - g5 - d5 -', 'c6 b5 c6 - ab5 - eb5 -', 'g5 f#5 g5 - bb5 - g5 -', 'f#5 - a5 - c6 - a5 -', 'b5 - g5 - d5 - b4 -'],
  },
  bossYeti: { // 雪男：重く踏みしめる曲
    bpm: 138, chords: ['e2 m', 'e2 m', 'f2 M', 'e2 m', 'c2 M', 'd2 m', 'b1 M', 'b1 M'], bass: 'x...x.x.x...xxx.', bassType: 'sawtooth', cut: 560,
    kick: 'x...x.x.x...x.x.', snare: '....x.......x...', hat: 'x...x...x...x...', hat2: 'x.xxx.xxx.xxx.xx', clang: 'x.......x.......', arp: '0.3.2.3.0.3.2.3.', leadType: 'sawtooth', leadVol: .075,
    lead: ['e5 - - e5 g5 - b5 -', 'b5 - a5 - g5 - e5 -', 'f5 - - f5 a5 - c6 -', 'b5 - g5 - e5 - - -', 'g5 - e5 - c5 - e5 -', 'a5 - f5 - d5 - f5 -', 'f#5 - - g5 f#5 - d#5 -', 'b4 - d#5 - f#5 - - -'],
    lead2: ['b4 - e5 - b5 - - -', 'g5 - - f#5 e5 - b4 -', 'c5 - f5 - c6 - a5 -', 'g5 - - - b5 - e5 -', 'c6 - g5 - e5 - g5 -', 'd6 - a5 - f5 - a5 -', 'b5 - f#5 - d#5 - f#5 -', 'a5 - f#5 - b5 - - -'],
  },
  base: { // 拠点：落ち着いた曲
    bpm: 84, soft: true, chords: ['g2 M', 'e2 m', 'c2 M', 'd2 M', 'g2 M', 'e2 m', 'a1 m', 'd2 M'], bass: 'x.......x.....x.', bassType: 'triangle', cut: 900,
    kick: 'x.........x.....', snare: '', hat: '....x.......x...', hat2: '....x.......x...', arp: '0.1.2.3.2.1.2.1.', leadType: 'triangle', leadVol: .15,
    lead: ['b4 - - d5 - - g4 -', 'g4 - - b4 - - e4 -', 'c5 - - e5 - - g4 -', 'a4 - - f#4 - - d4 -', 'b4 - - d5 - - g5 -', 'e5 - - d5 b4 - - -', 'c5 - - b4 a4 - e4 -', 'f#4 - - - a4 - d5 -'],
    lead2: ['d5 - - - b4 - - -', 'e5 - - - g5 - - -', 'e5 - - d5 c5 - - -', 'd5 - - - f#5 - - -', 'g5 - - f#5 d5 - - -', 'b4 - - - e5 - - -', 'a4 - c5 - e5 - - -', 'd5 - - - a4 - - -'],
  },
  bossBrute: { // 暴走巨人：突き進む曲
    bpm: 156, chords: ['c2 m', 'c2 m', 'ab1 M', 'g1 M', 'c2 m', 'bb1 M', 'f1 m', 'g1 M'], bass: 'x.xxx.xxx.xxxoxo', bassType: 'sawtooth', cut: 760,
    kick: 'x..xx..xx..xx.x.', snare: '....x.......x.xx', hat: 'x.x.x.x.x.x.x.x.', hat2: 'xxxxxxxxxxxxxxxx', arp: '0123210301232103', leadType: 'square', leadVol: .085,
    lead: ['c5 - eb5 - g5 - f#5 -', 'g5 - eb5 - c5 - - -', 'ab5 - - g5 eb5 - c5 -', 'd5 - b4 - g4 - - -', 'c5 - eb5 - g5 - c6 -', 'bb5 - f5 - d5 - - -', 'ab5 - f5 - c5 - f5 -', 'g5 - f5 - d5 - b4 -'],
    lead2: ['eb5 - c5 - g4 - c5 -', 'eb5 - g5 - c6 - - -', 'c6 - - bb5 ab5 - eb5 -', 'b5 - g5 - d5 - - -', 'g5 - - f5 eb5 - c5 -', 'd5 - f5 - bb5 - - -', 'c6 - ab5 - f5 - - -', 'b4 - d5 - g5 - b5 -'],
  },
  bossToxic: { // 毒ぶくれ：うねるような重い曲
    bpm: 146, chords: ['d2 m', 'd2 m', 'eb2 M', 'd2 m', 'bb1 M', 'g1 m', 'a1 M', 'a1 M'], bass: 'x..xx..xx..xx.o.', bassType: 'square', cut: 520,
    kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.', hat2: 'x.xxx.xxx.xxx.xx', clang: '......x.......x.', arp: '0.3.2.1.0.3.2.1.', leadType: 'sawtooth', leadVol: .075,
    lead: ['d5 - a4 d5 f5 - e5 -', 'd5 - f5 - a5 - - -', 'bb5 - - a5 g5 - eb5 -', 'f5 - e5 - d5 - - -', 'd5 - f5 - bb5 - a5 -', 'g5 - bb5 - d5 - - -', 'e5 - - f5 e5 - c#5 -', 'a4 - c#5 - e5 - g5 -'],
    lead2: ['a5 - - g5 f5 - d5 -', 'a5 - f5 - d5 - - -', 'g5 - - f5 eb5 - bb4 -', 'd5 - - - f5 - a5 -', 'bb5 - - a5 f5 - d5 -', 'g5 - d5 - bb4 - - -', 'c#5 - e5 - a5 - g5 -', 'e5 - - - c#5 - a4 -'],
  },
  bossMaster: { // 終電の車掌：追われるような最速の曲
    bpm: 172, chords: ['a1 m', 'g1 M', 'f1 M', 'e2 M', 'a1 m', 'c2 M', 'd2 m', 'e2 M'], bass: 'xoxoxoxoxoxoxoxo', bassType: 'sawtooth', cut: 640,
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', hat2: 'x.xxx.xxx.xxx.xx', arp: '0213021302130213', leadType: 'square', leadVol: .08,
    lead: ['a5 - e5 - c5 - e5 -', 'g5 - d5 - b4 - d5 -', 'a5 - f5 - c5 - f5 -', 'g#5 - - b5 e5 - - -', 'c6 - b5 - a5 - e5 -', 'g5 - - e5 c5 - - -', 'f5 - a5 - d6 - c6 -', 'b5 - g#5 - e5 - - -'],
    lead2: ['c5 d5 e5 - a5 - - -', 'b4 d5 g5 - b5 - - -', 'c5 f5 a5 - c6 - - -', 'b5 - - a5 g#5 - e5 -', 'e5 - - d5 c5 - a4 -', 'e5 - g5 - c6 - - -', 'a5 - - g5 f5 - d5 -', 'e5 - g#5 - b5 - - -'],
  },
  final: { // 感染の巣：静かで不気味な曲
    bpm: 112, chords: ['c2 m', 'c2 m', 'ab1 M', 'ab1 M', 'f1 m', 'f1 m', 'g1 M', 'g1 M'], bass: 'x.....x.x...x...', bassType: 'sawtooth', cut: 380,
    kick: 'x.......x.x.....', snare: '....x.......x...', hat: '..x...x...x...x.', hat2: 'x.x.x.xxx.x.x.x.', arp: '0.1.2.3.2.1.2.1.', leadType: 'square', leadVol: .065,
    lead: ['g4 - - - c5 - eb5 -', 'eb5 - d5 - c5 - - -', 'eb5 - - - c5 - ab4 -', 'c5 - - bb4 ab4 - - -', 'f5 - - eb5 c5 - - -', 'ab4 - c5 - f5 - - -', 'd5 - - - b4 - g4 -', 'b4 - d5 - g5 - - -'],
    lead2: ['c5 - eb5 - g5 - - -', 'g5 - f5 - eb5 - c5 -', 'ab5 - - g5 eb5 - - -', 'c5 - eb5 - ab5 - - -', 'ab5 - g5 - f5 - c5 -', 'f5 - - - ab5 - - -', 'g5 - - f5 d5 - b4 -', 'd5 - - - g4 - b4 -'],
  },
  bossMother: { // 大ボス：いちばん壮大な曲。形態が進むと高くなる
    bpm: 162, chords: ['e2 m', 'c2 M', 'd2 M', 'b1 M', 'e2 m', 'g2 M', 'a1 m', 'b1 M'], bass: 'x.xxx.xxx.xxxoxo', bassType: 'sawtooth', cut: 820,
    kick: 'x..xx..xx..xx.x.', snare: '....x.......x.xx', hat: 'x.x.x.x.x.x.x.x.', hat2: 'xxxxxxxxxxxxxxxx', clang: 'x...............', arp: '0123210301232103', leadType: 'square', leadVol: .09,
    lead: ['e5 - - - g5 - b5 -', 'c6 - - b5 g5 - e5 -', 'a5 - - - f#5 - d5 -', 'f#5 - - - d#5 - b4 -', 'e5 - g5 - b5 - e6 -', 'd6 - - b5 g5 - - -', 'c6 - a5 - e5 - c5 -', 'b4 - d#5 - f#5 - a5 -'],
    lead2: ['b5 - - a5 g5 - e5 -', 'g5 - - e5 c5 - - -', 'f#5 - - a5 d6 - - -', 'd#6 - - - b5 - f#5 -', 'e6 - - d6 b5 - g5 -', 'b5 - - a5 g5 - d5 -', 'e5 - a5 - c6 - - -', 'd#6 - b5 - f#5 - - -'],
  },
  town: { // 廃墟の街：静かに歩く曲。大群が来ると全部の楽器が入る
    bpm: 100, chords: ['a1 m', 'f1 M', 'g1 M', 'e2 m', 'a1 m', 'd2 m', 'f1 M', 'e2 M'], bass: 'x.....x...x.....', bassType: 'triangle', cut: 700,
    kick: 'x.........x.....', snare: '........x.......', hat: '....x.......x.x.', hat2: 'x.x.x.xxx.x.x.x.', arp: '0.1.2.3.2.1.3.2.', leadType: 'triangle', leadVol: .14,
    lead: ['a4 - - - c5 - e5 -', 'f5 - - - c5 - a4 -', 'g4 - - - b4 - d5 -', 'e5 - - - b4 - - -', 'c5 - - - e5 - a5 -', 'f5 - - - d5 - - -', 'c5 - a4 - f4 - - -', 'b4 - - - g#4 - - -'],
    lead2: ['e5 - - d5 c5 - - -', 'a4 - - - c5 - f5 -', 'd5 - - b4 g4 - - -', 'b4 - - - g4 - e4 -', 'a5 - - g5 e5 - - -', 'd5 - - - f5 - a5 -', 'a5 - - f5 c5 - - -', 'g#4 - b4 - e5 - - -'],
  },
  ending: { // エンディング：夜明け
    bpm: 92, soft: true, chords: ['c2 M', 'g1 M', 'a1 m', 'f1 M', 'c2 M', 'f1 M', 'g1 M', 'c2 M'], bass: 'x.......x.....x.', bassType: 'triangle', cut: 900,
    kick: 'x.......x.......', snare: '', hat: '....x.......x...', hat2: '....x.......x...', arp: '0.1.2.3.2.3.2.1.', leadType: 'triangle', leadVol: .16,
    lead: ['e5 - g5 - c5 - - -', 'd5 - - b4 g4 - - -', 'c5 - e5 - a5 - g5 -', 'f5 - - e5 c5 - - -', 'g5 - - e5 c5 - e5 -', 'a5 - - g5 f5 - - -', 'd5 - g5 - b5 - - -', 'c6 - - - g5 - - -'],
    lead2: ['g5 - - - e5 - c5 -', 'b4 - d5 - g5 - - -', 'e5 - - - c5 - a4 -', 'c5 - f5 - a5 - - -', 'c6 - - b5 g5 - - -', 'f5 - a5 - c6 - a5 -', 'b5 - - a5 g5 - d5 -', 'e5 - - - c5 - - -'],
  },
};

const BGM = (() => {
  const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const midi = s => { const m = /^([a-g])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  // 楽譜を先に読んでおく
  for (const k in SONGS) { const s = SONGS[k]; s.ch = s.chords.map(c => { const [r, q] = c.split(' '), m = midi(r); return { root: m, tones: [0, q === 'm' ? 3 : 4, 7, 12].map(i => (m % 12) + 60 + i) }; });
    const read = L => L.map(l => { const t = l.split(' '), o = []; t.forEach((n, i) => { if (n === '-' || n === '.') return; let len = 1; while (t[i + len] === '-') len++; o.push({ at: i * 2, m: midi(n), len: len * 2 }); }); return o; }); s.notes = read(s.lead); s.notes2 = read(s.lead2); }
  const noises = new WeakMap();
  const noiseOf = ac => { let b = noises.get(ac); if (!b) { b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noises.set(ac, b); } return b; };
  function tone(ac, out, type, m, t, len, vol, cut, att = .005) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz(m); let n = o;
    if (cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(cut * 2, t); f.frequency.exponentialRampToValueAtTime(cut * .6, t + len); o.connect(f); n = f; }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + max(att, len * .55)); g.gain.exponentialRampToValueAtTime(.0006, t + len); n.connect(g).connect(out); o.start(t); o.stop(t + len + .02); return o;
  }
  function hit(ac, out, type, freq, t, len, vol) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseOf(ac); f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len); }
  function kick(ac, out, t, v) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + .2); o.connect(g).connect(out); o.start(t); o.stop(t + .22); }
  // 16分音符1つ分を鳴らす。level 1:土台だけ 2:メロディ 3:全部
  function step(ac, out, s, i, t, level, key) {
    const p = i % 16, bar = (i / 16 | 0) % 8, part = [s.notes, s.notes2, null, s.notes2][(i / 128 | 0) % 4], d = 60 / s.bpm / 4, c = s.ch[bar], q = s.soft ? .45 : 1, on = k => s[k] && s[k][p] === 'x';
    if (on('kick')) kick(ac, out, t, .5 * q); if (on('snare')) { hit(ac, out, 'bandpass', 1900, t, .13, .32); tone(ac, out, 'triangle', 55, t, .08, .16); }
    if (s.bpm > 142 && i % 128 === 0) hit(ac, out, 'highpass', 3800, t, 1.6, .34); // ボス曲の頭でシンバル
    if (level > 2 ? on('hat2') : on('hat')) hit(ac, out, 'highpass', 7500, t, p % 4 ? .035 : .06, .085 * q);
    if (on('clang')) { tone(ac, out, 'square', 86, t, .16, .022); tone(ac, out, 'square', 92.6, t, .2, .02); hit(ac, out, 'bandpass', 4200, t, .09, .12); }
    const b = s.bass[p]; if (b === 'x' || b === 'o') { let n = 1; while (s.soft && p + n < 16 && s.bass[p + n] === '.') n++; tone(ac, out, s.bassType, c.root + key + (b === 'o' ? 12 : 0), t, d * (s.soft ? min(n, 6) : 1.5), s.soft ? .24 : .2, s.cut); }
    const a = s.arp[p]; if (a !== '.' && (level > 2 || s.soft || level === 1 || !part)) tone(ac, out, 'triangle', c.tones[+a] + key + (level > 2 ? 12 : 0), t, d * (s.soft ? 3 : 1.4), s.soft ? .07 : .06);
    if (level > 1 && part) for (const n of part[bar]) if (n.at === p) { const len = n.len * d * .95, o = tone(ac, out, s.leadType, n.m + key, t, len, s.leadVol, s.leadType === 'triangle' ? 0 : 2200, .012); if (len > .3) { const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 5.5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hz(n.m + key) * .006, t + len); l.connect(g).connect(o.frequency); l.start(t); l.stop(t + len); } } // 長い音は少しゆらす
  }
  // 今の画面に合う曲と厚みを選ぶ
  function want() {
    const s = $('app').dataset.s; if (s === 'title' || s === 'base' || s === 'rec' || s === 'skin' || s === 'lay' || s === 'prep') return ['base', 2, 0, .8]; if (s === 'ending') return performance.now() - jingleAt > 1500 ? ['ending', 2, 0, 1] : null; if (s === 'result') return performance.now() - jingleAt > 3200 ? ['base', 2, 0, .6] : null;
    if (G.over || G.demo) return null; const v = s === 'play' ? 1 : .35; if (G.boss) return G.boss.dead ? null : [G.boss.d.art, 3, (G.boss.phase || 0) * 2, v * 1.15]; if (G.warn) return null; // ボスの前は曲を止めて警報だけにする
    if (G.town) return ['town', G.town.surge ? 3 : 2, 0, v]; return [G.stage.id, G.t < 18 ? 1 : G.t < 75 ? 2 : 3, 0, v];
  }
  let cur = null, bus = null, master = null, at = 0, i = 0, off = false, jingleAt = -1e9, vol = -1;
  function tick() {
    const ac = SND.ac(); if (!ac || ac.state !== 'running') return; const w = off || document.hidden ? null : want(), name = w ? w[0] : null, now = ac.currentTime;
    if (!master) { master = ac.createGain(); master.gain.value = 0; master.connect(SND.bus()); }
    if (name !== cur) { if (bus) { const o = bus; o.gain.setTargetAtTime(0, now, .09); setTimeout(() => o.disconnect(), 900); bus = null; } cur = name; vol = -1; if (name) { bus = ac.createGain(); bus.connect(master); at = now + .12; i = 0; } }
    if (!w) return; if (vol !== w[3]) { vol = w[3]; master.gain.setTargetAtTime(vol * .62, now, .12); }
    const s = SONGS[name]; if (!s) return; const d = 60 / s.bpm / 4; if (at < now) { const n = Math.ceil((now + .05 - at) / d); at += n * d; i += n; } // 止まっていた分は飛ばす
    while (at < now + .22) { step(ac, bus, s, i, at, w[1], w[2]); at += d; i++; }
  }
  setInterval(tick, 60);
  return {
    step, get off() { return off; }, set off(v) { off = v; }, get now() { return cur; },
    jingle(win) { jingleAt = performance.now(); const ac = SND.ac(); if (!ac || off) return; const t = ac.currentTime + .15; (win ? [67, 72, 76, 79, 84] : [64, 60, 57, 52]).forEach((m, k, a) => { const last = k === a.length - 1, x = t + k * (win ? .13 : .26); tone(ac, SND.bus(), 'square', m, x, last ? .9 : .2, .1, 2400); if (last) for (const h of win ? [-5, -8] : [-5, -9]) tone(ac, SND.bus(), 'triangle', m + h, x, .9, .1); }); },
  };
})();
