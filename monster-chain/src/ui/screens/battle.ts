// バトル画面。フェーズ2：パズル（なぞって消す・落下・コンボ・共通ピース）が動く。
// 敵・HP・タイマー・スキルはフェーズ3で実装する（上半分は仮表示）。
// デバッグ用の「仮で勝つ／負ける」は結果を保存しない。

import { h } from '../dom';
import { notYet } from '../components/layout';
import { monsterIcon } from '../components/monsterIcon';
import { activeParty } from '../party';
import { BALANCE } from '../../data/balance';
import { Board } from '../../systems/puzzle/board';
import { PuzzleController } from '../../systems/puzzle/controller';
import { createSpawner, spawnTable } from '../../systems/puzzle/spawner';
import { mulberry32 } from '../../systems/puzzle/rng';
import type { ClearEvent } from '../../systems/puzzle/types';
import { BoardView } from '../puzzle/boardView';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

const COMMON_NAME = { energy: 'エネルギー', heal: '回復', evolve: '進化' } as const;

/** URL に ?debug があればデバッグ用の機能を出す。?seed=数字 で盤面を固定 */
function debugParams() {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  const seed = Number(q.get('seed'));
  return { debug: q.has('debug'), seed: Number.isFinite(seed) && q.has('seed') ? seed : undefined };
}

export const battleScreen: ScreenFactory<AppContext> = (ctx, params) => {
  const stage = ctx.data.stages.get(String(params.stageId));
  const party = activeParty(ctx).filter(m => m !== null);
  const finish = (win: boolean) => ctx.router.replace('result', { stageId: stage?.id, win });
  if (!stage || party.length === 0) {
    return { el: h('div', { class: 'screen' }, h('p', {}, '出撃できません'), h('button', { class: 'btn', onclick: () => ctx.router.reset('home') }, 'ホームへ')) };
  }

  const dbg = debugParams();
  const rng = mulberry32(dbg.seed ?? (Date.now() & 0x7fffffff));
  const board = new Board(createSpawner(spawnTable(party, stage), rng));
  const ctl = new PuzzleController(board);
  const view = new BoardView(ctl, ctx.data);
  let timeScale = 1;

  const chainEl = h('span', { class: 'chain-count' }, '');
  const comboEl = h('span', { class: 'combo-count' }, '');
  const comboBar = h('div', { class: 'combo-bar' });
  const logEl = h('div', { class: 'clear-log' }, '同じピースを3個以上なぞって消そう');

  ctl.onClear((ev: ClearEvent) => {
    const name = ev.kind.type === 'monster'
      ? ctx.data.monsters.get(ev.kind.monsterId)!.name
      : `${COMMON_NAME[ev.kind.common]}ピース`;
    logEl.textContent = `${name} ×${ev.count}${ev.combo > 1 ? `（${ev.combo}コンボ）` : ''}`;
  });

  const boardWrap = h('div', { class: 'board-wrap' }, view.canvas);
  const el = h('div', { class: 'screen battle-screen' },
    h('div', { class: 'battle-top' },
      h('div', { class: 'battle-info' }, stage.name),
      h('div', { class: 'party-row' }, ...party.map(m => monsterIcon(ctx.data, m, { size: 40 }))),
      notYet(3, '敵・HP・制限時間・スキル・攻撃（消したピースの効果）'),
    ),
    h('div', { class: 'hud' },
      h('div', { class: 'hud-left' }, 'チェーン ', chainEl),
      h('div', { class: 'hud-right' }, comboEl, h('div', { class: 'combo-track' }, comboBar)),
    ),
    logEl,
    boardWrap,
    h('div', { class: 'debug-row' },
      h('span', { class: 'muted' }, 'デバッグ：'),
      h('label', { class: 'muted' }, h('input', { type: 'checkbox', id: 'debug-slow', onchange: (e: Event) => {
        timeScale = (e.target as HTMLInputElement).checked ? 0.15 : 1;
      } }), '落下スロー'),
      h('button', { class: 'btn small', id: 'debug-win', onclick: () => finish(true) }, '仮で勝つ'),
      h('button', { class: 'btn small', id: 'debug-lose', onclick: () => finish(false) }, '仮で負ける'),
    ),
  );

  const fit = () => {
    const w = boardWrap.clientWidth || 360;
    view.resize(w);
  };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
  ro?.observe(boardWrap);

  let raf = 0;
  let last = 0;
  const frame = (t: number) => {
    // 画面が裏に回ったあとなど、1フレームで大きく進まないようにする
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    ctl.update(dt * timeScale);
    view.render();
    chainEl.textContent = ctl.chaining ? String(ctl.chainLength) : '—';
    chainEl.classList.toggle('ok', ctl.chainLength >= BALANCE.board.minChain);
    comboEl.textContent = ctl.combo > 0 ? `${ctl.combo} コンボ` : '';
    comboBar.style.width = `${(ctl.comboRemainingMs / (BALANCE.combo.windowSec * 1000)) * 100}%`;
    raf = requestAnimationFrame(frame);
  };
  if (typeof requestAnimationFrame !== 'undefined') {
    requestAnimationFrame(() => { fit(); raf = requestAnimationFrame(frame); });
  }
  if (dbg.debug) (globalThis as Record<string, unknown>).__puzzle = { ctl, view };

  return {
    el,
    dispose: () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      view.dispose();
      if (dbg.debug) delete (globalThis as Record<string, unknown>).__puzzle;
    },
  };
};
