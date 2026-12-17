// アプリの組み立て：データ・セーブ・画面をつなぐ。テストからも呼べるように storage を差しかえられる。

import { GameStore } from '../core/gameStore';
import { Router } from '../core/router';
import { gameData, validateGameData } from '../data/registry';
import { SaveManager } from '../save/saveManager';
import { defaultStorage, type KeyValueStorage } from '../save/storage';
import type { AppContext } from './context';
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

export function createApp(root: HTMLElement, storage: KeyValueStorage = defaultStorage()): AppContext {
  const data = gameData();
  const errors = validateGameData(data);
  if (errors.length) throw new Error(`ゲームデータに誤りがあります:\n${errors.join('\n')}`);

  const store = new GameStore(data, new SaveManager(storage, data));
  const router = new Router<AppContext>(root);
  const ctx: AppContext = { store, router, data, run: null };
  router.ctx = ctx;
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
