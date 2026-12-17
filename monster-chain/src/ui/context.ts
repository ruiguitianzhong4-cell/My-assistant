import type { GameStore } from '../core/gameStore';
import type { Router } from '../core/router';
import type { GameData } from '../data/registry';

export interface AppContext {
  store: GameStore;
  router: Router<AppContext>;
  data: GameData;
}
