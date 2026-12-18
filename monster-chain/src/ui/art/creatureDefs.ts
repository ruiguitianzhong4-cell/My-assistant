// モンスター15体と敵の絵の設計（体の形・色・パーツ）。仕様書のモチーフと性格に合わせた。
import type { CreatureDef } from './creatures';

export const MONSTER_ART: Record<string, CreatureDef> = {
  // 火
  volg: { body: 'beast', main: '#e8553d', sub: '#ffb547', accent: '#ffd04a', ears: 'horns', tail: 'dragon', wings: 'bat', wingsFrom: 'adult',
    eyes: 'cute', grownEyes: 'fierce', mouth: 'fang', extras: ['belly'] },
  gladio: { body: 'beast', main: '#b8462a', sub: '#4a3a36', accent: '#ff9a2a', ears: 'round', mouth: 'smile', extras: ['shell'], grownExtras: ['flames'] },
  fenira: { body: 'bird', main: '#ff7a3d', sub: '#ffd04a', accent: '#ffb547', ears: 'crest', wings: 'feather', tail: 'flame', mouth: 'beak',
    eyes: 'cute', grownEyes: 'gentle', grownExtras: ['flames'] },
  // 水
  nereis: { body: 'serpent', main: '#3d8de8', sub: '#7ae8f8', accent: '#7ae8f8', ears: 'fins', eyes: 'cute', grownEyes: 'cool', mouth: 'calm', tail: 'fish' },
  abygal: { body: 'blob', main: '#2c4f8f', sub: '#5ab0e8', accent: '#7af8e0', ears: 'lure', eyes: 'single', mouth: 'grin', extras: ['tentacles'], grownExtras: ['glowSpots'] },
  lumiera: { body: 'spirit', main: '#6ab8f0', sub: '#c8f0ff', accent: '#9ce8ff', ears: 'waterHair', eyes: 'cute', grownEyes: 'gentle', mouth: 'smile', grownExtras: ['droplets'] },
  // 木
  balgros: { body: 'beast', main: '#6a9a44', sub: '#8a6a44', accent: '#ffd04a', ears: 'round', mouth: 'smile', extras: ['tree'], tail: 'tuft' },
  florea: { body: 'beast', main: '#8fd06a', sub: '#ff8ac0', accent: '#ff8ac0', ears: 'antlers', tail: 'fluffy', mouth: 'smile', eyes: 'cute', grownEyes: 'gentle', extras: ['flowers'], horn: '#c89a6a' },
  fenrio: { body: 'beast', main: '#4f9a52', sub: '#d8f0c8', accent: '#ffd04a', ears: 'pointy', tail: 'fluffy', mouth: 'fang', eyes: 'cute', grownEyes: 'fierce' },
  // 光
  arseon: { body: 'beast', main: '#f0c84a', sub: '#e88a2a', accent: '#5ad0ff', ears: 'round', tail: 'tuft', mouth: 'smile', grownExtras: ['mane', 'gem'] },
  seraphis: { body: 'bird', main: '#fff0b8', sub: '#ffd04a', accent: '#ffe27a', ears: 'crest', wings: 'feather', tail: 'feathers', mouth: 'beak', grownExtras: ['halo'] },
  ordia: { body: 'guardian', main: '#e8c23d', sub: '#f6f2e6', accent: '#4a7ae8', ears: 'helmet', eyes: 'cool', mouth: 'none', extras: ['spear'], grownExtras: ['cape', 'armor'] },
  // 闇
  zelgard: { body: 'beast', main: '#6a3fb8', sub: '#2e1f52', accent: '#ff6ad0', ears: 'horns', tail: 'dragon', wings: 'bat', wingsFrom: 'adult',
    eyes: 'cute', grownEyes: 'fierce', mouth: 'fang', extras: ['belly'], grownExtras: ['shadow'], horn: '#c9b8e8' },
  garzenos: { body: 'beast', main: '#3c2c60', sub: '#8a4ce0', accent: '#ff6ad0', ears: 'pointy', tail: 'flame', eyes: 'cute', grownEyes: 'glow', mouth: 'fang', grownExtras: ['collar'] },
  noxia: { body: 'blob', main: '#8a4ce0', sub: '#c9a0ff', accent: '#ffe27a', eyes: 'many', mouth: 'grin', extras: ['drip'], grownExtras: ['tentacles'] },
};

export const ENEMY_ART: Record<string, CreatureDef> = {
  e_slime_fire: { body: 'blob', main: '#e8553d', sub: '#ffb547', accent: '#ffd04a', eyes: 'mean', mouth: 'grin', extras: ['drip'] },
  e_slime_water: { body: 'blob', main: '#3d8de8', sub: '#7ae8f8', accent: '#7ae8f8', eyes: 'mean', mouth: 'grin', extras: ['drip'] },
  e_slime_wood: { body: 'blob', main: '#4cb04f', sub: '#b8f08a', accent: '#ffd04a', eyes: 'mean', mouth: 'grin', extras: ['drip'] },
  e_bat_dark: { body: 'blob', main: '#4a3470', sub: '#2a1a40', accent: '#ff4a6a', ears: 'pointy', wings: 'bat', eyes: 'glow', mouth: 'fang' },
  e_sprite_light: { body: 'spirit', main: '#ffe8a0', sub: '#fff6d8', accent: '#ffd04a', ears: 'leafHair', wings: 'insect', eyes: 'mean', mouth: 'grin' },
  e_imp_dark: { body: 'beast', main: '#7a4ab0', sub: '#3a2458', accent: '#ff4a6a', ears: 'smallHorns', tail: 'dragon', eyes: 'mean', mouth: 'grin' },
  e_wisp_light: { body: 'spirit', main: '#fff0a0', sub: '#ffe27a', accent: '#ffd04a', eyes: 'glow', mouth: 'none', extras: ['aura'] },
  e_golem_wood: { body: 'golem', main: '#8a8070', sub: '#6a5a48', accent: '#7fd05a', eyes: 'glow', mouth: 'none', extras: ['moss'] },
  e_lizard_fire: { body: 'beast', main: '#d84a2a', sub: '#ffb547', accent: '#ffd04a', tail: 'dragon', eyes: 'mean', mouth: 'fang', extras: ['spikes', 'belly'] },
  e_shell_water: { body: 'blob', main: '#3a78c8', sub: '#9cc4ff', accent: '#7ae8f8', ears: 'stalks', mouth: 'grin', extras: ['claws'] },
  e_dryad_wood: { body: 'spirit', main: '#7fc65a', sub: '#a8e080', accent: '#ff8ac0', ears: 'leafHair', eyes: 'mean', mouth: 'calm', extras: ['flowers'] },
  b_beetle: { body: 'beast', main: '#3a5a2a', sub: '#2a3a20', accent: '#ffd04a', ears: 'beetle', eyes: 'glow', mouth: 'none', extras: ['legs6', 'shell'], horn: '#5a4a2a' },
  b_salamander: { body: 'beast', main: '#c8401f', sub: '#ff9a2a', accent: '#ffd04a', ears: 'fins', tail: 'flame', eyes: 'mean', mouth: 'fang', extras: ['flames', 'belly'] },
  b_kelpie: { body: 'beast', main: '#2f7ab0', sub: '#9ce8ff', accent: '#7ae8f8', ears: 'fins', tail: 'fish', eyes: 'glow', mouth: 'grin', extras: ['droplets'] },
  b_treant: { body: 'golem', main: '#7a5a3a', sub: '#5a4028', accent: '#7fd05a', eyes: 'glow', mouth: 'grin', extras: ['tree', 'moss'] },
  b_wraith: { body: 'spirit', main: '#4a3a6a', sub: '#2a1f40', accent: '#ff6ad0', ears: 'hood', eyes: 'glow', mouth: 'none', extras: ['shadow'] },
  bb_elder_dragon: { body: 'beast', main: '#f2e2a8', sub: '#e8b84a', accent: '#5ad0ff', ears: 'horns', tail: 'dragon', wings: 'bat', eyes: 'fierce', mouth: 'fang', extras: ['belly', 'aura', 'crown'], horn: '#fff8e0' },
};
