// L'HÉROÏNE en 2D : la tenue verte du héros, avec deux tresses et une tunique en robe.
// (En 3D : `heroine` dans game/vue3d/models.js.)
import { P, humanoid } from '../../demos/01-moteur/themes.js';
import { characterHD } from '../../demos/02-gameplay/hd-people.js';

const COLORS = { skin: '#f2c49b', hair: '#8a4a1c', eye: '#222222', body: '#3fa34d', bodyDark: '#2a7a36', legs: '#e8d9b8', hat: 'hood', hatColor: '#3fa34d', hatLight: '#5fc36d', hatDark: '#2a7a36' };

export function paintHeroine(c, dir, step) {
  humanoid(c, dir, step, COLORS);
  P(c, 3, 12, 10, 1, '#f0e4b8'); // ourlet
  const braid = (x) => (P(c, x, 6, 2, 4, COLORS.hair), P(c, x, 10, 2, 1, '#ffd35a'));
  if (dir === 'down') (braid(3), braid(11));
  if (dir === 'side') braid(6);
}

export const paintHeroineHD = (c, dir, step) => (characterHD(c, dir, step, COLORS, { hero: true, girl: true }), true);
