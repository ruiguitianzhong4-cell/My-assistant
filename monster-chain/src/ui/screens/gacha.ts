import { screen, notYet } from '../components/layout';
import type { ScreenFactory } from '../../core/router';
import type { AppContext } from '../context';

export const gachaScreen: ScreenFactory<AppContext> = ctx => ({
  el: screen(ctx, 'ガチャ', [notYet(7, '無料ガチャ・通常ガチャ・ピックアップ・天井・重複時の欠片変換')]),
});
