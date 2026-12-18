// フェーズ8：演出・音。音は本物の音源の代わりに「にせの音源」で、何を作ったかを数えて確かめる
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAIN_TITLES, COMBO_MILESTONES, chainTitleFor, isComboMilestone } from '../src/data/provisional/presentation';
import { BGM, SE } from '../src/data/provisional/sound';
import { SoundSystem, noteFreq, parseVoice } from '../src/ui/audio/sound';
import { Particles } from '../src/ui/fx/particles';
import { createApp, bgmFor } from '../src/ui/app';
import { MemoryStorage } from '../src/save/storage';
import { DEFAULT_SETTINGS, type Settings } from '../src/save/schema';
import { gameData } from '../src/data/registry';
import type { ClearEvent } from '../src/systems/puzzle/types';

/** にせの音源：作られた音の数を数える */
function fakeAudio() {
  const made = { osc: 0, noise: 0, gain: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect(n: unknown) { return n; }, start() {}, stop() {}, gain: param(), frequency: param(), type: '' });
  const ac = {
    currentTime: 0, sampleRate: 8000, state: 'running', destination: {},
    createGain: () => { made.gain++; return node(); },
    createOscillator: () => { made.osc++; return node(); },
    createBufferSource: () => { made.noise++; return { ...node(), buffer: null }; },
    createBiquadFilter: () => node(),
    createBuffer: (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) }),
    resume: () => Promise.resolve(),
    close: () => Promise.resolve(),
  };
  return { made, factory: () => ac as unknown as AudioContext };
}

describe('長いチェーンの称号・コンボの節目', () => {
  it('チェーン数に合う称号が付く（一定数ごとに上がる）', () => {
    expect(chainTitleFor(4)).toBeNull();
    expect(chainTitleFor(5)!.name).toBe('ナイスチェーン');
    expect(chainTitleFor(7)!.name).toBe('ナイスチェーン');
    expect(chainTitleFor(8)!.name).toBe('グレートチェーン');
    expect(chainTitleFor(12)!.name).toBe('エクセレントチェーン');
    expect(chainTitleFor(16)!.name).toBe('ミラクルチェーン');
    expect(chainTitleFor(22)!.name).toBe('レジェンドチェーン');
    expect(chainTitleFor(99)!.name).toBe('レジェンドチェーン');
  });

  it('称号は少ない順・段階は1から順・専用エフェクトはすべて別', () => {
    CHAIN_TITLES.forEach((t, i) => {
      expect(t.tier).toBe(i + 1);
      if (i) expect(t.min).toBeGreaterThan(CHAIN_TITLES[i - 1].min);
    });
    expect(new Set(CHAIN_TITLES.map(t => t.effect)).size).toBe(CHAIN_TITLES.length);
  });

  it('コンボの節目', () => {
    expect(isComboMilestone(4)).toBe(false);
    expect(isComboMilestone(5)).toBe(true);
    expect(isComboMilestone(10)).toBe(true);
    expect([...COMBO_MILESTONES]).toEqual([...COMBO_MILESTONES].sort((a, b) => a - b));
  });
});

describe('BGM・効果音のデータ', () => {
  it('音符の高さ', () => {
    expect(noteFreq('A4')).toBeCloseTo(440);
    expect(noteFreq('C5')).toBeCloseTo(523.25, 1);
    expect(noteFreq('A#1')).toBeCloseTo(58.27, 1);
    expect(() => noteFreq('H2')).toThrow();
  });

  it('のばす記号は前の音を長くする', () => {
    const v = parseVoice('C4 - - . E4 | G4 -');
    expect(v.steps).toBe(7);
    expect(v.notes.map(n => [n.step, n.len])).toEqual([[0, 3], [4, 1], [5, 2]]);
  });

  it('すべての曲が読めて、メロディとベースの長さがそろい、小節（8つ）で割り切れる', () => {
    for (const [name, b] of Object.entries(BGM)) {
      const lead = parseVoice(b.lead), bass = parseVoice(b.bass);
      expect(lead.steps, name).toBe(bass.steps);
      expect(lead.steps % 8, name).toBe(0);
      if ('drums' in b && b.drums) expect(b.drums.split(/\s+/).length, name).toBe(8);
    }
  });

  it('効果音はどれも鳴る長さと音量が正しい', () => {
    for (const [name, tones] of Object.entries(SE)) {
      expect(tones.length, name).toBeGreaterThan(0);
      for (const t of tones) {
        expect(t.dur, name).toBeGreaterThan(0);
        expect(t.vol ?? 0.2, name).toBeLessThanOrEqual(0.6);
      }
    }
  });
});

describe('音のしくみ', () => {
  let settings: Settings;
  beforeEach(() => { settings = { ...DEFAULT_SETTINGS }; });
  afterEach(() => { vi.useRealTimers(); });

  it('音を出せない環境でも止まらず、鳴らそうとした音は記録される', () => {
    const s = new SoundSystem(() => settings, () => null);
    s.unlock();
    s.play('hit');
    s.play('hit');
    s.cry('volg', 'fire', 'baby');
    s.bgm('battle');
    expect(s.available).toBe(false);
    expect(s.stats.se.hit).toBe(2);
    expect(s.stats.cries).toEqual(['volg:baby']);
    expect(s.stats.bgm).toBe('battle');
  });

  it('効果音・鳴き声は音源で音を作る。効果音の音量が0なら作らない', () => {
    const { made, factory } = fakeAudio();
    const s = new SoundSystem(() => settings, factory);
    s.unlock();
    s.play('enemyAttack'); // のこぎり波＋ざっという音
    expect(made.osc).toBe(1);
    expect(made.noise).toBe(1);
    s.cry('volg', 'fire', 'final');
    expect(made.osc).toBe(3); // 声＋ふるえ
    settings.seVolume = 0;
    s.play('clear');
    expect(made.osc).toBe(3);
  });

  it('BGM は最初の操作のあとで流れはじめ、切りかえ・停止ができる', () => {
    vi.useFakeTimers();
    const { made, factory } = fakeAudio();
    const s = new SoundSystem(() => settings, factory);
    s.bgm('menu'); // まだ音源がない
    expect(made.osc).toBe(0);
    s.unlock(); // 最初のタップ
    expect(made.osc).toBeGreaterThan(0);
    const n = made.osc;
    s.bgm('menu'); // 同じ曲ならそのまま
    expect(made.osc).toBe(n);
    s.bgm(null);
    vi.advanceTimersByTime(1000);
    expect(made.osc).toBe(n); // 止まったら新しい音は作らない
  });

  it('振動は設定がオンのときだけ', () => {
    const vib = vi.fn();
    Object.defineProperty(globalThis.navigator, 'vibrate', { value: vib, configurable: true });
    const s = new SoundSystem(() => settings, () => null);
    s.vibrate(50);
    settings.vibration = false;
    s.vibrate(50);
    expect(vib).toHaveBeenCalledTimes(1);
    expect(s.stats.vibrations).toBe(1);
  });
});

describe('画面効果の粒', () => {
  it('弾は届いたときに1回だけ知らせ、時間がたつと効果は消える', () => {
    let now = 0;
    const p = new Particles(() => now);
    const arrive = vi.fn();
    p.projectile(0, 0, 100, 0, '#fff', 200, 6, arrive);
    p.burst(10, 10, { count: 5, life: 300 });
    p.ring(0, 0, 50, '#fff', 300);
    for (; now <= 2000; now += 16) p.render(null, 300, 300);
    expect(arrive).toHaveBeenCalledTimes(1);
    expect(p.count).toBe(0);
  });
});

describe('画面とBGM・バトルの演出', () => {
  const d = gameData();

  it('画面ごとのBGM（大型ボスは専用・リザルトは勝ち負けの短い曲だけ）', () => {
    expect(bgmFor(d, 'home', {})).toBe('menu');
    expect(bgmFor(d, 'gacha', {})).toBe('menu');
    expect(bgmFor(d, 'battle', { stageId: 'a1_s1' })).toBe('battle');
    expect(bgmFor(d, 'battle', { stageId: 'a1_boss' })).toBe('boss');
    expect(bgmFor(d, 'result', {})).toBeNull();
  });

  it('画面を移るとBGMが切りかわり、ボタンは押した音・戻るは戻る音', () => {
    const root = document.createElement('div');
    const ctx = createApp(root, new MemoryStorage(), new SoundSystem(() => DEFAULT_SETTINGS, () => null));
    expect(ctx.sound.stats.bgm).toBe('menu');
    root.querySelector<HTMLElement>('#start')!.click();
    expect(ctx.sound.stats.se.tap).toBe(1);
    root.querySelector<HTMLElement>('[data-go="settings"]')!.click();
    root.querySelector<HTMLElement>('.back')!.click();
    expect(ctx.sound.stats.se.back).toBe(1);
  });

  it('バトル：長いチェーンで称号、コンボの節目で大きな表示と音。攻撃は弾が届いてからダメージ数字', () => {
    vi.useFakeTimers();
    window.history.replaceState({}, '', '/?debug&seed=3');
    const root = document.createElement('div');
    const ctx = createApp(root, new MemoryStorage(), new SoundSystem(() => DEFAULT_SETTINGS, () => null));
    ctx.router.navigate('battle', { stageId: 'a1_s1' });
    expect(ctx.sound.stats.bgm).toBe('battle');
    expect(root.querySelector('#battle-intro.show')).not.toBeNull();
    expect(ctx.sound.stats.se.battleStart).toBe(1);
    const P = (globalThis as unknown as { __puzzle: { ctl: { listeners: Set<(e: ClearEvent) => void> } } }).__puzzle;
    const pieces = Array.from({ length: 12 }, (_, i) => ({ id: 1000 + i, kind: { type: 'element' as const, element: 'light' as const }, key: 'e:light', x: i % 7, y: Math.floor(i / 7), drawX: 0, drawY: 0 }));
    const ev: ClearEvent = { key: 'e:light', kind: { type: 'element', element: 'light' }, count: 12, combo: 5, pieces: pieces as never, time: 0 };
    for (const l of P.ctl.listeners) l(ev);
    const title = root.querySelector('#chain-title')!;
    expect(title.classList.contains('show')).toBe(true);
    expect(title.textContent).toContain('エクセレントチェーン');
    expect(root.querySelector('#combo-burst')!.textContent).toBe('5 COMBO!');
    expect(ctx.sound.stats.se.title).toBe(1);
    expect(ctx.sound.stats.se.comboBig).toBe(1);
    expect(ctx.sound.stats.se.clear).toBe(1);
    vi.advanceTimersByTime(2000);
    expect(title.classList.contains('show')).toBe(false);
    ctx.router.reset('home');
    window.history.replaceState({}, '', '/');
  });
});
