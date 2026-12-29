// Les tenues à acheter dans les magasins (seulement pour la beauté : aucun effet sur les combats).
// Chaque tenue est un personnage de plus dans la planche « chars » : <id>_{down|up|side}_{0|1}, dessiné comme le héros
// avec d'autres couleurs et un autre couvre-chef. La vue 3D (vue3d/models.js) lit la même liste.
import { humanoid, P } from '../demos/01-moteur/themes.js';
import { characterHD } from '../demos/02-gameplay/hd-people.js';

const HERO = { skin: '#f2c49b', hair: '#7a4a1a', eye: '#222222', legs: '#6b4423' };

export const OUTFITS = [
  { id: 'tenueriviere', name: 'Tenue de rivière', price: 30, cape: '#e8eef4', col: { body: '#3f7fd0', bodyDark: '#28589c', hat: 'hood', hatColor: '#3f7fd0' } },
  { id: 'tenuefeu', name: 'Tenue de feu', price: 40, cape: '#ffc83a', col: { body: '#d8482a', bodyDark: '#9a2a1a', legs: '#4a2a20', hat: 'hood', hatColor: '#d8482a' } },
  { id: 'tenuenuit', name: 'Tenue de nuit', price: 50, cape: '#2a2a6a', stars: '#ffe27a', col: { body: '#5a4ab0', bodyDark: '#3a2e80', legs: '#2a2a4a', hat: 'hood', hatColor: '#3a3a8a' } },
  { id: 'tenuemagie', name: 'Tenue de magie', price: 80, cape: '#4a2a8a', stars: '#ffe27a', col: { body: '#8a4ac8', bodyDark: '#5f2e96', legs: '#3a2a5a', hat: 'wizard', hatColor: '#6a35b0', hatDark: '#ffcf3a' } },
  { id: 'tenuepirate', name: 'Tenue de pirate', price: 80, cape: '#2c2c38', col: { body: '#c8343a', bodyDark: '#8a1f28', legs: '#2e3a5a', hat: 'tricorn', hatColor: '#2c2c38', hatDark: '#ffcf3a' } },
  { id: 'tenueroyale', name: 'Tenue royale', price: 150, cape: '#b8203a', trim: '#ffffff', col: { body: '#f4e6b8', bodyDark: '#c8a850', legs: '#5a2a4a', hat: 'crown', hatColor: '#ffcf3a', hatDark: '#e8303a' } },
].map((o) => ({ ...o, col: { ...HERO, ...o.col }, look: { hero: true, cape: o.cape, stars: o.stars, trim: o.trim } }));

const byId = new Map(OUTFITS.map((o) => [o.id, o]));

/** Petite image (16×16) : le personnage simple, plus le couvre-chef. */
function paint(c, who, dir, step) {
  const { col, cape } = byId.get(who);
  humanoid(c, dir, step, col);
  if (dir === 'up') P(c, 4, 7, 8, 5, cape);
  if (dir === 'side') P(c, 3, 7, 2, 5, cape);
  if (col.hat === 'wizard') (P(c, 3, 2, 10, 1, col.hatColor), P(c, 5, 1, 6, 1, col.hatDark), P(c, 6, 0, 4, 1, col.hatColor));
  if (col.hat === 'tricorn') (P(c, 4, 0, 8, 2, col.hatColor), P(c, 3, 2, 10, 1, col.hatDark));
  if (col.hat === 'crown') (P(c, 5, 1, 6, 1, col.hatColor), [5, 7, 10].forEach((x) => P(c, x, 0, 1, 1, col.hatColor)));
}

/** Même forme que les dessins des mondes (LEVELS de themes.js). */
export const OUTFIT_ART = {
  tiles: {},
  objects: [],
  chars: OUTFITS.map((o) => o.id),
  paintChar: paint,
  paintCharHD: (c, who, dir, step) => (characterHD(c, dir, step, byId.get(who).col, byId.get(who).look), true),
  boss: [],
};
