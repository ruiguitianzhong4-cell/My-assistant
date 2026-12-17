// アプリ全体を jsdom で動かし、12画面すべてに遷移できること・保存が効くことを確かめる
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/ui/app';
import { MemoryStorage } from '../src/save/storage';
import { SAVE_KEY } from '../src/save/saveManager';

let root: HTMLElement;
let storage: MemoryStorage;
const screenId = () => root.querySelector('[data-screen]')!.getAttribute('data-screen');
const click = (sel: string) => {
  const el = root.querySelector<HTMLElement>(sel);
  if (!el) throw new Error(`見つからない: ${sel}`);
  el.click();
};

beforeEach(() => {
  root = document.createElement('div');
  storage = new MemoryStorage();
});

describe('アプリ（画面遷移）', () => {
  it('タイトル → ホーム → 各メニュー', () => {
    createApp(root, storage);
    expect(screenId()).toBe('title');
    click('#start');
    expect(screenId()).toBe('home');
    for (const id of ['stageSelect', 'party', 'monsterList', 'training', 'gacha', 'settings']) {
      click(`[data-go="${id}"]`);
      expect(screenId()).toBe(id);
      click('.back');
      expect(screenId()).toBe('home');
    }
  });

  it('ステージ選択 → 出撃準備（進化ルート）→ バトル → リザルト → ステージ選択', () => {
    createApp(root, storage);
    click('#start');
    click('[data-go="stageSelect"]');
    expect(root.querySelector<HTMLButtonElement>('[data-stage="a1_s2"]')!.disabled).toBe(true); // 未解放
    click('[data-stage="a1_s1"]');
    expect(screenId()).toBe('evolutionRoute');
    expect(root.textContent).toContain('はじまりの草原');
    vi.useFakeTimers();
    window.history.replaceState({}, '', '/?debug');
    click('#sortie');
    expect(screenId()).toBe('battle');
    expect(root.querySelectorAll('[data-enemy]')).toHaveLength(2); // a1_s1 第1戦は2体
    expect(root.querySelectorAll('[data-skill]')).toHaveLength(5);
    type P = { battle: import('../src/systems/battle/battle').Battle };
    const puzzle = () => (globalThis as unknown as { __puzzle: P }).__puzzle;
    const winNow = () => {
      const { battle } = puzzle();
      for (const e of battle.enemies) e.hp = 1;
      for (let i = 0; i < battle.enemies.length; i++) battle.applyClear({ key: 'm:arseon', kind: { type: 'monster', monsterId: 'arseon' }, count: 3, combo: 1, pieces: [], time: 0 });
      expect(battle.outcome).toBe('win');
      vi.advanceTimersByTime(2000);
    };
    // 第1戦：勝つ → リザルト（HP回復・次の戦闘へ）
    expect(root.querySelector('#battle-stage')!.textContent).toContain('第1戦／3');
    winNow();
    expect(screenId()).toBe('result');
    expect(root.querySelector('#outcome')!.textContent).toBe('勝利！');
    expect(root.querySelector('#heal-info')).not.toBeNull();
    const coin1 = JSON.parse(storage.getItem('monsterChain.save')!).currency.coin;
    expect(coin1).toBe(20); // 通常敵2体ぶん（報酬はバトルごとに保存）
    // 第2戦（強敵）
    click('#next-battle');
    expect(screenId()).toBe('battle');
    expect(root.querySelector('#battle-stage')!.textContent).toContain('第2戦／3');
    expect(puzzle().battle.enemies.some(e => e.def.rank === 'strong')).toBe(true);
    winNow();
    // 第3戦（ステージボス・固定）
    click('#next-battle');
    expect(puzzle().battle.enemies.map(e => e.def.id)).toEqual(['b_beetle']);
    winNow();
    expect(root.querySelector('#outcome')!.textContent).toBe('ステージクリア！');
    expect(root.querySelector('#clear-reward')!.textContent).toContain('初回クリア');
    expect(root.querySelector('#unlocked')!.textContent).toContain('火山のふもと');
    vi.useRealTimers();
    window.history.replaceState({}, '', '/');
    const save = JSON.parse(storage.getItem('monsterChain.save')!);
    expect(save.stageClears.a1_s1).toEqual({ normal: true });
    expect(save.unlockedStages).toContain('a1_s2');
    expect(save.currency.gem).toBe(30);
    click('#to-stages');
    expect(screenId()).toBe('stageSelect');
    expect(root.querySelector<HTMLButtonElement>('[data-stage="a1_s2"]')!.disabled).toBe(false);
    // ノーマルをクリアしたのでハードが選べる
    click('[data-stage="a1_s1"]');
    expect(root.querySelector<HTMLButtonElement>('[data-difficulty="hard"]')!.disabled).toBe(false);
    click('[data-difficulty="hard"]');
    expect(root.querySelector('#sortie')!.textContent).toContain('ハード');
    click('.back');
    click('.back');
    expect(screenId()).toBe('home');
  });

  it('負けたらステージ失敗：報酬なし・再挑戦は第1戦から。ハードは未クリアだと選べない', () => {
    createApp(root, storage);
    click('#start');
    click('[data-go="stageSelect"]');
    click('[data-stage="a1_s1"]');
    expect(root.querySelector<HTMLButtonElement>('[data-difficulty="hard"]')!.disabled).toBe(true);
    expect(root.querySelector('#enemy-info')!.textContent).toContain('大角カブト');
    vi.useFakeTimers();
    window.history.replaceState({}, '', '/?debug');
    click('#sortie');
    const { battle } = (globalThis as unknown as { __puzzle: { battle: import('../src/systems/battle/battle').Battle } }).__puzzle;
    battle.hp = 1;
    for (let i = 0; i < 200 && battle.running; i++) battle.update(0.1);
    expect(battle.outcome).toBe('lose');
    vi.advanceTimersByTime(2000);
    expect(root.querySelector('#outcome')!.textContent).toBe('敗北…');
    expect(root.querySelector('#fail-info')).not.toBeNull();
    expect(JSON.parse(storage.getItem('monsterChain.save')!).currency.coin).toBe(0);
    click('#retry');
    expect(screenId()).toBe('battle');
    expect(root.querySelector('#battle-stage')!.textContent).toContain('第1戦／3');
    vi.useRealTimers();
    window.history.replaceState({}, '', '/');
  });

  it('モンスター一覧 → 図鑑（所持と未所持）', () => {
    createApp(root, storage);
    click('#start');
    click('[data-go="monsterList"]');
    expect(root.querySelectorAll('[data-monster]')).toHaveLength(15);
    click('[data-monster="volg"]');
    expect(screenId()).toBe('monsterDetail');
    expect(root.textContent).toContain('炎竜ヴォルグ');
    expect(root.textContent).toContain('覇炎竜ヴォルグ');
    click('.back');
    click('[data-monster="gladio"]');
    expect(root.textContent).toContain('まだ仲間になっていません');
  });

  it('編成プリセットの選択は保存され、再起動しても残る', () => {
    createApp(root, storage);
    click('#start');
    click('[data-go="party"]');
    click('[data-preset="2"]');
    expect(JSON.parse(storage.getItem(SAVE_KEY)!).selectedPreset).toBe(2);
    // 空の編成では出撃できない
    click('.back');
    click('[data-go="stageSelect"]');
    click('[data-stage="a1_s1"]');
    expect(root.querySelector('#sortie')).toBeNull();

    const root2 = document.createElement('div');
    const ctx2 = createApp(root2, storage);
    expect(ctx2.store.save.selectedPreset).toBe(2);
  });

  it('設定の変更が保存され、セーブ消去で初期化される', () => {
    const ctx = createApp(root, storage);
    click('#start');
    click('[data-go="settings"]');
    const bgm = root.querySelector<HTMLInputElement>('#bgm')!;
    bgm.value = '30';
    bgm.dispatchEvent(new Event('change'));
    const vib = root.querySelector<HTMLInputElement>('#vibration')!;
    vib.checked = false;
    vib.dispatchEvent(new Event('change'));
    expect(ctx.store.save.settings).toMatchObject({ bgmVolume: 0.3, vibration: false });
    expect(JSON.parse(storage.getItem(SAVE_KEY)!).settings.bgmVolume).toBe(0.3);

    vi.stubGlobal('confirm', () => true);
    click('#reset-save');
    vi.unstubAllGlobals();
    expect(screenId()).toBe('title');
    expect(ctx.store.save.settings.bgmVolume).toBe(0.7);
  });

  it('壊れたセーブで起動するとタイトルでお知らせする', () => {
    storage.setItem(SAVE_KEY, '{oops');
    createApp(root, storage);
    expect(root.textContent).toContain('新しく始めます');
  });
});

describe('出撃準備：出現しないピースのお知らせ', () => {
  it('ステージの出現属性にない属性のモンスターを知らせる', () => {
    const storage = new MemoryStorage();
    const root = document.createElement('div');
    const ctx = createApp(root, storage);
    ctx.store.update(d => { d.unlockedStages.push('a1_s2'); }); // 火水木光（闇なし）
    ctx.router.reset('home');
    ctx.router.navigate('evolutionRoute', { stageId: 'a1_s2' });
    expect(root.querySelector('#absent-pieces')!.textContent).toContain('影竜ゼルガード');
    ctx.router.navigate('evolutionRoute', { stageId: 'a1_s1' });
    expect(root.querySelector('#absent-pieces')).toBeNull();
    expect(root.querySelector('#element-pieces')).toBeNull();
  });

  it('編成にいない出現属性は「属性ピース」として出ることを知らせる', () => {
    const storage = new MemoryStorage();
    const root = document.createElement('div');
    const ctx = createApp(root, storage);
    ctx.store.update(d => { d.presets[d.selectedPreset].members = ['volg', 'nereis', 'balgros', 'arseon', null]; }); // 闇なし
    ctx.router.reset('home');
    ctx.router.navigate('evolutionRoute', { stageId: 'a1_s1' });
    expect(root.querySelector('#element-pieces')!.textContent).toContain('闇');
  });
});

describe('進化ルート設定（出撃準備）', () => {
  it('ルートを選ぶとステージごとに保存され、次回も引き継がれ、バトルで使われる', () => {
    const storage = new MemoryStorage();
    const root = document.createElement('div');
    const ctx = createApp(root, storage);
    ctx.router.reset('home');
    ctx.router.navigate('evolutionRoute', { stageId: 'a1_s1' });
    expect(root.querySelector('[data-route="volg:0"]')!.classList.contains('on')).toBe(true); // 初期はルートA
    root.querySelector<HTMLElement>('[data-route="volg:2"]')!.click();
    expect(root.querySelector('[data-route="volg:2"]')!.classList.contains('on')).toBe(true);
    expect(root.querySelector('[data-route-name="volg"]')!.textContent).toContain('竜騎王ヴォルグ');
    expect(JSON.parse(storage.getItem(SAVE_KEY)!).evolutionRoutes).toEqual({ a1_s1: { volg: 2 } });
    // 別のステージは別に保存される
    ctx.store.update(d => { d.unlockedStages.push('a1_s2'); });
    ctx.router.navigate('evolutionRoute', { stageId: 'a1_s2' });
    expect(root.querySelector('[data-route="volg:0"]')!.classList.contains('on')).toBe(true);
    // 再起動しても残る
    const root2 = document.createElement('div');
    const ctx2 = createApp(root2, storage);
    expect(ctx2.store.save.evolutionRoutes.a1_s1.volg).toBe(2);
    // バトルで使われる
    window.history.replaceState({}, '', '/?debug');
    ctx2.router.reset('home');
    ctx2.router.navigate('battle', { stageId: 'a1_s1' });
    const { battle } = (globalThis as unknown as { __puzzle: { battle: import('../src/systems/battle/battle').Battle } }).__puzzle;
    expect(battle.evolution.route('volg')).toBe(2);
    ctx2.router.reset('home');
    window.history.replaceState({}, '', '/');
  });
});
