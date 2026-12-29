// Images de l'interface : game/img/icons/ et game/img/portraits/ (photos des personnages 3D du jeu).
import { Pictures } from '../../engine/index.js';

export const ICONS = ['album', 'bag', 'bulb', 'castle', 'chest', 'coin', 'gear', 'heart', 'map', 'parents', 'scroll', 'star', 'sword', 'talk'];

/** Un portrait par personnage : le nom est celui de son image (`sprite`). */
export const PORTRAITS = [
  'alia', 'amira', 'baker', 'barnabe', 'boss', 'brasier', 'carpenter', 'cat', 'chronos', 'clio', 'druid', 'elder', 'fernand', 'fisher',
  'flammeche', 'gardener', 'gnome', 'granny', 'guard', 'idris', 'innkeeper', 'inuit', 'kraken', 'leon', 'lulu', 'masque', 'mayor', 'meme',
  'merchant', 'mermaid', 'minotaure', 'morgor', 'obsidien', 'oceane', 'owl', 'pelagie', 'pet', 'pingo', 'postman', 'rachid', 'ronce',
  'sabri', 'scholar', 'seller', 'teacher', 'woodcutter', 'worm', 'writer', 'yeti',
];

/** Le héros (g) et l'héroïne (f) vus sous 8 angles, pour les faire tourner ; et l'affiche de l'accueil (écran droit, écran large). */
export const HEROES = ['f', 'g'].flatMap((k) => Array.from({ length: 8 }, (_, i) => `${k}${i}`));
export const POSTERS = ['droit', 'large'];

export const makePictures = (base = new URL('../img/', import.meta.url).href) => new Pictures(base, { icons: ICONS, portraits: PORTRAITS, heros: HEROES, accueil: POSTERS });
