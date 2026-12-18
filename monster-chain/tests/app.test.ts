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
    expect(root.querySelector<HTMLButtonElement>('[data-route="volg:2"]')!.disabled).toBe(true); // 熟練度が足りない
    ctx.store.update(d => { d.monsters.volg.mastery = 60; });
    ctx.router.refresh();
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

describe('フェーズ6：編成・育成・モンスター解放', () => {
  const save = () => JSON.parse(storage.getItem(SAVE_KEY)!);

  it('編成：枠を選んでメンバーを入れる・入れかえる・はずす。名前を変える', () => {
    const ctx = createApp(root, storage);
    ctx.store.update(d => { d.unlockedMonsters.push('gladio'); });
    click('#start');
    click('[data-go="party"]');
    // 5番目（ゼルガード）をグラディオにする
    click('[data-slot="4"]');
    expect(root.querySelector('#picker')).not.toBeNull();
    click('[data-pick="gladio"]');
    expect(save().presets[0].members).toEqual(['volg', 'nereis', 'balgros', 'arseon', 'gladio']);
    // 1番目にネレイス（2番目にいる）を選ぶと入れかわる（同じモンスターは1体まで）
    click('[data-slot="0"]');
    click('[data-pick="nereis"]');
    expect(save().presets[0].members).toEqual(['nereis', 'volg', 'balgros', 'arseon', 'gladio']);
    // はずすと出撃できない
    click('[data-slot="2"]');
    click('#slot-clear');
    expect(save().presets[0].members[2]).toBeNull();
    expect(root.querySelector('#party-incomplete')).not.toBeNull();
    // 名前の変更
    const input = root.querySelector<HTMLInputElement>('#preset-name')!;
    input.value = '火パーティ';
    input.dispatchEvent(new Event('change'));
    expect(save().presets[0].name).toBe('火パーティ');
    expect(root.querySelector('[data-preset="0"]')!.textContent).toBe('火パーティ');
  });

  it('欠片がたまると一覧・図鑑から仲間にでき、編成に入れられる', () => {
    const ctx = createApp(root, storage);
    ctx.store.update(d => { d.shards.gladio = 10; d.shards.ordia = 3; });
    click('#start');
    click('[data-go="monsterList"]');
    expect(root.querySelector('[data-monster="gladio"]')!.textContent).toContain('仲間にできる');
    expect(root.querySelector('[data-monster="ordia"]')!.textContent).toContain('欠片 3/30');
    click('[data-monster="ordia"]');
    expect(root.querySelector<HTMLButtonElement>('[data-unlock="ordia"]')!.disabled).toBe(true);
    expect(root.textContent).toContain('黄昏の丘'); // 欠片の入手先
    click('.back');
    click('[data-monster="gladio"]');
    click('[data-unlock="gladio"]');
    expect(save().unlockedMonsters).toContain('gladio');
    expect(save().shards.gladio).toBeUndefined();
    expect(root.textContent).toContain('溶岩獣グラディオ');
    expect(root.textContent).not.toContain('まだ仲間になっていません');
  });

  it('育成：専用レベルを上げると報酬。熟練度でルートと開始進化段階の条件が見える', () => {
    const ctx = createApp(root, storage);
    ctx.store.update(d => { d.currency.coin = 1000; d.shards.volg = 4; d.monsters.volg.mastery = 130; d.stageClears.a1_s3 = { normal: true }; });
    click('#start');
    click('[data-go="training"]');
    expect(root.querySelector('[data-train="volg"]')!.textContent).toContain('Lv UP可');
    click('[data-train="volg"]');
    expect(root.querySelector('#start-stage')!.textContent).toContain('成体');
    expect(root.querySelector('[data-route-req="2"]')!.textContent).toContain('✓');
    click('#level-up');
    expect(root.querySelector('#level')!.textContent).toBe('Lv.2');
    expect(root.querySelector('#level-msg')!.textContent).toContain('Lv.2');
    expect(save().monsters.volg.level).toBe(2);
    expect(save().currency).toEqual({ coin: 900, gem: 5 });
    // 欠片が足りなくなるまで
    click('#level-up');
    expect(save().monsters.volg.level).toBe(3);
    expect(root.querySelector<HTMLButtonElement>('#level-up')!.textContent).toBe('欠片が足りません');
  });

  it('開始進化段階は出撃準備とバトルに反映される', () => {
    const ctx = createApp(root, storage);
    ctx.store.update(d => { d.monsters.volg.mastery = 130; d.stageClears.a1_s3 = { normal: true }; });
    ctx.router.reset('home');
    ctx.router.navigate('evolutionRoute', { stageId: 'a1_s1' });
    expect(root.querySelector('[data-start-stage="volg"]')!.textContent).toContain('成体');
    window.history.replaceState({}, '', '/?debug');
    click('#sortie');
    const { battle } = (globalThis as unknown as { __puzzle: { battle: import('../src/systems/battle/battle').Battle } }).__puzzle;
    expect(battle.members[0].form.stage).toBe('adult');
    expect(battle.members[1].form.stage).toBe('baby');
    ctx.router.reset('home');
    window.history.replaceState({}, '', '/');
  });
});

describe('フェーズ7：ガチャ・スキン', () => {
  const save = () => JSON.parse(storage.getItem(SAVE_KEY)!);

  it('無料1回（1日1回）、ジェムで10回、結果と天井の表示。期間外のピックアップは出ない', () => {
    window.history.replaceState({}, '', '/?debug&today=2026-12-18');
    const ctx = createApp(root, storage);
    click('#start');
    click('[data-go="gacha"]');
    expect(root.querySelectorAll('[data-banner]')).toHaveLength(2); // 通常＋期間限定
    expect(root.querySelector('#rates')!.textContent).toContain('提供割合');
    expect(root.querySelector<HTMLButtonElement>('#pull-10')!.disabled).toBe(true); // ジェム0
    click('#pull-free');
    expect(root.querySelectorAll('#gacha-results [data-result]')).toHaveLength(1);
    expect(save().freeGachaDate).toBe('2026-12-18');
    expect(root.querySelector<HTMLButtonElement>('#pull-free')!.disabled).toBe(true);
    ctx.store.update(d => { d.currency.gem = 500; });
    ctx.router.refresh();
    click('#pull-10');
    expect(root.querySelectorAll('#gacha-results [data-result]')).toHaveLength(10);
    expect(save().currency.gem).toBe(0);
    expect(root.querySelector('#pity')!.textContent).toMatch(/あと \d+ 回/);
    // ピックアップのタブ
    click('[data-banner="pickup_2026_winter"]');
    expect(root.querySelector('#period')!.textContent).toContain('2027-01-31');
    expect(root.querySelector('#pull-free')).toBeNull();
    // 期間外
    window.history.replaceState({}, '', '/?debug&today=2027-03-01');
    ctx.router.refresh();
    expect(root.querySelectorAll('[data-banner]')).toHaveLength(1);
    window.history.replaceState({}, '', '/');
  });

  it('スキンを着せかえるとアイコンが変わる（育成画面）', () => {
    const ctx = createApp(root, storage);
    ctx.store.update(d => { d.skins.push('volg_alt'); });
    click('#start');
    click('[data-go="training"]');
    click('[data-train="volg"]');
    click('[data-skin="volg_alt"]');
    expect(save().equippedSkins).toEqual({ volg: 'volg_alt' });
    expect(root.querySelector('svg[data-skin="volg_alt"]')).not.toBeNull();
    click('[data-skin="none"]');
    expect(save().equippedSkins).toEqual({});
  });
});
