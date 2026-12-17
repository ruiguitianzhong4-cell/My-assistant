import { describe, expect, it } from 'vitest';
import { readWinningHand, waitingKinds, type Meld } from '../src/rules/mahjong/hand';
import type { Tile, TileKind } from '../src/rules/mahjong/tiles';
import { evaluateWin, type WinContext } from '../src/rules/mahjong/yaku';

// "123m456p789s11z" 形式で牌を作る（0 = 赤五）
let n = 0;
function tiles(s: string): Tile[] {
  const out: Tile[] = [];
  for (const m of s.matchAll(/(\d+)([mpsz])/g)) {
    for (const d of m[1]) {
      const red = d === '0';
      out.push({ id: `x${n++}`, kind: `${m[2]}${red ? 5 : d}` as TileKind, red });
    }
  }
  return out;
}
/** 手牌13枚＋和了牌で和了を評価する */
function win(hand: string, winTile: string, opts: Partial<WinContext> = {}) {
  const w = tiles(winTile)[0];
  return evaluateWin({
    concealed: [...tiles(hand), w],
    melds: [],
    winTile: w,
    isTsumo: true,
    isRiichi: false,
    isDoubleRiichi: false,
    isIppatsu: false,
    isDealer: false,
    seatWind: 'z3',
    roundWind: 'z1',
    isFirstDrawNoCalls: false,
    isRinshan: false,
    isChankan: false,
    doraIndicators: [],
    uraIndicators: [],
    ...opts,
  });
}
const names = (r: ReturnType<typeof win>) => [...(r?.yaku.map((y) => y.name) ?? []), ...(r?.yakuman.map((y) => y.name) ?? [])].sort();

describe('和了形の判定', () => {
  it('4面子1雀頭・七対子・国士無双を和了と判定する', () => {
    const w = tiles('5p')[0];
    expect(readWinningHand([...tiles('123m456m789m11p34p'), w], [], w, true).length).toBeGreaterThan(0);
    const c = tiles('2z')[0];
    expect(readWinningHand([...tiles('1111m3355p77s112z'), c], [], c, true)).toEqual([]); // 同じ牌4枚は七対子にならない
    const k = tiles('1m')[0];
    expect(readWinningHand([...tiles('19m19p19s1234567z'), k], [], k, true)[0]).toEqual({ form: 'kokushi', thirteenWait: true });
  });
  it('バラバラの手は和了ではない', () => {
    const w = tiles('9s')[0];
    expect(readWinningHand([...tiles('135m246p1357s123z'), w], [], w, true)).toEqual([]);
  });
  it('聴牌の待ちを求める（多面待ち）', () => {
    expect(waitingKinds(tiles('2345678m111p999s'), []).sort()).toEqual(['m2', 'm5', 'm8'].sort());
    expect(waitingKinds(tiles('1112345678999m'.slice(0, 13) + 'm'), []).length).toBe(9); // 純正九蓮の形
    expect(waitingKinds(tiles('135m246p1357s123z'), [])).toEqual([]);
  });
});

describe('役', () => {
  it('ドラだけでは和了できない（役なし）', () => {
    // ロン・嵌張待ち・么九牌あり → 役なし。ドラが3枚あっても和了できない
    expect(win('123m456m789p11s35s', '4s', { isTsumo: false, doraIndicators: ['s3'] })).toBeNull();
    // 同じ手でもツモなら門前清自摸和で和了できる
    expect(names(win('123m456m789p11s35s', '4s', { doraIndicators: ['s3'] }))).toEqual(['門前清自摸和']);
  });
  it('門前ツモ・平和・断么九', () => {
    expect(names(win('234m456m678p22s34s', '5s'))).toEqual(['平和', '断么九', '門前清自摸和'].sort());
  });
  it('立直・一発・裏ドラ・ダブル立直', () => {
    const r = win('234m456m678p22s34s', '5s', { isRiichi: true, isIppatsu: true, uraIndicators: ['s1'] });
    expect(names(r)).toContain('立直');
    expect(names(r)).toContain('一発');
    expect(r!.ura).toBe(2); // 2索が2枚
    const d = win('234m456m678p22s34s', '5s', { isRiichi: true, isDoubleRiichi: true });
    expect(names(d)).toContain('ダブル立直');
    expect(names(d)).not.toContain('立直');
  });
  it('裏ドラは立直していないと数えない', () => {
    expect(win('234m456m678p22s34s', '5s', { uraIndicators: ['s1'] })!.ura).toBe(0);
  });
  it('ドラ・赤ドラは翻数に加算（役ではない）', () => {
    const r = win('234m406m678p22s34s', '5s', { doraIndicators: ['s1'] });
    expect(r!.dora).toBe(2);
    expect(r!.aka).toBe(1);
    expect(r!.han).toBe(3 + 2 + 1); // ツモ・平和・断么九 + ドラ2 + 赤1
  });
  it('役牌：親のダブ東は2翻、子の西は自風1翻', () => {
    const dealer = win('111z234m567p89s55s', '7s', { isTsumo: false, isDealer: true, seatWind: 'z1' });
    expect(dealer!.yaku.filter((y) => y.name === '自風' || y.name === '場風')).toHaveLength(2);
    const child = win('333z234m567p89s55s', '7s', { isTsumo: false });
    expect(names(child)).toEqual(['自風']);
  });
  it('七対子・二盃口は高い方で読む', () => {
    expect(names(win('1133m5577p9911s4z', '4z'))).toContain('七対子');
    const r = win('112233m445566p7s', '7s', { isTsumo: false });
    expect(names(r)).toContain('二盃口');
    expect(names(r)).not.toContain('七対子');
  });
  it('一気通貫・三色同順・混一色・清一色', () => {
    expect(names(win('123456789m11z23m', '4m', { isTsumo: false }))).toEqual(['一気通貫', '混一色'].sort());
    expect(names(win('123m123p123s99m45m', '6m', { isTsumo: false }))).toContain('三色同順');
    expect(names(win('111234567m99m55m', '5m', { isTsumo: false }))).toContain('清一色');
  });
  it('対々和・三暗刻（ロンのシャンポンで完成した刻子は暗刻に数えない）', () => {
    const tsumo = win('111m222p333s44m55z', '4m');
    expect(names(tsumo)).toEqual(['四暗刻']); // ツモなら四暗刻
    const ron = win('111m222p333s44m55z', '4m', { isTsumo: false });
    expect(names(ron)).toEqual(['三暗刻', '対々和'].sort());
  });
  it('チャンタ・純チャン・小三元・混老頭', () => {
    expect(names(win('123m789p111s99m11z', '1z', { isTsumo: false }))).toEqual(['場風', '混全帯么九'].sort());
    expect(names(win('123m789p111s99m79s', '8s', { isTsumo: false }))).toContain('純全帯么九');
    expect(names(win('555z666z77z123m99', '9p'.replace('9p', '9m'), { isTsumo: false }))).toEqual([]); // 形が不正
    expect(names(win('555z666z77z123m99m', '9m', { isTsumo: false }))).toContain('小三元');
    expect(names(win('111m999p11z99s', '9s', { isTsumo: false }))).toEqual([]);
    expect(names(win('111m999p111z99s11s', '1s', { isTsumo: false }))).toEqual(['三暗刻', '場風', '混老頭', '対々和'].sort());
  });
});

describe('役満', () => {
  it('国士無双（13面待ちはダブル役満）', () => {
    expect(win('19m19p19s1234567z', '1m')!.yakumanTotal).toBe(2);
    expect(win('19m19p19s123456z1m', '7z')!.yakumanTotal).toBe(1);
  });
  it('大三元・字一色・緑一色・清老頭・大四喜', () => {
    expect(names(win('555z666z777z123m9m', '9m', { isTsumo: false }))).toEqual(['大三元']);
    expect(names(win('111z222z333z44z55z', '5z', { isTsumo: false }))).toContain('字一色');
    expect(names(win('234s234s666s88s66z', '6z', { isTsumo: false }))).toContain('緑一色');
    expect(names(win('111m999m111p99p99s', '9s', { isTsumo: false }))).toEqual(['清老頭']);
    expect(win('111z222z333z444z5z', '5z', { isTsumo: false })!.yakumanTotal).toBeGreaterThanOrEqual(3); // 大四喜(2)+字一色(1)
  });
  it('九蓮宝燈（9面待ちは純正＝ダブル）', () => {
    expect(names(win('1112345678999m', '5m'))).toContain('純正九蓮宝燈');
    expect(names(win('1112345678999m'.replace('1112', '1113'), '2m'))).toContain('九蓮宝燈');
  });
  it('天和・地和', () => {
    expect(names(win('234m456m678p22s34s', '5s', { isFirstDrawNoCalls: true, isDealer: true }))).toContain('天和');
    expect(names(win('234m456m678p22s34s', '5s', { isFirstDrawNoCalls: true }))).toContain('地和');
  });
  it('数え役満：13翻以上', () => {
    // 立直1・ツモ1・清一色6・一通2・一盃口1・ドラ2（五萬×2）＝13翻
    const r = win('123456789m789m5m', '5m', { isRiichi: true, doraIndicators: ['m4'] });
    expect(r!.yakumanTotal).toBe(0);
    expect(r!.han).toBeGreaterThanOrEqual(13);
    expect(r!.isKazoeYakuman).toBe(true);
  });
});

describe('鳴きを含む手（Phase 2c の準備）', () => {
  it('鳴くと門前限定役は消え、食い下がり役は翻数が下がる', () => {
    const chi: Meld = { type: 'chi', tiles: tiles('789m') };
    const w = tiles('6m')[0];
    const r = evaluateWin({
      concealed: [...tiles('123m456m11z45m'.replace('45m', '')), ...tiles('45m'), w].slice(0, 11),
      melds: [chi],
      winTile: w,
      isTsumo: true,
      isRiichi: false,
      isDoubleRiichi: false,
      isIppatsu: false,
      isDealer: false,
      seatWind: 'z3',
      roundWind: 'z1',
      isFirstDrawNoCalls: false,
      isRinshan: false,
      isChankan: false,
      doraIndicators: [],
      uraIndicators: [],
    });
    expect(r?.yaku.map((y) => [y.name, y.han])).toEqual([
      ['混一色', 2],
      ['一気通貫', 1],
    ]);
  });
});
