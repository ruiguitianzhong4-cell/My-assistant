// 画面遷移。画面は ID で登録し、navigate で進む・back で戻る（履歴はスタック）。
// UI 部品に依存しないので、テストでは DOM だけで動かせる。

export type ScreenId =
  | 'title' | 'home' | 'stageSelect' | 'party' | 'monsterList' | 'monsterDetail'
  | 'evolutionRoute' | 'battle' | 'result' | 'gacha' | 'training' | 'settings';

export type ScreenParams = Record<string, string | number | boolean | undefined>;

export interface ScreenInstance {
  el: HTMLElement;
  /** 画面を離れるときの後片付け（タイマー停止など） */
  dispose?: () => void;
}

export type ScreenFactory<Ctx> = (ctx: Ctx, params: ScreenParams) => ScreenInstance;

interface Entry {
  id: ScreenId;
  params: ScreenParams;
}

export class Router<Ctx> {
  private stack: Entry[] = [];
  private active: ScreenInstance | null = null;
  private screens = new Map<ScreenId, ScreenFactory<Ctx>>();
  ctx!: Ctx;
  /** 画面が切りかわったとき（BGM の切りかえなど）。back は戻る操作なら true */
  onShow?: (id: ScreenId, params: ScreenParams, back: boolean) => void;

  constructor(private root: HTMLElement) {}

  register(id: ScreenId, f: ScreenFactory<Ctx>): this {
    this.screens.set(id, f);
    return this;
  }

  get current(): Entry | undefined {
    return this.stack[this.stack.length - 1];
  }

  get depth(): number {
    return this.stack.length;
  }

  /** 次の画面へ進む */
  navigate(id: ScreenId, params: ScreenParams = {}): void {
    this.stack.push({ id, params });
    this.show();
  }

  /** 履歴を捨ててこの画面から始める（例：ホームへ戻る） */
  reset(id: ScreenId, params: ScreenParams = {}): void {
    this.stack = [{ id, params }];
    this.show();
  }

  /** 今の画面を置きかえる（戻るで戻らせたくない遷移。例：バトル→リザルト） */
  replace(id: ScreenId, params: ScreenParams = {}): void {
    this.stack.pop();
    this.navigate(id, params);
  }

  /** 1つ前の画面へ。戻れなければ false */
  back(): boolean {
    if (this.stack.length <= 1) return false;
    this.stack.pop();
    this.show('back');
    return true;
  }

  /** 今の画面を作り直す（データが変わったとき） */
  refresh(): void {
    this.show('none');
  }

  private show(mode: 'in' | 'back' | 'none' = 'in'): void {
    const entry = this.current;
    if (!entry) return;
    const f = this.screens.get(entry.id);
    if (!f) throw new Error(`画面が登録されていません: ${entry.id}`);
    this.active?.dispose?.();
    const inst = f(this.ctx, entry.params);
    this.active = inst;
    inst.el.dataset.screen = entry.id;
    // 画面の切りかえを少しだけ動かす（CSS の screen-in / screen-back）
    if (mode !== 'none') inst.el.classList.add(mode === 'back' ? 'screen-back' : 'screen-in');
    this.root.replaceChildren(inst.el);
    this.onShow?.(entry.id, entry.params, mode === 'back');
  }
}
