import type { GameStore } from '../core/gameStore';
import type { Router } from '../core/router';
import type { GameData } from '../data/registry';
import type { StageRun } from '../systems/stage/stageRun';
import type { SoundSystem } from './audio/sound';

export interface AppContext {
  store: GameStore;
  router: Router<AppContext>;
  data: GameData;
  /** 挑戦中のステージ（3連戦の途中経過）。挑戦していなければ null */
  run: StageRun | null;
  /** 効果音・BGM・振動 */
  sound: SoundSystem;
}
