// アプリの組み立て：データ・セーブ・画面をつなぐ。テストからも呼べるように storage を差しかえられる。

import { GameStore } from '../core/gameStore';
import { Router } from '../core/router';
import { gameData, validateGameData } from '../data/registry';
import { SaveManager } from '../save/saveManager';
import { defaultStorage, type KeyValueStorage } from '../save/storage';
import type { AppContext } from './context';
import { SoundSystem } from './audio/sound';
import type { BgmName } from '../data/provisional/sound';
import type { ScreenId, ScreenParams } from '../core/router';
import { titleScreen } from './screens/title';
import { homeScreen } from './screens/home';
import { stageSelectScreen } from './screens/stageSelect';
import { partyScreen } from './screens/party';
import { monsterListScreen } from './screens/monsterList';
import { monsterDetailScreen } from './screens/monsterDetail';
import { evolutionRouteScreen } from './screens/evolutionRoute';
import { battleScreen } from './screens/battle';
import { resultScreen } from './screens/result';
import { gachaScreen } from './screens/gacha';
import { trainingScreen } from './screens/training';
import { settingsScreen } from './screens/settings';

/** 画面ごとの BGM（リザルトは勝ち負けの短い曲を画面側で鳴らすので BGM なし） */
export function bgmFor(d: AppContext['data'], id: ScreenId, params: ScreenParams): BgmName | null {
  if (id === 'battle') return d.stages.get(String(params.stageId))?.kind === 'bigBoss' ? 'boss' : 'battle';
  if (id === 'result') return null;
  return 'menu';
}

export function createApp(root: HTMLElement, storage: KeyValueStorage = defaultStorage(), sound?: SoundSystem): AppContext {
  const data = gameData();
  const errors = validateGameData(data);
  if (errors.length) throw new Error(`ゲームデータに誤りがあります:\n${errors.join('\n')}`);

  const store = new GameStore(data, new SaveManager(storage, data));
  const router = new Router<AppContext>(root);
  const snd = sound ?? new SoundSystem(() => store.save.settings);
  const ctx: AppContext = { store, router, data, run: null, sound: snd };
  router.ctx = ctx;
  router.onShow = (id, params, back) => {
    snd.bgm(bgmFor(data, id, params));
    if (back) snd.play('back');
  };
  // ブラウザは最初の操作まで音を出せない。最初のタップで音を使えるようにし、ボタンには押した音をつける
  const unlock = () => snd.unlock();
  root.addEventListener('pointerdown', unlock);
  root.addEventListener('keydown', unlock);
  root.addEventListener('click', e => {
    const b = (e.target as Element).closest?.('button');
    if (b && !b.classList.contains('back') && !b.classList.contains('skill-btn') && !b.hasAttribute('data-silent')) snd.play('tap');
  });
  router
    .register('title', titleScreen)
    .register('home', homeScreen)
    .register('stageSelect', stageSelectScreen)
    .register('party', partyScreen)
    .register('monsterList', monsterListScreen)
    .register('monsterDetail', monsterDetailScreen)
    .register('evolutionRoute', evolutionRouteScreen)
    .register('battle', battleScreen)
    .register('result', resultScreen)
    .register('gacha', gachaScreen)
    .register('training', trainingScreen)
    .register('settings', settingsScreen);
  router.reset('title');
  return ctx;
}
