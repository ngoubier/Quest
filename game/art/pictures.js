// Images de l’interface : game/img/icons/ et game/img/portraits/ (personnages de style dessin animé, calculés à l’avance).
import { Pictures } from '../../engine/index.js';
import { DECOR_KINDS } from './decor.js';

export const ICONS = ['album', 'bag', 'bulb', 'castle', 'chest', 'coin', 'gear', 'heart', 'map', 'parents', 'scroll', 'star', 'sword', 'talk'];

/** Un portrait par personnage : le nom est celui de son image (`sprite`). */
export const PORTRAITS = [
  'alia', 'amira', 'baker', 'barnabe', 'boss', 'brasier', 'carpenter', 'cat', 'chronos', 'clio', 'druid', 'elder', 'fernand', 'fisher',
  'flammeche', 'gardener', 'gnome', 'granny', 'guard', 'idris', 'innkeeper', 'inuit', 'kraken', 'leon', 'lulu', 'masque', 'mayor', 'meme',
  'merchant', 'mermaid', 'minotaure', 'morgor', 'obsidien', 'oceane', 'owl', 'pelagie', 'pet', 'pingo', 'postman', 'rachid', 'ronce',
  'sabri', 'scholar', 'seller', 'teacher', 'woodcutter', 'worm', 'writer', 'yeti',
  'reine', 'elfe', 'elfette', 'elfion', 'licorne', 'cerf', 'renardlune', 'malombre',
  'sorcier', 'apprentie', 'licornevive', 'licorneau',
  'roselle', 'crapaud', 'gobelune',
  'zephyrin', 'dragonne', 'braisille', 'rafale', 'pepin', 'phenix', 'mouton', 'moutongris', 'orageon',
  'malombrelfe', 'corbeau', 'porte', 'lueur', 'perline',
];

/** Le héros (g) et l'héroïne (f) vus sous 8 angles, pour les faire tourner ; et l'affiche de l'accueil (écran droit, écran large). */
export const HEROES = ['f', 'g'].flatMap((k) => Array.from({ length: 8 }, (_, i) => `${k}${i}`));
export const POSTERS = ['droit', 'large'];

/** Grands moments : objets qui ont leur écran « Trésor trouvé ! », boss vaincus (b_…), héros et héroïne bras levés (win) ou assis (ko). */
export const TREASURES = [
  'heart_container', 'royal_map', 'treasure_map', 'maze_map', 'spyglass', 'diving_suit', 'fire_staff', 'bow', 'boomerang', 'shovel', 'trident', 'bomb',
  'spell_grow', 'spell_lift', 'spell_fox', 'spell_echo', 'silver_flute', 'star_staff', 'iris_heart', 'iris_armor', 'stone_givre', 'stone_seve', 'stone_aurore', 'stone_temps', 'stone_soleil', 'stone_marees',
];
export const BEATEN = ['boss', 'yeti', 'ronce', 'masque', 'minotaure', 'worm', 'kraken', 'morgor', 'gobelune', 'orageon', 'malombre'];
/** Objets enchantés des jeux de logique. */
export const CHARMS = ['ench_boots', 'ench_magnet', 'ench_lens', 'ench_purse', 'ench_gem'];
export const MOMENTS = [...TREASURES, ...CHARMS, ...BEATEN.map((b) => `b_${b}`), 'f_win', 'f_ko', 'g_win', 'g_ko', 'alia'];

/** Coffres à code en gros plan, de fermé (0) à ouvert (8). */
export const CHESTS = ['fernand', 'bleu'].flatMap((c) => Array.from({ length: 9 }, (_, i) => i).map((i) => `${c}_${i}`));

export const makePictures = (base = new URL('../img/', import.meta.url).href) => new Pictures(base, { icons: ICONS, portraits: PORTRAITS, heros: HEROES, accueil: POSTERS, moments: MOMENTS, coffre: CHESTS, decor: Object.keys(DECOR_KINDS) });
