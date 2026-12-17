import { describe, expect, it } from 'vitest';
import { Router } from '../src/core/router';

function setup() {
  const root = document.createElement('div');
  const log: string[] = [];
  const r = new Router<null>(root);
  r.ctx = null;
  for (const id of ['title', 'home', 'battle', 'result'] as const) {
    r.register(id, (_c, p) => {
      const el = document.createElement('p');
      el.textContent = `${id}:${JSON.stringify(p)}`;
      log.push(`show ${id}`);
      return { el, dispose: () => log.push(`dispose ${id}`) };
    });
  }
  return { root, r, log };
}

describe('Router', () => {
  it('進む・戻る・置きかえ・リセット', () => {
    const { root, r, log } = setup();
    r.reset('title');
    r.navigate('home');
    r.navigate('battle', { stageId: 'a1_s1' });
    expect(root.firstElementChild!.getAttribute('data-screen')).toBe('battle');
    expect(root.textContent).toContain('a1_s1');
    r.replace('result', { win: true });
    expect(r.depth).toBe(3);
    expect(r.back()).toBe(true); // バトルではなくホームへ戻る
    expect(r.current!.id).toBe('home');
    expect(r.back()).toBe(true);
    expect(r.back()).toBe(false); // 最初の画面より前には戻らない
    expect(r.current!.id).toBe('title');
    // 画面を離れるたびに後片付け
    expect(log.filter(l => l.startsWith('dispose'))).toEqual(
      ['dispose title', 'dispose home', 'dispose battle', 'dispose result', 'dispose home']);
  });

  it('登録していない画面はエラー', () => {
    const { r } = setup();
    expect(() => r.navigate('gacha')).toThrow();
  });
});
