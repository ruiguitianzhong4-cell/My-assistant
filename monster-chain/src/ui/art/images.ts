// 画像素材（PNG）の場所。モンスター1体・1つの姿＝1ファイル（背景透過）。
//   public/art/monsters/<モンスターID>/<姿>.png        姿：baby / adult / final_0 / final_1 / final_2
//   public/art/monsters/<モンスターID>/<姿>_<スキンID>.png  スキンを着た姿
// 差し替えるときは同じ名前の PNG を置くだけでよい（正方形・中央・透過）。
// ここに載っていないモンスターは、プログラムで描く絵（SVG）で表示する。
import type { MonsterForm } from '../../data/types';

/** 画像素材があるモンスターと、画像があるスキン */
export const MONSTER_IMAGES: Record<string, { skins: readonly string[] }> = {
  volg: { skins: ['volg_alt'] },
};

export const hasMonsterImage = (id: string) => id in MONSTER_IMAGES;

/** 姿のファイル名（baby / adult / final_0..2） */
export function formKey(form: Pick<MonsterForm, 'stage' | 'route'> | undefined): string {
  if (!form || form.stage === 'baby') return 'baby';
  if (form.stage === 'adult') return 'adult';
  return `final_${form.route ?? 0}`;
}

/** 画像の URL（無ければ undefined） */
export function monsterImageUrl(id: string, form?: Pick<MonsterForm, 'stage' | 'route'>, skinId?: string): string | undefined {
  const e = MONSTER_IMAGES[id];
  if (!e) return undefined;
  const sk = skinId && e.skins.includes(skinId) ? `_${skinId}` : '';
  return `${import.meta.env.BASE_URL}art/monsters/${id}/${formKey(form)}${sk}.png`;
}

/** 姿ごとの見た目の大きさ（画像は全部いっぱいに描いてあるので、表示で大きさを変える） */
export const STAGE_SCALE = { baby: 0.72, adult: 0.86, final: 1 } as const;
