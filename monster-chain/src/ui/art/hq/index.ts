// 高品質イラストの一覧（PNG 素材の元）。scripts/make-art.mjs がここから public/art/monsters/<id>/ に書き出す。
// 1体ずつ別ファイル（volg.ts など）。新しいモンスターを足すときは、ここに1行足して make-art を実行する。
import { volgSvg } from './volg';

export type HqForm = 'baby' | 'adult' | 'final_0' | 'final_1' | 'final_2';
export const HQ_FORMS: readonly HqForm[] = ['baby', 'adult', 'final_0', 'final_1', 'final_2'];

export interface HqMonster {
  /** 姿ごとの SVG（512 の座標）。skinBody はスキンの体の色 */
  draw: (form: HqForm, size: number, skinBody?: string) => string;
  /** 書き出すスキン（スキン ID → 体の色） */
  skins: Record<string, string>;
}

export const HQ_MONSTERS: Record<string, HqMonster> = {
  volg: { draw: volgSvg, skins: { volg_alt: '#5a2a2a' } },
};
